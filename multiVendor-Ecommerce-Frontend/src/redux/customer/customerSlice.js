import {
  ALL_PRODUCTS
} from '../../data/allProductsData';
// src/redux/customer/customerSlice.js
import { createSlice } from '@reduxjs/toolkit';
import {
  normalizeValidId,
  getWishlistProductId,
  getWishlistRecordId,
  sanitizeWishlistEntries,
  sanitizeRemovedIds,
} from '../../utils/wishlistUtils';
import { logoutUser } from '../auth/authApi';
import {
  fetchProducts,
  fetchFeaturedProducts,
  fetchProductDetail,
  fetchCustomerCategories,
  fetchHomeCategories,
  fetchCategorySubcategories,
  fetchProductVariants,
  fetchCustomerBanners,
  fetchFoundersDrops,
  fetchCustomerAddresses,
  createCustomerAddress,
  updateCustomerAddress,
  setCustomerDefaultAddress,
  deleteCustomerAddress,
  fetchCustomerWishlist,
  toggleCustomerWishlist,
  removeFromCustomerWishlist,
  fetchOrders,
  fetchCustomerOrderDetail,
  fetchCustomerSubOrders,
  placeCustomerOrder,
  cancelCustomerOrder,
  fetchProductReviews,
  fetchReviewStatus,
  createProductReview,
  updateProductReview,
  deleteProductReview,
  fetchCustomerWallet,
  withdrawCustomerWallet,
  fetchCustomerPromoterOverview,
  fetchLuxuryCategories,
  fetchLuxurySubcategories,
  fetchLuxuryProducts,
  fetchLuxuryFeaturedProducts,
  fetchLuxuryProductDetail,
} from './customerApi';

const extractData = (payload, fallback = null) => {
  if (payload === undefined || payload === null) return fallback;
  if (payload.data !== undefined) return payload.data;
  return payload;
};

const extractArray = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  // Case 1: Nested inside payload.data
  if (payload.data !== undefined && payload.data !== null) {
    if (Array.isArray(payload.data)) return payload.data;
    if (typeof payload.data === 'object') {
      if (Array.isArray(payload.data.items)) return payload.data.items;
      if (Array.isArray(payload.data.products)) return payload.data.products;
      if (Array.isArray(payload.data.categories)) return payload.data.categories;
      if (Array.isArray(payload.data.subcategories)) return payload.data.subcategories;
      if (Array.isArray(payload.data.orders)) return payload.data.orders;
      if (Array.isArray(payload.data.addresses)) return payload.data.addresses;
      if (Array.isArray(payload.data.wishlist)) return payload.data.wishlist;
      if (Array.isArray(payload.data.reviews)) return payload.data.reviews;
      for (const k of Object.keys(payload.data)) {
        if (Array.isArray(payload.data[k])) return payload.data[k];
      }
    }
  }

  // Case 2: Top-level keys
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.data?.items)) return payload.data.items;
  if (Array.isArray(payload.data?.products)) return payload.data.products;
  if (Array.isArray(payload.data?.categories)) return payload.data.categories;
  if (Array.isArray(payload.data?.subcategories)) return payload.data.subcategories;
  if (Array.isArray(payload.products)) return payload.products;
  if (Array.isArray(payload.categories)) return payload.categories;
  if (Array.isArray(payload.subcategories)) return payload.subcategories;
  if (Array.isArray(payload.orders)) return payload.orders;
  if (Array.isArray(payload.addresses)) return payload.addresses;
  if (Array.isArray(payload.wishlist)) return payload.wishlist;
  if (Array.isArray(payload.reviews)) return payload.reviews;
  return [];
};

const getItemId = (item) => {
  if (!item) return null;
  if (typeof item === 'string') return item;
  return (
    item.productId?._id ||
    item.productId?.id ||
    (typeof item.productId === 'string' ? item.productId : null) ||
    item.product?._id ||
    item.product?.id ||
    (typeof item.product === 'string' ? item.product : null) ||
    item.variantId?._id ||
    item.variantId?.id ||
    (typeof item.variantId === 'string' ? item.variantId : null) ||
    item.id ||
    item._id
  );
};

