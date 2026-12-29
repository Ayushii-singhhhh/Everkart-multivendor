// server/og-server.mjs
// Lightweight zero-dependency Node server + Connect/Vite middleware that injects
// dynamic Open Graph and Twitter Card tags into initial HTML for product URLs
// so WhatsApp, Facebook, X/Twitter, Telegram, and LinkedIn crawlers render rich previews.
// Listens strictly on 127.0.0.1 and falls back cleanly to normal index.html on errors or unknown IDs.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_SITE_URL,
  buildProductMetadata,
  injectMetadataIntoHtml,
  normalizeSiteOrigin,
} from '../src/utils/productMetadata.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.mp4': 'video/mp4',
  '.map': 'application/json; charset=utf-8',
};

const PRODUCT_ROUTE_RE = /^\/(?:customer\/)?product\/([^/?#]+)\/?$/i;
const VALID_MONGO_ID_RE = /^[0-9a-fA-F]{24}$/;

export function parseEnvFile(envPath = path.join(ROOT_DIR, '.env')) {
  const vars = {};
  try {
    if (!fs.existsSync(envPath)) return vars;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      vars[key] = val;
    }
  } catch {
    // Ignore unreadable .env files
  }
  return vars;
}

export function resolveRuntimeConfig(overrides = {}) {
  const fileEnv = parseEnvFile();
  const rawApi =
    overrides.apiBaseUrl ||
    process.env.API_BASE_URL ||
    process.env.VITE_API_BASE_URL ||
    fileEnv.VITE_API_BASE_URL ||
    'https://vendor.starchainlabs.in/api/';
  const normalizedApi = rawApi.replace(/\/+$/, '').endsWith('/api')
    ? rawApi.replace(/\/+$/, '')
    : `${rawApi.replace(/\/+$/, '')}/api`;

  const rawSite =
    overrides.siteOrigin ||
    process.env.PUBLIC_SITE_URL ||
    process.env.VITE_APP_BASE_URL ||
    fileEnv.VITE_APP_BASE_URL ||
    DEFAULT_SITE_URL;

  return {
    apiBaseUrl: normalizedApi,
    siteOrigin: normalizeSiteOrigin(rawSite),
    distDir: overrides.distDir || path.join(ROOT_DIR, 'dist'),
    host: overrides.host || process.env.HOST || '127.0.0.1',
    port: Number(overrides.port || process.env.PORT || process.env.OG_PORT || 4173),
    fetchTimeoutMs: Number(overrides.fetchTimeoutMs || 3500),
    cacheTtlMs: Number(overrides.cacheTtlMs || 60_000),
    negativeCacheTtlMs: Number(overrides.negativeCacheTtlMs || 15_000),
  };
}

function unwrapProductPayload(json) {
  if (!json || typeof json !== 'object') return null;
  if (json.success === false) return null;
  const candidate =
    json.data?.product ||
    json.data ||
    json.product ||
    (json._id || json.id || json.name ? json : null);
  if (!candidate || typeof candidate !== 'object') return null;
  if (!candidate._id && !candidate.id && !candidate.name) return null;
  return candidate;
}

export function isValidProductId(productId) {
  return VALID_MONGO_ID_RE.test(String(productId || '').trim());
}

export function createProductFetcher(config) {
  const cache = new Map();

  const fetchJson = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.fetchTimeoutMs);
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Vendora-OG-Metadata/1.0',
        },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      return unwrapProductPayload(data);
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  return async function getProductById(productId, { isLuxury = false } = {}) {
    const cleanId = String(productId || '').trim();
    if (!isValidProductId(cleanId)) return null;

    const cacheKey = `${cleanId}:${isLuxury ? '1' : '0'}`;
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.product;
    }

    const encodedId = encodeURIComponent(cleanId);
    const endpoints = isLuxury
      ? [
          `${config.apiBaseUrl}/luxury/products/${encodedId}`,
          `${config.apiBaseUrl}/products/${encodedId}`,
          `${config.apiBaseUrl}/store/products/${encodedId}`,
        ]
      : [
          `${config.apiBaseUrl}/products/${encodedId}`,
          `${config.apiBaseUrl}/luxury/products/${encodedId}`,
          `${config.apiBaseUrl}/store/products/${encodedId}`,
        ];

    let product = null;
    for (const endpoint of endpoints) {
      product = await fetchJson(endpoint);
      if (product) break;
    }

    if (cache.size > 500) {
      cache.clear();
    }

    cache.set(cacheKey, {
      product,
      expiresAt: Date.now() + (product ? config.cacheTtlMs : config.negativeCacheTtlMs),
    });

    return product;
  };
}

