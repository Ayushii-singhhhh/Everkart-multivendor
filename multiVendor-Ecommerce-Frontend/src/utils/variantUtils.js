// src/utils/variantUtils.js
import { getVariantImages } from './productImage';
import { normalizeValidId } from './wishlistUtils';

const parseNumericPrice = (val) => {
  if (typeof val === 'number' && !Number.isNaN(val) && val > 0) return val;
  if (typeof val === 'string') {
    const cleaned = Number(val.replace(/[^0-9.-]+/g, ''));
    if (!Number.isNaN(cleaned) && cleaned > 0) return cleaned;
  }
  return null;
};

export const resolveImageUrl = (val) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return val.url || val.secure_url || val.src || '';
  }
  return '';
};

export const getProductId = (product) =>
  normalizeValidId(product?.productId) ||
  normalizeValidId(product?._id) ||
  normalizeValidId(product?.id) ||
  '';

export const getVariantId = (variant) =>
  normalizeValidId(variant?._id) ||
  normalizeValidId(variant?.id) ||
  '';

export const isVariantOutOfStock = (variant) => {
  if (!variant || typeof variant !== 'object') return false;
  if (variant.stock !== undefined && variant.stock !== null && variant.stock !== '') {
    return Number(variant.stock) <= 0;
  }
  if (variant.inStock === false || variant.isOutOfStock === true) {
    return true;
  }
  return false;
};

/**
 * Resolve final selling price directly from variant response fields without recalculating.
 */
export const getVariantPrice = (variant, fallbackProduct = null) => {
  const fromVariant =
    parseNumericPrice(variant?.finalPrice) ??
    parseNumericPrice(variant?.sellingPrice) ??
    parseNumericPrice(variant?.price) ??
    parseNumericPrice(variant?.offerPrice) ??
    parseNumericPrice(variant?.mrp);

  if (fromVariant !== null) return fromVariant;

  const fromProduct =
    parseNumericPrice(fallbackProduct?.defaultVariant?.finalPrice) ??
    parseNumericPrice(fallbackProduct?.defaultVariant?.sellingPrice) ??
    parseNumericPrice(fallbackProduct?.sellingPrice) ??
    parseNumericPrice(fallbackProduct?.numericPrice) ??
    parseNumericPrice(fallbackProduct?.price) ??
    parseNumericPrice(fallbackProduct?.mrp);

  return fromProduct ?? 0;
};

export const getVariantMrp = (variant, fallbackProduct = null) => {
  const fromVariant =
    parseNumericPrice(variant?.mrp) ??
    parseNumericPrice(variant?.originalPrice);

  if (fromVariant !== null) return fromVariant;

  const fromProduct =
    parseNumericPrice(fallbackProduct?.defaultVariant?.mrp) ??
    parseNumericPrice(fallbackProduct?.mrp) ??
    parseNumericPrice(fallbackProduct?.originalPrice);

  return fromProduct ?? getVariantPrice(variant, fallbackProduct);
};

export const getVariantImage = (variant, fallbackProduct = null) => {
  const resolved = getVariantImages(variant, fallbackProduct);
  if (resolved.length > 0) return resolved[0];
  return 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';
};

export const extractVariantsFromResponse = (res) => {
  const candidates = [
    res,
    res?.variants,
    res?.data,
    res?.data?.variants,
    res?.items,
    res?.data?.items,
    res?.product?.variants,
    res?.data?.product?.variants,
    res?.data?.data?.variants,
    res?.data?.data,
  ];

  let list = [];
  for (const cand of candidates) {
    if (Array.isArray(cand)) {
      list = cand;
      break;
    }
  }

  const seen = new Set();
  return list.filter((v) => {
    if (!v || typeof v !== 'object' || v.isActive === false) return false;
    const vid = getVariantId(v) || v.sku || JSON.stringify(v.attributes || {});
    if (!vid || seen.has(vid)) return false;
    seen.add(vid);
    return true;
  });
};

const formatAttrLabel = (key) => {
  const map = {
    size: 'Size',
    color: 'Color',
    colour: 'Color',
    ml: 'Volume',
    volume: 'Volume',
    weight: 'Weight',
    capacity: 'Capacity',
    option: 'Option',
  };
  const lower = String(key || '').toLowerCase();
  if (map[lower]) return map[lower];
  return String(key)
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
};

/**
 * Extract normalized key-value attributes from a single variant object.
 */