const readRemovedWishlistIds = () => {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem('vendora_wishlist_removed');
    const parsed = raw ? JSON.parse(raw) : [];
    return sanitizeRemovedIds(parsed);
  } catch (_) {
    return [];
  }
};

const writeRemovedWishlistIds = (ids) => {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vendora_wishlist_removed', JSON.stringify(sanitizeRemovedIds(ids)));
  } catch (_) {}
};

const loadSavedWishlist = () => {
  try {
    if (typeof window === 'undefined') return [];
    const hasCustomerSession = Boolean(
      localStorage.getItem('customer_user') || localStorage.getItem('customer_token')
    );
    if (!hasCustomerSession) return [];

    const raw = localStorage.getItem('vendora_wishlist');
    const items = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(items)) return [];
    return sanitizeWishlistEntries(items);
  } catch (_) {
    return [];
  }
};

const initialState = {
  // Catalog
  products: [],
  featuredProducts: [],
  selectedProduct: null,
  categories: [],
  subcategoriesByCategory: {},
  activeSubcategories: [],
  productVariants: {},
  foundersDrops: [],
  banners: [],
  classicBanners: [],
  luxuryBanners: [],
  homeCategories: [],

  // Luxury Store Catalog
  luxuryCategories: [],
  luxuryProducts: [],
  luxuryFeaturedProducts: [],
  luxuryFeaturedLoading: false,
  luxuryFeaturedError: null,
  luxuryPagination: null,
  luxuryProductDetail: null,
  luxuryLoading: false,
  luxuryError: null,

  // Similar Products Cache keyed by ["similar", store, subCategoryId]
  similarProductsCache: {},

  // User Space (Addresses, Wishlist, Orders, Wallet)
  addresses: [],
  wishlist: loadSavedWishlist(),
  orders: [],
  subOrdersByOrder: {},
  selectedOrder: null,
  wallet: {
    balance: 0,
    withdrawable: 0,
    transactions: [],
  },
  promoterOverview: null,

  // Reviews
  productReviews: {},
  reviewStatus: null,
  reviewLoading: false,
  reviewError: null,

  // Status
  loading: false,
  error: null,
};

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    selectProduct: (state, action) => {
      state.selectedProduct = action.payload;
    },
    clearCustomerError: (state) => {
      state.error = null;
    },
    // Optimistic Reviews helper
    addLocalReview: (state, action) => {
      const { productId, review } = action.payload || {};
      if (!productId || !review) return;
      if (!state.productReviews[productId]) {
        state.productReviews[productId] = [];
      }
      state.productReviews[productId].unshift(review);
    },
    // Optimistic Wishlist toggle helper
    localToggleWishlist: (state, action) => {
      const product = action.payload;
      const targetId = getWishlistProductId(product);
      if (!targetId) return;

      const cleanWishlist = sanitizeWishlistEntries(state.wishlist);
      const exists = cleanWishlist.some((w) => getWishlistProductId(w) === targetId);
      const removed = readRemovedWishlistIds();

      if (exists) {
        state.wishlist = cleanWishlist.filter((w) => getWishlistProductId(w) !== targetId);
        if (!removed.includes(targetId)) {
          removed.push(targetId);
          writeRemovedWishlistIds(removed);
        }
      } else {
        const entry = typeof product === 'object' ? product : { id: targetId, _id: targetId, productId: targetId };
        state.wishlist = [entry, ...cleanWishlist.filter((w) => getWishlistProductId(w) !== targetId)];
        writeRemovedWishlistIds(removed.filter((id) => id !== targetId));
      }
      try {
        localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
      } catch (_) {}
    },
    // Idempotent Wishlist presence setter (safe for instant optimistic UI + API failure rollback)
    setWishlistItemPresent: (state, action) => {
      const { product, present } = action.payload || {};
      const targetId = getWishlistProductId(product);
      if (!targetId) return;

      const cleanWishlist = sanitizeWishlistEntries(state.wishlist);
      const removed = readRemovedWishlistIds();

      if (present) {
        const exists = cleanWishlist.some((w) => getWishlistProductId(w) === targetId);
        if (!exists) {
          const entry = typeof product === 'object' ? product : { id: targetId, _id: targetId, productId: targetId };
          state.wishlist = [entry, ...cleanWishlist];
        } else {
          state.wishlist = cleanWishlist;
        }
        writeRemovedWishlistIds(removed.filter((id) => id !== targetId));
      } else {
        state.wishlist = cleanWishlist.filter((w) => getWishlistProductId(w) !== targetId);
      }

      try {
        localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
      } catch (_) {}
    },
    // Optimistic Address helpers
    localAddAddress: (state, action) => {
      if (action.payload) {
        state.addresses.push(action.payload);
      }
    },
    localDeleteAddress: (state, action) => {
      state.addresses = state.addresses.filter((a) => getItemId(a) !== action.payload);
    },
    localSetDefaultAddress: (state, action) => {
      state.addresses.forEach((a) => {
        a.isDefault = getItemId(a) === action.payload;
      });
    },
    setSimilarProductsCache: (state, action) => {
      const { cacheKey, items } = action.payload || {};
      if (!cacheKey) return;
      if (!state.similarProductsCache) {
        state.similarProductsCache = {};
      }
      state.similarProductsCache[cacheKey] = Array.isArray(items) ? items : [];
    },
  },
  extraReducers: (builder) => {
    // Products
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = extractArray(action.payload);
        state.adminProducts = action.payload?.adminProducts || [];
        state.vendorProducts = action.payload?.vendorProducts || [];
      })
      .addCase(fetchFeaturedProducts.fulfilled, (state, action) => {
        state.featuredProducts = extractArray(action.payload);
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchProductDetail.pending, (state) => {
        state.loading = true;
        state.selectedProduct = null;
        state.error = null;
      })
      .addCase(fetchProductDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedProduct = extractData(action.payload);
      })
      .addCase(fetchProductDetail.rejected, (state, action) => {
        state.loading = false;
        state.selectedProduct = null;
        state.error = action.payload;
      })
      .addCase(fetchCustomerCategories.fulfilled, (state, action) => {
        state.categories = extractArray(action.payload);
      })
      .addCase(fetchHomeCategories.fulfilled, (state, action) => {
        state.homeCategories = extractArray(action.payload);
      })
      .addCase(fetchCategorySubcategories.fulfilled, (state, action) => {
        const { categoryId, data } = action.payload || {};
        const items = extractArray(data);
        if (categoryId) {
          if (!state.subcategoriesByCategory) state.subcategoriesByCategory = {};
          state.subcategoriesByCategory[categoryId] = items;
        }
        state.activeSubcategories = items;
      })
      .addCase(fetchProductVariants.fulfilled, (state, action) => {
        const { productId, variants } = action.payload || {};
        if (productId) {
          if (!state.productVariants) state.productVariants = {};
          state.productVariants[productId] = extractArray(variants);
        }
      })
      .addCase(fetchFoundersDrops.fulfilled, (state, action) => {
        state.foundersDrops = extractArray(action.payload);
      })
      .addCase(fetchCustomerBanners.fulfilled, (state, action) => {
        const payloadData = action.payload?.data !== undefined ? action.payload.data : action.payload;
        const requestedType = (action.payload?.type || '').toLowerCase();
        const rawList = extractArray(payloadData);

        // Normalize banners and treat missing or empty type as 'classic'
        const normalized = rawList.map((b) => {
          const rawType = (b.type || '').trim().toLowerCase();
          const effectiveType = rawType === 'luxury' ? 'luxury' : 'classic';
          return {
            ...b,
            type: effectiveType,
          };
        });

        state.banners = normalized;
        state.classicBanners = normalized.filter((b) => b.type === 'classic');
        state.luxuryBanners = normalized.filter((b) => b.type === 'luxury');
      });

    // Addresses
    builder
      .addCase(fetchCustomerAddresses.fulfilled, (state, action) => {
        const fetched = extractArray(action.payload);
        if (fetched && fetched.length > 0) {
          state.addresses = fetched;
        }
      })
      .addCase(createCustomerAddress.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) state.addresses.unshift(item);
      })
      .addCase(updateCustomerAddress.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) {
          const id = getItemId(item);
          const idx = state.addresses.findIndex((a) => getItemId(a) === id);
          if (idx !== -1) state.addresses[idx] = { ...state.addresses[idx], ...item };
        }
      })
      .addCase(setCustomerDefaultAddress.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) {
          const id = getItemId(item);
          state.addresses.forEach((a) => {
            a.isDefault = getItemId(a) === id;
          });
        }
      })
      .addCase(deleteCustomerAddress.fulfilled, (state, action) => {
        const id = action.payload;
        state.addresses = state.addresses.filter((a) => getItemId(a) !== id);
      });

    // Wishlist
    builder
      .addCase(fetchCustomerWishlist.fulfilled, (state, action) => {
        const serverItems = extractArray(action.payload) || [];
        const seen = new Set();
        const deduplicated = [];

        for (const item of serverItems) {
          const id = getWishlistProductId(item);
          if (!id) continue;
          if (!seen.has(id)) {
            seen.add(id);
            deduplicated.push(item);
          }
        }

        // Preserve local-only non-ObjectId demo entries that cannot exist on the backend
        for (const localItem of sanitizeWishlistEntries(state.wishlist)) {
          const id = getWishlistProductId(localItem);
          if (!id || /^[0-9a-fA-F]{24}$/.test(id)) continue;
          if (!seen.has(id)) {
            seen.add(id);
            deduplicated.push(localItem);
          }
        }

        state.wishlist = deduplicated;
        writeRemovedWishlistIds([]);
        try {
          localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
        } catch (_) {}
      })
      .addCase(toggleCustomerWishlist.fulfilled, (state, action) => {
        if (action.payload?.localOnly) {
          state.wishlist = sanitizeWishlistEntries(state.wishlist);
          try {
            localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
          } catch (_) {}
          return;
        }

        const payloadData = extractData(action.payload);
        const passedProduct = action.payload?.product || action.meta?.arg?.product;
        const targetId =
          normalizeValidId(action.payload?.productId) ||
          normalizeValidId(action.meta?.arg?.productId) ||
          getWishlistProductId(passedProduct) ||
          getWishlistProductId(payloadData);
        const intendedMode = action.meta?.arg?.mode;
        const rawWishlisted =
          payloadData?.isWishlisted ??
          action.payload?.isWishlisted ??
          payloadData?.wishlisted;
        const isWishlisted =
          rawWishlisted !== undefined
            ? rawWishlisted
            : intendedMode === 'add'
              ? true
              : undefined;

        if (!targetId) {
          state.wishlist = sanitizeWishlistEntries(state.wishlist);
          return;
        }

        const removed = readRemovedWishlistIds();

        if (isWishlisted === true || (isWishlisted === undefined && passedProduct)) {
          const exists = state.wishlist.some((w) => getWishlistProductId(w) === targetId);
          if (!exists && passedProduct) {
            state.wishlist.unshift(passedProduct);
          }
          writeRemovedWishlistIds(removed.filter((id) => id !== targetId));
        } else if (isWishlisted === false) {
          state.wishlist = state.wishlist.filter((w) => getWishlistProductId(w) !== targetId);
          if (!removed.includes(targetId)) {
            removed.push(targetId);
            writeRemovedWishlistIds(removed);
          }
        }

        // Strictly deduplicate by resolved canonical product ID and drop ID-less legacy rows
        state.wishlist = sanitizeWishlistEntries(state.wishlist);

        try {
          localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
        } catch (_) {}
      })
      .addCase(toggleCustomerWishlist.rejected, (state, action) => {
        const arg = action.meta?.arg;
        const targetId = normalizeValidId(arg?.productId) || getWishlistProductId(arg?.product);
        if (!targetId) return;
        if (arg?.mode === 'add') {
          state.wishlist = sanitizeWishlistEntries(state.wishlist).filter(
            (w) => getWishlistProductId(w) !== targetId
          );
          try {
            localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
          } catch (_) {}
        }
      })
      .addCase(removeFromCustomerWishlist.fulfilled, (state, action) => {
        const payload = action.payload;
        const targetIds = sanitizeRemovedIds([
          payload?.productId,
          payload?.wishlistId,
          payload?.id,
          typeof payload === 'string' ? payload : null,
        ]);

        if (targetIds.length === 0) return;

        state.wishlist = sanitizeWishlistEntries(state.wishlist).filter((w) => {
          const prodId = getWishlistProductId(w);
          const rawId = getWishlistRecordId(w);
          return !(prodId && targetIds.includes(prodId)) && !(rawId && targetIds.includes(rawId));
        });

        const removed = readRemovedWishlistIds();
        targetIds.forEach((tid) => {
          if (!removed.includes(tid)) removed.push(tid);
        });
        writeRemovedWishlistIds(removed);
        try {
          localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
        } catch (_) {}
      })
      .addCase(removeFromCustomerWishlist.rejected, (state, action) => {
        const arg = action.meta?.arg;
        const product = typeof arg === 'object' ? arg?.product || arg?.item : null;
        const targetId = normalizeValidId(arg?.productId) || getWishlistProductId(product);
        if (!targetId || !product) return;
        const cleanWishlist = sanitizeWishlistEntries(state.wishlist);
        if (!cleanWishlist.some((w) => getWishlistProductId(w) === targetId)) {
          state.wishlist = [product, ...cleanWishlist];
          try {
            localStorage.setItem('vendora_wishlist', JSON.stringify(state.wishlist));
          } catch (_) {}
        }
      });

    // Orders
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = extractArray(action.payload);
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCustomerOrderDetail.fulfilled, (state, action) => {
        state.selectedOrder = extractData(action.payload);
      })
      .addCase(fetchCustomerSubOrders.fulfilled, (state, action) => {
        const orderId = action.meta?.arg;
        if (orderId) {
          if (!state.subOrdersByOrder) state.subOrdersByOrder = {};
          state.subOrdersByOrder[orderId] = extractArray(action.payload);
        }
      })
      .addCase(placeCustomerOrder.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) state.orders.unshift(item);
      })
      .addCase(cancelCustomerOrder.fulfilled, (state, action) => {
        const orderId = action.meta?.arg?.orderId;
        const order = state.orders.find((o) => getItemId(o) === orderId || o.id === orderId);
        if (order) {
          order.status = 'CANCELLED';
          order.statusLabel = 'Cancelled by Customer';
          order.isCancelled = true;
          order.isDelivered = false;
        }
      });

    // Reviews
    builder
      .addCase(fetchProductReviews.pending, (state) => {
        state.reviewLoading = true;
      })
      .addCase(fetchProductReviews.fulfilled, (state, action) => {
        state.reviewLoading = false;
        const { productId, data } = action.payload || {};
        if (productId) {
          const fetched = extractArray(data);
          state.productReviews[productId] = fetched;
        }
      })
      .addCase(fetchProductReviews.rejected, (state, action) => {
        state.reviewLoading = false;
        state.reviewError = action.payload;
      })
      .addCase(fetchReviewStatus.fulfilled, (state, action) => {
        state.reviewStatus = extractData(action.payload);
      })
      .addCase(createProductReview.fulfilled, (state, action) => {
        const { productId, review } = action.payload || {};
        const revData = extractData(review);
        if (productId && revData) {
          if (!state.productReviews[productId]) {
            state.productReviews[productId] = [];
          }
          state.productReviews[productId].unshift(revData);
        }
      });

    // Wallet & Promoter
    builder
      .addCase(fetchCustomerWallet.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        if (data) state.wallet = data;
      })
      .addCase(fetchCustomerPromoterOverview.fulfilled, (state, action) => {
        state.promoterOverview = extractData(action.payload);
      });

    // Luxury Store Reducers
    builder
      .addCase(fetchLuxuryCategories.pending, (state) => {
        state.luxuryLoading = true;
        state.luxuryError = null;
      })
      .addCase(fetchLuxuryCategories.fulfilled, (state, action) => {
        state.luxuryLoading = false;
        state.luxuryCategories = extractArray(action.payload);
      })
      .addCase(fetchLuxuryCategories.rejected, (state, action) => {
        state.luxuryLoading = false;
        state.luxuryError = action.payload;
      })
      .addCase(fetchLuxuryProducts.pending, (state) => {
        state.luxuryLoading = true;
        state.luxuryError = null;
      })
      .addCase(fetchLuxuryProducts.fulfilled, (state, action) => {
        state.luxuryLoading = false;
        const items = action.payload?.items || (Array.isArray(action.payload) ? action.payload : []);
        state.luxuryProducts = items;
        state.luxuryPagination = action.payload?.pagination || null;
      })
      .addCase(fetchLuxuryProducts.rejected, (state, action) => {
        state.luxuryLoading = false;
        state.luxuryError = action.payload;
      })
      .addCase(fetchLuxuryFeaturedProducts.pending, (state) => {
        state.luxuryFeaturedLoading = true;
        state.luxuryFeaturedError = null;
      })
      .addCase(fetchLuxuryFeaturedProducts.fulfilled, (state, action) => {
        state.luxuryFeaturedLoading = false;
        const items = action.payload?.items || (Array.isArray(action.payload) ? action.payload : []);
        state.luxuryFeaturedProducts = items;
      })
      .addCase(fetchLuxuryFeaturedProducts.rejected, (state, action) => {
        state.luxuryFeaturedLoading = false;
        state.luxuryFeaturedError = action.payload;
      })
      .addCase(fetchLuxuryProductDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.luxuryProductDetail = action.payload;
        state.selectedProduct = extractData(action.payload);
      })
      .addCase(logoutUser.fulfilled, (state, action) => {
        const targetRole = action.meta?.arg;
        if (!targetRole || targetRole === 'CUSTOMER') {
          state.wishlist = [];
          try {
            localStorage.removeItem('vendora_wishlist');
            localStorage.removeItem('vendora_wishlist_removed');
          } catch (_) {}
        }
      });
  },
});

