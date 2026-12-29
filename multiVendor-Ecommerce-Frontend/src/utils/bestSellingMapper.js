// src/utils/bestSellingMapper.js
export const MIN_BEST_SELLER_COUNT = 5;

export const getProductSoldCount = (p) => {
  if (!p || typeof p !== 'object') return 0;
  const raw = p.soldCount ?? p.salesCount ?? p.totalSales ?? p.sales ?? p.unitsSold ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
};

export const isProductForStore = (p, storeType) => {
  if (!p || typeof p !== 'object') return false;
  if (p.status && String(p.status).toLowerCase() !== 'approved') return false;
  if (p.isActive === false) return false;
  const pid = String(p._id || p.id || '');
  if (!pid || pid.startsWith('luxe-') || pid.startsWith('col-')) return false;

  const rawStore = String(p.storeType || p.store || '').trim().toLowerCase();
  const isLux = Boolean(p.isLuxury === true || rawStore === 'luxury');
  if (storeType === 'classic') return !isLux;
  if (storeType === 'luxury') return isLux;
  return true;
};

export const sortNewestLiveProducts = (items = []) => {
  if (!Array.isArray(items)) return [];
  return [...items].sort((a, b) => {
    const tA = new Date(a?.createdAt || a?.updatedAt || 0).getTime() || 0;
    const tB = new Date(b?.createdAt || b?.updatedAt || 0).getTime() || 0;
    return tB - tA;
  });
};

const isStoreTypeMismatch = (p, requestedType) => {
  if (!p || typeof p !== 'object' || !requestedType) return false;
  if (typeof p.isLuxury === 'boolean') {
    if (requestedType === 'classic' && p.isLuxury) return true;
    if (requestedType === 'luxury' && !p.isLuxury) return true;
  }
  const rawStoreType = p.storeType || p.store || p.productType || p.type || null;
  if (rawStoreType && typeof rawStoreType === 'string') {
    const normalized = rawStoreType.trim().toLowerCase();
    if (requestedType === 'classic' && normalized === 'luxury') return true;
    if (requestedType === 'luxury' && (normalized === 'classic' || normalized === 'standard')) return true;
  }
  return false;
};

/**
 * Maps raw backend product data from GET /products/best-selling (or featured/new-arrivals fallback)
 * into standard card props without inventing fake rating/review defaults.
 */
