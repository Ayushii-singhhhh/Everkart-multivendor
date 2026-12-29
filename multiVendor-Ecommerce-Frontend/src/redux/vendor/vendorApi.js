// src/redux/vendor/vendorApi.js
import { useState, useEffect, useCallback } from 'react';
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';

// ============================================================================
// RAW VENDOR API SERVICE
// ============================================================================

export const vendorApi = {
  // 0. Vendor Authentication & Onboarding
  login: (credentials) => axiosClient.post(API_ENDPOINTS.VENDOR.LOGIN, credentials),
  register: (data) => axiosClient.post(API_ENDPOINTS.VENDOR.REGISTER, data),

  // 1. Profile & Compliance KYC
  getMyProfile: () => axiosClient.get(API_ENDPOINTS.VENDOR.PROFILE),
  updateMyProfile: (data) => axiosClient.patch(API_ENDPOINTS.VENDOR.UPDATE_PROFILE, data),
  getKYC: () => axiosClient.get(API_ENDPOINTS.VENDOR.KYC),
  submitKYC: (formData) => axiosClient.post(API_ENDPOINTS.VENDOR.KYC, formData),
  updateKYC: (formData) => axiosClient.patch(API_ENDPOINTS.VENDOR.UPDATE_KYC, formData),

  // 2. Categories & Subcategories Inspection (Synced with Admin platform taxonomy)
  getCategories: async (params) => {
    const extractCatArray = (res) => {
      const candidate =
        res?.data?.categories ||
        res?.data?.items ||
        res?.data?.data ||
        res?.data ||
        res?.categories ||
        (Array.isArray(res) ? res : []);
      return Array.isArray(candidate) ? candidate : [];
    };

    // Fetch vendor-scoped categories AND full active platform categories in parallel.
    // /api/vendor/categories may only return categories the vendor already listed in (e.g. 1 item),
    // so merging with /api/categories ensures all Admin-created categories are available when creating listings.
    const [vendorRes, publicRes] = await Promise.allSettled([
      axiosClient.get(API_ENDPOINTS.VENDOR.CATEGORIES, { params, skipToast: true }),
      axiosClient.get('/api/categories', { params, skipToast: true }),
    ]);

    const vendorCats = vendorRes.status === 'fulfilled' ? extractCatArray(vendorRes.value) : [];
    const publicCats = publicRes.status === 'fulfilled' ? extractCatArray(publicRes.value) : [];

    const merged = [];
    const seenKeys = new Set();
    [...publicCats, ...vendorCats].forEach((c) => {
      if (!c || typeof c !== 'object') return;
      const cid = c._id || c.id;
      const cname = c.name || c.title;
      const key = String(cid || cname || '').trim().toLowerCase();
      if (key && !seenKeys.has(key)) {
        seenKeys.add(key);
        merged.push(c);
      }
    });

    if (merged.length > 0) {
      return { data: merged, categories: merged };
    }

    // Fallback to admin categories list if accessible
    try {
      const res = await axiosClient.get('/api/admin/categories', { params, skipToast: true });
      const items = extractCatArray(res);
      if (items.length > 0) {
        return { data: items, categories: items };
      }
    } catch (_) {}

    return { data: [], categories: [] };
  },

  getSubcategories: async (categoryId, params) => {
    // 1. If categoryId given, try vendor endpoint first, then public endpoint
    if (categoryId) {
      try {
        const res = await axiosClient.get(API_ENDPOINTS.VENDOR.SUBCATEGORIES(categoryId), { params, skipToast: true });
        const items =
          res?.data?.subcategories ||
          res?.data?.items ||
          res?.data?.data ||
          res?.data ||
          res?.subcategories ||
          (Array.isArray(res) ? res : []);
        if (Array.isArray(items) && items.length > 0) {
          return res;
        }
      } catch (_) {}

      try {
        const res = await axiosClient.get(`/api/categories/${categoryId}/subcategories`, { params, skipToast: true });
        const items =
          res?.data?.subcategories ||
          res?.data?.items ||
          res?.data?.data ||
          res?.data ||
          res?.subcategories ||
          (Array.isArray(res) ? res : []);
        if (Array.isArray(items) && items.length > 0) {
          return res;
        }
      } catch (_) {}

      try {
        const res = await axiosClient.get(`/api/admin/categories/${categoryId}/subcategories`, { params, skipToast: true });
        const items =
          res?.data?.subcategories ||
          res?.data?.items ||
          res?.data?.data ||
          res?.data ||
          res?.subcategories ||
          (Array.isArray(res) ? res : []);
        if (Array.isArray(items) && items.length > 0) {
          return res;
        }
      } catch (_) {}

      return { data: [], subcategories: [], items: [] };
    }

    // 2. If NO categoryId given, fetch categories and then their subcategories per category
    // (Never call GET /api/subcategories directly as that flat route does not exist on the backend)
    try {
      const catRes = await vendorApi.getCategories(params);
      const cats =
        catRes?.data?.categories ||
        catRes?.data?.items ||
        catRes?.data?.data ||
        catRes?.data ||
        (Array.isArray(catRes) ? catRes : []);

      if (Array.isArray(cats) && cats.length > 0) {
        // Check if categories already contain embedded subcategories
        const embedded = [];
        cats.forEach((c) => {
          if (Array.isArray(c.subcategories) && c.subcategories.length > 0) {
            c.subcategories.forEach((s) => {
              embedded.push({
                ...s,
                categoryId: c._id || c.id,
                parentCategory: c.name,
              });
            });
          }
        });

        if (embedded.length > 0) {
          return { data: embedded, subcategories: embedded, items: embedded };
        }

        // Fetch subcategories per category in parallel via valid /api/categories/:id/subcategories
        const subPromises = cats.map((c) =>
          axiosClient
            .get(`/api/categories/${c._id || c.id}/subcategories`, { skipToast: true })
            .catch(() => ({ data: [] }))
        );
        const subResults = await Promise.all(subPromises);
        const combined = [];
        subResults.forEach((r, i) => {
          const cat = cats[i];
          const list =
            r?.data?.subcategories ||
            r?.data?.items ||
            r?.data?.data ||
            r?.data ||
            (Array.isArray(r) ? r : []);
          if (Array.isArray(list)) {
            list.forEach((sub) => {
              combined.push({
                ...sub,
                categoryId: cat?._id || cat?.id,
                parentCategory: cat?.name,
              });
            });
          }
        });

        if (combined.length > 0) {
          try {
            localStorage.setItem('admin_subcategories', JSON.stringify(combined));
          } catch (_) {}
          return { data: combined, subcategories: combined, items: combined };
        }
      }
    } catch (_) {}

    // 3. Fallback to localStorage cached subcategories
    try {
      const cached = localStorage.getItem('admin_subcategories') || localStorage.getItem('platform_subcategories');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return { data: parsed, subcategories: parsed, items: parsed };
        }
      }
    } catch (_) {}

    return { data: [], subcategories: [], items: [] };
  },

  // 3. Products
  getProducts: (params) => axiosClient.get(API_ENDPOINTS.VENDOR.PRODUCTS, { params }),
  getProductById: (id) => axiosClient.get(API_ENDPOINTS.VENDOR.PRODUCT_DETAIL(id)),
  createProduct: (data) => axiosClient.post(API_ENDPOINTS.VENDOR.PRODUCTS, data),
  updateProduct: (id, data, config = {}) => axiosClient.patch(API_ENDPOINTS.VENDOR.PRODUCT_DETAIL(id), data, config),
  deleteProduct: (id) => axiosClient.delete(API_ENDPOINTS.VENDOR.PRODUCT_DETAIL(id)),
  submitProductForApproval: (id, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.PRODUCT_SUBMIT(id), {}, config),
  requestLuxury: (id, data) =>
    axiosClient.post(API_ENDPOINTS.VENDOR.LUXURY_REQUEST(id), data),
  cancelLuxuryRequest: (id) =>
    axiosClient.delete(API_ENDPOINTS.VENDOR.LUXURY_REQUEST(id)),

  // 4. Product Variants
  getProductVariants: (productId) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.PRODUCT_VARIANTS(productId)),
  addProductVariant: (productId, data) =>
    axiosClient.post(API_ENDPOINTS.VENDOR.PRODUCT_VARIANTS(productId), data),
  getVariantById: (variantId) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.VARIANT_DETAIL(variantId)),
  updateVariant: (variantId, data) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.VARIANT_DETAIL(variantId), data),
  deleteVariant: (variantId) =>
    axiosClient.delete(API_ENDPOINTS.VENDOR.VARIANT_DETAIL(variantId)),

  // 5. Vendor Orders (Parent Orders scoped to vendor)
  getOrders: (params, config = {}) => axiosClient.get(API_ENDPOINTS.VENDOR.ORDERS, { params, ...config }),
  getOrderById: (id, config = {}) => axiosClient.get(API_ENDPOINTS.VENDOR.ORDER_DETAIL(id), config),
  updateOrderItemStatus: (orderId, itemId, payload, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.UPDATE_ORDER_ITEM_STATUS(orderId, itemId), payload, config),
  sendItemToAdminWarehouse: (orderId, itemIds, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.ORDER_SEND_TO_ADMIN(orderId), { itemIds }, config),
  markOrderAlreadyInWarehouse: (orderId, itemIds, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.ORDER_ALREADY_IN_WAREHOUSE(orderId), itemIds ? { itemIds } : {}, config),
  markItemAlreadyInWarehouse: (orderId, itemIds, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.ORDER_ALREADY_IN_WAREHOUSE(orderId), { itemIds }, config),

  // 6. Vendor Orders / Sub-orders & Tracking
  getVendorOrders: (params) => axiosClient.get(API_ENDPOINTS.VENDOR.VENDOR_ORDERS, { params }),
  getVendorOrderDetail: (id) => axiosClient.get(API_ENDPOINTS.VENDOR.VENDOR_ORDER_DETAIL(id)),
  updateVendorOrderStatus: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.VENDOR_ORDER_STATUS(id), payload),
  updateVendorOrderTracking: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.VENDOR_ORDER_TRACKING(id), payload),
  addVendorOrderEvent: (id, payload) =>
    axiosClient.post(API_ENDPOINTS.VENDOR.VENDOR_ORDER_EVENTS(id), payload),

  // 7. Wallet & Payouts (Guide 5.8)
  getWallet: (params) => axiosClient.get(API_ENDPOINTS.VENDOR.WALLET, { params }),
  getPayouts: (params) => axiosClient.get(API_ENDPOINTS.VENDOR.PAYOUTS, { params }),

  // 8. Dashboard Stats & Sales Analytics
  getDashboardStats: (params) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.DASHBOARD_STATS, { params }),
  getSalesAnalytics: (params) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.SALES_ANALYTICS, { params }),

  // 9. Vendor Influencer Hiring & Tenders Flow
  getHireInfluencers: (params) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.HIRE_INFLUENCERS, { params }),
  getInfluencerSales: (params) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.INFLUENCER_SALES, { params }),
  createTender: (payload) =>
    axiosClient.post(API_ENDPOINTS.VENDOR.TENDERS, payload),
  getTenders: (params) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.TENDERS, { params }),
  getTenderDetail: (id) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.TENDER_DETAIL(id)),
  cancelTender: (id, payload = {}) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.TENDER_CANCEL(id), payload),
  reviewTender: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.VENDOR.TENDER_REVIEW(id), payload),
  // Placeholder for Hire-by-Admin when backend endpoint is ready
  hireByAdmin: (payload) =>
    axiosClient.post(API_ENDPOINTS.VENDOR.HIRE_BY_ADMIN, payload),
};