export const getNormalizedVariantAttrs = (variant, index = 0) => {
  const attrs = {};
  if (variant?.attributes && typeof variant.attributes === 'object') {
    Object.entries(variant.attributes).forEach(([rawKey, rawVal]) => {
      if (rawVal === undefined || rawVal === null) return;
      const strVal = String(rawVal).trim();
      if (!strVal) return;
      const normKey = rawKey.toLowerCase() === 'colour' ? 'color' : rawKey.toLowerCase();
      attrs[normKey] = strVal;
    });
  }

  const fallbackColor = variant?.color || variant?.colour;
  if (!attrs.color && fallbackColor) attrs.color = String(fallbackColor).trim();

  const fallbackSize =
    variant?.size ||
    (variant?.value !== undefined && variant?.value !== null && variant?.value !== ''
      ? `${variant.value}${variant.weightUnit || ''}`.trim()
      : '');
  if (!attrs.size && fallbackSize) attrs.size = String(fallbackSize).trim();

  if (!attrs.ml && variant?.ml) attrs.ml = String(variant.ml).trim();

  if (Object.keys(attrs).length === 0) {
    const label =
      variant?.name ||
      variant?.title ||
      variant?.sku ||
      `Variant ${index + 1}`;
    attrs.option = String(label).trim();
  }

  return attrs;
};

/**
 * Group variant attributes into selectable option lists with stock metadata.
 */
export const buildAttributeGroups = (variants = []) => {
  if (!Array.isArray(variants) || variants.length === 0) {
    return { groups: [], variantAttrsList: [] };
  }

  const variantAttrsList = variants.map((v, idx) => ({
    variant: v,
    variantId: getVariantId(v),
    outOfStock: isVariantOutOfStock(v),
    attrs: getNormalizedVariantAttrs(v, idx),
  }));

  // If every variant ended up with the same attributes (e.g. duplicate attributes without key difference),
  // add an explicit Option label per variant so all variants remain individually selectable.
  const signatures = variantAttrsList.map((entry) => JSON.stringify(entry.attrs));
  if (new Set(signatures).size < variants.length && variants.length > 1) {
    variantAttrsList.forEach((entry, idx) => {
      const v = entry.variant;
      const baseLabel = Object.values(entry.attrs).join(' / ');
      const suffix = v.name || v.sku || `#${idx + 1}`;
      entry.attrs = {
        ...entry.attrs,
        option: baseLabel && suffix && !baseLabel.includes(suffix) ? `${baseLabel} (${suffix})` : suffix,
      };
    });
  }

  const keyOrder = [];
  const optionsByKey = {};

  variantAttrsList.forEach(({ attrs }) => {
    Object.entries(attrs).forEach(([key, val]) => {
      if (!optionsByKey[key]) {
        optionsByKey[key] = [];
        keyOrder.push(key);
      }
      if (!optionsByKey[key].includes(val)) {
        optionsByKey[key].push(val);
      }
    });
  });

  // Order common attributes intuitively: color -> size -> ml/volume -> rest
  const priority = { color: 1, size: 2, ml: 3, volume: 4, weight: 5, capacity: 6, option: 99 };
  keyOrder.sort((a, b) => (priority[a] || 50) - (priority[b] || 50));

  const groups = keyOrder.map((key) => ({
    key,
    label: formatAttrLabel(key),
    options: optionsByKey[key].map((value) => {
      const matchingEntries = variantAttrsList.filter((e) => e.attrs[key] === value);
      return {
        value,
        hasAnyInStock: matchingEntries.some((e) => !e.outOfStock),
        variantIds: matchingEntries.map((e) => e.variantId).filter(Boolean),
      };
    }),
  }));

  return { groups, variantAttrsList };
};

export const findBestMatchingEntry = (variantAttrsList, selectedAttrs, changedKey = null) => {
  if (!Array.isArray(variantAttrsList) || variantAttrsList.length === 0) return null;

  const keys = Object.keys(selectedAttrs || {}).filter((k) => selectedAttrs[k]);
  if (keys.length === 0) return null;

  // 1. Exact match on all selected attributes
  const exactMatches = variantAttrsList.filter((entry) =>
    keys.every((k) => !entry.attrs[k] || entry.attrs[k] === selectedAttrs[k]) &&
    keys.some((k) => entry.attrs[k] === selectedAttrs[k])
  );
  if (exactMatches.length > 0) {
    return exactMatches.find((e) => !e.outOfStock) || exactMatches[0];
  }

  // 2. If user clicked an attribute whose sibling choice doesn't exist for that option,
  // auto-switch to the best available variant matching changedKey
  if (changedKey && selectedAttrs[changedKey]) {
    const byChanged = variantAttrsList.filter(
      (entry) => entry.attrs[changedKey] === selectedAttrs[changedKey]
    );
    if (byChanged.length > 0) {
      return byChanged.find((e) => !e.outOfStock) || byChanged[0];
    }
  }

  return null;
};