export const mapBestSellingProduct = (p, requestedType = null, options = {}) => {
  if (!p || typeof p !== 'object') return null;

  const { isBestSeller = true } = options;

  // Safety filter for store separation
  if (requestedType && (requestedType === 'classic' || requestedType === 'luxury')) {
    if (isStoreTypeMismatch(p, requestedType)) {
      console.warn(`[bestSellingMapper] Dropping mismatched product "${p.name || p.title || p._id}" from requested ${requestedType} feed.`);
      return null;
    }
  }

  const id = String(p._id || p.id || '');
  const defaultVar = p.defaultVariant || (Array.isArray(p.variants) ? p.variants[0] : null) || {};

  // Extract Price & MRP
  const rawPrice = p.price ?? defaultVar.sellingPrice ?? defaultVar.price ?? 0;
  const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
  const originalPrice = p.originalPrice ?? p.mrp ?? defaultVar.mrp ?? null;
  const numOriginalPrice = originalPrice ? Number(String(originalPrice).replace(/[^0-9.-]+/g, '')) : null;

  // Extract Image
  const resolveImg = (item) => {
    if (!item) return null;
    if (typeof item === 'string') return item;
    if (typeof item === 'object' && (item.url || item.secure_url)) return item.url || item.secure_url;
    return null;
  };

  const image =
    resolveImg(p.thumbnail) ||
    resolveImg(p.image) ||
    resolveImg(p.img) ||
    resolveImg(p.images?.[0]) ||
    resolveImg(defaultVar.images?.[0]) ||
    resolveImg(defaultVar.image) ||
    '';

  const categoryName = typeof p.category === 'object' ? p.category?.name : (p.category || p.categoryName || '');
  const subCategoryName = typeof p.subCategory === 'object' ? p.subCategory?.name : (p.subCategory || '');
  const brand = p.brand || p.vendorName || (typeof p.vendor === 'object' ? p.vendor?.storeName || p.vendor?.name : '') || 'Vendora Curated';

  // Read real sales, avgRating, and ratingCount without inventing fake 5.0 / 12 defaults
  const rawSales = p.soldCount ?? p.salesCount ?? p.totalSales ?? p.sales ?? p.unitsSold ?? null;
  const rawRating = p.avgRating ?? p.rating ?? p.averageRating ?? null;
  const rawRatingCount = p.ratingCount ?? p.totalReviews ?? p.reviewCount ?? p.reviews ?? null;

  const sales = rawSales !== null && rawSales !== undefined ? Number(rawSales) : null;
  const numericRating = rawRating !== null && rawRating !== undefined ? Number(rawRating) : null;
  const ratingCount = rawRatingCount !== null && rawRatingCount !== undefined ? Number(rawRatingCount) : 0;

  return {
    ...p,
    id,
    _id: id,
    title: p.title || p.name || 'Untitled Product',
    name: p.name || p.title || 'Untitled Product',
    price,
    originalPrice: numOriginalPrice && numOriginalPrice > price ? numOriginalPrice : null,
    image,
    img: image,
    brand,
    categoryName,
    subCategoryName,
    avgRating: numericRating ?? 0,
    rating: numericRating,
    ratingCount,
    reviews: ratingCount,
    sales,
    soldCount: sales ?? 0,
    badgeType: isBestSeller ? (p.badgeType || 'BEST SELLER') : null,
    isBestseller: Boolean(isBestSeller),
    isFeatured: Boolean(p.isFeatured),
    stock: p.stock ?? defaultVar.stock ?? 10,
    isLiveFromApi: true,
  };
};

/**
 * Normalizes API response array from different potential envelope structures.
 */
export const extractBestSellingList = (res, requestedType = null) => {
  if (!res) return [];
  const body = res.data !== undefined ? res.data : res;
  let items = [];
  if (Array.isArray(body)) items = body;
  else if (Array.isArray(body?.items)) items = body.items;
  else if (Array.isArray(body?.data)) items = body.data;
  else if (Array.isArray(body?.products)) items = body.products;
  else if (body?.data && typeof body.data === 'object') {
    if (Array.isArray(body.data.items)) items = body.data.items;
    else if (Array.isArray(body.data.products)) items = body.data.products;
  }

  if (requestedType) {
    return items.filter((p) => {
      if (isStoreTypeMismatch(p, requestedType)) {
        console.warn(`[bestSellingMapper] Dropping product ${p._id || p.id} due to store type mismatch for requested ${requestedType}`);
        return false;
      }
      return true;
    });
  }

  return items;
};

/**
 * Fetches all pages of GET /api/products/best-selling for a given store type ('classic' | 'luxury')
 * using a high page limit (100) and preserving backend order.
 */
export const fetchAllBestSellersByType = async (type, fetcher) => {
  const allItems = [];
  const seenIds = new Set();
  let page = 1;
  let totalPages = 1;

  do {
    const res = await fetcher(type, { page, limit: 100 });
    const items = extractBestSellingList(res, type);
    items.forEach((item) => {
      const itemId = String(item?._id || item?.id || '');
      if (itemId) {
        if (seenIds.has(itemId)) return;
        seenIds.add(itemId);
      }
      allItems.push(item);
    });

    const body = res?.data !== undefined ? res.data : res;
    const pagination = body?.pagination || body?.data?.pagination;
    const parsedPages = Number(pagination?.pages || 1);
    totalPages = Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 1;
    page += 1;
  } while (page <= totalPages && page <= 10);

  return allItems;
};

