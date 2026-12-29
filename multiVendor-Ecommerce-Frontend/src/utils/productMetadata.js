// src/utils/productMetadata.js
// Shared metadata builder used by both the Node/Vite HTML meta injector and the React client.
import { capitalizeFirst, sanitizeProductDescription } from './formatters.js';

export const DEFAULT_SITE_NAME = 'Everkart';
export const DEFAULT_SITE_URL = 'https://clientvendor.starchainlabs.in';
export const DEFAULT_TITLE = 'Everkart - Multi-Vendor Marketplace';
export const DEFAULT_DESCRIPTION =
  'Shop curated luxury and classic fashion, beauty, jewellery, fragrances, and lifestyle essentials on Everkart.';
export const DEFAULT_FALLBACK_IMAGE_PATH = '/images/hero-banner.jpg';

const PLACEHOLDER_BRANDS = new Set(['exclusive atelier', 'luxe atelier', 'unknown', 'na', 'n/a']);
const CLOUDINARY_OG_TRANSFORM = 'f_jpg,q_auto,w_600,h_600,c_pad,b_white';

export const escapeHtmlAttr = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const escapeHtmlText = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const stripHtmlAndNormalizeSpace = (value) =>
  String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const truncateText = (value, maxLength = 180) => {
  const clean = stripHtmlAndNormalizeSpace(value);
  if (!clean || clean.length <= maxLength) return clean;
  return `${clean.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
};

export const normalizeSiteOrigin = (rawOrigin) => {
  const candidate = String(rawOrigin || DEFAULT_SITE_URL).trim();
  if (!candidate) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(candidate.includes('://') ? candidate : `https://${candidate}`);
    const isLocalHost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      /^\d+\.\d+\.\d+\.\d+$/.test(parsed.hostname);
    if (!isLocalHost && parsed.protocol === 'http:') {
      parsed.protocol = 'https:';
    }
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
};

const pickImageCandidate = (item) => {
  if (!item) return null;
  if (typeof item === 'string') return item.trim() || null;
  if (typeof item === 'object') {
    const raw = item.secure_url || item.url || item.src || item.path;
    return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
  }
  return null;
};

/**
 * Rewrites Cloudinary delivery URLs to use square WhatsApp-friendly JPEG transformation:
 * f_jpg,q_auto,w_600,h_600,c_pad,b_white
 */
export const applyCloudinaryOgTransform = (imageUrl) => {
  if (typeof imageUrl !== 'string' || !imageUrl) return imageUrl;
  try {
    const parsed = new URL(imageUrl);
    if (!parsed.hostname.endsWith('res.cloudinary.com')) {
      return imageUrl;
    }
    const marker = '/image/upload/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return imageUrl;

    const prefix = parsed.pathname.slice(0, idx + marker.length);
    const rest = parsed.pathname.slice(idx + marker.length).replace(/^\/+/, '');
    if (!rest) return imageUrl;

    const segments = rest.split('/');
    // Remove an existing single transformation segment before version/publicId if present
    if (segments.length > 1 && !/^v\d+$/.test(segments[0]) && /[,_]/.test(segments[0])) {
      segments[0] = CLOUDINARY_OG_TRANSFORM;
    } else {
      segments.unshift(CLOUDINARY_OG_TRANSFORM);
    }
    parsed.pathname = `${prefix}${segments.join('/')}`;
    return parsed.toString();
  } catch {
    return imageUrl;
  }
};

