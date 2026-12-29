// src/redux/admin/adminSlice.js
import { createSlice } from '@reduxjs/toolkit';
import {
  // 02 - Categories & Subcategories
  fetchAdminCategories,
  fetchAdminCategoryById,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  fetchCategorySubcategories,
  fetchAdminSubcategories,
  fetchAdminSubcategoryById,
  createAdminSubcategory,
  updateAdminSubcategory,
  deleteAdminSubcategory,
  fetchAdminBanners,
  createAdminBanner,
  updateAdminBanner,
  deleteAdminBanner,

  // 03 - Products & Variants
  fetchAdminProducts,
  fetchAdminOwnProducts,
  fetchAdminFeaturedProducts,
  updateAdminFeaturedProducts,
  fetchAdminProductById,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  updateAdminProductStatus,
  updateAdminProductCommission,
  setAdminInfluencerPromotion,
  submitAdminProductForApproval,
  fetchProductVariants,
  addProductVariantThunk,
  fetchVariantById,
  updateProductVariantThunk,
  deleteProductVariantThunk,
  fetchVendorProductCounts,

  // 11 - Fulfilment & Orders
  fetchAdminOrders,
  fetchAdminOrderById,
  updateAdminOrderItemStatus,
  receiveOrderAtWarehouse,
  fetchAdminWarehouse,

  // 11 / 18 - Shipments
  fetchAdminShipments,
  fetchAdminShipmentById,
  createAdminShipment,
  updateAdminShipmentStatus,
  cancelAdminShipment,

  // 12 - Vendor Orders
  fetchAdminVendorOrders,
  fetchAdminVendorOrderById,
  updateAdminVendorOrderTracking,
  addAdminVendorOrderEvent,
  updateAdminVendorOrderStatus,

  // 13 - Reviews
  fetchAdminReviews,
  fetchAdminReviewById,
  deleteAdminReview,

  // 14 - Admin Commission Reports
  fetchAdminCommissionSummary,
  fetchAdminCommissionHistory,
  fetchAdminCommissionByProduct,

  // 15 - Finance, Commissions & Income
  fetchCommissionRates,
  setCommissionRate,
  setPlatformCommissionThunk,
  creditWalletAdmin,
  fetchAdminIncome,
  fetchAdminIncomeSummary,
  updateWithdrawalStatusAdmin,

  // 16 - Users & KYC
  fetchAdminUsers,
  fetchAdminUserKycRequests,
  reviewAdminUserKyc,
  fetchAdminInfluencers,
  fetchAdminInfluencerById,
  fetchAdminUserById,
  updateAdminUserRole,

  // 17 - Vendors & KYC
  fetchAdminVendors,
  fetchAdminVendorById,
  fetchAdminVendorProducts,
  fetchAdminKycRequests,
  reviewAdminVendorKyc,
  approveAdminVendor,
  rejectAdminVendor,

  // 19 - Sub-Admins
  fetchAdminSubadmins,
  fetchAdminSubadminById,
  createAdminSubadmin,
  updateAdminSubadmin,
  deleteAdminSubadmin,

  // Legacy
  fetchMasterMetrics,
  fetchVendorApplications,
} from './adminApi';
import { DEFAULT_COMMISSION_TIERS } from '../../utils/constants';

// ============================================================================
// HELPER UTILITIES FOR OPTIMAL DYNAMIC DATA EXTRACTION
// ============================================================================

const extractData = (payload, fallback = null) => {
  if (payload === undefined || payload === null) return fallback;
  if (payload.data !== undefined) return payload.data;
  return payload;
};

const extractArray = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  // Case 1: Paginated / Object response with `data` property
  if (payload.data !== undefined && payload.data !== null) {
    if (Array.isArray(payload.data)) return payload.data;
    if (typeof payload.data === 'object') {
      if (Array.isArray(payload.data.items)) return payload.data.items;
      if (Array.isArray(payload.data.vendors)) return payload.data.vendors;
      if (Array.isArray(payload.data.products)) return payload.data.products;
      if (Array.isArray(payload.data.categories)) return payload.data.categories;
      if (Array.isArray(payload.data.subcategories)) return payload.data.subcategories;
      if (Array.isArray(payload.data.orders)) return payload.data.orders;
      if (Array.isArray(payload.data.shipments)) return payload.data.shipments;
      if (Array.isArray(payload.data.users)) return payload.data.users;
      if (Array.isArray(payload.data.subadmins)) return payload.data.subadmins;
      if (Array.isArray(payload.data.reviews)) return payload.data.reviews;
      if (Array.isArray(payload.data.income)) return payload.data.income;
      if (Array.isArray(payload.data.withdrawals)) return payload.data.withdrawals;
      // Search any array field inside payload.data
      for (const k of Object.keys(payload.data)) {
        if (Array.isArray(payload.data[k])) return payload.data[k];
      }
    }
  }

  // Case 2: Top-level standard keys
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.vendors)) return payload.vendors;
  if (Array.isArray(payload.products)) return payload.products;
  if (Array.isArray(payload.categories)) return payload.categories;
  if (Array.isArray(payload.subcategories)) return payload.subcategories;
  if (Array.isArray(payload.orders)) return payload.orders;
  if (Array.isArray(payload.shipments)) return payload.shipments;
  if (Array.isArray(payload.users)) return payload.users;
  if (Array.isArray(payload.subadmins)) return payload.subadmins;
  if (Array.isArray(payload.reviews)) return payload.reviews;
  if (Array.isArray(payload.income)) return payload.income;
  if (Array.isArray(payload.withdrawals)) return payload.withdrawals;

  // Case 3: Search any array field in the root object
  if (typeof payload === 'object') {
    for (const k of Object.keys(payload)) {
      if (Array.isArray(payload[k])) return payload[k];
    }
  }

  return [];
};

