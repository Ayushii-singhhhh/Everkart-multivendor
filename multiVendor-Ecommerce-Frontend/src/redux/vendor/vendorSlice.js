// src/redux/vendor/vendorSlice.js
import { createSlice } from '@reduxjs/toolkit';
import {
  loginVendor,
  registerVendor,
  fetchVendorProfile,
  updateVendorProfile,
  fetchVendorKYC,
  submitVendorKYC,
  updateVendorKYC,
  fetchVendorCategories,
  fetchVendorSubcategories,
  fetchVendorProducts,
  fetchVendorProductById,
  createVendorProduct,
  updateVendorProduct,
  deleteVendorProduct,
  submitVendorProductForApproval,
  fetchVendorProductVariants,
  addVendorProductVariant,
  updateVendorProductVariant,
  deleteVendorProductVariant,
  fetchVendorOrders,
  fetchVendorOrderDetail,
  updateVendorOrderItemStatus,
  sendItemToWarehouse,
  markItemAlreadyInWarehouse,
  fetchVendorVendorOrders,
  fetchVendorVendorOrderDetail,
  updateVendorVendorOrderStatus,
  updateVendorVendorOrderTracking,
  addVendorVendorOrderEvent,
  fetchVendorWallet,
  fetchVendorMetrics,
  fetchVendorSettlements,
  fetchVendorDashboardStats,
  fetchVendorSalesAnalytics,
  useVendorDashboardStats,
  useVendorSalesAnalytics,
  fetchVendorHireInfluencers,
  createVendorTender,
  fetchVendorTenders,
  fetchVendorTenderDetail,
  cancelVendorTender,
  reviewVendorTender,
} from './vendorApi';

const extractData = (payload, fallback = null) => {
  if (payload === undefined || payload === null) return fallback;
  if (payload.data !== undefined && payload.data !== null) return payload.data;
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
      if (Array.isArray(payload.data.orders)) return payload.data.orders;
      if (Array.isArray(payload.data.settlements)) return payload.data.settlements;
      if (Array.isArray(payload.data.categories)) return payload.data.categories;
      if (Array.isArray(payload.data.subcategories)) return payload.data.subcategories;
      if (Array.isArray(payload.data.variants)) return payload.data.variants;
      if (Array.isArray(payload.data.transactions)) return payload.data.transactions;
      // Search any array field inside payload.data
      for (const k of Object.keys(payload.data)) {
        if (Array.isArray(payload.data[k])) return payload.data[k];
      }
    }
  }

  // Case 2: Top-level keys
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.products)) return payload.products;
  if (Array.isArray(payload.orders)) return payload.orders;
  if (Array.isArray(payload.settlements)) return payload.settlements;
  if (Array.isArray(payload.categories)) return payload.categories;
  if (Array.isArray(payload.subcategories)) return payload.subcategories;
  if (Array.isArray(payload.variants)) return payload.variants;
  if (Array.isArray(payload.transactions)) return payload.transactions;

  return [];
};

const getItemId = (item) => item?._id || item?.id;

let savedVendorProfile = null;
try {
  const rawData = localStorage.getItem('vendor_user') || localStorage.getItem('user_data');
  if (rawData) {
    savedVendorProfile = JSON.parse(rawData);
  }
} catch (e) {
  savedVendorProfile = null;
}

const initialState = {
  profile: savedVendorProfile,
  kyc: null,
  categories: [],
  subcategories: [],
  products: [],
  pagination: { page: 1, limit: 10, total: 0, pages: 1 },
  selectedProduct: null,
  productVariants: [],
  orders: [],
  selectedOrder: null,
  vendorOrders: [],
  selectedVendorOrder: null,
  wallet: {
    balance: 0,
    withdrawable: 0,
    transactions: [],
  },
  settlements: [],
  metrics: {
    grossSales: 0,
    escrowLocked: 0,
    withdrawable: 0,
    activeOrders: 0,
    complianceStatus: 'PENDING',
  },
  hireInfluencers: [],
  hirePagination: { page: 1, limit: 10, total: 0, pages: 1 },
  hireLoading: false,
  hireError: null,
  tenders: [],
  tendersPagination: { page: 1, limit: 10, total: 0, pages: 1 },
  tendersLoading: false,
  selectedTender: null,
  tenderActionLoading: false,
  loading: false,
  error: null,
};

