// src/utils/couponUtils.js
import { toBlob } from 'html-to-image';
import { STOREFRONT_URL } from './constants';

/**
 * Formats coupon offer description consistently per COUPON_API_FRONTEND_GUIDE.md:
 * - percentage -> "{value}% off" (+ " up to ₹{maxDiscount}" if maxDiscount > 0)
 * - flat       -> "₹{value} off"
 * - if minOrderAmount > 0 -> " on orders above ₹{minOrderAmount}"
 */
export function formatCouponOfferText(coupon) {
  if (!coupon || typeof coupon !== 'object') return '';
  const type = String(coupon.type || '').toLowerCase();
  const value = Number(coupon.value || 0);
  const maxDiscount = Number(coupon.maxDiscount || 0);
  const minOrderAmount = Number(coupon.minOrderAmount || 0);

  let text = '';
  if (type === 'percentage') {
    text = `${value}% off`;
    if (maxDiscount > 0) {
      text += ` up to ₹${maxDiscount.toLocaleString('en-IN')}`;
    }
  } else {
    text = `₹${value.toLocaleString('en-IN')} off`;
  }

  if (minOrderAmount > 0) {
    text += ` on orders above ₹${minOrderAmount.toLocaleString('en-IN')}`;
  }

  return text;
}

/**
 * Normalizes a coupon code before sending to the API (trimmed, uppercase for display;
 * backend treats codes case-insensitively).
 */
export function normalizeCouponCode(code) {
  return String(code ?? '').trim();
}

/**
 * Maps 422 `{ errors: [{ field, message }] }` into a `{ [field]: message }` lookup map.
 */
export function mapCouponValidationErrors(err) {
  const fieldMap = {};
  const list = err?.errors || err?.data?.errors;
  if (Array.isArray(list)) {
    list.forEach((item) => {
      if (item && typeof item === 'object' && item.field) {
        fieldMap[item.field] = item.message || `${item.field} is invalid`;
      }
    });
  }
  return fieldMap;
}

/**
 * Extracts readable error message directly from backend error payload/Error object.
 */
export function getCouponErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  return err.rawMessage || err.data?.message || err.message || fallback;
}

/**
 * Parses comma / newline / semicolon / whitespace separated email or phone tokens, deduplicated.
 */