// ============================================================================
// ASYNC THUNKS (Vendor Portal)
// ============================================================================

export const loginVendor = createAsyncThunk(
  'vendor/loginVendor',
  async (credentials, { rejectWithValue }) => {
    try {
      const payload = {
        email: (credentials.email || credentials.identifier || '').trim().toLowerCase(),
        password: credentials.password,
      };
      const response = await vendorApi.login(payload);
      const data = response?.data || response;
      const token =
        data?.token ||
        data?.accessToken ||
        data?.jwt ||
        response?.token;
      const vendorRaw =
        data?.vendor ||
        data?.user ||
        response?.vendor ||
        (typeof data === 'object' && !data?.token ? data : {});

      const vendor = {
        ...vendorRaw,
        name: vendorRaw?.vendorName || vendorRaw?.companyName || vendorRaw?.name || 'Vendor Maison',
        role: 'VENDOR',
      };

      if (token) {
        localStorage.setItem('vendor_token', token);
        localStorage.setItem('vendor_user', JSON.stringify(vendor));
      }
      return { token, user: vendor, vendor };
    } catch (err) {
      const respData = err?.response?.data;
      const serverMessage =
        respData?.message ||
        respData?.error ||
        respData?.msg ||
        (typeof respData === 'string' ? respData : null);

      return rejectWithValue(
        serverMessage || err?.message || 'Vendor authentication failed'
      );
    }
  }
);