const vendorSlice = createSlice({
  name: 'vendor',
  initialState,
  reducers: {
    addLocalProduct: (state, action) => {
      state.products.unshift(action.payload);
    },
    clearVendorError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Auth & Onboarding
    builder
      .addCase(loginVendor.fulfilled, (state, action) => {
        const vendorData = action.payload?.vendor || action.payload?.user;
        if (vendorData) state.profile = vendorData;
      })
      .addCase(registerVendor.fulfilled, (state, action) => {
        const vendorData = action.payload?.vendor || action.payload?.user;
        if (vendorData) state.profile = vendorData;
      });

    // Profile
    builder.addCase(fetchVendorProfile.fulfilled, (state, action) => {
      state.profile = extractData(action.payload);
    });

    // Metrics
    builder
      .addCase(fetchVendorMetrics.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchVendorMetrics.fulfilled, (state, action) => {
        state.loading = false;
        const data = extractData(action.payload);
        if (data) state.metrics = data;
      })
      .addCase(fetchVendorMetrics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // KYC
    builder
      .addCase(fetchVendorKYC.fulfilled, (state, action) => {
        state.kyc = extractData(action.payload);
      })
      .addCase(submitVendorKYC.fulfilled, (state, action) => {
        state.kyc = extractData(action.payload);
      })
      .addCase(updateVendorKYC.fulfilled, (state, action) => {
        state.kyc = extractData(action.payload);
      });

    // Categories
    builder
      .addCase(fetchVendorCategories.fulfilled, (state, action) => {
        state.categories = extractArray(action.payload);
      })
      .addCase(fetchVendorSubcategories.fulfilled, (state, action) => {
        state.subcategories = extractArray(action.payload);
      });

    // Products
    builder
      .addCase(fetchVendorProducts.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchVendorProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = extractArray(action.payload);
        if (action.payload?.data?.pagination) {
          state.pagination = action.payload.data.pagination;
        } else if (action.payload?.pagination) {
          state.pagination = action.payload.pagination;
        }
      })
      .addCase(fetchVendorProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchVendorProductById.fulfilled, (state, action) => {
        state.selectedProduct = extractData(action.payload);
      })
      .addCase(createVendorProduct.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        const product = item?.product || item?.item || item;
        if (product && typeof product === 'object') {
          state.products.unshift(product);
        }
      })
      .addCase(updateVendorProduct.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) {
          const id = getItemId(item);
          const idx = state.products.findIndex((p) => getItemId(p) === id);
          if (idx !== -1) state.products[idx] = { ...state.products[idx], ...item };
        }
      })
      .addCase(deleteVendorProduct.fulfilled, (state, action) => {
        const id = action.payload;
        state.products = state.products.filter((p) => getItemId(p) !== id);
      })
      .addCase(fetchVendorProductVariants.fulfilled, (state, action) => {
        state.productVariants = extractArray(action.payload);
      });

    // Orders
    builder
      .addCase(fetchVendorOrders.fulfilled, (state, action) => {
        state.orders = extractArray(action.payload);
      })
      .addCase(fetchVendorOrderDetail.fulfilled, (state, action) => {
        state.selectedOrder = extractData(action.payload);
      })
      .addCase(updateVendorOrderItemStatus.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) {
          const id = getItemId(item);
          const o = state.orders.find((ord) => getItemId(ord) === id);
          if (o) Object.assign(o, item);
        }
      })
      .addCase(sendItemToWarehouse.fulfilled, (state, action) => {
        const updated = extractData(action.payload);
        const orderObj = updated?.order || updated;
        if (orderObj) {
          const id = getItemId(orderObj);
          const o = state.orders.find((ord) => getItemId(ord) === id);
          if (o) Object.assign(o, orderObj);
        }
      })
      .addCase(markItemAlreadyInWarehouse.fulfilled, (state, action) => {
        const updated = extractData(action.payload);
        const orderObj = updated?.order || updated;
        if (orderObj) {
          const id = getItemId(orderObj);
          const o = state.orders.find((ord) => getItemId(ord) === id);
          if (o) Object.assign(o, orderObj);
        }
      })
      .addCase(fetchVendorVendorOrders.fulfilled, (state, action) => {
        state.vendorOrders = extractArray(action.payload);
      })
      .addCase(fetchVendorVendorOrderDetail.fulfilled, (state, action) => {
        state.selectedVendorOrder = extractData(action.payload);
      });

    // Wallet & Settlements
    builder
      .addCase(fetchVendorWallet.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        if (data) state.wallet = data;
      })
      .addCase(fetchVendorSettlements.fulfilled, (state, action) => {
        state.settlements = extractArray(action.payload);
      });

    // Hire Influencers & Tenders
    builder
      .addCase(fetchVendorHireInfluencers.pending, (state) => {
        state.hireLoading = true;
        state.hireError = null;
      })
      .addCase(fetchVendorHireInfluencers.fulfilled, (state, action) => {
        state.hireLoading = false;
        const res = action.payload;
        state.hireInfluencers = res?.items || (Array.isArray(res) ? res : []);
        if (res?.pagination) state.hirePagination = res.pagination;
      })
      .addCase(fetchVendorHireInfluencers.rejected, (state, action) => {
        state.hireLoading = false;
        state.hireError = action.payload;
      })
      .addCase(fetchVendorTenders.pending, (state) => {
        state.tendersLoading = true;
      })
      .addCase(fetchVendorTenders.fulfilled, (state, action) => {
        state.tendersLoading = false;
        const res = action.payload;
        state.tenders = res?.items || res?.tenders || (Array.isArray(res) ? res : []);
        if (res?.pagination) state.tendersPagination = res.pagination;
      })
      .addCase(fetchVendorTenders.rejected, (state) => {
        state.tendersLoading = false;
      })
      .addCase(fetchVendorTenderDetail.fulfilled, (state, action) => {
        state.selectedTender = extractData(action.payload);
      })
      .addCase(createVendorTender.pending, (state) => {
        state.tenderActionLoading = true;
      })
      .addCase(createVendorTender.fulfilled, (state, action) => {
        state.tenderActionLoading = false;
        const newTender = extractData(action.payload);
        if (newTender) state.tenders.unshift(newTender);
      })
      .addCase(createVendorTender.rejected, (state) => {
        state.tenderActionLoading = false;
      })
      .addCase(cancelVendorTender.fulfilled, (state, action) => {
        const updated = extractData(action.payload);
        if (updated?._id) {
          const idx = state.tenders.findIndex((t) => (t._id || t.id) === updated._id);
          if (idx !== -1) state.tenders[idx] = { ...state.tenders[idx], ...updated };
          if ((state.selectedTender?._id || state.selectedTender?.id) === updated._id) {
            state.selectedTender = { ...state.selectedTender, ...updated };
          }
        }
      })
      .addCase(reviewVendorTender.fulfilled, (state, action) => {
        const updated = extractData(action.payload);
        if (updated?._id) {
          const idx = state.tenders.findIndex((t) => (t._id || t.id) === updated._id);
          if (idx !== -1) state.tenders[idx] = { ...state.tenders[idx], ...updated };
          if ((state.selectedTender?._id || state.selectedTender?.id) === updated._id) {
            state.selectedTender = { ...state.selectedTender, ...updated };
          }
        }
      });
  },
});

