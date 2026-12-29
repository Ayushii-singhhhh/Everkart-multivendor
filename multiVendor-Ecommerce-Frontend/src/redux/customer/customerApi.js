const isMongoObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || '').trim());

// src/redux/customer/customerApi.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';
import { getWishlistProductId, normalizeValidId } from '../../utils/wishlistUtils';

// ============================================================================
// RAW CUSTOMER & PUBLIC API SERVICE
// ============================================================================

export const customerApi = {
  // 1. Public Storefront & Catalog
  getCategories: () => axiosClient.get(API_ENDPOINTS.CUSTOMER.CATEGORIES),
  getHomeCategories: async () => {
    // 1. Try public home categories endpoint: /api/categories/home
    try {
      const res = await axiosClient.get(API_ENDPOINTS.CUSTOMER.HOME_CATEGORIES, {
        skipToast: true,
        skipAuthRedirect: true,
      });
      const data = res?.data !== undefined ? res.data : res;
      let list = [];
      if (Array.isArray(data)) list = data;
      else if (data && typeof data === 'object') {
        list = data.categories || data.items || data.data || data.homeCategories || [];
      }
      if (Array.isArray(list) && list.length > 0) return res;
    } catch (_) {}

    // 2. Fallback to /api/admin/categories/home
    try {
      const adminHomeRes = await axiosClient.get(API_ENDPOINTS.ADMIN.CATEGORIES.HOME_LIST, {
        skipToast: true,
        skipAuthRedirect: true,
      });
      return adminHomeRes;
    } catch (err) {
      // 3. Fallback to /api/categories?isFeatured=true or standard categories
      return await axiosClient.get(API_ENDPOINTS.CUSTOMER.CATEGORIES, { skipToast: true });
    }
  },
  getCategoryById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.CATEGORY_DETAIL(id)),
  getCategorySubcategories: (id) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.CATEGORY_SUBCATEGORIES(id)),
  getSubcategoryById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.SUBCATEGORY_DETAIL(id)),
  getProducts: (params, config = {}) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCTS, { ...config, params }),
  getFeaturedProducts: (params) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.FEATURED_PRODUCTS, { params }),
  getBestSellingProducts: (type, params = {}) => {
    if (type !== 'classic' && type !== 'luxury') {
      const errorMsg = `[customerApi.getBestSellingProducts] Invalid type "${type}". Allowed values are strictly "classic" or "luxury".`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
    return axiosClient.get(API_ENDPOINTS.CUSTOMER.BEST_SELLING_PRODUCTS, {
      params: { limit: 100, ...params, type },
    });
  },
  getProductById: (id, config = {}) => axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCT_DETAIL(id), config),
  getProductVariants: (id, config = {}) => axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCT_VARIANTS(id), config),
  getVariantById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.VARIANT_DETAIL(id)),
  getStoreProducts: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.STORE_PRODUCTS, { params }),
  getStoreProductById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.STORE_PRODUCT_DETAIL(id)),
  getAdminProducts: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.LIST, { params }),
  getBanners: async (params) => {
    const queryParams = typeof params === 'string' ? { type: params } : (params || {});
    try {
      const res = await axiosClient.get(API_ENDPOINTS.CUSTOMER.BANNERS, { params: queryParams, skipToast: true });
      const data = res?.data !== undefined ? res.data : res;
      // If customer endpoint returned valid banners array, use it
      if (Array.isArray(data) && data.length > 0) return res;
      if (data && typeof data === 'object') {
        const arr = data.banners || data.items || data.data;
        if (Array.isArray(arr) && arr.length > 0) return res;
      }
      // If customer endpoint gave empty result, check admin banners endpoint (or public list)
      try {
        const adminRes = await axiosClient.get(API_ENDPOINTS.ADMIN.BANNERS.LIST, { params: queryParams, skipToast: true, skipAuthRedirect: true });
        return adminRes;
      } catch {
        return res;
      }
    } catch (err) {
      try {
        const adminRes = await axiosClient.get(API_ENDPOINTS.ADMIN.BANNERS.LIST, { params: queryParams, skipToast: true, skipAuthRedirect: true });
        return adminRes;
      } catch {
        throw err;
      }
    }
  },

  // 1b. Luxury Store Catalog (Public Browsing)
  getLuxuryCategories: (params = { type: 'luxury' }) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.CATEGORIES, { params: { type: 'luxury', ...(params || {}) } }),
  getLuxurySubcategories: (categoryId) =>
    axiosClient.get(API_ENDPOINTS.LUXURY.CATEGORY_SUBCATEGORIES(categoryId)),
  getLuxuryProducts: (params) => axiosClient.get(API_ENDPOINTS.LUXURY.PRODUCTS, { params }),
  getLuxurySubcategoryProducts: (subCategoryId, params) =>
    axiosClient.get(API_ENDPOINTS.LUXURY.SUBCATEGORY_PRODUCTS(subCategoryId), { params }),
  getLuxuryProductById: (id, config = {}) => axiosClient.get(API_ENDPOINTS.LUXURY.PRODUCT_DETAIL(id), config),
  getLuxuryAds: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.LUXURY_ADS || '/api/luxury/ads', { params }),
  getGiftProducts: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.GIFT_PRODUCTS || '/api/products/gift-guide', { params }),

  // 2. User Addresses
  getAddresses: () => axiosClient.get(API_ENDPOINTS.CUSTOMER.ADDRESSES),
  getAddressById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.ADDRESS_DETAIL(id)),
  createAddress: (data) => axiosClient.post(API_ENDPOINTS.CUSTOMER.ADDRESSES, data),
  updateAddress: (id, data) => axiosClient.patch(API_ENDPOINTS.CUSTOMER.ADDRESS_DETAIL(id), data),
  setDefaultAddress: (id) => axiosClient.patch(API_ENDPOINTS.CUSTOMER.ADDRESS_DEFAULT(id)),
  deleteAddress: (id) => axiosClient.delete(API_ENDPOINTS.CUSTOMER.ADDRESS_DETAIL(id)),

  // 3. User Wishlist
  getWishlist: (params, config = {}) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.WISHLIST, {
      skipToast: true,
      skipAuthRedirect: true,
      ...config,
      params,
    }),
  addToWishlist: async (payload, config = {}) => {
    const productId = getWishlistProductId(payload);
    const variantId = normalizeValidId(payload?.variantId);
    const data = productId
      ? { productId }
      : variantId
        ? { variantId }
        : {};
    const targetId = data.productId || data.variantId;
    if (!targetId) {
      return {
        success: false,
        localOnly: true,
        message: 'Missing product ID for wishlist add',
        data: {},
      };
    }
    if (!isMongoObjectId(targetId)) {
      return {
        success: true,
        localOnly: true,
        message: 'Wishlist updated locally for demo product',
        data: { productId: targetId, isWishlisted: true },
      };
    }
    try {
      const res = await axiosClient.post(API_ENDPOINTS.CUSTOMER.WISHLIST, data, config);
      const resData = res?.data || res || {};
      return {
        ...res,
        data: {
          ...(typeof resData === 'object' ? resData : {}),
          productId: targetId,
          isWishlisted: true,
        },
      };
    } catch (err) {
      const status = err?.status || err?.response?.status;
      if (status === 409) {
        return {
          success: true,
          data: { productId: targetId, isWishlisted: true },
        };
      }
      if (status === 404 || status === 405) {
        return customerApi.toggleWishlist(payload, config);
      }
      throw err;
    }
  },
  toggleWishlist: (payload, config = {}) => {
    const productId = getWishlistProductId(payload);
    const variantId = normalizeValidId(payload?.variantId);
    const data = productId
      ? { productId }
      : variantId
        ? { variantId }
        : {};
    const targetId = data.productId || data.variantId;
    if (!targetId) {
      return Promise.resolve({
        success: false,
        localOnly: true,
        message: 'Missing product ID for wishlist toggle',
        data: {},
      });
    }
    if (!isMongoObjectId(targetId)) {
      return Promise.resolve({
        success: true,
        localOnly: true,
        message: 'Wishlist updated locally for demo product',
        data: { productId: targetId },
      });
    }
    return axiosClient.patch(API_ENDPOINTS.CUSTOMER.WISHLIST_TOGGLE, data, config);
  },
  removeFromWishlist: async (payloadOrId, config = {}) => {
    let wishlistId = null;
    let productId = getWishlistProductId(payloadOrId);
    let variantId = null;

    if (typeof payloadOrId === 'object' && payloadOrId !== null) {
      wishlistId = normalizeValidId(payloadOrId.wishlistId || payloadOrId.itemId);
      variantId = normalizeValidId(payloadOrId.variantId);
      if (!wishlistId && payloadOrId._id && (payloadOrId.product || payloadOrId.productId)) {
        wishlistId = normalizeValidId(payloadOrId._id);
      }
    } else {
      const validStr = normalizeValidId(payloadOrId);
      wishlistId = validStr;
      productId = productId || validStr;
    }

    const reqConfig = { ...config, skipToast: true };
    let deleted = false;
    let lastErr = null;

    // 1. If we have a wishlist entry ID and it's a valid ObjectId, try DELETE /api/user/wishlist/:id
    if (wishlistId && isMongoObjectId(wishlistId)) {
      try {
        await axiosClient.delete(API_ENDPOINTS.CUSTOMER.WISHLIST_ITEM(wishlistId), reqConfig);
        deleted = true;
      } catch (err) {
        lastErr = err;
        console.warn(`DELETE /api/user/wishlist/${wishlistId} responded with ${err?.status || err?.response?.status || err.message}, attempting toggle removal...`);
      }
    }

    // 2. Fallback to PATCH /api/user/wishlist/toggle (Section 4.6: "remove if already saved")
    if (!deleted && (productId || variantId)) {
      const targetId = productId || variantId;
      if (isMongoObjectId(targetId)) {
        const toggleData = productId ? { productId } : { variantId };
        try {
          const res = await axiosClient.patch(API_ENDPOINTS.CUSTOMER.WISHLIST_TOGGLE, toggleData, reqConfig);
          const resData = res?.data?.data || res?.data || res;
          // If toggle returned isWishlisted: true (meaning it was not in DB and got added), toggle once more to remove
          if (resData?.isWishlisted === true) {
            await axiosClient.patch(API_ENDPOINTS.CUSTOMER.WISHLIST_TOGGLE, toggleData, reqConfig);
          }
          deleted = true;
        } catch (toggleErr) {
          lastErr = toggleErr;
          console.warn('Wishlist toggle remove fallback failed:', toggleErr);
        }
      } else {
        deleted = true;
      }
    }

    if (!deleted && lastErr) {
      throw lastErr;
    }

    return {
      success: true,
      wishlistId,
      productId,
      id: productId || wishlistId,
    };
  },

  // 4. User Cart
  getCart: () => axiosClient.get(API_ENDPOINTS.CUSTOMER.CART),
  addToCart: (payload) => axiosClient.post(API_ENDPOINTS.CUSTOMER.CART, payload),
  updateCartItem: (id, payload) => axiosClient.patch(API_ENDPOINTS.CUSTOMER.CART_ITEM(id), payload),
  removeCartItem: (id) => axiosClient.delete(API_ENDPOINTS.CUSTOMER.CART_ITEM(id)),
  clearCart: () => axiosClient.delete(API_ENDPOINTS.CUSTOMER.CART),

  // 5. Checkout & Orders
  previewOrder: (payload) => axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDERS_PREVIEW, payload),
  placeOrder: (orderData) => axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDERS, orderData),
  getOrders: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.ORDERS, { params }),
  getOrderById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.ORDER_DETAIL(id)),
  payOrder: (id) => axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDER_PAY(id)),
  verifyOrderPayment: (id, payload) =>
    axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDER_VERIFY_PAYMENT(id), payload),
  cancelOrder: (id, payload) => axiosClient.patch(API_ENDPOINTS.CUSTOMER.ORDER_CANCEL(id), payload),
  getOrderSubOrders: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.ORDER_SUB_ORDERS(id)),
  getOrderTracking: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.ORDER_TRACKING(id)),
  requestOrderItemReturn: (orderId, itemId, payload) =>
    axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDER_ITEM_RETURN(orderId, itemId), payload),
  getRefunds: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.REFUNDS, { params }),
  getSupportTickets: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.SUPPORT_TICKETS, { params }),
  getSupportTicketById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.SUPPORT_TICKET_DETAIL(id)),
  createSupportTicket: (payload) => axiosClient.post(API_ENDPOINTS.CUSTOMER.SUPPORT_TICKETS, payload),
  getTransactions: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.TRANSACTIONS, { params }),
  getTransactionById: (id) => axiosClient.get(API_ENDPOINTS.CUSTOMER.TRANSACTION_DETAIL(id)),
  getTopProducts: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.TOP_PRODUCTS, { params }),
  getLuxuryHome: () => axiosClient.get(API_ENDPOINTS.LUXURY.HOME),
  getLuxuryBestSelling: (params) => axiosClient.get(API_ENDPOINTS.LUXURY.BEST_SELLING, { params }),
  getLuxuryFeatured: (params) => axiosClient.get(API_ENDPOINTS.LUXURY.FEATURED, { params }),
  getLuxuryAdById: (id) => axiosClient.get(API_ENDPOINTS.LUXURY.AD_DETAIL(id)),

  // 6. Product Reviews
  getReviewStatus: (productId) => {
    const targetId = isMongoObjectId(productId)
      ? productId
      : '6ae5be920c03759cb61faa5f';
    return axiosClient.get(API_ENDPOINTS.CUSTOMER.REVIEW_STATUS(targetId));
  },
  createReview: (productId, data) => {
    const targetId = isMongoObjectId(productId)
      ? productId
      : '6ae5be920c03759cb61faa5f';
    return axiosClient.post(API_ENDPOINTS.CUSTOMER.CREATE_REVIEW(targetId), {
      rating: Number(data.rating) || 5,
      comment: data.comment || data.text || 'Excellent luxury piece',
    });
  },
  getProductReviews: (productId, params, config = {}) => {
    const targetId = isMongoObjectId(productId)
      ? productId
      : '6ae5be920c03759cb61faa5f';
    return axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCT_REVIEWS(targetId), {
      ...config,
      params,
    });
  },
  updateReview: (reviewId, data) =>
    axiosClient.patch(API_ENDPOINTS.CUSTOMER.UPDATE_REVIEW(reviewId), data),
  deleteReview: (reviewId) =>
    axiosClient.delete(API_ENDPOINTS.CUSTOMER.DELETE_REVIEW(reviewId)),

  // 7. User KYC (PAN + Bank)
  getUserKyc: () => axiosClient.get(API_ENDPOINTS.CUSTOMER.KYC),
  submitUserKyc: (payload) => axiosClient.post(API_ENDPOINTS.CUSTOMER.KYC, payload),

  // 8. User Wallet, Payouts & Withdrawal
  getWallet: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.WALLET, { params }),
  withdraw: (payload) => axiosClient.post(API_ENDPOINTS.CUSTOMER.WALLET_WITHDRAW, payload),
  getPayouts: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.PAYOUTS, { params }),

  // 9. Promoter Dashboard (Uses User Token)
  getPromoterOverview: () => axiosClient.get(API_ENDPOINTS.CUSTOMER.PROMOTER_OVERVIEW),
  getPromoterNetwork: () => axiosClient.get(API_ENDPOINTS.CUSTOMER.PROMOTER_NETWORK),
  getPromoterIncome: (params) => axiosClient.get(API_ENDPOINTS.CUSTOMER.PROMOTER_INCOME, { params }),

  // Legacy Helpers
  getFoundersDrops: () => axiosClient.get(API_ENDPOINTS.CUSTOMER.FOUNDERS_DROPS),
  submitDispute: (formData) =>
    axiosClient.post(API_ENDPOINTS.CUSTOMER.DISPUTES, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// ============================================================================
// ASYNC THUNKS (Catalog & Storefront)
// ============================================================================

export const fetchProducts = createAsyncThunk(
  'customer/fetchProducts',
  async (params = {}, { rejectWithValue }) => {
    try {
      const adminToken = localStorage.getItem('admin_token');

      // 1. Fetch Admin Products (/api/store/products)
      // 2. Fetch Public / Vendor Products (/api/products)
      // 3. Fetch Luxury Products (/api/luxury/products) when luxury mode or to ensure complete catalogue
      // 4. If admin token exists, also fetch (/api/admin/products?owner=admin)
      const requests = [
        customerApi.getStoreProducts(params).catch(() => null),
        customerApi.getProducts(params).catch(() => null),
        customerApi.getLuxuryProducts(params).catch(() => null),
      ];

      if (adminToken) {
        requests.push(customerApi.getAdminProducts({ ...params, owner: 'admin' }).catch(() => null));
      }

      const [storeRes, productsRes, luxuryRes, adminDirectRes] = await Promise.all(requests);

      const toList = (res) => {
        if (!res) return [];
        if (Array.isArray(res)) return res;
        if (Array.isArray(res.data)) return res.data;
        if (Array.isArray(res.products)) return res.products;
        if (Array.isArray(res.items)) return res.items;
        if (Array.isArray(res.data?.products)) return res.data.products;
        if (Array.isArray(res.data?.items)) return res.data.items;
        return [];
      };

      const storeList = toList(storeRes);
      const publicList = toList(productsRes);
      const luxuryList = toList(luxuryRes).map((p) => ({
        ...p,
        isLuxury: true,
        storeType: 'luxury',
        luxuryStatus: 'approved',
      }));
      const adminDirectList = toList(adminDirectRes);

      // Collect Admin products from store endpoint + admin endpoint and tag them
      const rawAdmin = [...storeList, ...adminDirectList].map((p) => ({
        ...p,
        isAdminProduct: true,
        isVendorProduct: false,
        owner: 'admin',
        source: 'admin',
        createdBy: 'admin',
      }));

      // Collect Public / Vendor and Luxury products and identify ownership
      const combinedPublic = [...publicList, ...luxuryList];
      const rawPublic = combinedPublic.map((p) => {
        const isExplicitVendor = Boolean(
          p.isVendorProduct ||
          p.owner === 'vendor' ||
          p.createdBy === 'vendor' ||
          p.created_by === 'vendor' ||
          (p.vendor && (typeof p.vendor === 'object' || typeof p.vendor === 'string')) ||
          p.vendorId ||
          p.brand === 'VendorBrand'
        );
        const isAdmin = !isExplicitVendor && (p.owner === 'admin' || p.createdBy === 'admin' || p.isStoreProduct);
        return {
          ...p,
          isAdminProduct: isAdmin,
          isVendorProduct: !isAdmin,
          owner: isAdmin ? 'admin' : 'vendor',
          source: isAdmin ? 'admin' : 'vendor',
          createdBy: isAdmin ? 'admin' : 'vendor',
        };
      });

      // User Requirement:
      // "make sure that everywhere first we have to show admin product on top and then vendor product continue krni h apan ko"
      const seenIds = new Set();
      const adminProducts = [];
      const vendorProducts = [];

      // Add all Admin products first
      rawAdmin.forEach((p) => {
        const id = String(p._id || p.id);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          adminProducts.push(p);
        }
      });

      // Process public products: if admin and not seen yet, add to Admin list; if vendor, add to Vendor list
      rawPublic.forEach((p) => {
        const id = String(p._id || p.id);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          if (p.isAdminProduct) {
            adminProducts.push(p);
          } else {
            vendorProducts.push(p);
          }
        }
      });

      // Strict Ordering: ALL ADMIN PRODUCTS ON TOP, THEN VENDOR PRODUCTS
      const unified = [...adminProducts, ...vendorProducts];

      return {
        products: unified,
        adminProducts,
        vendorProducts,
        total: unified.length,
      };
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch products');
    }
  }
);