export const registerVendor = createAsyncThunk(
  'vendor/registerVendor',
  async (registrationData, { rejectWithValue }) => {
    try {
      const payload = {
        companyName: (registrationData.companyName || '').trim(),
        vendorName: (registrationData.vendorName || '').trim(),
        email: (registrationData.email || '').trim().toLowerCase(),
        phone: (registrationData.phone || '').trim(),
        password: registrationData.password,
        state: (registrationData.state || '').trim(),
        city: (registrationData.city || '').trim(),
        pincode: (registrationData.pincode || '').trim(),
      };
      const response = await vendorApi.register(payload);
      const data = response?.data || response;
      const token =
        data?.token ||
        data?.accessToken ||
        data?.jwt ||
        response?.token;
      const vendorRaw =
        data?.vendor ||
        data?.user ||
        response?.vendor ||
        (typeof data === 'object' && !data?.token ? data : {});

      const vendor = {
        ...vendorRaw,
        name: vendorRaw?.vendorName || vendorRaw?.companyName || vendorRaw?.name || 'Vendor Maison',
        role: 'VENDOR',
      };

      if (token) {
        localStorage.setItem('vendor_token', token);
        localStorage.setItem('vendor_user', JSON.stringify(vendor));
      }
      return { token, user: vendor, vendor };
    } catch (err) {
      const respData = err?.response?.data;
      const serverMessage =
        (Array.isArray(respData?.errors)
          ? respData.errors
              .map((e) => (typeof e === 'string' ? e : e?.msg || e?.message || e?.error || JSON.stringify(e)))
              .join(' • ')
          : null) ||
        respData?.message ||
        respData?.error ||
        respData?.msg ||
        (typeof respData === 'string' ? respData : null);

      if (err?.response?.status === 422) {
        return rejectWithValue(
          serverMessage ||
          'Validation failed: Please ensure phone is a valid 10-digit Indian number (starts with 6-9) and email is unique.'
        );
      }

      if (err?.response?.status === 500) {
        return rejectWithValue(
          serverMessage ||
          'Server encountered an error creating this vendor account. If this email or phone is already registered, please switch to Sign In.'
        );
      }
      return rejectWithValue(
        serverMessage || err?.message || 'Vendor registration failed'
      );
    }
  }
);

