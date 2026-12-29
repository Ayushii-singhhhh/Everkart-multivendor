// src/utils/productImage.js

/**
 * Validates whether a value is a valid non-empty image URL string (preferring https / http / base64 / blob / local paths).
 */
export const isValidImageUrl = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === '[object Object]') {
    return false;
  }
  return true;
};

/**
 * Extracts a valid string URL from an item (which can be a string or an object with url / secure_url / src / path).
 */
export const extractSingleImageUrl = (item) => {
  if (!item) return null;
  if (typeof item === 'string' && isValidImageUrl(item)) {
    return item.trim();
  }
  if (typeof item === 'object') {
    const candidate = item.url || item.secure_url || item.src || item.path;
    if (typeof candidate === 'string' && isValidImageUrl(candidate)) {
      return candidate.trim();
    }
  }
  return null;
};

/**
 * Resolves the primary product image following strict priority:
 * 1. product.images[0] (string or object with url / secure_url)
 * 2. product.image / product.thumbnail (string or object)
 * 3. first variant with images (variant.images[0] or variant.image)
 * 4. null (triggers placeholder)
 */
export const getProductImage = (product) => {
  if (!product || typeof product !== 'object') return null;

  // 1. product.images[0]
  if (Array.isArray(product.images) && product.images.length > 0) {
    for (let i = 0; i < product.images.length; i++) {
      const img = extractSingleImageUrl(product.images[i]);
      if (img) return img;
    }
  }

  // 2. product.image / product.thumbnail / product.img
  const directCandidate =
    extractSingleImageUrl(product.image) ||
    extractSingleImageUrl(product.thumbnail) ||
    extractSingleImageUrl(product.img);
  if (directCandidate) return directCandidate;

  // 3. First variant's images[0] or image
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    for (const v of product.variants) {
      if (v && typeof v === 'object') {
        if (Array.isArray(v.images) && v.images.length > 0) {
          for (let i = 0; i < v.images.length; i++) {
            const vImg = extractSingleImageUrl(v.images[i]);
            if (vImg) return vImg;
          }
        }
        const singleVarImg = extractSingleImageUrl(v.image) || extractSingleImageUrl(v.thumbnail);
        if (singleVarImg) return singleVarImg;
      }
    }
  }

  // Check defaultVariant specifically if present
  if (product.defaultVariant && typeof product.defaultVariant === 'object') {
    const dv = product.defaultVariant;
    if (Array.isArray(dv.images) && dv.images.length > 0) {
      for (let i = 0; i < dv.images.length; i++) {
        const dvImg = extractSingleImageUrl(dv.images[i]);
        if (dvImg) return dvImg;
      }
    }
    const singleDvImg = extractSingleImageUrl(dv.image) || extractSingleImageUrl(dv.thumbnail);
    if (singleDvImg) return singleDvImg;
  }

  return null;
};

/**
 * Collects all candidate image URLs from a product in priority order (useful for fallback chains).
 */
export const getAllProductCandidateImages = (product) => {
  if (!product || typeof product !== 'object') return [];
  const candidates = [];
  const seen = new Set();

  const add = (item) => {
    const url = extractSingleImageUrl(item);
    if (url && !seen.has(url)) {
      seen.add(url);
      candidates.push(url);
    }
  };

  // 1. product.images
  if (Array.isArray(product.images)) {
    product.images.forEach(add);
  }

  // 2. product.image, thumbnail, img
  add(product.image);
  add(product.thumbnail);
  add(product.img);

  // 3. defaultVariant images
  if (product.defaultVariant && typeof product.defaultVariant === 'object') {
    if (Array.isArray(product.defaultVariant.images)) {
      product.defaultVariant.images.forEach(add);
    }
    add(product.defaultVariant.image);
    add(product.defaultVariant.thumbnail);
  }

  // 4. variants images
  if (Array.isArray(product.variants)) {
    product.variants.forEach((v) => {
      if (v && typeof v === 'object') {
        if (Array.isArray(v.images)) {
          v.images.forEach(add);
        }
        add(v.image);
        add(v.thumbnail);
      }
    });
  }

  return candidates;
};

/**
 * Collects deduplicated valid URLs from a variant's own image fields only
 * (`variant.images`, defensive `variant.variantImages`, `variant.image`, `variant.thumbnail`).
 */
export const getOwnVariantImages = (variant) => {
  if (!variant || typeof variant !== 'object') return [];
  const result = [];
  const seen = new Set();

  const add = (item) => {
    if (!item) return;
    if (Array.isArray(item)) {
      item.forEach(add);
      return;
    }
    const url = extractSingleImageUrl(item);
    if (url && !seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  };

  add(variant.images);
  add(variant.variantImages);
  add(variant.image);
  add(variant.thumbnail);
  add(variant.img);

  return result;
};

/**
 * Collects deduplicated valid URLs from product-level main image fields only.
 */
export const getProductOnlyImages = (product) => {
  if (!product || typeof product !== 'object') return [];
  const result = [];
  const seen = new Set();

  const add = (item) => {
    if (!item) return;
    if (Array.isArray(item)) {
      item.forEach(add);
      return;
    }
    const url = extractSingleImageUrl(item);
    if (url && !seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  };

  add(product.images);
  add(product.image);
  add(product.thumbnail);
  add(product.img);

  return result;
};

/**
 * Resolves isolated gallery images for a selected variant:
 * 1. Returns ONLY `variant`'s own images when present.
 * 2. Falls back to `product`'s main images (`product.images` / `image` / `thumbnail`) when the variant has no own images.
 */
export const getVariantImages = (variant, product = null) => {
  const own = getOwnVariantImages(variant);
  if (own.length > 0) return own;
  return getProductOnlyImages(product);
};

/**
 * Returns a deduped, ordered list of product images taking into account selected variant:
 * 1. product.images
 * 2. selectedVariant's images (selectedVariant.images or selectedVariant.image)
 * 3. first image of all other variants (if unique)
 * Handles both string URLs and objects with url / secure_url.
 */
export const getProductImages = (product, selectedVariant = null) => {
  if (!product || typeof product !== 'object') return [];

  const result = [];
  const seen = new Set();

  const add = (item) => {
    if (!item) return;
    if (Array.isArray(item)) {
      item.forEach(add);
      return;
    }
    const url = extractSingleImageUrl(item);
    if (url && !seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  };

  // 1. product.images
  if (Array.isArray(product.images)) {
    product.images.forEach(add);
  }
  add(product.image);
  add(product.thumbnail);
  add(product.img);

  // 2. selectedVariant images
  if (selectedVariant && typeof selectedVariant === 'object') {
    if (Array.isArray(selectedVariant.images)) {
      selectedVariant.images.forEach(add);
    }
    add(selectedVariant.image);
    add(selectedVariant.thumbnail);
  }

  // 3. other variants images
  if (Array.isArray(product.variants)) {
    product.variants.forEach((v) => {
      if (v && typeof v === 'object' && v !== selectedVariant) {
        if (Array.isArray(v.images) && v.images.length > 0) {
          add(v.images[0]);
        } else {
          add(v.image || v.thumbnail);
        }
      }
    });
  }

  // 4. defaultVariant if not already captured
  if (product.defaultVariant && typeof product.defaultVariant === 'object' && product.defaultVariant !== selectedVariant) {
    if (Array.isArray(product.defaultVariant.images) && product.defaultVariant.images.length > 0) {
      add(product.defaultVariant.images[0]);
    } else {
      add(product.defaultVariant.image || product.defaultVariant.thumbnail);
    }
  }

  return result;
};

export default getProductImage;