export const ensureAbsoluteImageUrl = (rawImage, siteOrigin = DEFAULT_SITE_URL) => {
  const origin = normalizeSiteOrigin(siteOrigin);
  const fallback = `${origin}${DEFAULT_FALLBACK_IMAGE_PATH}`;
  const candidate = pickImageCandidate(rawImage);
  if (!candidate) return fallback;

  const trimmed = candidate.trim();
  if (
    !trimmed ||
    trimmed === 'null' ||
    trimmed === 'undefined' ||
    trimmed === '[object Object]' ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return fallback;
  }

  if (trimmed.startsWith('//')) {
    return applyCloudinaryOgTransform(`https:${trimmed}`);
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const isLocal =
        parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        /^\d+\.\d+\.\d+\.\d+$/.test(parsed.hostname);
      if (!isLocal && parsed.protocol === 'http:') {
        parsed.protocol = 'https:';
      }
      return applyCloudinaryOgTransform(parsed.toString());
    } catch {
      return fallback;
    }
  }

  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${origin}${normalizedPath}`;
};

export const inferImageMimeType = (imageUrl) => {
  const cleanUrl = String(imageUrl || '').split('?')[0].toLowerCase();
  if (String(imageUrl || '').includes(CLOUDINARY_OG_TRANSFORM)) return 'image/jpeg';
  if (cleanUrl.endsWith('.png')) return 'image/png';
  if (cleanUrl.endsWith('.webp')) return 'image/webp';
  if (cleanUrl.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
};

export const parseNumericPrice = (val) => {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) && val > 0 ? val : null;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
};

export const formatInrPrice = (amount) => {
  const num = parseNumericPrice(amount);
  if (num === null) return '';
  const formatted = Number.isInteger(num)
    ? num.toLocaleString('en-IN')
    : num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return `₹${formatted}`;
};

export const resolveProductVariant = (product, variantId = '') => {
  if (!product || typeof product !== 'object') return null;
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variantId) {
    const matched = variants.find((v) => String(v?._id || v?.id || '') === String(variantId));
    if (matched) return matched;
  }
  return product.defaultVariant || variants[0] || null;
};

export const resolveProductSellingPrice = (product, variantId = '') => {
  if (!product || typeof product !== 'object') return null;
  const variant = resolveProductVariant(product, variantId);
  return (
    parseNumericPrice(variant?.sellingPrice) ??
    parseNumericPrice(variant?.discountedPrice) ??
    parseNumericPrice(variant?.price) ??
    parseNumericPrice(product.sellingPrice) ??
    parseNumericPrice(product.price) ??
    parseNumericPrice(product.minPrice) ??
    parseNumericPrice(variant?.mrp) ??
    parseNumericPrice(product.mrp) ??
    null
  );
};

export const resolveProductPrimaryImage = (product, variantId = '', siteOrigin = DEFAULT_SITE_URL) => {
  if (!product || typeof product !== 'object') {
    return ensureAbsoluteImageUrl(null, siteOrigin);
  }

  const variant = resolveProductVariant(product, variantId);
  const candidates = [
    ...(Array.isArray(variant?.images) ? variant.images : []),
    variant?.image,
    variant?.thumbnail,
    ...(Array.isArray(product.images) ? product.images : []),
    product.image,
    product.thumbnail,
    product.img,
    ...(Array.isArray(product.defaultVariant?.images) ? product.defaultVariant.images : []),
    product.defaultVariant?.image,
    product.defaultVariant?.thumbnail,
  ];

  for (const candidate of candidates) {
    const picked = pickImageCandidate(candidate);
    if (picked && !picked.startsWith('data:') && !picked.startsWith('blob:')) {
      return ensureAbsoluteImageUrl(picked, siteOrigin);
    }
  }

  return ensureAbsoluteImageUrl(null, siteOrigin);
};

export const buildCanonicalProductUrl = (
  productId,
  { isLuxury = false, siteOrigin = DEFAULT_SITE_URL } = {}
) => {
  const origin = normalizeSiteOrigin(siteOrigin);
  const safeId = encodeURIComponent(String(productId || '').trim());
  if (!safeId) return origin;
  return `${origin}/customer/product/${safeId}${isLuxury ? '?luxury=true' : ''}`;
};

export const buildDefaultSiteMetadata = ({ siteOrigin = DEFAULT_SITE_URL, path = '/' } = {}) => {
  const origin = normalizeSiteOrigin(siteOrigin);
  const cleanPath = String(path || '/').startsWith('/') ? String(path || '/') : `/${path}`;
  const canonicalUrl = `${origin}${cleanPath === '/' ? '' : cleanPath}`;
  const image = ensureAbsoluteImageUrl(null, origin);

  return {
    title: DEFAULT_TITLE,
    ogTitle: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    image,
    imageType: inferImageMimeType(image),
    imageWidth: null,
    imageHeight: null,
    imageAlt: DEFAULT_SITE_NAME,
    url: canonicalUrl,
    type: 'website',
    siteName: DEFAULT_SITE_NAME,
    priceAmount: null,
    priceCurrency: 'INR',
    available: false,
  };
};

/**
 * Builds sanitized, public-only Open Graph + Twitter Card metadata from a real product object.
 * Returns null when product is missing/inactive so server middleware falls back to normal index.html.
 */
export const buildProductMetadata = (
  product,
  { productId = '', variantId = '', isLuxury: luxuryHint = false, siteOrigin = DEFAULT_SITE_URL } = {}
) => {
  if (!product || typeof product !== 'object' || product.isActive === false) {
    return null;
  }

  const origin = normalizeSiteOrigin(siteOrigin);
  const resolvedId = String(product._id || product.id || productId || '').trim();
  if (!resolvedId) return null;

  const isLuxury = Boolean(luxuryHint || product.isLuxury || product.type === 'luxury');
  const canonicalUrl = buildCanonicalProductUrl(resolvedId, { isLuxury, siteOrigin: origin });

  const rawName = capitalizeFirst(stripHtmlAndNormalizeSpace(product.name || product.title || ''));
  if (!rawName) return null;

  const rawBrand = stripHtmlAndNormalizeSpace(product.brand || product.designer || '');
  const cleanBrand =
    rawBrand && !PLACEHOLDER_BRANDS.has(rawBrand.toLowerCase()) ? rawBrand : '';

  const includesBrand =
    cleanBrand && rawName.toLowerCase().includes(cleanBrand.toLowerCase());
  const titleWithBrand =
    cleanBrand && !includesBrand ? `${rawName} by ${cleanBrand}` : rawName;

  const priceAmount = resolveProductSellingPrice(product, variantId);
  const formattedPrice = formatInrPrice(priceAmount);

  const ogTitle = formattedPrice ? `${titleWithBrand} — ${formattedPrice}` : titleWithBrand;
  const pageTitle = `${ogTitle} | ${DEFAULT_SITE_NAME}`;

  // Use real product description after stripping boilerplate placeholders; else neutral CTA
  const realDescription =
    sanitizeProductDescription(stripHtmlAndNormalizeSpace(product.description)) ||
    sanitizeProductDescription(stripHtmlAndNormalizeSpace(product.shortDescription));

  const neutralFallback = formattedPrice
    ? `Buy ${titleWithBrand} at ${formattedPrice} on ${DEFAULT_SITE_NAME}`
    : `Buy ${titleWithBrand} on ${DEFAULT_SITE_NAME}`;
  const description = truncateText(realDescription || neutralFallback, 180);

  const image = resolveProductPrimaryImage(product, variantId, origin);
  const isCloudinarySquare = image.includes(CLOUDINARY_OG_TRANSFORM);

  return {
    title: pageTitle,
    ogTitle,
    description,
    image,
    imageType: inferImageMimeType(image),
    imageWidth: isCloudinarySquare ? '600' : null,
    imageHeight: isCloudinarySquare ? '600' : null,
    imageAlt: titleWithBrand,
    url: canonicalUrl,
    type: 'product',
    siteName: DEFAULT_SITE_NAME,
    priceAmount: priceAmount ? String(priceAmount) : null,
    priceCurrency: 'INR',
    available: true,
  };
};

export const renderMetaTagsBlock = (meta) => {
  const tags = [
    `<title>${escapeHtmlText(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.url)}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(meta.siteName)}" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(meta.type)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.url)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.image)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtmlAttr(meta.image)}" />`,
    `<meta property="og:image:type" content="${escapeHtmlAttr(meta.imageType)}" />`,
  ];

  if (meta.imageWidth && meta.imageHeight) {
    tags.push(`<meta property="og:image:width" content="${escapeHtmlAttr(meta.imageWidth)}" />`);
    tags.push(`<meta property="og:image:height" content="${escapeHtmlAttr(meta.imageHeight)}" />`);
  }

  tags.push(
    `<meta property="og:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}" />`,
    `<meta property="og:locale" content="en_IN" />`
  );

  if (meta.type === 'product' && meta.priceAmount) {
    tags.push(`<meta property="product:price:amount" content="${escapeHtmlAttr(meta.priceAmount)}" />`);
    tags.push(`<meta property="product:price:currency" content="${escapeHtmlAttr(meta.priceCurrency || 'INR')}" />`);
  }

  tags.push(
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.image)}" />`
  );

  return tags.join('\n  ');
};

