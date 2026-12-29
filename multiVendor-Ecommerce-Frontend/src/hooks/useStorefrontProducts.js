// src/hooks/useStorefrontProducts.js
import { useState, useEffect, useRef } from 'react';
import { useAppSelector } from './reduxHooks';
import axiosClient from '../redux/api/axiosClient';
import { API_ENDPOINTS } from '../redux/api/apiEndpoints';
import { ALL_PRODUCTS } from '../data/allProductsData';

export const isLuxuryStoreProduct = (p) =>
  Boolean(
    p &&
      (p.isLuxury === true ||
        String(p.storeType || '').toLowerCase() === 'luxury' ||
        String(p.luxuryStatus || '').toLowerCase() === 'approved')
  );

/**
 * Normalizes any product object into a standard shape.
 * Detects whether the product was created by Admin or Vendor.
 */
export const normalizeProductRecord = (p, forcedSource = null) => {
  if (!p) return null;
  const id = String(p._id || p.id || '');
  const defaultVar = p.defaultVariant || (Array.isArray(p.variants) ? p.variants[0] : null) || {};
  const rawPrice = p.price ?? defaultVar.sellingPrice ?? defaultVar.price ?? 0;
  const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
  const originalPrice = p.originalPrice ?? p.mrp ?? defaultVar.mrp ?? null;

  const resolveImg = (item) => {
    if (!item) return null;
    if (typeof item === 'string') return item;
    if (typeof item === 'object' && item.url) return item.url;
    return null;
  };

  const image =
    resolveImg(p.thumbnail) ||
    resolveImg(p.image) ||
    resolveImg(p.img) ||
    resolveImg(p.images?.[0]) ||
    resolveImg(defaultVar.images?.[0]) ||
    resolveImg(defaultVar.image) ||
    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';

  const categoryName = typeof p.category === 'object' ? p.category?.name : (p.category || p.categoryName || '');
  const subCategoryName = typeof p.subCategory === 'object' ? p.subCategory?.name : (p.subCategory || '');
  const categoryId = typeof p.category === 'object' ? p.category?._id : (p.categoryId || '');
  const subCategoryId = typeof p.subCategory === 'object' ? p.subCategory?._id : (p.subCategoryId || '');
  const variantId = defaultVar._id || defaultVar.id || p.variantId || id;

  // Exact created-by identification
  const isExplicitVendor = Boolean(
    p.owner === 'vendor' ||
    p.createdBy === 'vendor' ||
    p.created_by === 'vendor' ||
    p.isVendorProduct ||
    (p.vendor && (typeof p.vendor === 'object' || typeof p.vendor === 'string')) ||
    p.vendorId ||
    p.brand === 'VendorBrand'
  );

  let creatorType = 'admin';
  if (forcedSource === 'admin') creatorType = 'admin';
  else if (forcedSource === 'vendor' || isExplicitVendor) creatorType = 'vendor';
  else if (p.owner === 'admin' || p.createdBy === 'admin' || p.created_by === 'admin' || p.source === 'admin' || p.isStoreProduct) {
    creatorType = 'admin';
  }

  const isAdmin = creatorType === 'admin';
  const isVendor = creatorType === 'vendor';

  return {
    ...p,
    id,
    _id: id,
    name: p.name || p.title || 'Luxury Product',
    brand: p.brand || p.designer || categoryName || 'Exclusive Atelier',
    price,
    numericPrice: price,
    originalPrice,
    mrp: originalPrice,
    image,
    images: p.images?.length ? p.images : defaultVar.images?.length ? defaultVar.images : [image],
    category: categoryName,
    subCategory: subCategoryName,
    categoryId: String(categoryId || ''),
    subCategoryId: String(subCategoryId || ''),
    variantId,
    type: p.type || p.gender || p.specifications?.Type || 'men',
    gender: p.gender || p.type || p.specifications?.Gender || 'men',
    // Internal ownership tracking only (never shown in customer UI)
    createdBy: creatorType,
    owner: creatorType,
    isAdminProduct: isAdmin,
    isVendorProduct: isVendor,
    // Unique composite key to prevent React collisions even if admin & vendor IDs match
    compositeKey: `${id}-${creatorType}`,
    // Size Variants from attributes/variant models (clean sizes only, no bullet points/features)
    sizes: Array.from(new Set([
      ...(Array.isArray(p.sizes) ? p.sizes : []),
      ...(Array.isArray(p.availableSizes) ? p.availableSizes : []),
      ...(Array.isArray(p.variants) ? p.variants.map((v) => v.attributes?.size || v.size || (v.value ? `${v.value}${v.weightUnit || ''}` : '')) : []),
      defaultVar.attributes?.size || defaultVar.size || (defaultVar.value ? `${defaultVar.value}${defaultVar.weightUnit || ''}` : null),
    ].map((s) => (typeof s === 'string' ? s.trim() : (s?.size || s?.value ? `${s?.value || ''}${s?.weightUnit || ''}` : null)))
     .filter((s) => s && s.length <= 10 && !['standard', 'default'].includes(s.toLowerCase())))),
    availableSizes: Array.from(new Set([
      ...(Array.isArray(p.sizes) ? p.sizes : []),
      ...(Array.isArray(p.availableSizes) ? p.availableSizes : []),
      ...(Array.isArray(p.variants) ? p.variants.map((v) => v.attributes?.size || v.size || (v.value ? `${v.value}${v.weightUnit || ''}` : '')) : []),
      defaultVar.attributes?.size || defaultVar.size || (defaultVar.value ? `${defaultVar.value}${defaultVar.weightUnit || ''}` : null),
    ].map((s) => (typeof s === 'string' ? s.trim() : (s?.size || s?.value ? `${s?.value || ''}${s?.weightUnit || ''}` : null)))
     .filter((s) => s && s.length <= 10 && !['standard', 'default'].includes(s.toLowerCase())))),
    isFeatured: Boolean(p.isFeatured || p.featured === true || p.category === 'Featured' || p.categoryId === 'featured'),
    isLuxury: isLuxuryStoreProduct(p),
    isBestseller: Boolean(p.isBestseller || p.badgeType === 'BEST SELLER'),
    badgeType: p.badgeType || (p.isFeatured ? 'EXCLUSIVE' : null),
  };
};

