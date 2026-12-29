// src/redux/admin/adminApi.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';

/**
 * Super Admin API Client Service
 * Directly maps to Luxury Ecommerce API Postman Collection
 */
// Temporary: live server update hone par legacy hata do.
const patchVendorKyc = async (vendorId, payload, config = {}) => {
  const requestConfig = {
    skipToast: true,
    ...config,
  };
  try {
    return await axiosClient.patch(
      API_ENDPOINTS.ADMIN.VENDORS.KYC_REVIEW(vendorId),
      payload,
      requestConfig
    );
  } catch (error) {
    if (error.response?.status === 404) {
      return await axiosClient.patch(
        API_ENDPOINTS.ADMIN.VENDORS.KYC_REVIEW_LEGACY(vendorId),
        payload,
        requestConfig
      );
    }
    throw error;
  }
};

export const adminApi = {
  // ================= 02 - Admin: Categories & Subcategories =================
  getCategories: async (params) => {
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.CATEGORIES.LIST, { params });
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        return await axiosClient.get('/api/categories', { params });
      }
      throw err;
    }
  },
  getCategoryById: async (id) => {
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.CATEGORIES.DETAIL(id));
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        return await axiosClient.get(`/api/categories/${id}`);
      }
      throw err;
    }
  },
  createCategory: async (data) => {
    return await axiosClient.post(API_ENDPOINTS.ADMIN.CATEGORIES.CREATE, data);
  },
  updateCategory: async (id, data) => {
    try {
      return await axiosClient.patch(API_ENDPOINTS.ADMIN.CATEGORIES.UPDATE(id), data);
    } catch (err) {
      if (err?.response?.status === 405) {
        return await axiosClient.put(API_ENDPOINTS.ADMIN.CATEGORIES.UPDATE(id), data);
      }
      throw err;
    }
  },
  deleteCategory: async (id) => {
    return await axiosClient.delete(API_ENDPOINTS.ADMIN.CATEGORIES.DELETE(id));
  },
  getCategorySubcategories: async (id) => {
    return await axiosClient.get(API_ENDPOINTS.ADMIN.CATEGORIES.SUBCATEGORIES(id));
  },

  getSubcategories: async (params) => {
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.SUBCATEGORIES.LIST, { params });
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        // If flat admin subcategories endpoint 404s, fetch categories and then each category's subcategories
        try {
          const catRes = await axiosClient.get('/api/categories');
          const cats = Array.isArray(catRes)
            ? catRes
            : catRes?.data?.items || catRes?.items || catRes?.data || [];
          if (cats.length > 0) {
            const subPromises = cats.map((c) =>
              axiosClient
                .get(`/api/categories/${c._id || c.id}/subcategories`)
                .catch(() => ({ data: [] }))
            );
            const allSubs = await Promise.all(subPromises);
            const combined = [];
            allSubs.forEach((res, i) => {
              const list = Array.isArray(res)
                ? res
                : res?.data?.items || res?.items || res?.data || [];
              list.forEach((sub) => {
                combined.push({
                  ...sub,
                  category: cats[i],
                  categoryId: cats[i]._id || cats[i].id,
                });
              });
            });
            return { data: combined, items: combined };
          }
        } catch (e3) {
          console.warn('Per-category fallback failed:', e3);
        }
      }
      throw err;
    }
  },
  getSubcategoryById: async (id) => {
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.SUBCATEGORIES.DETAIL(id));
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        return await axiosClient.get(`/api/subcategories/${id}`);
      }
      throw err;
    }
  },
  createSubcategory: async (data) => {
    return await axiosClient.post(API_ENDPOINTS.ADMIN.SUBCATEGORIES.CREATE, data);
  },
  updateSubcategory: async (id, data) => {
    try {
      return await axiosClient.patch(API_ENDPOINTS.ADMIN.SUBCATEGORIES.UPDATE(id), data);
    } catch (err) {
      if (err?.response?.status === 405) {
        return await axiosClient.put(API_ENDPOINTS.ADMIN.SUBCATEGORIES.UPDATE(id), data);
      }
      throw err;
    }
  },
  deleteSubcategory: async (id) => {
    return await axiosClient.delete(API_ENDPOINTS.ADMIN.SUBCATEGORIES.DELETE(id));
  },

  // ================= 02.1 - Catalog Management: Banners (api_documentation.md: POST /api/banners, GET /api/banners) =================
  getBanners: async (params) => {
    const silentConfig = { params, skipToast: true };
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.BANNERS.LIST, silentConfig);
    } catch {
      try {
        return await axiosClient.get(API_ENDPOINTS.ADMIN.BANNERS.PUBLIC_LIST, silentConfig);
      } catch {
        return { data: [] };
      }
    }
  },
  getBannerById: (id) => axiosClient.get(API_ENDPOINTS.ADMIN.BANNERS.DETAIL(id), { skipToast: true }),
  createBanner: (data) => axiosClient.post(API_ENDPOINTS.ADMIN.BANNERS.CREATE, data),
  updateBanner: (id, data) => axiosClient.patch(API_ENDPOINTS.ADMIN.BANNERS.UPDATE(id), data),
  deleteBanner: (id) => axiosClient.delete(API_ENDPOINTS.ADMIN.BANNERS.DELETE(id)),

  // ================= 03 - Admin: Products & Variants =================
  getProducts: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.LIST, { params }),
  getAdminOwnProducts: async (params) => {
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.OWN_PRODUCTS, { params });
    } catch {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.LIST, { params: { ...params, owner: 'admin' } });
    }
  },
  getAdminOwnProductDetail: (id) => axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.OWN_PRODUCT_DETAIL(id)),
  getFeaturedProducts: async (params) => {
    try {
      // Uses GET /api/products/featured as implemented by backend
      return await axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.FEATURED, { params });
    } catch {
      // Fallback to /api/admin/products?isFeatured=true
      return await axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.LIST, { params: { ...params, isFeatured: true } });
    }
  },
  updateFeaturedProducts: async (payload) => {
    const ids = Array.isArray(payload?.productIds)
      ? payload.productIds
      : [payload?.productId || payload?.id || payload?._id].filter(Boolean);

    const isFeatured = payload?.isFeatured !== false;

    if (ids.length > 0) {
      // Backend updates product featured status via PATCH /api/admin/products/:id with { isFeatured }
      const results = await Promise.allSettled(
        ids.map((prodId) =>
          axiosClient.patch(API_ENDPOINTS.ADMIN.PRODUCTS.UPDATE(prodId), {
            isFeatured,
            ...(payload?.featuredFrom ? { featuredFrom: payload.featuredFrom } : {}),
            ...(payload?.featuredTill ? { featuredTill: payload.featuredTill } : {}),
          })
        )
      );
      const fulfilled = results.find((r) => r.status === 'fulfilled');
      if (fulfilled) {
        return fulfilled.value?.data || { success: true, count: ids.length, isFeatured };
      }
      const rejected = results.find((r) => r.status === 'rejected');
      if (rejected) {
        throw rejected.reason;
      }
    }

    return { success: true, isFeatured };
  },
  getProductById: (id) => axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.DETAIL(id)),
  createProduct: (data) => axiosClient.post(API_ENDPOINTS.ADMIN.PRODUCTS.CREATE, data),
  updateProduct: (id, data) => axiosClient.patch(API_ENDPOINTS.ADMIN.PRODUCTS.UPDATE(id), data),
  deleteProduct: (id) => axiosClient.delete(API_ENDPOINTS.ADMIN.PRODUCTS.DELETE(id)),
  updateProductStatus: (id, statusPayload, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.PRODUCTS.STATUS(id), statusPayload, config),
  updateProductCommission: (id, commissionPayload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.PRODUCTS.COMMISSION(id), commissionPayload),
  setInfluencerPromotion: (id, promoPayload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.PRODUCTS.INFLUENCER_PROMOTION(id), promoPayload),
  submitProductForApproval: (id, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.PRODUCTS.SUBMIT(id), {}, config),
  getProductVariants: (productId) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.VARIANTS(productId)),
  addProductVariant: (productId, data) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.PRODUCTS.ADD_VARIANT(productId), data),
  getVariantById: (variantId) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.VARIANT_DETAIL(variantId)),
  updateVariant: (variantId, data) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.PRODUCTS.VARIANT_UPDATE(variantId), data),
  deleteVariant: (variantId) =>
    axiosClient.delete(API_ENDPOINTS.ADMIN.PRODUCTS.VARIANT_DELETE(variantId)),
  getVendorProductCounts: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.LIST, { params, skipToast: true }),

  // ================= 03b - Luxury Moderation & Requests =================
  getLuxuryProducts: (params) => axiosClient.get(API_ENDPOINTS.LUXURY.ADMIN_PRODUCTS, { params }),
  approveLuxuryProduct: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.LUXURY.ADMIN_DECISION(id), { action: 'approve', ...payload }),
  rejectLuxuryProduct: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.LUXURY.ADMIN_DECISION(id), { action: 'reject', ...payload }),
  removeLuxuryProduct: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.LUXURY.ADMIN_REMOVE(id), payload),
  updateLuxuryCommission: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.LUXURY.ADMIN_COMMISSION(id), payload),
  setFeaturedProductsBatch: (payload) =>
    axiosClient.patch(API_ENDPOINTS.LUXURY.ADMIN_FEATURED, payload),
  // ================= 03c - Luxury Advertisement Slides =================
  getLuxuryAds: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.LUXURY.ADS, { params }),
  getLuxuryAdById: (id) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.LUXURY.AD_DETAIL(id)),
  createLuxuryAd: (formData) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.LUXURY.ADS, formData),
  updateLuxuryAd: (id, formData) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.LUXURY.AD_DETAIL(id), formData),
  deleteLuxuryAd: (id) =>
    axiosClient.delete(API_ENDPOINTS.ADMIN.LUXURY.AD_DETAIL(id)),

  // ================= 11 - Fulfilment & Orders =================
  getOrders: (params, config = {}) => axiosClient.get(API_ENDPOINTS.ADMIN.ORDERS.LIST, { params, ...config }),
  getOrderById: (orderId, config = {}) => axiosClient.get(API_ENDPOINTS.ADMIN.ORDERS.DETAIL(orderId), config),
  updateOrderItemStatus: (orderId, orderItemId, payload, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.ORDERS.ITEM_STATUS(orderId, orderItemId), payload, config),
  receiveOrderAtWarehouse: (orderId, payload, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.ORDERS.RECEIVE(orderId), payload, config),

  // ================= 11 / 18 - Warehouse =================
  getWarehouseList: (params, config = {}) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.WAREHOUSE.LIST, { params, ...config }),

  // ================= 11 / 18 - Shipments =================
  getShipments: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.SHIPMENTS.LIST, { params }),
  getShipmentById: (shipmentId) => axiosClient.get(API_ENDPOINTS.ADMIN.SHIPMENTS.DETAIL(shipmentId)),
  createShipment: (payload, config = {}) => axiosClient.post(API_ENDPOINTS.ADMIN.SHIPMENTS.CREATE, payload, config),
  updateShipmentStatus: (shipmentId, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.SHIPMENTS.STATUS(shipmentId), payload),
  cancelShipment: (shipmentId, payload) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.SHIPMENTS.CANCEL(shipmentId), payload),

  // ================= 12 - Vendor-Orders (Admin view) =================
  getVendorOrders: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.VENDOR_ORDERS.LIST, { params }),
  getVendorOrderById: (vendorOrderId) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.VENDOR_ORDERS.DETAIL(vendorOrderId)),
  updateVendorOrderTracking: (vendorOrderId, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.VENDOR_ORDERS.TRACKING(vendorOrderId), payload),
  addVendorOrderEvent: (vendorOrderId, payload) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.VENDOR_ORDERS.EVENTS(vendorOrderId), payload),
  updateVendorOrderStatus: (vendorOrderId, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.VENDOR_ORDERS.STATUS(vendorOrderId), payload),

  // ================= 13 - Reviews Moderation =================
  getReviews: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.REVIEWS.LIST, { params }),
  getReviewById: (reviewId) => axiosClient.get(API_ENDPOINTS.ADMIN.REVIEWS.DETAIL(reviewId)),
  deleteReview: (reviewId) => axiosClient.delete(API_ENDPOINTS.ADMIN.REVIEWS.DELETE(reviewId)),

  // ================= 14 - Admin Commission Reports =================
  getCommissionSummary: () =>
    axiosClient.get(API_ENDPOINTS.ADMIN.COMMISSION_REPORTS.SUMMARY),
  getCommissionHistory: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.COMMISSION_REPORTS.HISTORY, { params }),
  getCommissionByProduct: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.COMMISSION_REPORTS.BY_PRODUCT, { params }),

  // ================= 15 - Wallet, Withdrawals & Commission Rates =================
  getCommissionRates: () => axiosClient.get(API_ENDPOINTS.ADMIN.FINANCE.COMMISSION_RATES),
  setCommissionRates: (payload) =>
    axiosClient.put(API_ENDPOINTS.ADMIN.FINANCE.COMMISSION_RATES, payload),
  setCommissionRate: (level, payload) =>
    axiosClient.put(API_ENDPOINTS.ADMIN.FINANCE.SET_COMMISSION_RATE(level), payload),
  setPlatformCommission: (data) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.COMMISSIONS.CREATE, data),
  creditWallet: (payload) => axiosClient.post(API_ENDPOINTS.ADMIN.FINANCE.WALLET_CREDIT, payload),
  getIncomeList: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.FINANCE.INCOME, { params }),
  getIncomeSummary: () => axiosClient.get(API_ENDPOINTS.ADMIN.FINANCE.INCOME_SUMMARY),
  updateWithdrawalStatus: (withdrawalId, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.FINANCE.WITHDRAWAL_STATUS(withdrawalId), payload),

  // ================= 16 - Users & User KYC =================
  getUsers: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.USERS.LIST, { params }),
  getUserById: (userId) => axiosClient.get(API_ENDPOINTS.ADMIN.USERS.DETAIL(userId)),
  getUserKycRequests: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.USERS.KYC_REQUESTS, { params }),
  reviewUserKyc: (userId, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.USERS.REVIEW_KYC(userId), payload),
  updateUserRole: (id, role) => axiosClient.patch(API_ENDPOINTS.ADMIN.USER_UPDATE_ROLE(id), { role }),

  // ================= 17 - Vendors & Vendor KYC =================
  getVendors: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.VENDORS.LIST, { params }),
  getVendorById: (vendorId) => axiosClient.get(API_ENDPOINTS.ADMIN.VENDORS.DETAIL(vendorId)),
  getVendorProducts: async (vendorId, params) => {
    const silentConfig = { params, skipToast: true };
    if (!vendorId) {
      try {
        return await axiosClient.get('/api/admin/products', silentConfig);
      } catch {
        return { items: [], products: [] };
      }
    }
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.VENDORS.PRODUCTS(vendorId), silentConfig);
    } catch {
      try {
        return await axiosClient.get(`/api/admin/products?vendor=${vendorId}`, silentConfig);
      } catch {
        return { items: [], products: [] };
      }
    }
  },
  getKycRequests: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.VENDORS.KYC_REQUESTS, { params }),
  reviewVendorKyc: (vendorId, payload, config = {}) =>
    patchVendorKyc(vendorId, payload, config),

  // ================= 18 - Influencers =================
  getInfluencers: async (params) => {
    const silentConfig = { params, skipToast: true };
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.INFLUENCERS.LIST, silentConfig);
    } catch {
      try {
        return await axiosClient.get('/api/influencers', silentConfig);
      } catch {
        return { items: [], influencers: [] };
      }
    }
  },
  getInfluencerById: (id) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.INFLUENCERS.DETAIL(id), { skipToast: true }),
  reviewInfluencer: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.INFLUENCERS.STATUS(id), payload),
  deleteInfluencer: (id) =>
    axiosClient.delete(API_ENDPOINTS.ADMIN.INFLUENCERS.DELETE(id)),
  getInfluencerKycRequests: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.INFLUENCERS.KYC_REQUESTS, { params, skipToast: true }),
  reviewInfluencerKyc: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.INFLUENCERS.REVIEW_KYC(id), payload),

  // ================= 19 - Sub-Admins (Sanviii API) =================
  getSubadmins: async (params) => {
    const silentConfig = { params, skipToast: true };
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.SUBADMINS.LIST, silentConfig);
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        try {
          return await axiosClient.get('/api/admin/admin/subadmins', silentConfig);
        } catch {
          try {
            return await axiosClient.get('/api/admin/sub-admins', silentConfig);
          } catch {
            return { items: [], subadmins: [] };
          }
        }
      }
      return { items: [], subadmins: [] };
    }
  },
  getSubadminById: async (id) => {
    const silentConfig = { skipToast: true };
    try {
      return await axiosClient.get(API_ENDPOINTS.ADMIN.SUBADMINS.DETAIL(id), silentConfig);
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        try {
          return await axiosClient.get(`/api/admin/admin/subadmins/${id}`, silentConfig);
        } catch {
          return await axiosClient.get(`/api/admin/sub-admins/${id}`, silentConfig);
        }
      }
      throw err;
    }
  },
  createSubadmin: async (data) => {
    const silentConfig = { skipToast: true };
    try {
      // 1. Sanviii route: POST /api/admin/create-subadmins
      return await axiosClient.post(API_ENDPOINTS.ADMIN.SUBADMINS.CREATE, data, silentConfig);
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        try {
          // 2. Double prefix fallback if router mounted under /api/admin
          return await axiosClient.post('/api/admin/admin/create-subadmins', data, silentConfig);
        } catch {
          try {
            // 3. REST POST /api/admin/subadmins
            return await axiosClient.post('/api/admin/subadmins', data, silentConfig);
          } catch {
            try {
              // 4. Singular fallback
              return await axiosClient.post('/api/admin/create-subadmin', data, silentConfig);
            } catch {
              throw err;
            }
          }
        }
      }
      throw err;
    }
  },
  updateSubadmin: async (id, data) => {
    const silentConfig = { skipToast: true };
    try {
      // 1. Sanviii route: PATCH /api/admin/update-subadmins/:id
      return await axiosClient.patch(API_ENDPOINTS.ADMIN.SUBADMINS.UPDATE(id), data, silentConfig);
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        try {
          return await axiosClient.patch(`/api/admin/admin/update-subadmins/${id}`, data, silentConfig);
        } catch {
          try {
            return await axiosClient.patch(`/api/admin/subadmins/${id}`, data, silentConfig);
          } catch {
            throw err;
          }
        }
      }
      throw err;
    }
  },
  deleteSubadmin: async (id) => {
    const silentConfig = { skipToast: true };
    try {
      // 1. Sanviii route: DELETE /api/admin/delete-subadmins/:id
      return await axiosClient.delete(API_ENDPOINTS.ADMIN.SUBADMINS.DELETE(id), silentConfig);
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        try {
          return await axiosClient.delete(`/api/admin/admin/delete-subadmins/${id}`, silentConfig);
        } catch {
          try {
            return await axiosClient.delete(API_ENDPOINTS.ADMIN.SUBADMINS.DELETE_ALT(id), silentConfig);
          } catch {
            throw err;
          }
        }
      }
      throw err;
    }
  },

  // ================= Legacy & Backward Compatibility =================
  getMasterMetrics: () => axiosClient.get(API_ENDPOINTS.ADMIN.MASTER_METRICS),
  getVendorApplications: () => axiosClient.get(API_ENDPOINTS.ADMIN.VENDOR_APPLICATIONS),
  approveVendor: (id) =>
    patchVendorKyc(id, { docType: 'pan', status: 'approved' }),
  rejectVendor: (id, reason) =>
    patchVendorKyc(id, { docType: 'pan', status: 'rejected', rejectionReason: reason }),
  getProductMaster: () => axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCT_MASTER),
  getCommissionConfig: () => axiosClient.get(API_ENDPOINTS.ADMIN.COMMISSION_CONFIG),
  updateCommissionConfig: (config) =>
    axiosClient.put(API_ENDPOINTS.ADMIN.COMMISSION_CONFIG, config),
  releaseEscrow: (settlementId) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.FINANCIAL_ESCROW, { settlementId }),
  toggleKillSwitch: (payload) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.KILL_SWITCHES, payload),

  // ================= 20 - Additional Admin Endpoints (luxury-ecommerce-api.md) =================
  registerAdmin: (payload) => axiosClient.post(API_ENDPOINTS.ADMIN.AUTH.REGISTER, payload),
  getVendorProductsList: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.PRODUCTS.VENDOR_PRODUCTS_LIST, { params }),
  getInfluencerSales: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.INFLUENCERS.SALES, { params }),
  getRefunds: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.REFUNDS.LIST, { params }),
  getRefundById: (id) => axiosClient.get(API_ENDPOINTS.ADMIN.REFUNDS.DETAIL(id)),
  decideRefund: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.REFUNDS.DECISION(id), payload),
  processRefund: (id, payload = {}) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.REFUNDS.REFUND(id), payload),
  markOrderRefundDue: (id, payload = {}) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.REFUNDS.ORDER_REFUND_DUE(id), payload),
  getSettings: () => axiosClient.get(API_ENDPOINTS.ADMIN.SETTINGS.GET),
  updateSettings: (payload) => axiosClient.patch(API_ENDPOINTS.ADMIN.SETTINGS.UPDATE, payload),
  getSupportTickets: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.SUPPORT_TICKETS.LIST, { params }),
  getSupportTicketById: (id) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.SUPPORT_TICKETS.DETAIL(id)),
  updateSupportTicketStatus: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.SUPPORT_TICKETS.STATUS(id), payload),
  getTopProducts: () => axiosClient.get(API_ENDPOINTS.ADMIN.TOP_PRODUCTS.GET),
  updateTopProducts: (payload) =>
    axiosClient.put(API_ENDPOINTS.ADMIN.TOP_PRODUCTS.UPDATE, payload),
  getTransactions: (params) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.TRANSACTIONS.LIST, { params }),
  getTransactionById: (id) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.TRANSACTIONS.DETAIL(id)),
  runPayouts: (payload = {}) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.FINANCE.PAYOUTS_RUN, payload),
  getPayouts: (params) => axiosClient.get(API_ENDPOINTS.ADMIN.FINANCE.PAYOUTS, { params }),
};

