// src/utils/shareProduct.js
import {
  DEFAULT_SITE_URL,
  buildCanonicalProductUrl,
  buildProductMetadata,
  normalizeSiteOrigin,
} from './productMetadata';

const getBrowserSiteOrigin = ({ forceProductionOrigin = false } = {}) => {
  const configuredOrigin =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_BASE_URL) || DEFAULT_SITE_URL;

  if (forceProductionOrigin || typeof window === 'undefined') {
    return normalizeSiteOrigin(configuredOrigin);
  }

  const host = window.location.hostname || '';
  const isLocal = host === 'localhost' || host === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(host);
  return isLocal ? window.location.origin : normalizeSiteOrigin(window.location.origin);
};

export const getCanonicalShareUrl = (product, options = {}) => {
  const id = product?.id ?? product?._id ?? product?.productId ?? '';
  const isLuxury = Boolean(product?.isLuxury || product?.type === 'luxury' || options.isLuxury);
  const siteOrigin = getBrowserSiteOrigin(options);
  return buildCanonicalProductUrl(id, { isLuxury, siteOrigin });
};

/**
 * Generates a direct https://wa.me/ link with product title, price, and canonical HTTPS URL
 * so WhatsApp unfurls the product's Open Graph card preview.
 */
export const getWhatsAppShareUrl = (product, options = {}) => {
  if (!product) return '';
  const id = product.id ?? product._id ?? product.productId ?? '';
  const isLuxury = Boolean(product.isLuxury || product.type === 'luxury' || options.isLuxury);
  const siteOrigin = getBrowserSiteOrigin({ forceProductionOrigin: true });
  const meta = buildProductMetadata(product, {
    productId: id,
    variantId: options.variantId || '',
    isLuxury,
    siteOrigin,
  });
  const fallbackUrl = buildCanonicalProductUrl(id, { isLuxury, siteOrigin });
  const fallbackTitle = String(product.name ?? product.title ?? 'Everkart Product').trim();
  const text = `${meta?.ogTitle || fallbackTitle}\n${meta?.url || fallbackUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
};

/**
 * Universally shares a product link using the native Web Share API (mobile/desktop browsers that support it)
 * with graceful fallback to copying the canonical product URL to clipboard.
 * Works seamlessly across both Classic and Luxury storefront modes.
 */
export const shareProduct = async (product, options = {}) => {
  if (!product) return false;

  const id = product.id ?? product._id ?? product.productId ?? '';
  const isLuxury = Boolean(product.isLuxury || product.type === 'luxury' || options.isLuxury);
  const siteOrigin = getBrowserSiteOrigin();
  const meta = buildProductMetadata(product, {
    productId: id,
    variantId: options.variantId || '',
    isLuxury,
    siteOrigin,
  });

  const fullUrl = meta?.url || buildCanonicalProductUrl(id, { isLuxury, siteOrigin });
  const shareTitle = meta?.ogTitle || String(product.name ?? product.title ?? 'Everkart Product').trim();

  // 1. Try Native Web Share API if supported
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareTitle,
        url: fullUrl,
      });
      return { success: true, method: 'native', url: fullUrl };
    } catch (err) {
      // AbortError indicates user dismissed native share sheet - do not treat as error
      if (err.name === 'AbortError') {
        return { success: false, method: 'cancelled', url: fullUrl };
      }
      console.warn('[shareProduct] Web Share failed, falling back to clipboard:', err);
    }
  }

  // 2. Fallback: Copy product link to Clipboard
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(fullUrl);
      return { success: true, method: 'clipboard', url: fullUrl };
    } else if (typeof document !== 'undefined') {
      const el = document.createElement('textarea');
      el.value = fullUrl;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      return { success: true, method: 'clipboard', url: fullUrl };
    }
  } catch (err) {
    console.error('[shareProduct] Clipboard write failed:', err);
    return { success: false, method: 'failed', url: fullUrl };
  }

  return { success: false, method: 'unsupported', url: fullUrl };
};

export default shareProduct;