const extractItems = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.items)) return res.items;
  if (Array.isArray(res.products)) return res.products;
  if (res.data && typeof res.data === 'object') {
    if (Array.isArray(res.data.items)) return res.data.items;
    if (Array.isArray(res.data.products)) return res.data.products;
    if (Array.isArray(res.data.data)) return res.data.data;
    for (const key of Object.keys(res.data)) {
      if (Array.isArray(res.data[key])) return res.data[key];
    }
  }
  return [];
};

// ============================================================================
// SINGLE-API SHARED CACHE & IN-FLIGHT PROMISE DEDUPLICATOR
// Prevents duplicate concurrent calls across multiple storefront sections
// ============================================================================
let sharedCatalogCache = {
  admin: null,
  vendor: null,
  timestamp: 0,
};
let sharedInFlightPromise = null;
const CACHE_TTL_MS = 60000; // 60 seconds cache

const fetchCatalogOnce = async (queryParams = { limit: 50 }) => {
  const now = Date.now();
  // 1. Return cached catalog if fresh
  if (
    sharedCatalogCache.vendor &&
    now - sharedCatalogCache.timestamp < CACHE_TTL_MS &&
    !queryParams.categoryId &&
    !queryParams.subCategoryId &&
    !queryParams.isFeatured
  ) {
    return {
      rawAdmin: sharedCatalogCache.admin || [],
      rawVendor: sharedCatalogCache.vendor || [],
    };
  }

  // 2. If a request is already in-flight, reuse it instead of creating another one
  if (sharedInFlightPromise && !queryParams.categoryId && !queryParams.subCategoryId && !queryParams.isFeatured) {
    return sharedInFlightPromise;
  }

  // 3. Initiate network fetch (fetches Admin Catalogue, Public Catalogue and Featured Products)
  const fetchPromise = (async () => {
    try {
      const requests = [
        axiosClient.get(API_ENDPOINTS.CUSTOMER.STORE_PRODUCTS, { params: queryParams }).catch(() => null),
        axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCTS, { params: queryParams }).catch(() => null),
      ];

      // If featured products or featured category requested, query dedicated /api/products/featured endpoint
      const isFeaturedRequested = Boolean(
        queryParams.isFeatured ||
        queryParams.category === 'featured' ||
        String(queryParams.categoryId).toLowerCase() === 'featured' ||
        queryParams.featured
      );
      if (isFeaturedRequested) {
        requests.push(axiosClient.get(API_ENDPOINTS.CUSTOMER.FEATURED_PRODUCTS, { params: queryParams }).catch(() => null));
      }

      const [adminRes, publicRes, featuredRes] = await Promise.all(requests);

      const adminItems = extractItems(adminRes);
      const publicItems = extractItems(publicRes);
      const featuredItems = extractItems(featuredRes);

      const rawAdmin = [];
      const rawVendor = [];
      const seenIds = new Set();

      // 0. Include dedicated featured category items if fetched
      featuredItems.forEach((p) => {
        const id = String(p._id || p.id || '');
        if (id && !seenIds.has(id)) {
          seenIds.add(id);
          const isVendor = Boolean(
            p.owner === 'vendor' ||
            p.createdBy === 'vendor' ||
            p.isVendorProduct ||
            p.vendorId ||
            p.brand === 'VendorBrand'
          );
          if (isVendor) {
            rawVendor.push({ ...p, isFeatured: true, category: p.category || 'Featured', owner: 'vendor', createdBy: 'vendor' });
          } else {
            rawAdmin.push({ ...p, isFeatured: true, category: p.category || 'Featured', owner: 'admin', createdBy: 'admin', isAdminProduct: true });
          }
        }
      });

      // 1. All products from /api/store/products are Admin products
      adminItems.forEach((p) => {
        const id = String(p._id || p.id || '');
        if (id && !seenIds.has(id)) {
          seenIds.add(id);
          rawAdmin.push({
            ...p,
            owner: 'admin',
            createdBy: 'admin',
            isAdminProduct: true,
            isVendorProduct: false,
          });
        }
      });

      // 2. Products from /api/products: identify admin vs vendor
      publicItems.forEach((p) => {
        const id = String(p._id || p.id || '');
        if (id && seenIds.has(id)) return;
        if (id) seenIds.add(id);

        const isExplicitVendor = Boolean(
          p.owner === 'vendor' ||
          p.createdBy === 'vendor' ||
          p.created_by === 'vendor' ||
          p.isVendorProduct ||
          (p.vendor && (typeof p.vendor === 'object' || typeof p.vendor === 'string')) ||
          p.vendorId ||
          p.brand === 'VendorBrand'
        );

        const isAdmin = !isExplicitVendor && (p.owner === 'admin' || p.createdBy === 'admin' || p.isStoreProduct);
        if (isAdmin) {
          rawAdmin.push({
            ...p,
            owner: 'admin',
            createdBy: 'admin',
            isAdminProduct: true,
            isVendorProduct: false,
          });
        } else {
          rawVendor.push({
            ...p,
            owner: 'vendor',
            createdBy: 'vendor',
            isAdminProduct: false,
            isVendorProduct: true,
          });
        }
      });

      // Update cache
      if (!queryParams.categoryId && !queryParams.subCategoryId) {
        sharedCatalogCache = {
          admin: rawAdmin,
          vendor: rawVendor,
          timestamp: Date.now(),
        };
      }

      return { rawAdmin, rawVendor };
    } finally {
      sharedInFlightPromise = null;
    }
  })();

  if (!queryParams.categoryId && !queryParams.subCategoryId) {
    sharedInFlightPromise = fetchPromise;
  }

  return fetchPromise;
};