const getItemId = (item) => item?._id || item?.id;

// ============================================================================
// INITIAL STATE (PURE DYNAMIC - NO STATIC MOCK DATA)
// ============================================================================

const initialState = {
  // Dynamic Data Stores (Initialized Empty - Filled strictly via API calls)
  categories: [],
  subcategories: [],
  banners: (() => {
    try {
      const stored = localStorage.getItem('admin_banners');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  })(),
  adminOwnProducts: [],
  products: [
    {
      _id: 'prod-admin-solitaire',
      id: 'prod-admin-solitaire',
      name: 'Eternity Solitaire Diamond Band',
      title: 'Eternity Solitaire Diamond Band',
      brand: 'Ziva Fine Jewels',
      subCategoryId: 'subcat-rings',
      shortDescription: '18K White Gold Solitaire Diamond Ring crafted with certified VVS clarity.',
      description: 'Handcrafted haute eternity band constructed using certified conflict-free diamonds and 18K white gold.',
      price: 24500,
      originalPrice: 28000,
      mrp: 28000,
      stock: 45,
      gst: 18,
      isFeatured: true,
      approvalStatus: 'Approved',
      status: 'Active',
      isActive: true,
      createdBy: 'admin',
      role: 'admin',
      images: ['https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80'],
      image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80',
      variants: [
        {
          value: 1,
          weightUnit: 'piece',
          attributes: { size: '7', color: 'White Gold' },
          mrp: 28000,
          price: 24500,
          stock: 45,
        },
      ],
      createdAt: '2026-10-25T11:00:00.000Z',
    },
    {
      _id: 'prod-admin-oud',
      id: 'prod-admin-oud',
      name: 'Imperial Amber & Cambodian Oud',
      title: 'Imperial Amber & Cambodian Oud',
      brand: 'Atelier Royal',
      subCategoryId: 'subcat-extraits',
      shortDescription: 'Rare aged Cambodian agarwood and ambergris pure perfume extrait.',
      description: 'Hand-distilled rare Cambodian oud with aged golden amber and Damascus rose essence in a crystal decanter.',
      price: 18500,
      originalPrice: 22000,
      mrp: 22000,
      stock: 60,
      gst: 18,
      isFeatured: true,
      approvalStatus: 'Approved',
      status: 'Active',
      isActive: true,
      createdBy: 'admin',
      role: 'admin',
      images: ['https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80'],
      image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
      variants: [
        {
          value: 100,
          weightUnit: 'ml',
          attributes: { size: '100ml', color: 'Amber' },
          mrp: 22000,
          price: 18500,
          stock: 60,
        },
      ],
      createdAt: '2026-10-28T13:00:00.000Z',
    },
  ],
  featuredProducts: [],
  productVariants: [],
  orders: [],
  shipments: [],
  warehouse: [],
  vendorOrders: [],
  reviews: [],
  vendors: [],
  kycSubmissions: [],
  vendorProductApprovals: [],
  promoters: [],
  promoterPanSubmissions: [],
  influencers: [],
  users: [],
  subadmins: [],
  payouts: [],
  commissionRates: [],
  incomeList: [],
  incomeSummary: null,
  commissionSummary: null,
  commissionHistory: [],
  commissionByProduct: [],
  vendorProductCounts: [],

  // Single Item Selection States
  selectedCategory: null,
  selectedSubcategory: null,
  selectedProduct: null,
  selectedVariant: null,
  selectedOrder: null,
  selectedShipment: null,
  selectedVendorOrder: null,
  selectedReview: null,
  selectedVendor: null,
  selectedUser: null,
  selectedSubadmin: null,
  selectedInfluencer: null,
  vendorProducts: [],

  // Dynamic Dashboard Stats & Financial Overview
  dashboardStats: {
    totalVendors: 0,
    totalUsers: 0,
    totalOrders: 0,
    totalIncome: 0,
    vendorsGrowth: 0,
    usersGrowth: 0,
    ordersGrowth: 0,
    incomeGrowth: 0,
    activePromoters: 0,
    grossVolume: 0,
    escrowLocked: 0,
    netCommission: 0,
  },
  recentOrders: [],
  masterMetrics: {
    grossMerchandiseValue: 0,
    totalEscrowLocked: 0,
    activeVendorsCount: 0,
    activePromotersCount: 0,
    pendingVendorApprovals: 0,
  },
  commissionTiers: {
    tier1: DEFAULT_COMMISSION_TIERS.TIER_1 * 100, // 10%
    tier2: DEFAULT_COMMISSION_TIERS.TIER_2 * 100, // 3%
    tier3: DEFAULT_COMMISSION_TIERS.TIER_3 * 100, // 2%
  },
  incomeDistribution: [],
  vendorApplications: [],
  killSwitches: {
    antiFraudEngine: true,
    emergencyPayoutPause: false,
    newRegistrationLock: false,
  },

  // Dynamic Pagination Tracking
  pagination: {
    categories: { page: 1, limit: 10, total: 0 },
    subcategories: { page: 1, limit: 10, total: 0 },
    products: { page: 1, limit: 10, total: 0 },
    orders: { page: 1, limit: 10, total: 0 },
    shipments: { page: 1, limit: 10, total: 0 },
    vendors: { page: 1, limit: 10, total: 0 },
    users: { page: 1, limit: 10, total: 0 },
    reviews: { page: 1, limit: 10, total: 0 },
    income: { page: 1, limit: 10, total: 0 },
  },

  // Performance Optimization: Granular Loading & Error Management
  loading: false,
  actionLoading: {},
  error: null,
  actionErrors: {},
};

// ============================================================================
// ADMIN SLICE DEFINITION
// ============================================================================

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearAdminError: (state, action) => {
      if (action.payload) {
        delete state.actionErrors[action.payload];
      } else {
        state.error = null;
        state.actionErrors = {};
      }
    },

    // 3. Vendors
    setVendorStatus: (state, action) => {
      const { id, status } = action.payload;
      const v = state.vendors.find((item) => getItemId(item) === id);
      if (v) {
        v.status = status;
        v.isActive = status === 'Active';
      }
    },
    approveVendorKyc: (state, action) => {
      const { id, reviewer = 'Super Admin' } = action.payload;
      const kyc = state.kycSubmissions.find((item) => getItemId(item) === id);
      if (kyc) {
        kyc.status = 'Approved';
        kyc.reviewer = reviewer;
        kyc.reviewDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const v = state.vendors.find((item) => getItemId(item) === kyc.vendorId);
        if (v) {
          v.approvalStatus = 'Approved';
          v.kycStatus = 'Verified';
        }
      }
    },
    rejectVendorKyc: (state, action) => {
      const { id, reason, reviewer = 'Super Admin' } = action.payload;
      const kyc = state.kycSubmissions.find((item) => getItemId(item) === id);
      if (kyc) {
        kyc.status = 'Rejected';
        kyc.notes = `Rejected: ${reason}`;
        kyc.reviewer = reviewer;
        kyc.reviewDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const v = state.vendors.find((item) => getItemId(item) === kyc.vendorId);
        if (v) {
          v.approvalStatus = 'Rejected';
          v.kycStatus = 'Rejected';
        }
      }
    },
    approveVendorProduct: (state, action) => {
      const id = action.payload;
      const prod = state.vendorProductApprovals.find((item) => getItemId(item) === id);
      if (prod) {
        prod.status = 'Approved';
        if (!state.products.find((p) => p.name === prod.productName)) {
          state.products.push({
            id: `PRD-${Date.now().toString().slice(-4)}`,
            name: prod.productName,
            vendor: prod.vendorName,
            category: prod.category,
            subCategory: 'Approved Inward',
            price: prod.price,
            originalPrice: Math.round(prod.price * 1.15),
            stock: 10,
            status: 'Active',
            approvalStatus: 'Approved',
            image: prod.image,
            description: prod.description,
            variantsCount: 1,
          });
        }
      }
    },
    rejectVendorProduct: (state, action) => {
      const { id, reason } = action.payload;
      const prod = state.vendorProductApprovals.find((item) => getItemId(item) === id);
      if (prod) {
        prod.status = 'Rejected';
        prod.rejectionReason = reason;
      }
    },

    // 4. Promoters
    setPromoterStatus: (state, action) => {
      const { id, status } = action.payload;
      const p = state.promoters.find((item) => getItemId(item) === id);
      if (p) p.status = status;
    },
    approvePromoterPan: (state, action) => {
      const { id, reviewer = 'Super Admin' } = action.payload;
      const pan = state.promoterPanSubmissions.find((item) => getItemId(item) === id);
      if (pan) {
        pan.status = 'Approved';
        pan.reviewer = reviewer;
        pan.reviewDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const p = state.promoters.find((item) => getItemId(item) === pan.promoterId);
        if (p) p.panStatus = 'Verified';
      }
    },
    rejectPromoterPan: (state, action) => {
      const { id, reason, reviewer = 'Super Admin' } = action.payload;
      const pan = state.promoterPanSubmissions.find((item) => getItemId(item) === id);
      if (pan) {
        pan.status = 'Rejected';
        pan.rejectionReason = reason;
        pan.reviewer = reviewer;
        pan.reviewDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const p = state.promoters.find((item) => getItemId(item) === pan.promoterId);
        if (p) p.panStatus = 'Rejected';
      }
    },

    // 5. Influencers
    setInfluencerStatus: (state, action) => {
      const { id, status } = action.payload;
      const inf = state.influencers.find((item) => getItemId(item) === id);
      if (inf) inf.status = status;
    },

    // 6. Users
    setUserStatus: (state, action) => {
      const { id, status } = action.payload;
      const u = state.users.find((item) => getItemId(item) === id);
      if (u) u.status = status;
    },

    // 7. Categories
    createCategory: (state, action) => {
      const newCat = {
        id: `CAT-${state.categories.length + 1}`,
        subcategoriesCount: 0,
        productsCount: 0,
        createdDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        ...action.payload,
      };
      state.categories.unshift(newCat);
    },
    updateCategory: (state, action) => {
      const { id, data } = action.payload;
      const idx = state.categories.findIndex((c) => getItemId(c) === id);
      if (idx !== -1) {
        state.categories[idx] = { ...state.categories[idx], ...data };
      }
    },
    deleteCategory: (state, action) => {
      const id = action.payload;
      state.categories = state.categories.filter((c) => getItemId(c) !== id);
    },

    // 8. Subcategories
    createSubcategory: (state, action) => {
      const newSub = {
        id: `SUB-${state.subcategories.length + 1}`,
        productsCount: 0,
        createdDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        ...action.payload,
      };
      state.subcategories.unshift(newSub);
    },
    updateSubcategory: (state, action) => {
      const { id, data } = action.payload;
      const idx = state.subcategories.findIndex((s) => getItemId(s) === id);
      if (idx !== -1) {
        state.subcategories[idx] = { ...state.subcategories[idx], ...data };
      }
    },
    deleteSubcategory: (state, action) => {
      const id = action.payload;
      state.subcategories = state.subcategories.filter((s) => getItemId(s) !== id);
    },

    // 9. Products
    createProduct: (state, action) => {
      const newProd = {
        id: `PRD-${state.products.length + 1}`,
        status: 'Active',
        approvalStatus: 'Approved',
        variantsCount: 1,
        ...action.payload,
      };
      state.products.unshift(newProd);
    },
    updateProduct: (state, action) => {
      const { id, data } = action.payload;
      const idx = state.products.findIndex((p) => getItemId(p) === id);
      if (idx !== -1) {
        state.products[idx] = { ...state.products[idx], ...data };
      }
    },
    deleteProduct: (state, action) => {
      const id = action.payload;
      state.products = state.products.filter((p) => getItemId(p) !== id);
    },

    // 10. Product Variants
    createProductVariant: (state, action) => {
      const newVar = {
        id: `VAR-${Date.now().toString().slice(-4)}`,
        status: 'Active',
        ...action.payload,
      };
      state.productVariants.unshift(newVar);
    },
    updateProductVariant: (state, action) => {
      const { id, data } = action.payload;
      const idx = state.productVariants.findIndex((v) => getItemId(v) === id);
      if (idx !== -1) {
        state.productVariants[idx] = { ...state.productVariants[idx], ...data };
      }
    },
    deleteProductVariant: (state, action) => {
      const id = action.payload;
      state.productVariants = state.productVariants.filter((v) => getItemId(v) !== id);
    },

    // 11. Payouts
    approvePayout: (state, action) => {
      const id = action.payload;
      const p = state.payouts.find((item) => getItemId(item) === id);
      if (p) p.status = 'Approved';
    },
    rejectPayout: (state, action) => {
      const { id, reason } = action.payload;
      const p = state.payouts.find((item) => getItemId(item) === id);
      if (p) {
        p.status = 'Rejected';
        p.rejectionReason = reason;
      }
    },
    markPayoutPaid: (state, action) => {
      const id = action.payload;
      const p = state.payouts.find((item) => getItemId(item) === id);
      if (p) p.status = 'Paid';
    },

    // 12. Orders
    updateOrderStatus: (state, action) => {
      const { id, status } = action.payload;
      const o = state.orders.find((item) => getItemId(item) === id);
      if (o) o.status = status;
    },

    // 13. Shipments
    updateShipmentStatus: (state, action) => {
      const { id, status } = action.payload;
      const s = state.shipments.find((item) => getItemId(item) === id);
      if (s) s.status = status;
    },
    createShipment: (state, action) => {
      state.shipments.unshift(action.payload);
    },

    // Legacy Helpers
    updateLocalCommission: (state, action) => {
      const { tier, percent } = action.payload;
      state.commissionTiers[tier] = percent;
    },
    approveVendorLocally: (state, action) => {
      state.vendorApplications = state.vendorApplications.filter(
        (v) => getItemId(v) !== action.payload
      );
      state.masterMetrics.activeVendorsCount += 1;
      state.masterMetrics.pendingVendorApprovals = Math.max(0, state.masterMetrics.pendingVendorApprovals - 1);
    },
    toggleKillSwitchLocally: (state, action) => {
      const switchKey = action.payload;
      state.killSwitches[switchKey] = !state.killSwitches[switchKey];
    },
  },
  extraReducers: (builder) => {
    // Helper to streamline pending/rejected handlers
    const addAsyncCases = (thunk, key, onFulfilled) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.loading = true;
          state.actionLoading[key] = true;
          state.error = null;
          delete state.actionErrors[key];
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.loading = false;
          state.actionLoading[key] = false;
          if (onFulfilled) onFulfilled(state, action);
        })
        .addCase(thunk.rejected, (state, action) => {
          state.loading = false;
          state.actionLoading[key] = false;
          state.error = action.payload;
          state.actionErrors[key] = action.payload;
        });
    };

    // ================= 02 - Categories & Subcategories =================
    addAsyncCases(fetchAdminCategories, 'categories/fetch', (state, action) => {
      const fetched = extractArray(action.payload);
      if (fetched && fetched.length > 0) {
        state.categories = fetched;
      }
    });

    addAsyncCases(fetchAdminCategoryById, 'categories/fetchById', (state, action) => {
      state.selectedCategory = extractData(action.payload);
    });

    addAsyncCases(createAdminCategory, 'categories/create', (state, action) => {
      const newCat = extractData(action.payload);
      if (newCat) {
        state.categories.unshift(newCat);
      }
    });

    addAsyncCases(updateAdminCategory, 'categories/update', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const idx = state.categories.findIndex((c) => getItemId(c) === id);
        if (idx !== -1) {
          state.categories[idx] = { ...state.categories[idx], ...updated };
        }
      }
    });

    addAsyncCases(deleteAdminCategory, 'categories/delete', (state, action) => {
      const id = action.payload;
      state.categories = state.categories.filter((c) => getItemId(c) !== id);
    });

    addAsyncCases(fetchCategorySubcategories, 'categories/subcategories', (state, action) => {
      const fetched = extractArray(action.payload);
      state.subcategories = fetched;
      if (fetched && fetched.length > 0) {
        try { localStorage.setItem('admin_subcategories', JSON.stringify(fetched)); } catch (_) {}
      }
    });

    addAsyncCases(fetchAdminSubcategories, 'subcategories/fetch', (state, action) => {
      const fetched = extractArray(action.payload);
      if (fetched && fetched.length > 0) {
        state.subcategories = fetched;
        try { localStorage.setItem('admin_subcategories', JSON.stringify(fetched)); } catch (_) {}
      }
    });

    addAsyncCases(fetchAdminSubcategoryById, 'subcategories/fetchById', (state, action) => {
      state.selectedSubcategory = extractData(action.payload);
    });

    addAsyncCases(createAdminSubcategory, 'subcategories/create', (state, action) => {
      const newSub = extractData(action.payload);
      if (newSub) {
        state.subcategories.unshift(newSub);
        try { localStorage.setItem('admin_subcategories', JSON.stringify(state.subcategories)); } catch (_) {}
      }
    });

    addAsyncCases(updateAdminSubcategory, 'subcategories/update', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const idx = state.subcategories.findIndex((s) => getItemId(s) === id);
        if (idx !== -1) {
          state.subcategories[idx] = { ...state.subcategories[idx], ...updated };
          try { localStorage.setItem('admin_subcategories', JSON.stringify(state.subcategories)); } catch (_) {}
        }
      }
    });

    addAsyncCases(deleteAdminSubcategory, 'subcategories/delete', (state, action) => {
      const id = action.payload;
      state.subcategories = state.subcategories.filter((s) => getItemId(s) !== id);
      try { localStorage.setItem('admin_subcategories', JSON.stringify(state.subcategories)); } catch (_) {}
    });

    // ================= 02.1 - Catalog Management: Banners =================
    addAsyncCases(fetchAdminBanners, 'banners/fetch', (state, action) => {
      const fetched = extractArray(action.payload);
      if (fetched && fetched.length > 0) {
        state.banners = fetched;
        try { localStorage.setItem('admin_banners', JSON.stringify(fetched)); } catch (_) {}
      }
    });

    addAsyncCases(createAdminBanner, 'banners/create', (state, action) => {
      const newBanner = extractData(action.payload);
      if (newBanner) {
        state.banners.unshift(newBanner);
        try { localStorage.setItem('admin_banners', JSON.stringify(state.banners)); } catch (_) {}
      }
    });

    addAsyncCases(updateAdminBanner, 'banners/update', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const idx = state.banners.findIndex((b) => getItemId(b) === id);
        if (idx !== -1) {
          state.banners[idx] = { ...state.banners[idx], ...updated };
          try { localStorage.setItem('admin_banners', JSON.stringify(state.banners)); } catch (_) {}
        }
      }
    });

    addAsyncCases(deleteAdminBanner, 'banners/delete', (state, action) => {
      const id = action.payload;
      state.banners = state.banners.filter((b) => getItemId(b) !== id);
      try { localStorage.setItem('admin_banners', JSON.stringify(state.banners)); } catch (_) {}
    });

    // ================= 03 - Products & Variants =================
    addAsyncCases(fetchAdminProducts, 'products/fetch', (state, action) => {
      const fetched = extractArray(action.payload);
      if (Array.isArray(fetched)) {
        state.products = fetched;
      }
    });

    addAsyncCases(fetchAdminOwnProducts, 'products/own/fetch', (state, action) => {
      const fetched = extractArray(action.payload);
      if (Array.isArray(fetched) && fetched.length > 0) {
        state.adminOwnProducts = fetched.map((p) => ({
          ...p,
          owner: 'admin',
          createdBy: 'admin',
          isAdminProduct: true,
          source: 'ADMIN',
        }));
        const existingIds = new Set(state.products.map((p) => getItemId(p)));
        fetched.forEach((item) => {
          const id = getItemId(item);
          const marked = { ...item, owner: 'admin', createdBy: 'admin', isAdminProduct: true, source: 'ADMIN' };
          if (!existingIds.has(id)) {
            state.products.push(marked);
            existingIds.add(id);
          } else {
            const idx = state.products.findIndex((p) => getItemId(p) === id);
            if (idx !== -1) {
              state.products[idx] = { ...state.products[idx], ...marked };
            }
          }
        });
      }
    });

    addAsyncCases(fetchAdminFeaturedProducts, 'products/featured/fetch', (state, action) => {
      const fetched = extractArray(action.payload);
      if (fetched && fetched.length > 0) {
        state.featuredProducts = fetched;
      }
    });

    addAsyncCases(updateAdminFeaturedProducts, 'products/featured/update', (state, action) => {
      const payload = action.meta?.arg;
      if (payload?.productIds && Array.isArray(payload.productIds)) {
        const isFeatured = payload.isFeatured !== false;
        payload.productIds.forEach((id) => {
          const prod = state.products.find((p) => getItemId(p) === id);
          if (prod) {
            prod.isFeatured = isFeatured;
            if (isFeatured) {
              if (payload.featuredFrom) prod.featuredFrom = payload.featuredFrom;
              if (payload.featuredTill) prod.featuredTill = payload.featuredTill;
            } else {
              delete prod.featuredFrom;
              delete prod.featuredTill;
            }
          }
          if (isFeatured) {
            const exists = state.featuredProducts.some((f) => getItemId(f) === id);
            if (!exists) {
              state.featuredProducts.push({
                _id: id,
                id,
                ...(prod || {}),
                isFeatured: true,
                featuredFrom: payload.featuredFrom,
                featuredTill: payload.featuredTill,
              });
            } else {
              const f = state.featuredProducts.find((f) => getItemId(f) === id);
              if (f) {
                f.isFeatured = true;
                f.featuredFrom = payload.featuredFrom;
                f.featuredTill = payload.featuredTill;
              }
            }
          } else {
            state.featuredProducts = state.featuredProducts.filter((f) => getItemId(f) !== id);
          }
        });
      }
    });

    addAsyncCases(fetchAdminProductById, 'products/fetchById', (state, action) => {
      state.selectedProduct = extractData(action.payload);
    });

    addAsyncCases(createAdminProduct, 'products/create', (state, action) => {
      const newProd = extractData(action.payload);
      if (newProd) state.products.unshift(newProd);
    });

    addAsyncCases(updateAdminProduct, 'products/update', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const idx = state.products.findIndex((p) => getItemId(p) === id);
        if (idx !== -1) state.products[idx] = { ...state.products[idx], ...updated };
      }
    });

    addAsyncCases(deleteAdminProduct, 'products/delete', (state, action) => {
      const id = action.payload;
      state.products = state.products.filter((p) => getItemId(p) !== id);
    });

    addAsyncCases(updateAdminProductStatus, 'products/updateStatus', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const prod = state.products.find((p) => getItemId(p) === id);
        if (prod) Object.assign(prod, updated);
      }
    });

    addAsyncCases(updateAdminProductCommission, 'products/updateCommission', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const prod = state.products.find((p) => getItemId(p) === id);
        if (prod) Object.assign(prod, updated);
      }
    });

    addAsyncCases(setAdminInfluencerPromotion, 'products/influencerPromotion', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const prod = state.products.find((p) => getItemId(p) === id);
        if (prod) Object.assign(prod, updated);
      }
    });

    addAsyncCases(fetchProductVariants, 'products/variants/fetch', (state, action) => {
      state.productVariants = extractArray(action.payload);
    });

    addAsyncCases(addProductVariantThunk, 'products/variants/add', (state, action) => {
      const newVar = extractData(action.payload);
      if (newVar) state.productVariants.unshift(newVar);
    });

    addAsyncCases(fetchVariantById, 'products/variants/fetchById', (state, action) => {
      state.selectedVariant = extractData(action.payload);
    });

    addAsyncCases(updateProductVariantThunk, 'products/variants/update', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const idx = state.productVariants.findIndex((v) => getItemId(v) === id);
        if (idx !== -1) state.productVariants[idx] = { ...state.productVariants[idx], ...updated };
      }
    });

    addAsyncCases(deleteProductVariantThunk, 'products/variants/delete', (state, action) => {
      const id = action.payload;
      state.productVariants = state.productVariants.filter((v) => getItemId(v) !== id);
    });

    addAsyncCases(fetchVendorProductCounts, 'products/vendorCounts', (state, action) => {
      const items = extractArray(action.payload);
      state.vendorProductCounts = items;
      if (items.length > 0 && state.products.length === 0) {
        state.products = items;
      }
    });

    // ================= 11 - Orders & Warehouse =================
    addAsyncCases(fetchAdminOrders, 'orders/fetch', (state, action) => {
      state.orders = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminOrderById, 'orders/fetchById', (state, action) => {
      state.selectedOrder = extractData(action.payload);
    });

    addAsyncCases(updateAdminOrderItemStatus, 'orders/itemStatus', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const o = state.orders.find((ord) => getItemId(ord) === id);
        if (o) Object.assign(o, updated);
      }
    });

    addAsyncCases(receiveOrderAtWarehouse, 'orders/receiveWarehouse', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const o = state.orders.find((ord) => getItemId(ord) === id);
        if (o) Object.assign(o, updated);
      }
    });

    addAsyncCases(fetchAdminWarehouse, 'warehouse/fetch', (state, action) => {
      state.warehouse = extractArray(action.payload);
    });

    // ================= 11 / 18 - Shipments =================
    addAsyncCases(fetchAdminShipments, 'shipments/fetch', (state, action) => {
      state.shipments = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminShipmentById, 'shipments/fetchById', (state, action) => {
      state.selectedShipment = extractData(action.payload);
    });

    addAsyncCases(createAdminShipment, 'shipments/create', (state, action) => {
      const newShipment = extractData(action.payload);
      if (newShipment) state.shipments.unshift(newShipment);
    });

    addAsyncCases(updateAdminShipmentStatus, 'shipments/updateStatus', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const s = state.shipments.find((sh) => getItemId(sh) === id);
        if (s) Object.assign(s, updated);
      }
    });

    addAsyncCases(cancelAdminShipment, 'shipments/cancel', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const s = state.shipments.find((sh) => getItemId(sh) === id);
        if (s) Object.assign(s, updated);
      }
    });

    // ================= 12 - Vendor Orders =================
    addAsyncCases(fetchAdminVendorOrders, 'vendorOrders/fetch', (state, action) => {
      state.vendorOrders = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminVendorOrderById, 'vendorOrders/fetchById', (state, action) => {
      state.selectedVendorOrder = extractData(action.payload);
    });

    addAsyncCases(updateAdminVendorOrderTracking, 'vendorOrders/tracking', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const vo = state.vendorOrders.find((v) => getItemId(v) === id);
        if (vo) Object.assign(vo, updated);
      }
    });

    addAsyncCases(addAdminVendorOrderEvent, 'vendorOrders/event', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const vo = state.vendorOrders.find((v) => getItemId(v) === id);
        if (vo) Object.assign(vo, updated);
      }
    });

    addAsyncCases(updateAdminVendorOrderStatus, 'vendorOrders/status', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const vo = state.vendorOrders.find((v) => getItemId(v) === id);
        if (vo) Object.assign(vo, updated);
      }
    });

    // ================= 13 - Reviews =================
    addAsyncCases(fetchAdminReviews, 'reviews/fetch', (state, action) => {
      state.reviews = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminReviewById, 'reviews/fetchById', (state, action) => {
      state.selectedReview = extractData(action.payload);
    });

    addAsyncCases(deleteAdminReview, 'reviews/delete', (state, action) => {
      const id = action.payload;
      state.reviews = state.reviews.filter((r) => getItemId(r) !== id);
    });

    // ================= 14 - Commission Reports =================
    addAsyncCases(fetchAdminCommissionSummary, 'commission/summary', (state, action) => {
      state.commissionSummary = extractData(action.payload);
    });
    addAsyncCases(fetchAdminCommissionHistory, 'commission/history', (state, action) => {
      state.commissionHistory = extractArray(action.payload);
    });
    addAsyncCases(fetchAdminCommissionByProduct, 'commission/byProduct', (state, action) => {
      state.commissionByProduct = extractArray(action.payload);
    });

    // ================= 15 - Finance, Commissions & Income =================
    addAsyncCases(fetchCommissionRates, 'finance/commissionRates', (state, action) => {
      state.commissionRates = extractArray(action.payload);
    });

    addAsyncCases(setCommissionRate, 'finance/setCommissionRate', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated) || updated.level;
        const idx = state.commissionRates.findIndex((r) => (getItemId(r) || r.level) === id);
        if (idx !== -1) {
          state.commissionRates[idx] = { ...state.commissionRates[idx], ...updated };
        } else {
          state.commissionRates.push(updated);
        }
      }
    });

    addAsyncCases(setPlatformCommissionThunk, 'finance/setPlatformCommission', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        state.platformCommission = updated;
      }
    });

    addAsyncCases(creditWalletAdmin, 'finance/creditWallet', () => {
      // Wallet credited successfully
    });

    addAsyncCases(fetchAdminIncome, 'finance/incomeList', (state, action) => {
      state.incomeList = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminIncomeSummary, 'finance/incomeSummary', (state, action) => {
      state.incomeSummary = extractData(action.payload);
    });

    addAsyncCases(updateWithdrawalStatusAdmin, 'finance/withdrawalStatus', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const w = state.incomeList.find((item) => getItemId(item) === id);
        if (w) Object.assign(w, updated);
      }
    });

    // ================= 16 - Users, KYC & Influencers =================
    addAsyncCases(fetchAdminUsers, 'users/fetch', (state, action) => {
      state.users = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminUserKycRequests, 'users/kycRequests', (state, action) => {
      state.promoterPanSubmissions = extractArray(action.payload);
    });

    addAsyncCases(reviewAdminUserKyc, 'users/reviewKyc', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated) || action.meta?.arg?.userId;
        const u = state.users.find((user) => getItemId(user) === id);
        if (u) Object.assign(u, updated);
        const k = state.promoterPanSubmissions.find(
          (item) => getItemId(item) === id || item.userId === id
        );
        if (k) Object.assign(k, updated);
      }
    });

    addAsyncCases(fetchAdminInfluencers, 'influencers/fetch', (state, action) => {
      state.influencers = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminInfluencerById, 'influencers/fetchById', (state, action) => {
      state.selectedInfluencer = extractData(action.payload);
    });

    addAsyncCases(fetchAdminUserById, 'users/fetchById', (state, action) => {
      state.selectedUser = extractData(action.payload);
    });

    addAsyncCases(updateAdminUserRole, 'users/updateRole', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const u = state.users.find((user) => getItemId(user) === id);
        if (u) Object.assign(u, updated);
      }
    });

    // ================= 17 - Vendors & KYC =================
    addAsyncCases(fetchAdminVendors, 'vendors/fetch', (state, action) => {
      state.vendors = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminVendorById, 'vendors/fetchById', (state, action) => {
      state.selectedVendor = extractData(action.payload);
    });

    addAsyncCases(fetchAdminVendorProducts, 'vendors/products', (state, action) => {
      state.vendorProducts = extractArray(action.payload);
    });

    addAsyncCases(fetchAdminKycRequests, 'vendors/kycRequests', (state, action) => {
      state.kycSubmissions = extractArray(action.payload);
    });

    addAsyncCases(reviewAdminVendorKyc, 'vendors/reviewKyc', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated);
        const v = state.vendors.find((ven) => getItemId(ven) === id);
        if (v) Object.assign(v, updated);
        const k = state.kycSubmissions.find((kyc) => getItemId(kyc) === id || kyc.vendorId === id);
        if (k) Object.assign(k, updated);
      }
    });

    addAsyncCases(approveAdminVendor, 'vendors/approve', (state, action) => {
      const updated = extractData(action.payload);
      const id = getItemId(updated) || action.meta?.arg;
      const v = state.vendors.find((ven) => getItemId(ven) === id);
      if (v) {
        v.status = 'Active';
        v.isActive = true;
      }
    });

    addAsyncCases(rejectAdminVendor, 'vendors/reject', (state, action) => {
      const updated = extractData(action.payload);
      const id = getItemId(updated) || action.meta?.arg?.id;
      const v = state.vendors.find((ven) => getItemId(ven) === id);
      if (v) {
        v.status = 'Blocked';
        v.isActive = false;
      }
    });

    // ================= 19 - Sub-Admins Management =================
    addAsyncCases(fetchAdminSubadmins, 'subadmins/fetch', (state, action) => {
      const fetched = extractArray(action.payload);
      if (Array.isArray(fetched)) {
        state.subadmins = fetched;
      }
    });

    addAsyncCases(fetchAdminSubadminById, 'subadmins/fetchById', (state, action) => {
      state.selectedSubadmin = extractData(action.payload);
    });

    addAsyncCases(createAdminSubadmin, 'subadmins/create', (state, action) => {
      const newSub = extractData(action.payload);
      if (newSub) state.subadmins.unshift(newSub);
    });

    addAsyncCases(updateAdminSubadmin, 'subadmins/update', (state, action) => {
      const updated = extractData(action.payload);
      if (updated) {
        const id = getItemId(updated) || action.meta?.arg?.id;
        const idx = state.subadmins.findIndex((s) => getItemId(s) === id);
        if (idx !== -1) {
          state.subadmins[idx] = { ...state.subadmins[idx], ...updated };
        }
      }
    });

    addAsyncCases(deleteAdminSubadmin, 'subadmins/delete', (state, action) => {
      const id = action.meta?.arg || action.payload;
      state.subadmins = state.subadmins.filter((s) => getItemId(s) !== id);
    });

    // ================= Legacy Handlers =================
    addAsyncCases(fetchMasterMetrics, 'legacy/masterMetrics', (state, action) => {
      const metrics = extractData(action.payload);
      if (metrics) state.masterMetrics = metrics;
    });

    addAsyncCases(fetchVendorApplications, 'legacy/vendorApplications', (state, action) => {
      state.vendorApplications = extractArray(action.payload);
    });
  },
});