export function extractProductRouteParams(reqUrl) {
  try {
    const parsed = new URL(reqUrl || '/', 'http://localhost');
    const match = parsed.pathname.match(PRODUCT_ROUTE_RE);
    if (!match) return null;
    let id = '';
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      id = match[1];
    }
    return {
      id,
      variantId: parsed.searchParams.get('variant') || '',
      isLuxury: parsed.searchParams.get('luxury') === 'true',
      pathname: parsed.pathname,
    };
  } catch {
    return null;
  }
}

export function createProductMetaResolver(overrides = {}) {
  const config = resolveRuntimeConfig(overrides);
  const fetchProduct = createProductFetcher(config);

  return {
    config,
    async resolveHtmlForRequest(reqUrl, templateHtml) {
      const route = extractProductRouteParams(reqUrl);
      if (!route || !isValidProductId(route.id)) {
        return { isProductRoute: Boolean(route), found: false, meta: null, html: templateHtml };
      }

      try {
        const product = await fetchProduct(route.id, { isLuxury: route.isLuxury });
        const meta = buildProductMetadata(product, {
          productId: route.id,
          variantId: route.variantId,
          isLuxury: route.isLuxury,
          siteOrigin: config.siteOrigin,
        });

        if (!meta) {
          return { isProductRoute: true, found: false, meta: null, html: templateHtml };
        }

        return {
          isProductRoute: true,
          found: true,
          meta,
          html: injectMetadataIntoHtml(templateHtml, meta),
        };
      } catch {
        return { isProductRoute: true, found: false, meta: null, html: templateHtml };
      }
    },
  };
}

/**
 * Vite dev/preview Connect middleware helper so local runs and `vite preview`
 * serve genuine dynamic Open Graph HTML for valid product routes before SPA fallback,
 * falling back to Vite's normal index.html on errors or unknown IDs.
 */
export function createViteOgMiddleware({ transformHtml, loadTemplateHtml }) {
  const resolver = createProductMetaResolver();

  return async function ogMiddleware(req, res, next) {
    if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
      return next();
    }
    const route = extractProductRouteParams(req.url);
    if (!route || !isValidProductId(route.id)) return next();

    try {
      const rawHtml = await loadTemplateHtml(req);
      const { found, html } = await resolver.resolveHtmlForRequest(req.url, rawHtml);
      if (!found) {
        return next();
      }
      const finalHtml = transformHtml ? await transformHtml(req.url, html) : html;
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      res.end(req.method === 'HEAD' ? undefined : finalHtml);
    } catch {
      return next();
    }
  };
}

export function startStandaloneServer(overrides = {}) {
  const resolver = createProductMetaResolver(overrides);
  const { config } = resolver;
  const indexHtmlPath = path.join(config.distDir, 'index.html');

  const getTemplateHtml = () => {
    if (!fs.existsSync(indexHtmlPath)) {
      throw new Error(`Missing built dist/index.html at ${indexHtmlPath}. Run "npm run build" first.`);
    }
    return fs.readFileSync(indexHtmlPath, 'utf8');
  };

  const server = http.createServer(async (req, res) => {
    if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
      res.statusCode = 405;
      res.end('Method Not Allowed');
      return;
    }

    const parsed = new URL(req.url, 'http://127.0.0.1');

    if (parsed.pathname === '/__og_health') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          ok: true,
          host: config.host,
          port: config.port,
          siteOrigin: config.siteOrigin,
          apiBaseUrl: config.apiBaseUrl,
        })
      );
      return;
    }

    // Serve static files from dist/ if the path corresponds to an existing file (excluding / -> index.html)
    try {
      const cleanRelPath = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
      if (cleanRelPath) {
        const candidatePath = path.resolve(config.distDir, cleanRelPath);
        if (
          candidatePath.startsWith(config.distDir + path.sep) &&
          fs.existsSync(candidatePath) &&
          fs.statSync(candidatePath).isFile()
        ) {
          const ext = path.extname(candidatePath).toLowerCase();
          res.statusCode = 200;
          res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          if (cleanRelPath.startsWith('assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          fs.createReadStream(candidatePath).pipe(res);
          return;
        }
      }
    } catch {
      // Malformed path falls through to normal index.html
    }

    // Product SSR-meta injection & SPA fallback (always returns normal index.html on error/unknown)
    let templateHtml = '';
    try {
      templateHtml = getTemplateHtml();
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(err?.message || 'Internal Server Error');
      return;
    }

    try {
      const { found, html } = await resolver.resolveHtmlForRequest(req.url, templateHtml);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Cache-Control',
        found ? 'public, max-age=60, stale-while-revalidate=300' : 'no-cache'
      );
      res.end(req.method === 'HEAD' ? undefined : html);
    } catch {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(req.method === 'HEAD' ? undefined : templateHtml);
    }
  });

  server.listen(config.port, config.host, () => {
    console.log(
      `[Vendora OG Server] Listening on http://${config.host}:${config.port} (site=${config.siteOrigin}, api=${config.apiBaseUrl})`
    );
  });

  return server;
}

const isDirectEntry =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectEntry) {
  startStandaloneServer();
}