/**
 * Reusable Storefront Product Hook
 *
 * @param {Object} options
 * @param {string} options.category - Category filter slug/name (optional)
 * @param {string} options.categoryId - MongoDB Category ObjectId (optional)
 * @param {boolean} options.isFeatured - Filter featured only (optional)
 * @param {boolean} options.isBestseller - Filter bestseller only (optional)
 * @param {number} options.maxDisplay - Max products for this horizontal section (default 10)
 * @returns {{
 *   products: Array,
 *   allProducts: Array,
 *   totalCount: number,
 *   hasMore: boolean,
 *   loading: boolean,
 *   error: string|null,
 *   refetch: Function
 * }}
 */
export const useStorefrontProducts = ({
  category = '',
  categoryId = '',
  subCategoryId = '',
  isFeatured,
  isBestseller,
  maxDisplay = 10,
} = {}) => {
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reduxProducts = useAppSelector((state) => state.customer.products) || [];
  const isMountedRef = useRef(true);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);

    const queryParams = { limit: 50 };
    if (categoryId) queryParams.categoryId = categoryId;
    if (subCategoryId) queryParams.subCategoryId = subCategoryId;
    if (typeof isFeatured === 'boolean') queryParams.isFeatured = isFeatured;

    try {
      // Use shared single-API fetcher (deduplicated across all storefront components)
      let { rawAdmin, rawVendor } = await fetchCatalogOnce(queryParams);

      // Fallback: If network returned empty, check classic (non-luxury) products already loaded in Redux
      if (rawVendor.length === 0 && reduxProducts.length > 0) {
        rawVendor = reduxProducts.filter((p) => !isLuxuryStoreProduct(p));
      }

      // Classic storefront strict isolation: never mix Luxury store products or non-approved items
      const isClassicEligible = (p) => {
        if (!p || isLuxuryStoreProduct(p)) return false;
        if (p.status && String(p.status).toLowerCase() !== 'approved') return false;
        if (p.isActive === false) return false;
        return true;
      };

      // Normalize records with verified ownership
      const normalizedAdmin = rawAdmin.filter(isClassicEligible).map((p) => normalizeProductRecord(p, 'admin')).filter(Boolean);
      let normalizedVendor = rawVendor.filter(isClassicEligible).map((p) => normalizeProductRecord(p)).filter(Boolean);

      // If all items came from /api/products, separate Admin products from Vendor products
      if (normalizedAdmin.length === 0 && normalizedVendor.length > 0) {
        const fromVendorAdmin = normalizedVendor.filter((p) => p.isAdminProduct);
        if (fromVendorAdmin.length > 0) {
          normalizedAdmin.push(...fromVendorAdmin);
          normalizedVendor = normalizedVendor.filter((p) => !p.isAdminProduct);
        }
      }

      // If backend has no data yet, merge static catalog with proper admin/vendor labeling
      if (normalizedAdmin.length === 0 && normalizedVendor.length === 0) {
        ALL_PRODUCTS.forEach((p) => {
          const norm = normalizeProductRecord(p);
          if (norm.isVendorProduct) {
            normalizedVendor.push(norm);
          } else {
            normalizedAdmin.push(norm);
          }
        });
      }

      // Filter by category if category slug is provided
      const filterByCat = (list) => {
        if (!category || category === 'all') return list;
        const target = category.toLowerCase();
        return list.filter((p) => {
          const cat = String(p.category || '').toLowerCase();
          const name = String(p.name || '').toLowerCase();
          if (target === 'featured') {
            return Boolean(p.isFeatured || cat.includes('featured'));
          }
          if (target === 'perfumes' || target === 'perfume') {
            return cat.includes('perfume') || cat.includes('scent') || name.includes('parfum') || name.includes('eau');
          }
          if (target === 'bags' || target === 'bag') {
            return cat.includes('bag') || cat.includes('leather');
          }
          if (target === 'dresses' || target === 'dress' || target === 'women') {
            return cat.includes('dress') || cat.includes('gown') || cat.includes('women');
          }
          return cat.includes(target);
        });
      };

      let filteredAdmin = filterByCat(normalizedAdmin);
      let filteredVendor = filterByCat(normalizedVendor);

      // Filter by isFeatured if specified (Strictly only Admin Featured products)
      if (isFeatured) {
        filteredAdmin = filteredAdmin.filter((p) => Boolean(p.isFeatured));
        filteredVendor = filteredVendor.filter((p) => Boolean(p.isFeatured));
      }

      if (isBestseller) {
        const bestAdmin = filteredAdmin.filter((p) => p.isBestseller || p.badgeType === 'BEST SELLER');
        const bestVendor = filteredVendor.filter((p) => p.isBestseller || p.badgeType === 'BEST SELLER');
        if (bestAdmin.length > 0 || bestVendor.length > 0) {
          filteredAdmin = bestAdmin;
          filteredVendor = bestVendor;
        }
      }

      // Deduplicate: ensure no duplicate IDs between Admin and Vendor
      const seenIds = new Set();
      const dedupedAdmin = [];
      const dedupedVendor = [];

      filteredAdmin.forEach((p) => {
        if (!seenIds.has(p.id)) {
          seenIds.add(p.id);
          dedupedAdmin.push(p);
        }
      });

      filteredVendor.forEach((p) => {
        if (!seenIds.has(p.id)) {
          seenIds.add(p.id);
          dedupedVendor.push(p);
        }
      });

      // Total available products (for explore all calculation)
      const combinedTotal = [...dedupedAdmin, ...dedupedVendor];
      const totalAvailable = combinedTotal.length;

      // FILL LOGIC (Requirement 2):
      // - If admin products >= maxDisplay (10): show exactly 10 admin products.
      // - If admin products < maxDisplay (10): show all admin products first,
      //   then fill remaining slots with vendor products, up to 10 total.
      // - No empty space should be left if vendor products are available.
      let finalSlice = [];
      if (dedupedAdmin.length >= maxDisplay) {
        finalSlice = dedupedAdmin.slice(0, maxDisplay);
      } else {
        const remainingSlots = maxDisplay - dedupedAdmin.length;
        const vendorSlice = dedupedVendor.slice(0, remainingSlots);
        finalSlice = [...dedupedAdmin, ...vendorSlice];
      }

      // REQUIREMENT 3: Explore All card is shown only if more products exist than the 10 displayed
      const moreExist = totalAvailable > maxDisplay;

      if (isMountedRef.current) {
        setProducts(finalSlice);
        setAllProducts(combinedTotal);
        setTotalCount(totalAvailable);
        setHasMore(moreExist);
        setLoading(false);
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message || 'Failed to fetch products');
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    fetchProducts();
    return () => {
      isMountedRef.current = false;
    };
  }, [category, categoryId, subCategoryId, isFeatured, isBestseller, maxDisplay]);

  return {
    products,
    allProducts,
    totalCount,
    hasMore,
    loading,
    error,
    refetch: () => {
      sharedCatalogCache.timestamp = 0; // Invalidate cache on manual refetch
      fetchProducts();
    },
  };
};

export default useStorefrontProducts;