export const fetchFeaturedProducts = createAsyncThunk(
  'customer/fetchFeaturedProducts',
  async (params = {}, { rejectWithValue }) => {
    try {
      return await customerApi.getFeaturedProducts(params);
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch featured products');
    }
  }
);

export const fetchProductDetail = createAsyncThunk(
  'customer/fetchProductDetail',
  async (payload, { rejectWithValue }) => {
    const id = typeof payload === 'object' ? (payload.id || payload._id) : payload;
    const knownOwner = typeof payload === 'object' ? (payload.owner || payload.createdBy) : null;
    const isLuxury = typeof payload === 'object' ? Boolean(payload.isLuxury || payload.storeType === 'luxury') : false;

    try {
      // 0. If known luxury product, call /api/luxury/products/:id directly
      if (isLuxury || knownOwner === 'luxury') {
        try {
          const luxRes = await customerApi.getLuxuryProductById(id);
          const item = luxRes?.data?.data || luxRes?.data || luxRes;
          if (item && (item._id || item.id)) {
            return {
              ...item,
              isLuxury: true,
              storeType: 'luxury',
              isAdminProduct: Boolean(item.isAdminProduct || item.owner === 'admin' || item.createdBy === 'admin'),
              isVendorProduct: Boolean(item.isVendorProduct || item.owner === 'vendor' || item.createdBy === 'vendor' || item.vendor),
              owner: item.owner || (item.vendor ? 'vendor' : 'admin'),
              createdBy: item.createdBy || (item.vendor ? 'vendor' : 'admin'),
            };
          }
        } catch (_) {}
      }

      // 1. If known vendor product, call /api/products/:id directly
      if (knownOwner === 'vendor') {
        const prodRes = await customerApi.getProductById(id);
        const item = prodRes?.data || prodRes;
        return {
          ...item,
          isAdminProduct: false,
          isVendorProduct: true,
          owner: 'vendor',
          createdBy: 'vendor',
        };
      }

      // 2. If known admin product, call /api/store/products/:id directly
      if (knownOwner === 'admin') {
        const storeRes = await customerApi.getStoreProductById(id);
        const item = storeRes?.data || storeRes;
        return {
          ...item,
          isAdminProduct: true,
          isVendorProduct: false,
          owner: 'admin',
          createdBy: 'admin',
        };
      }

      // 3. If owner is not predetermined, try store product first, then standard product, then luxury product
      try {
        const storeRes = await customerApi.getStoreProductById(id);
        const item = storeRes?.data || storeRes;
        if (item && (item._id || item.id)) {
          return {
            ...item,
            isAdminProduct: true,
            isVendorProduct: false,
            owner: 'admin',
            createdBy: 'admin',
          };
        }
      } catch {
        // Fallback to /api/products/:id
      }

      try {
        const prodRes = await customerApi.getProductById(id);
        const item = prodRes?.data || prodRes;
        if (item && (item._id || item.id)) {
          const isVendor = Boolean(
            item?.isVendorProduct ||
            item?.owner === 'vendor' ||
            item?.createdBy === 'vendor' ||
            item?.vendor ||
            item?.vendorId ||
            item?.brand === 'VendorBrand'
          );
          return {
            ...item,
            isAdminProduct: !isVendor,
            isVendorProduct: isVendor,
            owner: isVendor ? 'vendor' : 'admin',
            createdBy: isVendor ? 'vendor' : 'admin',
          };
        }
      } catch {
        // Fallback to luxury endpoint
      }

      // 4. Fallback to /api/luxury/products/:id
      const luxRes = await customerApi.getLuxuryProductById(id);
      const item = luxRes?.data?.data || luxRes?.data || luxRes;
      if (item && (item._id || item.id)) {
        return {
          ...item,
          isLuxury: true,
          storeType: 'luxury',
          isAdminProduct: Boolean(item.isAdminProduct || item.owner === 'admin' || item.createdBy === 'admin'),
          isVendorProduct: Boolean(item.isVendorProduct || item.owner === 'vendor' || item.createdBy === 'vendor' || item.vendor),
          owner: item.owner || (item.vendor ? 'vendor' : 'admin'),
          createdBy: item.createdBy || (item.vendor ? 'vendor' : 'admin'),
        };
      }

      throw new Error('Product not found');
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch product details');
    }
  }
);