export const injectMetadataIntoHtml = (html, meta) => {
  if (!meta) return html;

  const renderedBlock = renderMetaTagsBlock(meta);
  const startMarker = '<!-- DYNAMIC_META_START -->';
  const endMarker = '<!-- DYNAMIC_META_END -->';

  let cleanHtml = html;
  if (cleanHtml.includes(startMarker) && cleanHtml.includes(endMarker)) {
    const markerPattern = new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`, 'gi');
    cleanHtml = cleanHtml.replace(
      markerPattern,
      `${startMarker}\n  ${renderedBlock}\n  ${endMarker}`
    );
    // Strip any stray duplicate meta/title tags outside markers just in case
    const parts = cleanHtml.split(endMarker);
    if (parts.length === 2) {
      const stripStray = (segment) =>
        segment
          .replace(/<title>[\s\S]*?<\/title>/gi, '')
          .replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, '')
          .replace(/<meta[^>]+name=["']description["'][^>]*>/gi, '')
          .replace(/<meta[^>]+property=["'](?:og|product):[^"']+["'][^>]*>/gi, '')
          .replace(/<meta[^>]+name=["']twitter:[^"']+["'][^>]*>/gi, '');
      const [beforeMarker, afterMarker] = parts;
      const startIdx = beforeMarker.indexOf(startMarker);
      const prefix = stripStray(beforeMarker.slice(0, startIdx));
      const dynamicSegment = beforeMarker.slice(startIdx);
      const suffix = stripStray(afterMarker);
      return `${prefix}${dynamicSegment}${endMarker}${suffix}`;
    }
    return cleanHtml;
  }

  const stripped = cleanHtml
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, '')
    .replace(/<meta[^>]+name=["']description["'][^>]*>/gi, '')
    .replace(/<meta[^>]+property=["'](?:og|product):[^"']+["'][^>]*>/gi, '')
    .replace(/<meta[^>]+name=["']twitter:[^"']+["'][^>]*>/gi, '');

  return stripped.replace(/<\/head>/i, `  ${renderedBlock}\n</head>`);
};
