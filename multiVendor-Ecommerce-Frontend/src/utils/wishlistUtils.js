const INVALID_ID_LITERALS = new Set([
  '',
  'null',
  'undefined',
  'nan',
  'false',
  'true',
  '[object object]',
]);

/**
 * Normalizes an ID value into a trimmed, non-empty, valid string ID.
 * Rejects null/undefined/booleans/empty strings and literal stringified garbage
 * such as "undefined", "null", "NaN", or "[object Object]".
 */
export function normalizeValidId(value) {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return null;
  }
  if (typeof value === 'object') {
    return null;
  }
  const str = String(value).trim();
  if (!str || INVALID_ID_LITERALS.has(str.toLowerCase())) {
    return null;
  }
  return str;
}

/**
 * Extracts one canonical product ID for wishlist matching, deduplication,
 * and API payloads.
 *
 * Precedence:
 * 1. Primitive ID string/number
 * 2. Populated `productId` (`_id` / `id` / string)
 * 3. Populated `product` (`_id` / `id` / string)
 * 4. Direct product `_id` or `id` (checked BEFORE `variantId` so storefront
 *    normalized product objects with a default `variantId` still key by product ID)
 * 5. `variantId` (`_id` / `id` / string) only when no product ID field exists
 */
export function getWishlistProductId(item) {
  if (item === null || item === undefined) return null;
  if (typeof item === 'string' || typeof item === 'number') {
    return normalizeValidId(item);
  }
  if (typeof item !== 'object') return null;

  const candidates = [
    typeof item.productId === 'object' ? item.productId?._id : null,
    typeof item.productId === 'object' ? item.productId?.id : null,
    typeof item.productId !== 'object' ? item.productId : null,
    typeof item.product === 'object' ? item.product?._id : null,
    typeof item.product === 'object' ? item.product?.id : null,
    typeof item.product !== 'object' ? item.product : null,
    item._id,
    item.id,
    typeof item.variantId === 'object' ? item.variantId?._id : null,
    typeof item.variantId === 'object' ? item.variantId?.id : null,
    typeof item.variantId !== 'object' ? item.variantId : null,
  ];

  for (const candidate of candidates) {
    const valid = normalizeValidId(candidate);
    if (valid) return valid;
  }
  return null;
}

/**
 * Extracts the wishlist entry's own record ID (useful when a server-side
 * wishlist row has both `_id` for the wishlist document and nested `productId`).
 */
export function getWishlistRecordId(item) {
  if (!item || typeof item !== 'object') return null;
  return normalizeValidId(item._id) || normalizeValidId(item.id) || normalizeValidId(item.wishlistId);
}

/**
 * Strict string comparison of product ID against the Redux wishlist array.
 * Returns false if either side lacks a valid ID (never matches undefined === undefined).
 */
export function isProductInWishlistList(wishlist, productOrId) {
  if (!Array.isArray(wishlist) || wishlist.length === 0) return false;
  const targetId = getWishlistProductId(productOrId);
  if (!targetId) return false;

  return wishlist.some((entry) => getWishlistProductId(entry) === targetId);
}

/**
 * Filters out legacy/corrupted wishlist entries lacking any valid product ID
 * while preserving all valid entries and deduplicating by product ID.
 */
export function sanitizeWishlistEntries(entries) {
  if (!Array.isArray(entries)) return [];
  const seen = new Set();
  const result = [];
  for (const entry of entries) {
    const prodId = getWishlistProductId(entry);
    if (!prodId || seen.has(prodId)) continue;
    seen.add(prodId);
    result.push(entry);
  }
  return result;
}

/**
 * Filters a list of removed IDs cleanly, keeping only valid normalized string IDs.
 */
export function sanitizeRemovedIds(entries) {
  if (!Array.isArray(entries)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of entries) {
    const valid = normalizeValidId(raw);
    if (!valid || seen.has(valid)) continue;
    seen.add(valid);
    result.push(valid);
  }
  return result;
}