export const fetchCategorySubcategories = createAsyncThunk(
  'customer/fetchCategorySubcategories',
  async (categoryId, { rejectWithValue }) => {
    try {
      let res;
      try {
        res = await customerApi.getCategorySubcategories(categoryId);
        const list = res?.data?.subcategories || res?.data || res?.subcategories || (Array.isArray(res) ? res : []);
        if (Array.isArray(list) && list.length > 0) {
          return { categoryId, data: res };
        }
      } catch (_) {}

      // Fallback to admin category subcategories endpoint only if admin token is actively held
      if (typeof window !== 'undefined' && localStorage.getItem('admin_token')) {
        try {
          const adminRes = await axiosClient.get(API_ENDPOINTS.ADMIN.CATEGORIES.SUBCATEGORIES(categoryId), {
            skipToast: true,
            skipAuthRedirect: true,
          });
          const list = adminRes?.data?.subcategories || adminRes?.data || adminRes?.subcategories || (Array.isArray(adminRes) ? adminRes : []);
          if (Array.isArray(list) && list.length > 0) {
            return { categoryId, data: adminRes };
          }
        } catch (_) {}

        // Fallback to admin subcategories list with categoryId query
        try {
          const adminSubRes = await axiosClient.get(API_ENDPOINTS.ADMIN.SUBCATEGORIES.LIST, {
            params: { categoryId },
            skipToast: true,
            skipAuthRedirect: true,
          });
          return { categoryId, data: adminSubRes };
        } catch (_) {}
      }

      return { categoryId, data: res || [] };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchProductVariants = createAsyncThunk(
  'customer/fetchProductVariants',
  async (productId, { rejectWithValue }) => {
    try {
      const getItems = (r) => {
        if (!r) return [];
        if (Array.isArray(r)) return r;
        if (Array.isArray(r.data)) return r.data;
        if (Array.isArray(r.variants)) return r.variants;
        if (Array.isArray(r.items)) return r.items;
        if (Array.isArray(r.data?.variants)) return r.data.variants;
        if (Array.isArray(r.data?.items)) return r.data.items;
        return [];
      };

      // 1. Try public storefront variants
      let list = [];
      try {
        const res = await customerApi.getProductVariants(productId);
        list = getItems(res);
      } catch (_) {}

      // 2. If empty and admin token exists, try admin variants endpoint
      if (list.length === 0 && localStorage.getItem('admin_token')) {
        try {
          const adminRes = await axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.VARIANTS(productId));
          list = getItems(adminRes);
        } catch (_) {}
      }

      // 3. If still empty and vendor token exists, try vendor variants endpoint
      if (list.length === 0 && localStorage.getItem('vendor_token')) {
        try {
          const vendorRes = await axiosClient.get(API_ENDPOINTS.VENDOR.PRODUCT_VARIANTS(productId));
          list = getItems(vendorRes);
        } catch (_) {}
      }

      return { productId, variants: list };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerCategories = createAsyncThunk(
  'customer/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const res = await customerApi.getCategories();
      const list = res?.data?.categories || res?.data || res?.categories || (Array.isArray(res) ? res : []);
      if (!Array.isArray(list) || list.length === 0) {
        if (typeof window !== 'undefined' && localStorage.getItem('admin_token')) {
          try {
            const adminRes = await axiosClient.get(API_ENDPOINTS.ADMIN.CATEGORIES.LIST, {
              skipToast: true,
              skipAuthRedirect: true,
            });
            const adminList = adminRes?.data?.categories || adminRes?.data || adminRes?.categories || (Array.isArray(adminRes) ? adminRes : []);
            if (Array.isArray(adminList) && adminList.length > 0) {
              return adminRes;
            }
          } catch (_) {}
        }
      }
      return res;
    } catch (err) {
      if (typeof window !== 'undefined' && localStorage.getItem('admin_token')) {
        try {
          const adminRes = await axiosClient.get(API_ENDPOINTS.ADMIN.CATEGORIES.LIST, {
            skipToast: true,
            skipAuthRedirect: true,
          });
          return adminRes;
        } catch (_) {}
      }
      return rejectWithValue(err.message);
    }
  }
);

export const fetchHomeCategories = createAsyncThunk(
  'customer/fetchHomeCategories',
  async (_, { rejectWithValue }) => {
    try {
      return await customerApi.getHomeCategories();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerBanners = createAsyncThunk(
  'customer/fetchBanners',
  async (params, { rejectWithValue }) => {
    try {
      const queryParams = typeof params === 'string' ? { type: params } : (params || {});
      const res = await customerApi.getBanners(queryParams);
      return {
        type: queryParams.type || 'all',
        data: res,
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchFoundersDrops = createAsyncThunk(
  'customer/fetchFoundersDrops',
  async (_, { rejectWithValue }) => {
    try {
      return await customerApi.getFoundersDrops();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Addresses)
// ============================================================================

export const fetchCustomerAddresses = createAsyncThunk(
  'customer/fetchAddresses',
  async (_, { rejectWithValue }) => {
    try {
      return await customerApi.getAddresses();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createCustomerAddress = createAsyncThunk(
  'customer/createAddress',
  async (data, { rejectWithValue }) => {
    try {
      return await customerApi.createAddress(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateCustomerAddress = createAsyncThunk(
  'customer/updateAddress',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await customerApi.updateAddress(id, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const setCustomerDefaultAddress = createAsyncThunk(
  'customer/setDefaultAddress',
  async (id, { rejectWithValue }) => {
    try {
      return await customerApi.setDefaultAddress(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteCustomerAddress = createAsyncThunk(
  'customer/deleteAddress',
  async (id, { rejectWithValue }) => {
    try {
      await customerApi.deleteAddress(id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Wishlist)
// ============================================================================

export const fetchCustomerWishlist = createAsyncThunk(
  'customer/fetchWishlist',
  async (params, { rejectWithValue }) => {
    try {
      return await customerApi.getWishlist(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const toggleCustomerWishlist = createAsyncThunk(
  'customer/toggleWishlist',
  async (payload, { rejectWithValue }) => {
    try {
      const passedProduct = payload?.product || (typeof payload === 'object' ? payload : null);
      const targetId = getWishlistProductId(payload);
      if (!targetId) {
        return rejectWithValue('Missing valid product ID');
      }
      const config = payload?.skipToast ? { skipToast: true } : {};
      const res =
        payload?.mode === 'add'
          ? await customerApi.addToWishlist(payload, config)
          : await customerApi.toggleWishlist(payload, config);
      return {
        ...res,
        product: passedProduct,
        productId: targetId,
      };
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message || 'Failed to update wishlist');
    }
  }
);

export const removeFromCustomerWishlist = createAsyncThunk(
  'customer/removeFromWishlist',
  async (payloadOrId, { rejectWithValue }) => {
    try {
      const config = typeof payloadOrId === 'object' && payloadOrId?.skipToast ? { skipToast: true } : {};
      const res = await customerApi.removeFromWishlist(payloadOrId, config);
      return res;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message || 'Failed to remove from wishlist');
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Orders)
// ============================================================================

export const previewCustomerOrder = createAsyncThunk(
  'customer/previewOrder',
  async (payload, { rejectWithValue }) => {
    try {
      return await customerApi.previewOrder(payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const placeCustomerOrder = createAsyncThunk(
  'customer/placeOrder',
  async (orderData, { rejectWithValue }) => {
    try {
      return await customerApi.placeOrder(orderData);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchOrders = createAsyncThunk(
  'customer/fetchOrders',
  async (params, { rejectWithValue }) => {
    try {
      return await customerApi.getOrders(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerOrderDetail = createAsyncThunk(
  'customer/fetchOrderDetail',
  async (id, { rejectWithValue }) => {
    try {
      return await customerApi.getOrderById(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const cancelCustomerOrder = createAsyncThunk(
  'customer/cancelOrder',
  async ({ orderId, itemId, reason }, { rejectWithValue }) => {
    try {
      return await customerApi.cancelOrder(orderId, { itemId, reason });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerSubOrders = createAsyncThunk(
  'customer/fetchSubOrders',
  async (id, { rejectWithValue }) => {
    try {
      return await customerApi.getOrderSubOrders(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerOrderTracking = createAsyncThunk(
  'customer/fetchOrderTracking',
  async (id, { rejectWithValue }) => {
    try {
      return await customerApi.getOrderTracking(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Reviews)
// ============================================================================

export const fetchProductReviews = createAsyncThunk(
  'customer/fetchProductReviews',
  async ({ productId, params }, { rejectWithValue }) => {
    try {
      const res = await customerApi.getProductReviews(productId, params);
      return { productId, data: res };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchReviewStatus = createAsyncThunk(
  'customer/fetchReviewStatus',
  async (productId, { rejectWithValue }) => {
    try {
      return await customerApi.getReviewStatus(productId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createProductReview = createAsyncThunk(
  'customer/createProductReview',
  async ({ productId, data }, { rejectWithValue }) => {
    try {
      const res = await customerApi.createReview(productId, data);
      return { productId, review: res };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateProductReview = createAsyncThunk(
  'customer/updateProductReview',
  async ({ reviewId, data }, { rejectWithValue }) => {
    try {
      return await customerApi.updateReview(reviewId, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteProductReview = createAsyncThunk(
  'customer/deleteProductReview',
  async (reviewId, { rejectWithValue }) => {
    try {
      await customerApi.deleteReview(reviewId);
      return reviewId;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Wallet, KYC & Promoter)
// ============================================================================

export const fetchCustomerWallet = createAsyncThunk(
  'customer/fetchWallet',
  async (params, { rejectWithValue }) => {
    try {
      return await customerApi.getWallet(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const withdrawCustomerWallet = createAsyncThunk(
  'customer/withdrawWallet',
  async (payload, { rejectWithValue }) => {
    try {
      return await customerApi.withdraw(payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerKyc = createAsyncThunk(
  'customer/fetchKyc',
  async (_, { rejectWithValue }) => {
    try {
      return await customerApi.getUserKyc();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const submitCustomerKyc = createAsyncThunk(
  'customer/submitKyc',
  async (payload, { rejectWithValue }) => {
    try {
      return await customerApi.submitUserKyc(payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerPromoterOverview = createAsyncThunk(
  'customer/fetchPromoterOverview',
  async (_, { rejectWithValue }) => {
    try {
      return await customerApi.getPromoterOverview();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerPromoterNetwork = createAsyncThunk(
  'customer/fetchPromoterNetwork',
  async (_, { rejectWithValue }) => {
    try {
      return await customerApi.getPromoterNetwork();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchCustomerPromoterIncome = createAsyncThunk(
  'customer/fetchPromoterIncome',
  async (params, { rejectWithValue }) => {
    try {
      return await customerApi.getPromoterIncome(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ============================================================================
// LUXURY STORE ASYNC THUNKS
// ============================================================================

export const fetchLuxuryCategories = createAsyncThunk(
  'customer/fetchLuxuryCategories',
  async (params = { type: 'luxury' }, { rejectWithValue }) => {
    try {
      const response = await customerApi.getLuxuryCategories(params);
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch luxury categories');
    }
  }
);

export const fetchLuxurySubcategories = createAsyncThunk(
  'customer/fetchLuxurySubcategories',
  async (categoryId, { rejectWithValue }) => {
    try {
      const response = await customerApi.getLuxurySubcategories(categoryId);
      return {
        categoryId,
        data: response.data?.data || response.data || response,
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch luxury subcategories');
    }
  }
);

export const fetchLuxuryProducts = createAsyncThunk(
  'customer/fetchLuxuryProducts',
  async (params, { rejectWithValue }) => {
    try {
      const response = await customerApi.getLuxuryProducts(params);
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch luxury products');
    }
  }
);

export const fetchLuxuryFeaturedProducts = createAsyncThunk(
  'customer/fetchLuxuryFeaturedProducts',
  async (params, { rejectWithValue }) => {
    try {
      // Guide 8.2: GET /api/luxury/products?isFeatured=true|featured=true
      // Fetch all eligible featured products (vendor + admin) without artificially low limit
      const query = {
        limit: 20,
        isFeatured: true,
        featured: true,
        ...(params || {}),
      };
      const response = await customerApi.getLuxuryProducts(query);
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch luxury featured products');
    }
  }
);

export const fetchLuxuryProductDetail = createAsyncThunk(
  'customer/fetchLuxuryProductDetail',
  async (id, { rejectWithValue }) => {
    try {
      const response = await customerApi.getLuxuryProductById(id);
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch luxury product detail');
    }
  }
);