export const {
  selectProduct,
  clearCustomerError,
  addLocalReview,
  localToggleWishlist,
  setWishlistItemPresent,
  localAddAddress,
  localDeleteAddress,
  localSetDefaultAddress,
  setSimilarProductsCache,
} = customerSlice.actions;

export {
  fetchProducts,
  fetchFeaturedProducts,
  fetchProductDetail,
  fetchCustomerCategories,
  fetchHomeCategories,
  fetchCategorySubcategories,
  fetchProductVariants,
  fetchCustomerBanners,
  fetchFoundersDrops,
  fetchCustomerAddresses,
  createCustomerAddress,
  updateCustomerAddress,
  setCustomerDefaultAddress,
  deleteCustomerAddress,
  fetchCustomerWishlist,
  toggleCustomerWishlist,
  removeFromCustomerWishlist,
  previewCustomerOrder,
  placeCustomerOrder,
  fetchOrders,
  fetchCustomerOrderDetail,
  cancelCustomerOrder,
  fetchCustomerSubOrders,
  fetchCustomerOrderTracking,
  fetchProductReviews,
  fetchReviewStatus,
  createProductReview,
  updateProductReview,
  deleteProductReview,
  fetchCustomerWallet,
  withdrawCustomerWallet,
  fetchCustomerKyc,
  submitCustomerKyc,
  fetchCustomerPromoterOverview,
  fetchCustomerPromoterNetwork,
  fetchCustomerPromoterIncome,
  fetchLuxuryCategories,
  fetchLuxurySubcategories,
  fetchLuxuryProducts,
  fetchLuxuryFeaturedProducts,
  fetchLuxuryProductDetail,
} from './customerApi';

export default customerSlice.reducer;