export const { addLocalProduct, clearVendorError } = vendorSlice.actions;

export {
  loginVendor,
  registerVendor,
  fetchVendorProfile,
  updateVendorProfile,
  fetchVendorKYC,
  submitVendorKYC,
  updateVendorKYC,
  fetchVendorCategories,
  fetchVendorSubcategories,
  fetchVendorProducts,
  fetchVendorProductById,
  createVendorProduct,
  updateVendorProduct,
  deleteVendorProduct,
  submitVendorProductForApproval,
  fetchVendorProductVariants,
  addVendorProductVariant,
  updateVendorProductVariant,
  deleteVendorProductVariant,
  fetchVendorOrders,
  fetchVendorOrderDetail,
  updateVendorOrderItemStatus,
  sendItemToWarehouse,
  markItemAlreadyInWarehouse,
  fetchVendorVendorOrders,
  fetchVendorVendorOrderDetail,
  updateVendorVendorOrderStatus,
  updateVendorVendorOrderTracking,
  addVendorVendorOrderEvent,
  fetchVendorWallet,
  fetchVendorMetrics,
  fetchVendorSettlements,
  fetchVendorDashboardStats,
  fetchVendorSalesAnalytics,
  useVendorDashboardStats,
  useVendorSalesAnalytics,
  fetchVendorHireInfluencers,
  createVendorTender,
  fetchVendorTenders,
  fetchVendorTenderDetail,
  cancelVendorTender,
  reviewVendorTender,
} from './vendorApi';

export default vendorSlice.reducer;