// ============================================================================
// SELECTORS FOR OPTIMAL RENDERING
// ============================================================================

export const selectAdminCategories = (state) => state.admin?.categories || [];
export const selectAdminSubcategories = (state) => state.admin?.subcategories || [];
export const selectAdminProducts = (state) => state.admin?.products || [];
export const selectAdminVariants = (state) => state.admin?.productVariants || [];
export const selectAdminOrders = (state) => state.admin?.orders || [];
export const selectAdminShipments = (state) => state.admin?.shipments || [];
export const selectAdminWarehouse = (state) => state.admin?.warehouse || [];
export const selectAdminVendorOrders = (state) => state.admin?.vendorOrders || [];
export const selectAdminReviews = (state) => state.admin?.reviews || [];
export const selectAdminVendors = (state) => state.admin?.vendors || [];
export const selectAdminKycSubmissions = (state) => state.admin?.kycSubmissions || [];
export const selectAdminUsers = (state) => state.admin?.users || [];
export const selectAdminSubadmins = (state) => state.admin?.subadmins || [];
export const selectAdminFinanceSummary = (state) => state.admin?.incomeSummary;
export const selectAdminLoading = (state) => state.admin?.loading || false;
export const selectAdminError = (state) => state.admin?.error || null;
export const selectActionLoading = (actionKey) => (state) =>
  state.admin?.actionLoading?.[actionKey] || false;