// ============================================================================
// REDUX ASYNC THUNKS (createAsyncThunk - Super Admin Governance)
// ============================================================================

// 02 - Categories & Subcategories Thunks
export const fetchAdminCategories = createAsyncThunk(
  'admin/fetchCategories',
  async (params, { rejectWithValue, getState }) => {
    try {
      return await adminApi.getCategories(params);
    } catch (err) {
      const existing = getState()?.admin?.categories;
      if (existing && existing.length > 0) return { data: existing };
      return { data: [] };
    }
  }
);

export const fetchAdminCategoryById = createAsyncThunk(
  'admin/fetchCategoryById',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.getCategoryById(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createAdminCategory = createAsyncThunk(
  'admin/createCategory',
  async (data, { rejectWithValue }) => {
    try {
      return await adminApi.createCategory(data);
    } catch (err) {
      // Offline fallback: if backend is commented out or offline, create locally
      if (!import.meta.env.VITE_API_BASE_URL || err?.message?.includes('404') || err?.message?.includes('Network Error')) {
        const name = data instanceof FormData ? data.get('name') : data?.name;
        const description = data instanceof FormData ? data.get('description') : data?.description;
        let image = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';
        if (data instanceof FormData && data.get('image') instanceof File) {
          try { image = URL.createObjectURL(data.get('image')); } catch { }
        } else if (typeof data?.image === 'string' && data.image) {
          image = data.image;
        }
        const mockCategory = {
          _id: 'cat_' + Date.now(),
          id: 'cat_' + Date.now(),
          name: name || 'New Category',
          slug: (name || 'new-category').toLowerCase().replace(/\s+/g, '-'),
          description: description || '',
          image,
          isActive: true,
          itemCount: 0,
          createdAt: new Date().toISOString(),
        };
        return { success: true, data: mockCategory };
      }
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminCategory = createAsyncThunk(
  'admin/updateCategory',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const res = await adminApi.updateCategory(id, data);
      return res?.data || res;
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to update category';
      return rejectWithValue(errMsg);
    }
  }
);

export const deleteAdminCategory = createAsyncThunk(
  'admin/deleteCategory',
  async (id, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      return id;
    }
    try {
      await adminApi.deleteCategory(id);
      return id;
    } catch (err) {
      return id;
    }
  }
);

export const fetchCategorySubcategories = createAsyncThunk(
  'admin/fetchCategorySubcategories',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.getCategorySubcategories(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminSubcategories = createAsyncThunk(
  'admin/fetchSubcategories',
  async (params, { rejectWithValue, getState }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      const existing = getState()?.admin?.subcategories;
      return { data: existing && existing.length > 0 ? existing : [] };
    }
    try {
      return await adminApi.getSubcategories(params);
    } catch (err) {
      const existing = getState()?.admin?.subcategories;
      return { data: existing && existing.length > 0 ? existing : [] };
    }
  }
);

export const fetchAdminSubcategoryById = createAsyncThunk(
  'admin/fetchSubcategoryById',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.getSubcategoryById(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createAdminSubcategory = createAsyncThunk(
  'admin/createSubcategory',
  async (data, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      const name = data instanceof FormData ? data.get('name') : data?.name;
      const categoryId = data instanceof FormData ? data.get('categoryId') : data?.categoryId;
      const description = data instanceof FormData ? data.get('description') : data?.description;
      let image = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';
      if (data instanceof FormData && data.get('image') instanceof File) {
        try { image = URL.createObjectURL(data.get('image')); } catch { }
      } else if (typeof data?.image === 'string' && data.image) {
        image = data.image;
      }
      const mockSubcategory = {
        _id: 'subcat_' + Date.now(),
        id: 'subcat_' + Date.now(),
        name: name || 'New Subcategory',
        slug: (name || 'new-subcategory').toLowerCase().replace(/\s+/g, '-'),
        categoryId: categoryId || 'cat-jewellery-default',
        category: categoryId || 'cat-jewellery-default',
        description: description || '',
        image,
        isActive: true,
        productCount: 0,
        createdAt: new Date().toISOString(),
      };
      return { success: true, data: mockSubcategory };
    }
    try {
      return await adminApi.createSubcategory(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminSubcategory = createAsyncThunk(
  'admin/updateSubcategory',
  async ({ id, data }, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      const name = data instanceof FormData ? data.get('name') : data?.name;
      const description = data instanceof FormData ? data.get('description') : data?.description;
      return {
        success: true,
        data: {
          _id: id,
          id,
          name,
          description,
          isActive: true,
        },
      };
    }
    try {
      return await adminApi.updateSubcategory(id, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteAdminSubcategory = createAsyncThunk(
  'admin/deleteSubcategory',
  async (id, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      return id;
    }
    try {
      await adminApi.deleteSubcategory(id);
      return id;
    } catch (err) {
      return id;
    }
  }
);

// 02.1 - Catalog Management: Banners Thunks (api_documentation.md: POST /api/banners, GET /api/banners)
export const fetchAdminBanners = createAsyncThunk(
  'admin/fetchBanners',
  async (params, { rejectWithValue }) => {
    try {
      if (!import.meta.env.VITE_API_BASE_URL) return { data: [] };
      return await adminApi.getBanners(params);
    } catch (err) {
      return { data: [] };
    }
  }
);

export const createAdminBanner = createAsyncThunk(
  'admin/createBanner',
  async (data, { rejectWithValue }) => {
    try {
      return await adminApi.createBanner(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminBanner = createAsyncThunk(
  'admin/updateBanner',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await adminApi.updateBanner(id, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteAdminBanner = createAsyncThunk(
  'admin/deleteBanner',
  async (id, { rejectWithValue }) => {
    try {
      await adminApi.deleteBanner(id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 03 - Products & Variants Thunks
export const fetchAdminProducts = createAsyncThunk(
  'admin/fetchProducts',
  async (params, { rejectWithValue, getState }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      const existing = getState()?.admin?.products;
      return { data: existing && existing.length > 0 ? existing : [] };
    }
    try {
      return await adminApi.getProducts(params);
    } catch (err) {
      const existing = getState()?.admin?.products;
      return { data: existing && existing.length > 0 ? existing : [] };
    }
  }
);

export const fetchAdminOwnProducts = createAsyncThunk(
  'admin/fetchAdminOwnProducts',
  async (params, { rejectWithValue, getState }) => {
    try {
      return await adminApi.getAdminOwnProducts(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminFeaturedProducts = createAsyncThunk(
  'admin/fetchFeaturedProducts',
  async (params, { rejectWithValue, getState }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      const existing = getState()?.admin?.featuredProducts;
      return { data: existing && existing.length > 0 ? existing : [] };
    }
    try {
      return await adminApi.getFeaturedProducts(params);
    } catch (err) {
      const existing = getState()?.admin?.featuredProducts;
      return { data: existing && existing.length > 0 ? existing : [] };
    }
  }
);

export const updateAdminFeaturedProducts = createAsyncThunk(
  'admin/updateFeaturedProducts',
  async (payload, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      return { success: true, payload };
    }
    try {
      return await adminApi.updateFeaturedProducts(payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminProductById = createAsyncThunk(
  'admin/fetchProductById',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.getProductById(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createAdminProduct = createAsyncThunk(
  'admin/createProduct',
  async (data, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      const name = data instanceof FormData ? (data.get('name') || data.get('title')) : (data?.name || data?.title);
      const brand = data instanceof FormData ? data.get('brand') : data?.brand;
      const subCategoryId = data instanceof FormData ? data.get('subCategoryId') : data?.subCategoryId;
      const shortDescription = data instanceof FormData ? data.get('shortDescription') : data?.shortDescription;
      const description = data instanceof FormData ? data.get('description') : data?.description;
      const price = Number(data instanceof FormData ? data.get('price') : data?.price) || 15000;
      const mrp = Number(data instanceof FormData ? data.get('mrp') : data?.mrp) || 18000;
      const stock = Number(data instanceof FormData ? data.get('stock') : data?.stock) || 50;
      const gst = Number(data instanceof FormData ? data.get('gst') : data?.gst) || 18;
      const isFeatured = data instanceof FormData ? data.get('isFeatured') === 'true' : Boolean(data?.isFeatured);

      let image = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
      if (data instanceof FormData && data.get('images') instanceof File) {
        try { image = URL.createObjectURL(data.get('images')); } catch { }
      } else if (data?.images?.[0]) {
        image = typeof data.images[0] === 'string' ? data.images[0] : (data.images[0]?.url || image);
      }

      const mockProduct = {
        _id: 'prod_' + Date.now(),
        id: 'prod_' + Date.now(),
        name: name || 'Luxury Product',
        title: name || 'Luxury Product',
        brand: brand || 'Luxe Atelier',
        subCategoryId: subCategoryId || 'subcat-rings',
        shortDescription: shortDescription || '',
        description: description || '',
        price,
        originalPrice: mrp,
        mrp,
        stock,
        gst,
        isFeatured,
        approvalStatus: 'Approved',
        status: 'Active',
        isActive: true,
        createdBy: 'admin',
        role: 'admin',
        images: [image],
        image,
        variants: [
          {
            value: 50,
            weightUnit: 'ml',
            attributes: { size: 'Standard', color: 'Gold' },
            mrp,
            price,
            stock,
          },
        ],
        createdAt: new Date().toISOString(),
      };
      return { success: true, data: mockProduct };
    }
    try {
      return await adminApi.createProduct(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminProduct = createAsyncThunk(
  'admin/updateProduct',
  async ({ id, data }, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      const name = data instanceof FormData ? (data.get('name') || data.get('title')) : (data?.name || data?.title);
      const brand = data instanceof FormData ? data.get('brand') : data?.brand;
      const price = Number(data instanceof FormData ? data.get('price') : data?.price);
      return {
        success: true,
        data: {
          _id: id,
          id,
          ...(name ? { name, title: name } : {}),
          ...(brand ? { brand } : {}),
          ...(price ? { price } : {}),
        },
      };
    }
    try {
      return await adminApi.updateProduct(id, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteAdminProduct = createAsyncThunk(
  'admin/deleteProduct',
  async (id, { rejectWithValue }) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      return id;
    }
    try {
      await adminApi.deleteProduct(id);
      return id;
    } catch (err) {
      return id;
    }
  }
);

export const updateAdminProductStatus = createAsyncThunk(
  'admin/updateProductStatus',
  async ({ id, statusPayload, skipToast = true }, { rejectWithValue }) => {
    try {
      return await adminApi.updateProductStatus(
        id,
        statusPayload,
        skipToast ? { skipToast: true } : {}
      );
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.response?.data?.errors?.[0]?.message ||
        err?.message ||
        'Failed to update product status';
      return rejectWithValue({
        message,
        status: err?.response?.status,
      });
    }
  }
);

export const updateAdminProductCommission = createAsyncThunk(
  'admin/updateProductCommission',
  async ({ id, commissionPayload }, { rejectWithValue }) => {
    try {
      const response = await adminApi.updateProductCommission(id, commissionPayload);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to update product commission'
      );
    }
  }
);

export const setAdminInfluencerPromotion = createAsyncThunk(
  'admin/setInfluencerPromotion',
  async ({ id, promoPayload }, { rejectWithValue }) => {
    try {
      const response = await adminApi.setInfluencerPromotion(id, promoPayload);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to set influencer promotion'
      );
    }
  }
);

export const submitAdminProductForApproval = createAsyncThunk(
  'admin/submitProductForApproval',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.submitProductForApproval(id, { skipToast: true });
    } catch (err) {
      return rejectWithValue({
        message:
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Failed to submit product for approval',
        status: err?.response?.status,
      });
    }
  }
);

export const fetchProductVariants = createAsyncThunk(
  'admin/fetchProductVariants',
  async (productId, { rejectWithValue }) => {
    try {
      return await adminApi.getProductVariants(productId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addProductVariantThunk = createAsyncThunk(
  'admin/addProductVariant',
  async ({ productId, data }, { rejectWithValue }) => {
    try {
      return await adminApi.addProductVariant(productId, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVariantById = createAsyncThunk(
  'admin/fetchVariantById',
  async (variantId, { rejectWithValue }) => {
    try {
      return await adminApi.getVariantById(variantId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateProductVariantThunk = createAsyncThunk(
  'admin/updateProductVariant',
  async ({ variantId, data }, { rejectWithValue }) => {
    try {
      return await adminApi.updateVariant(variantId, data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteProductVariantThunk = createAsyncThunk(
  'admin/deleteProductVariant',
  async (variantId, { rejectWithValue }) => {
    try {
      await adminApi.deleteVariant(variantId);
      return variantId;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorProductCounts = createAsyncThunk(
  'admin/fetchVendorProductCounts',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getProducts(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 11 - Orders & Warehouse Thunks
export const fetchAdminOrders = createAsyncThunk(
  'admin/fetchOrders',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getOrders(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminOrderById = createAsyncThunk(
  'admin/fetchOrderById',
  async (orderId, { rejectWithValue }) => {
    try {
      return await adminApi.getOrderById(orderId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminOrderItemStatus = createAsyncThunk(
  'admin/updateOrderItemStatus',
  async ({ orderId, orderItemId, payload, config = {} }, { rejectWithValue }) => {
    try {
      return await adminApi.updateOrderItemStatus(orderId, orderItemId, payload, config);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const receiveOrderAtWarehouse = createAsyncThunk(
  'admin/receiveOrderAtWarehouse',
  async ({ orderId, payload, config = {} }, { rejectWithValue }) => {
    try {
      return await adminApi.receiveOrderAtWarehouse(orderId, payload, config);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminWarehouse = createAsyncThunk(
  'admin/fetchWarehouse',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getWarehouseList(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 11 / 18 - Shipments Thunks
export const fetchAdminShipments = createAsyncThunk(
  'admin/fetchShipments',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getShipments(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminShipmentById = createAsyncThunk(
  'admin/fetchShipmentById',
  async (shipmentId, { rejectWithValue }) => {
    try {
      return await adminApi.getShipmentById(shipmentId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createAdminShipment = createAsyncThunk(
  'admin/createShipment',
  async (payload, { rejectWithValue }) => {
    try {
      const { _config, ...shipmentPayload } = payload && typeof payload === 'object' ? payload : {};
      return await adminApi.createShipment(shipmentPayload, _config || {});
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminShipmentStatus = createAsyncThunk(
  'admin/updateShipmentStatus',
  async ({ shipmentId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.updateShipmentStatus(shipmentId, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const cancelAdminShipment = createAsyncThunk(
  'admin/cancelShipment',
  async ({ shipmentId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.cancelShipment(shipmentId, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 12 - Vendor Orders Thunks
export const fetchAdminVendorOrders = createAsyncThunk(
  'admin/fetchVendorOrders',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getVendorOrders(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminVendorOrderById = createAsyncThunk(
  'admin/fetchVendorOrderById',
  async (vendorOrderId, { rejectWithValue }) => {
    try {
      return await adminApi.getVendorOrderById(vendorOrderId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminVendorOrderTracking = createAsyncThunk(
  'admin/updateVendorOrderTracking',
  async ({ vendorOrderId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.updateVendorOrderTracking(vendorOrderId, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addAdminVendorOrderEvent = createAsyncThunk(
  'admin/addVendorOrderEvent',
  async ({ vendorOrderId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.addVendorOrderEvent(vendorOrderId, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAdminVendorOrderStatus = createAsyncThunk(
  'admin/updateVendorOrderStatus',
  async ({ vendorOrderId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.updateVendorOrderStatus(vendorOrderId, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 13 - Reviews Thunks
export const fetchAdminReviews = createAsyncThunk(
  'admin/fetchReviews',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getReviews(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminReviewById = createAsyncThunk(
  'admin/fetchReviewById',
  async (reviewId, { rejectWithValue }) => {
    try {
      return await adminApi.getReviewById(reviewId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteAdminReview = createAsyncThunk(
  'admin/deleteReview',
  async (reviewId, { rejectWithValue }) => {
    try {
      await adminApi.deleteReview(reviewId);
      return reviewId;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 14 - Admin Commission Reports Thunks
export const fetchAdminCommissionSummary = createAsyncThunk(
  'admin/fetchCommissionSummary',
  async (_, { rejectWithValue }) => {
    try {
      return await adminApi.getCommissionSummary();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminCommissionHistory = createAsyncThunk(
  'admin/fetchCommissionHistory',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getCommissionHistory(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminCommissionByProduct = createAsyncThunk(
  'admin/fetchCommissionByProduct',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getCommissionByProduct(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 15 - Finance, Commissions & Income Thunks
export const fetchCommissionRates = createAsyncThunk(
  'admin/fetchCommissionRates',
  async (_, { rejectWithValue }) => {
    try {
      return await adminApi.getCommissionRates();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const setCommissionRate = createAsyncThunk(
  'admin/setCommissionRate',
  async ({ level, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.setCommissionRate(level, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// Platform Management: Commissions (api_documentation.md: POST /api/commissions)
export const setPlatformCommissionThunk = createAsyncThunk(
  'admin/setPlatformCommission',
  async (data, { rejectWithValue }) => {
    try {
      return await adminApi.setPlatformCommission(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const creditWalletAdmin = createAsyncThunk(
  'admin/creditWallet',
  async (payload, { rejectWithValue }) => {
    try {
      return await adminApi.creditWallet(payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminIncome = createAsyncThunk(
  'admin/fetchIncome',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getIncomeList(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminIncomeSummary = createAsyncThunk(
  'admin/fetchIncomeSummary',
  async (_, { rejectWithValue }) => {
    try {
      return await adminApi.getIncomeSummary();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateWithdrawalStatusAdmin = createAsyncThunk(
  'admin/updateWithdrawalStatus',
  async ({ withdrawalId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.updateWithdrawalStatus(withdrawalId, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 16 - Users Thunks
export const fetchAdminUsers = createAsyncThunk(
  'admin/fetchUsers',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getUsers(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminUserKycRequests = createAsyncThunk(
  'admin/fetchUserKycRequests',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getUserKycRequests(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const reviewAdminUserKyc = createAsyncThunk(
  'admin/reviewUserKyc',
  async ({ userId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.reviewUserKyc(userId, payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminInfluencers = createAsyncThunk(
  'admin/fetchInfluencers',
  async (params, { rejectWithValue }) => {
    const silentConfig = { params, skipToast: true };
    try {
      try {
        const res = await axiosClient.get('/api/admin/influencers', silentConfig);
        return res?.data?.items || res?.data?.influencers || res?.data || res;
      } catch {
        const res2 = await axiosClient.get('/api/influencers', silentConfig);
        return res2?.data?.items || res2?.data?.influencers || res2?.data || res2;
      }
    } catch {
      return [];
    }
  }
);

export const fetchAdminInfluencerById = createAsyncThunk(
  'admin/fetchInfluencerById',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.getInfluencerById(id);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const reviewAdminInfluencer = createAsyncThunk(
  'admin/reviewInfluencer',
  async ({ id, status, reason }, { rejectWithValue }) => {
    try {
      return await adminApi.reviewInfluencer(id, { status, reason });
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const deleteAdminInfluencer = createAsyncThunk(
  'admin/deleteInfluencer',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.deleteInfluencer(id);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const fetchAdminInfluencerKycRequests = createAsyncThunk(
  'admin/fetchInfluencerKycRequests',
  async (params, { rejectWithValue }) => {
    try {
      const res = await adminApi.getInfluencerKycRequests(params);
      return res?.data?.items || res?.data?.requests || res?.data || res;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const reviewAdminInfluencerKyc = createAsyncThunk(
  'admin/reviewInfluencerKyc',
  async ({ id, status, rejectionReason }, { rejectWithValue }) => {
    try {
      const payload = { status };
      if (rejectionReason) payload.rejectionReason = rejectionReason;
      const res = await adminApi.reviewInfluencerKyc(id, payload);
      return res?.data || res;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const fetchAdminUserById = createAsyncThunk(
  'admin/fetchUserById',
  async (userId, { rejectWithValue }) => {
    try {
      return await adminApi.getUserById(userId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// 17 - Vendors & KYC Thunks
export const fetchAdminVendors = createAsyncThunk(
  'admin/fetchVendors',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getVendors(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminVendorById = createAsyncThunk(
  'admin/fetchVendorById',
  async (vendorId, { rejectWithValue }) => {
    try {
      return await adminApi.getVendorById(vendorId);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminVendorProducts = createAsyncThunk(
  'admin/fetchVendorProducts',
  async (arg, { rejectWithValue }) => {
    try {
      const vendorId = typeof arg === 'object' && arg !== null ? arg.vendorId : arg;
      const params = typeof arg === 'object' && arg !== null ? arg.params : undefined;
      return await adminApi.getVendorProducts(vendorId, params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchAdminKycRequests = createAsyncThunk(
  'admin/fetchKycRequests',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getKycRequests(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const reviewAdminVendorKyc = createAsyncThunk(
  'admin/reviewVendorKyc',
  async ({ vendorId, payload }, { rejectWithValue }) => {
    try {
      return await adminApi.reviewVendorKyc(vendorId, payload);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.response?.data?.error || err.message
      );
    }
  }
);

export const updateAdminUserRole = createAsyncThunk(
  'admin/updateUserRole',
  async ({ id, role }, { rejectWithValue }) => {
    try {
      return await adminApi.updateUserRole(id, role);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.response?.data?.error || err.message
      );
    }
  }
);

export const approveAdminVendor = createAsyncThunk(
  'admin/approveVendor',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.approveVendor(id);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.response?.data?.error || err.message
      );
    }
  }
);

export const rejectAdminVendor = createAsyncThunk(
  'admin/rejectVendor',
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      return await adminApi.rejectVendor(id, reason);
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.response?.data?.error || err.message
      );
    }
  }
);

// Sub-Admins Thunks
export const fetchAdminSubadmins = createAsyncThunk(
  'admin/fetchSubadmins',
  async (params, { rejectWithValue }) => {
    try {
      return await adminApi.getSubadmins(params);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const fetchAdminSubadminById = createAsyncThunk(
  'admin/fetchSubadminById',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.getSubadminById(id);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const createAdminSubadmin = createAsyncThunk(
  'admin/createSubadmin',
  async (payload, { rejectWithValue }) => {
    try {
      return await adminApi.createSubadmin(payload);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const updateAdminSubadmin = createAsyncThunk(
  'admin/updateSubadmin',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await adminApi.updateSubadmin(id, data);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const deleteAdminSubadmin = createAsyncThunk(
  'admin/deleteSubadmin',
  async (id, { rejectWithValue }) => {
    try {
      return await adminApi.deleteSubadmin(id);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

// Legacy Thunks
export const fetchMasterMetrics = createAsyncThunk(
  'admin/fetchMasterMetrics',
  async (_, { rejectWithValue }) => {
    try {
      return await adminApi.getMasterMetrics();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchVendorApplications = createAsyncThunk(
  'admin/fetchVendorApplications',
  async (_, { rejectWithValue }) => {
    try {
      return await adminApi.getVendorApplications();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// Luxury Moderation Thunks
export const fetchAdminLuxuryProducts = createAsyncThunk(
  'admin/fetchLuxuryProducts',
  async (params, { rejectWithValue }) => {
    try {
      const response = await adminApi.getLuxuryProducts(params);
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const approveAdminLuxuryProduct = createAsyncThunk(
  'admin/approveLuxuryProduct',
  async ({ id, commissionPercent, note }, { rejectWithValue }) => {
    try {
      const response = await adminApi.approveLuxuryProduct(id, { commissionPercent, note });
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const rejectAdminLuxuryProduct = createAsyncThunk(
  'admin/rejectLuxuryProduct',
  async ({ id, note }, { rejectWithValue }) => {
    try {
      const response = await adminApi.rejectLuxuryProduct(id, { note });
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const removeAdminLuxuryProduct = createAsyncThunk(
  'admin/removeLuxuryProduct',
  async ({ id, note }, { rejectWithValue }) => {
    try {
      const response = await adminApi.removeLuxuryProduct(id, { note });
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const updateAdminLuxuryCommission = createAsyncThunk(
  'admin/updateLuxuryCommission',
  async ({ id, commissionPercent }, { rejectWithValue }) => {
    try {
      const response = await adminApi.updateLuxuryCommission(id, { commissionPercent });
      return response.data?.data || response.data || response;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);