export const fetchVendorProfile = createAsyncThunk(
  'vendor/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      return await vendorApi.getMyProfile();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateVendorProfile = createAsyncThunk(
  'vendor/updateProfile',
  async (data, { rejectWithValue }) => {
    try {
      return await vendorApi.updateMyProfile(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorKYC = createAsyncThunk(
  'vendor/fetchKYC',
  async (_, { rejectWithValue }) => {
    try {
      return await vendorApi.getKYC();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const submitVendorKYC = createAsyncThunk(
  'vendor/submitKYC',
  async (formData, { rejectWithValue }) => {
    try {
      return await vendorApi.submitKYC(formData);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateVendorKYC = createAsyncThunk(
  'vendor/updateKYC',
  async (formData, { rejectWithValue }) => {
    try {
      return await vendorApi.updateKYC(formData);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorCategories = createAsyncThunk(
  'vendor/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      return await vendorApi.getCategories();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorSubcategories = createAsyncThunk(
  'vendor/fetchSubcategories',
  async (categoryId, { rejectWithValue }) => {
    try {
      return await vendorApi.getSubcategories(categoryId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorProducts = createAsyncThunk(
  'vendor/fetchProducts',
  async (params, { rejectWithValue }) => {
    try {
      return await vendorApi.getProducts(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorProductById = createAsyncThunk(
  'vendor/fetchProductById',
  async (id, { rejectWithValue }) => {
    try {
      return await vendorApi.getProductById(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createVendorProduct = createAsyncThunk(
  'vendor/createProduct',
  async (data, { rejectWithValue }) => {
    try {
      return await vendorApi.createProduct(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateVendorProduct = createAsyncThunk(
  'vendor/updateProduct',
  async ({ id, data, productData }, { rejectWithValue }) => {
    try {
      return await vendorApi.updateProduct(id, data || productData);
    } catch (err) {
      return rejectWithValue({
        message:
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.response?.data?.errors?.[0]?.message ||
          err?.message ||
          'Failed to update product',
        status: err?.response?.status,
      });
    }
  }
);

export const deleteVendorProduct = createAsyncThunk(
  'vendor/deleteProduct',
  async (id, { rejectWithValue }) => {
    try {
      await vendorApi.deleteProduct(id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const submitVendorProductForApproval = createAsyncThunk(
  'vendor/submitProductForApproval',
  async (id, { rejectWithValue }) => {
    try {
      return await vendorApi.submitProductForApproval(id, { skipToast: true });
    } catch (err) {
      return rejectWithValue({
        message:
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.response?.data?.errors?.[0]?.message ||
          err?.message ||
          'Failed to submit product for approval',
        status: err?.response?.status,
      });
    }
  }
);

export const fetchVendorProductVariants = createAsyncThunk(
  'vendor/fetchProductVariants',
  async (productId, { rejectWithValue }) => {
    try {
      return await vendorApi.getProductVariants(productId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addVendorProductVariant = createAsyncThunk(
  'vendor/addProductVariant',
  async ({ productId, data }, { rejectWithValue }) => {
    try {
      return await vendorApi.addProductVariant(productId, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateVendorProductVariant = createAsyncThunk(
  'vendor/updateProductVariant',
  async ({ variantId, data }, { rejectWithValue }) => {
    try {
      return await vendorApi.updateVariant(variantId, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteVendorProductVariant = createAsyncThunk(
  'vendor/deleteProductVariant',
  async (variantId, { rejectWithValue }) => {
    try {
      await vendorApi.deleteVariant(variantId);
      return variantId;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorOrders = createAsyncThunk(
  'vendor/fetchOrders',
  async (params, { rejectWithValue }) => {
    try {
      const { _config, ...queryParams } = params && typeof params === 'object' ? params : {};
      return await vendorApi.getOrders(
        Object.keys(queryParams).length > 0 ? queryParams : undefined,
        _config || {}
      );
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorOrderDetail = createAsyncThunk(
  'vendor/fetchOrderDetail',
  async (id, { rejectWithValue }) => {
    try {
      return await vendorApi.getOrderById(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateVendorOrderItemStatus = createAsyncThunk(
  'vendor/updateOrderItemStatus',
  async ({ orderId, itemId, payload, config = {} }, { rejectWithValue }) => {
    try {
      return await vendorApi.updateOrderItemStatus(orderId, itemId, payload, config);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const sendItemToWarehouse = createAsyncThunk(
  'vendor/sendToWarehouse',
  async ({ orderId, itemIds, config = {} }, { rejectWithValue }) => {
    try {
      return await vendorApi.sendItemToAdminWarehouse(orderId, itemIds, config);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const markItemAlreadyInWarehouse = createAsyncThunk(
  'vendor/alreadyInWarehouse',
  async ({ orderId, itemIds, config = {} }, { rejectWithValue }) => {
    try {
      return await vendorApi.markItemAlreadyInWarehouse(orderId, itemIds, config);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorVendorOrders = createAsyncThunk(
  'vendor/fetchVendorOrders',
  async (params, { rejectWithValue }) => {
    try {
      return await vendorApi.getVendorOrders(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorVendorOrderDetail = createAsyncThunk(
  'vendor/fetchVendorOrderDetail',
  async (id, { rejectWithValue }) => {
    try {
      return await vendorApi.getVendorOrderDetail(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateVendorVendorOrderStatus = createAsyncThunk(
  'vendor/updateVendorOrderStatus',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      return await vendorApi.updateVendorOrderStatus(id, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateVendorVendorOrderTracking = createAsyncThunk(
  'vendor/updateVendorOrderTracking',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      return await vendorApi.updateVendorOrderTracking(id, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addVendorVendorOrderEvent = createAsyncThunk(
  'vendor/addVendorOrderEvent',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      return await vendorApi.addVendorOrderEvent(id, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorWallet = createAsyncThunk(
  'vendor/fetchWallet',
  async (params, { rejectWithValue }) => {
    try {
      return await vendorApi.getWallet(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// Legacy Thunks
export const fetchVendorMetrics = createAsyncThunk(
  'vendor/fetchMetrics',
  async () => {
    return { grossSales: 0 };
  }
);

export const fetchVendorSettlements = createAsyncThunk(
  'vendor/fetchSettlements',
  async (_, { rejectWithValue }) => {
    try {
      return await vendorApi.getSettlements();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const requestVendorLuxury = createAsyncThunk(
  'vendor/requestLuxury',
  async ({ id, message }, { rejectWithValue }) => {
    try {
      const response = await vendorApi.requestLuxury(id, { message });
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const cancelVendorLuxuryRequest = createAsyncThunk(
  'vendor/cancelLuxuryRequest',
  async (id, { rejectWithValue }) => {
    try {
      const response = await vendorApi.cancelLuxuryRequest(id);
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

// ============================================================================
// DASHBOARD STATS & SALES ANALYTICS THUNKS & HOOKS
// ============================================================================

export const fetchVendorDashboardStats = createAsyncThunk(
  'vendor/fetchDashboardStats',
  async (params, { rejectWithValue }) => {
    try {
      const response = await vendorApi.getDashboardStats(params);
      return response.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch vendor dashboard stats'
      );
    }
  }
);

export const fetchVendorSalesAnalytics = createAsyncThunk(
  'vendor/fetchSalesAnalytics',
  async (params, { rejectWithValue }) => {
    try {
      const response = await vendorApi.getSalesAnalytics(params);
      return response.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch sales analytics'
      );
    }
  }
);

/**
 * Hook to fetch and refetch Vendor Dashboard Stats
 * @param {{ period?: string, b2bOnly?: boolean }} params
 */
export const useVendorDashboardStats = (params = {}) => {
  const { period = 'Today', b2bOnly = false } = params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await vendorApi.getDashboardStats({ period, b2bOnly });
      setData(res.data || res);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, [period, b2bOnly]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { data, loading, error, refetch: fetchStats };
};

/**
 * Hook to fetch and refetch Vendor Sales Analytics
 * @param {{ period?: string, b2bOnly?: boolean }} params
 */
export const useVendorSalesAnalytics = (params = {}) => {
  const { period = 'Today', b2bOnly = false } = params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await vendorApi.getSalesAnalytics({ period, b2bOnly });
      setData(res.data || res);
    } catch (err) {
      setError(
        err?.response?.data?.message || err?.message || 'Failed to load sales analytics'
      );
    } finally {
      setLoading(false);
    }
  }, [period, b2bOnly]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return { data, loading, error, refetch: fetchAnalytics };
};

// ============================================================================
// ASYNC THUNKS FOR VENDOR TENDER & INFLUENCER FLOW
// ============================================================================

export const fetchVendorHireInfluencers = createAsyncThunk(
  'vendor/fetchHireInfluencers',
  async (params, { rejectWithValue }) => {
    try {
      const res = await vendorApi.getHireInfluencers(params);
      return res?.data || res;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch influencers'
      );
    }
  }
);

export const createVendorTender = createAsyncThunk(
  'vendor/createTender',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await vendorApi.createTender(payload);
      return res?.data || res;
    } catch (err) {
      const errData = err?.response?.data;
      return rejectWithValue({
        status: err?.response?.status,
        message:
          (Array.isArray(errData?.errors) && errData.errors.map((e) => e.message).filter(Boolean).join('; ')) ||
          errData?.message ||
          err?.message ||
          'Failed to send tender',
        data: errData,
      });
    }
  }
);

export const fetchVendorTenders = createAsyncThunk(
  'vendor/fetchTenders',
  async (params, { rejectWithValue }) => {
    try {
      const res = await vendorApi.getTenders(params);
      return res?.data || res;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch tenders'
      );
    }
  }
);

export const fetchVendorTenderDetail = createAsyncThunk(
  'vendor/fetchTenderDetail',
  async (id, { rejectWithValue }) => {
    try {
      const res = await vendorApi.getTenderDetail(id);
      return res?.data || res;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch tender details'
      );
    }
  }
);

export const cancelVendorTender = createAsyncThunk(
  'vendor/cancelTender',
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      const res = await vendorApi.cancelTender(id, reason ? { reason } : {});
      return res?.data || res;
    } catch (err) {
      const errData = err?.response?.data;
      return rejectWithValue(
        errData?.message || err?.message || 'Failed to cancel tender'
      );
    }
  }
);

export const reviewVendorTender = createAsyncThunk(
  'vendor/reviewTender',
  async ({ id, action, note }, { rejectWithValue }) => {
    try {
      const payload = { action };
      if (note) payload.note = note;
      const res = await vendorApi.reviewTender(id, payload);
      return res?.data || res;
    } catch (err) {
      const errData = err?.response?.data;
      return rejectWithValue(
        errData?.message || err?.message || 'Failed to review tender'
      );
    }
  }
);