// ============================================================================
// EXPORT REDUCER ACTIONS & REDUCER
// ============================================================================

export const {
  clearAdminError,
  setVendorStatus,
  approveVendorKyc,
  rejectVendorKyc,
  approveVendorProduct,
  rejectVendorProduct,
  setPromoterStatus,
  approvePromoterPan,
  rejectPromoterPan,
  setInfluencerStatus,
  setUserStatus,
  createCategory,
  updateCategory,
  deleteCategory,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductVariant,
  updateProductVariant,
  deleteProductVariant,
  approvePayout,
  rejectPayout,
  markPayoutPaid,
  updateOrderStatus,
  updateShipmentStatus,
  createShipment,
  updateLocalCommission,
  approveVendorLocally,
  toggleKillSwitchLocally,
} = adminSlice.actions;

export {
  fetchAdminCategories,
  fetchAdminCategoryById,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  fetchCategorySubcategories,
  fetchAdminSubcategories,
  fetchAdminSubcategoryById,
  createAdminSubcategory,
  updateAdminSubcategory,
  deleteAdminSubcategory,
  fetchAdminBanners,
  createAdminBanner,
  updateAdminBanner,
  deleteAdminBanner,
  fetchAdminProducts,
  fetchAdminOwnProducts,
  fetchAdminProductById,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  updateAdminProductStatus,
  updateAdminProductCommission,
  setAdminInfluencerPromotion,
  submitAdminProductForApproval,
  fetchProductVariants,
  addProductVariantThunk,
  fetchVariantById,
  updateProductVariantThunk,
  deleteProductVariantThunk,
  fetchVendorProductCounts,
  fetchAdminOrders,
  fetchAdminOrderById,
  updateAdminOrderItemStatus,
  receiveOrderAtWarehouse,
  fetchAdminWarehouse,
  fetchAdminShipments,
  fetchAdminShipmentById,
  createAdminShipment,
  updateAdminShipmentStatus,
  cancelAdminShipment,
  fetchAdminVendorOrders,
  fetchAdminVendorOrderById,
  updateAdminVendorOrderTracking,
  addAdminVendorOrderEvent,
  updateAdminVendorOrderStatus,
  fetchAdminReviews,
  fetchAdminReviewById,
  deleteAdminReview,
  fetchAdminCommissionSummary,
  fetchAdminCommissionHistory,
  fetchAdminCommissionByProduct,
  fetchCommissionRates,
  setCommissionRate,
  setPlatformCommissionThunk,
  creditWalletAdmin,
  fetchAdminIncome,
  fetchAdminIncomeSummary,
  updateWithdrawalStatusAdmin,
  fetchAdminUsers,
  fetchAdminUserKycRequests,
  reviewAdminUserKyc,
  fetchAdminInfluencers,
  fetchAdminInfluencerById,
  fetchAdminUserById,
  updateAdminUserRole,
  fetchAdminVendors,
  fetchAdminVendorById,
  fetchAdminVendorProducts,
  fetchAdminKycRequests,
  reviewAdminVendorKyc,
  approveAdminVendor,
  rejectAdminVendor,
  fetchAdminSubadmins,
  fetchAdminSubadminById,
  createAdminSubadmin,
  updateAdminSubadmin,
  deleteAdminSubadmin,
  fetchMasterMetrics,
  fetchVendorApplications,
} from './adminApi';

export default adminSlice.reducer;