export function parseShareRecipients(rawText = '') {
  return Array.from(
    new Set(
      String(rawText || '')
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

/**
 * Computes item refundable amount after proportional coupon discount:
 * refund = max(0, item.total - item.couponDiscount)
 */
export function getItemRefundAmount(item) {
  if (!item || typeof item !== 'object') return 0;
  const total = Number(item.total ?? item.priceTotal ?? Number(item.price || 0) * Number(item.quantity || 1)) || 0;
  const couponDiscount = Number(item.couponDiscount || 0);
  return Math.max(0, Number((total - couponDiscount).toFixed(2)));
}

/**
 * Formats ISO date cleanly for Indian locale display.
 */
export function formatCouponDate(iso, includeTime = false) {
  if (!iso) return 'No expiry';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  if (includeTime) {
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns user coupon status display metadata.
 */
export function getUserCouponStatusMeta(status) {
  const s = String(status || '').toLowerCase();
  switch (s) {
    case 'available':
      return {
        label: 'Available',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        isAvailable: true,
      };
    case 'used':
      return {
        label: 'Used',
        badgeClass: 'bg-stone-100 text-stone-600 border-stone-200',
        isAvailable: false,
      };
    case 'expired':
      return {
        label: 'Expired',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        isAvailable: false,
      };
    case 'fully_used':
      return {
        label: 'Fully used',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        isAvailable: false,
      };
    case 'inactive':
      return {
        label: 'Inactive',
        badgeClass: 'bg-stone-100 text-stone-500 border-stone-200',
        isAvailable: false,
      };
    default:
      return {
        label: s || 'Unknown',
        badgeClass: 'bg-stone-100 text-stone-600 border-stone-200',
        isAvailable: false,
      };
  }
}

/**
 * Checks whether an owner coupon can currently be shared (`isActive`, not expired, not fully used).
 */
export function getCouponShareAvailability(coupon) {
  if (!coupon || typeof coupon !== 'object') {
    return { canShare: false, reason: 'Coupon unavailable' };
  }
  if (!coupon.isActive) {
    return { canShare: false, reason: 'This coupon is currently inactive.' };
  }
  if (coupon.expiresAt) {
    const expTime = new Date(coupon.expiresAt).getTime();
    if (!Number.isNaN(expTime) && expTime < Date.now()) {
      return { canShare: false, reason: 'This coupon has expired.' };
    }
  }
  const usageLimit = Number(coupon.usageLimit || 0);
  const usedCount = Number(coupon.usedCount || 0);
  const remaining =
    coupon.remaining !== undefined && coupon.remaining !== null
      ? Number(coupon.remaining)
      : Math.max(0, usageLimit - usedCount);

  if (usageLimit > 0 && (usedCount >= usageLimit || remaining <= 0)) {
    return { canShare: false, reason: 'This coupon has reached its usage limit.' };
  }

  return { canShare: true, reason: '' };
}

/**
 * Builds Web Share / app-share payload `{ title, text, url }` for a coupon.
 */
export function buildCouponShareData(coupon) {
  const code = normalizeCouponCode(coupon?.code).toUpperCase();
  const offerText = formatCouponOfferText(coupon);
  const title = `Use my coupon ${code}`;

  let expiryPart = '';
  if (coupon?.expiresAt) {
    const formattedExpiry = formatCouponDate(coupon.expiresAt);
    if (formattedExpiry && formattedExpiry !== '—' && formattedExpiry !== 'No expiry') {
      expiryPart = ` Valid till ${formattedExpiry}.`;
    }
  }

  const text = offerText
    ? `Use my code ${code} and get ${offerText}.${expiryPart} Shop now!`
    : `Use my code ${code}.${expiryPart} Shop now!`;

  const fallbackOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = (STOREFRONT_URL || fallbackOrigin).replace(/\/+$/, '');

  return { title, text, url };
}

/**
 * Copies text using navigator.clipboard with a legacy textarea fallback.
 */
export async function copyTextToClipboard(text) {
  const value = String(text ?? '');
  if (!value) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall back to execCommand below
    }
  }

  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

/**
 * Returns the storefront hostname/domain (e.g. "clientvendor.starchainlabs.in")
 * derived from env/config (`STOREFRONT_URL`) with runtime origin fallback.
 */
export function getStorefrontDomain() {
  const raw =
    STOREFRONT_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  if (!raw) return '';
  try {
    return new URL(raw).host;
  } catch {
    return String(raw).replace(/^https?:\/\//i, '').split('/')[0];
  }
}

/**
 * Captures a CouponTicket DOM node into a crisp PNG File (`coupon-{CODE}.png`),
 * cloning off-screen with `.coupon-ticket-capturing` so the on-screen card never flickers,
 * hiding elements marked `data-share-hide`, revealing the capture-only footer,
 * waiting for fonts, expanding truncated coupon codes, and framing with solid `#1a1a1a`.
 */
export async function captureCouponImage(node, options = {}) {
  if (!node) {
    throw new Error('Coupon ticket element is not ready to capture.');
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly if fonts.ready rejects
    }
  }

  const code = normalizeCouponCode(options.code || node.dataset?.couponCode || 'CODE').toUpperCase();
  const safeCode = code.replace(/[^A-Za-z0-9_-]/g, '') || 'COUPON';
  const backgroundColor = options.backgroundColor || '#1a1a1a';

  const rect = node.getBoundingClientRect();
  const baseWidth = Math.max(280, Math.ceil(rect.width || node.offsetWidth || 360));
  const captureWidth = baseWidth + 32; // Preserve card width + 16px capture padding each side

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';

  const clone = node.cloneNode(true);
  clone.classList.add('coupon-ticket-capturing');
  clone.style.width = `${captureWidth}px`;
  clone.style.maxWidth = 'none';
  clone.style.boxSizing = 'border-box';
  host.appendChild(clone);

  const mountParent = node.parentElement || document.body;
  mountParent.appendChild(host);

  try {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      await new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
    }

    const blob = await toBlob(clone, {
      pixelRatio: 2,
      backgroundColor,
      cacheBust: true,
      filter: (domNode) => {
        if (domNode && typeof domNode.hasAttribute === 'function' && domNode.hasAttribute('data-share-hide')) {
          return false;
        }
        return true;
      },
    });

    if (!blob) {
      throw new Error('Unable to generate coupon image.');
    }

    return new File([blob], `coupon-${safeCode}.png`, { type: 'image/png' });
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
