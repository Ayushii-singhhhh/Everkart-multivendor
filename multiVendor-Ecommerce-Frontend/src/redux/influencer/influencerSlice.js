// src/redux/influencer/influencerSlice.js
import { createSlice } from '@reduxjs/toolkit';
import {
  // Auth & Profile
  loginInfluencer,
  registerInfluencer,
  fetchInfluencerProfile,
  updateInfluencerProfile,
  fetchInfluencerKyc,
  submitInfluencerKyc,
  // Videos
  fetchInfluencerVideos,
  addInfluencerVideo,
  updateInfluencerVideo,
  deleteInfluencerVideo,
  fetchCampaigns,
  // Products Catalog (INFLUENCER_COMMISSION_API_CHANGES.md & oinfluence.md Section 6)
  fetchInfluencerProducts,
  fetchInfluencerProductDetail,
  // Commission History
  fetchInfluencerCommissionHistory,
  // Referral & Sales Report (oinfluence.md Section 7)
  fetchInfluencerLink,
  fetchInfluencerSalesReport,
  trackInfluencerClick,
  // Tenders (oinfluence.md Section 8)
  fetchInfluencerTenders,
  fetchInfluencerTenderDetail,
  respondInfluencerTender,
  submitInfluencerTenderReel,
  // Wallet & Payouts (oinfluence.md Section 9)
  fetchInfluencerWallet,
  requestInfluencerWithdrawal,
  // Notifications (oinfluence.md Section 10)
  fetchInfluencerNotifications,
  fetchInfluencerUnreadNotificationCount,
  markAllInfluencerNotificationsRead,
  markInfluencerNotificationRead,
  deleteInfluencerNotification,
} from './influencerApi';
import { getStoredAuth } from '../../utils/authStorage';
import { USER_ROLES } from '../../utils/constants';

const extractData = (payload, fallback = null) => {
  if (payload === undefined || payload === null) return fallback;
  if (payload.data !== undefined) return payload.data;
  return payload;
};

const extractArray = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.products)) return payload.products;
  if (Array.isArray(payload.videos)) return payload.videos;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.tenders)) return payload.tenders;
  return [];
};

const getItemId = (item) => item?._id || item?.id;

const storedInfluencerUser = getStoredAuth(USER_ROLES.INFLUENCER)?.user || null;

const initialState = {
  // 1. Profile & Creator State (oinfluence.md Section 4.1 & 4.2)
  profile: storedInfluencerUser,
  videos: [],
  rateCard: {
    chargePerVideo: 0,
  },
  campaigns: [],
  mediaItems: [],

  // 2. KYC Compliance (oinfluence.md Section 4.3 & 4.4)
  kyc: storedInfluencerUser?.kyc || null,
  kycLoading: false,
  kycError: null,
  kycSubmitStatus: {
    loading: false,
    success: false,
    error: null,
  },

  // 3. Products Catalog (oinfluence.md Section 6 & INFLUENCER_COMMISSION_API_CHANGES.md Section 2)
  products: [],
  productsPagination: {
    page: 1,
    limit: 12,
    total: 0,
    pages: 1,
  },
  productsLoading: false,
  productsError: null,
  currentProduct: null,
  currentProductLoading: false,
  currentProductError: null,

  // 4. Commission History (INFLUENCER_COMMISSION_API_CHANGES.md Section 2.3)
  // totals: { earned, pending, available, reversed }
  // byProduct: [{ productId, product, rate, sales, units, earned, pending, available }]
  // entries: { items: [...], pagination: { page, limit, total, pages } }
  commissionHistory: {
    totals: {
      earned: 0,
      pending: 0,
      available: 0,
      reversed: 0,
    },
    byProduct: [],
    entries: {
      items: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        pages: 1,
      },
    },
  },
  commissionHistoryLoading: false,
  commissionHistoryError: null,

  // 5. Referral Link & Sales Report (oinfluence.md Section 7)
  referralLink: {
    referralCode: '',
    couponCode: '',
    couponDiscountPercent: 0,
    isApproved: false,
    howToUse: '',
  },
  referralLinkLoading: false,
  referralLinkError: null,

  salesReport: {
    totals: {
      sales: 0,
      revenue: 0,
      commissionEarned: 0,
      clicks: 0,
      visitors: 0,
      conversionRate: 0,
    },
    items: [],
    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      pages: 1,
    },
  },
  salesReportLoading: false,
  salesReportError: null,

  // 6. Vendor Reel Requests / Tenders (oinfluence.md Section 8)
  tenders: [],
  tendersPagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 1,
  },
  tendersLoading: false,
  tendersError: null,
  currentTender: null,
  tenderActionStatus: {
    loading: false,
    success: false,
    error: null,
  },

  // 7. Wallet & Escrow Balances (oinfluence.md Section 9)
  wallet: {
    balance: 0,
    pendingBalance: 0,
    availableBalance: 0,
    tdsPercent: 5,
    minWithdraw: 500,
    kycStatus: 'not_submitted',
    history: {
      items: [],
      pagination: { page: 1, limit: 10, total: 0, pages: 1 },
    },
    transactions: [],
  },
  walletLoading: false,
  walletError: null,

  // 8. Withdrawal Processing State
  withdrawal: {
    loading: false,
    success: false,
    error: null,
    lastRequest: null,
  },

  // 9. Referral Click Tracking State
  clickTracking: {
    loading: false,
    success: false,
    error: null,
  },

  // 10. Notifications (oinfluence.md Section 10)
  notifications: [],
  unreadNotificationCount: 0,
  notificationsLoading: false,
  notificationsError: null,

  // General Loading & Error
  loading: false,
  error: null,
};

const influencerSlice = createSlice({
  name: 'influencer',
  initialState,
  reducers: {
    updateLocalRateCard: (state, action) => {
      state.rateCard = { ...state.rateCard, ...action.payload };
    },
    setCurrentProduct: (state, action) => {
      state.currentProduct = action.payload;
    },
    setCurrentTender: (state, action) => {
      state.currentTender = action.payload;
    },
    resetWithdrawalStatus: (state) => {
      state.withdrawal = {
        loading: false,
        success: false,
        error: null,
        lastRequest: null,
      };
    },
    resetTenderActionStatus: (state) => {
      state.tenderActionStatus = {
        loading: false,
        success: false,
        error: null,
      };
    },
    resetKycSubmitStatus: (state) => {
      state.kycSubmitStatus = {
        loading: false,
        success: false,
        error: null,
      };
    },
    clearInfluencerError: (state) => {
      state.error = null;
      state.kycError = null;
      state.productsError = null;
      state.currentProductError = null;
      state.commissionHistoryError = null;
      state.referralLinkError = null;
      state.salesReportError = null;
      state.tendersError = null;
      state.walletError = null;
      state.notificationsError = null;
      if (state.withdrawal) state.withdrawal.error = null;
      if (state.tenderActionStatus) state.tenderActionStatus.error = null;
      if (state.kycSubmitStatus) state.kycSubmitStatus.error = null;
      if (state.clickTracking) state.clickTracking.error = null;
    },
  },
  extraReducers: (builder) => {
    const syncCreatorAuthData = (state, action) => {
      const user = action.payload?.user || action.payload?.influencer || null;
      if (user && typeof user === 'object') {
        state.profile = user;
        state.kyc = user.kyc || null;
        if (Array.isArray(user.videos)) state.videos = user.videos;
        if (user.couponCode || user.referralCode) {
          state.referralLink = {
            ...state.referralLink,
            couponCode: user.couponCode || '',
            referralCode: user.referralCode || '',
          };
        }
      }
    };

    builder
      .addCase(loginInfluencer.fulfilled, syncCreatorAuthData)
      .addCase(registerInfluencer.fulfilled, syncCreatorAuthData)
      // 1. Profile
      .addCase(fetchInfluencerProfile.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchInfluencerProfile.fulfilled, (state, action) => {
        state.loading = false;
        const data = extractData(action.payload);
        if (data && typeof data === 'object') {
          state.profile = data;
          localStorage.setItem('influencer_user', JSON.stringify({ ...data, role: 'INFLUENCER' }));
          if (Array.isArray(data.videos)) state.videos = data.videos;
          if (data.chargePerVideo !== undefined) state.rateCard.chargePerVideo = data.chargePerVideo;
          if (data.kyc) {
            state.kyc = data.kyc;
          }
          if (data.couponCode || data.referralCode) {
            state.referralLink = {
              ...(state.referralLink || {}),
              couponCode: data.couponCode || state.referralLink?.couponCode || '',
              referralCode: data.referralCode || state.referralLink?.referralCode || '',
            };
          }
        }
      })
      .addCase(fetchInfluencerProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateInfluencerProfile.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        if (data) {
          state.profile = { ...(state.profile || {}), ...data };
          if (data.chargePerVideo) state.rateCard.chargePerVideo = data.chargePerVideo;
        }
      })

      // 2. KYC
      .addCase(fetchInfluencerKyc.pending, (state) => {
        state.kycLoading = true;
        state.kycError = null;
      })
      .addCase(fetchInfluencerKyc.fulfilled, (state, action) => {
        state.kycLoading = false;
        state.kyc = extractData(action.payload);
      })
      .addCase(fetchInfluencerKyc.rejected, (state, action) => {
        state.kycLoading = false;
        state.kycError = action.payload;
      })
      .addCase(submitInfluencerKyc.pending, (state) => {
        state.kycSubmitStatus.loading = true;
        state.kycSubmitStatus.success = false;
        state.kycSubmitStatus.error = null;
      })
      .addCase(submitInfluencerKyc.fulfilled, (state, action) => {
        state.kycSubmitStatus.loading = false;
        state.kycSubmitStatus.success = true;
        state.kyc = extractData(action.payload);
      })
      .addCase(submitInfluencerKyc.rejected, (state, action) => {
        state.kycSubmitStatus.loading = false;
        state.kycSubmitStatus.success = false;
        state.kycSubmitStatus.error = action.payload;
      })

      // 3. Videos
      .addCase(fetchInfluencerVideos.fulfilled, (state, action) => {
        state.videos = extractArray(action.payload);
      })
      .addCase(addInfluencerVideo.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) state.videos.unshift(item);
      })
      .addCase(updateInfluencerVideo.fulfilled, (state, action) => {
        const item = extractData(action.payload);
        if (item) {
          const id = getItemId(item);
          const idx = state.videos.findIndex((v) => getItemId(v) === id);
          if (idx !== -1) state.videos[idx] = { ...state.videos[idx], ...item };
        }
      })
      .addCase(deleteInfluencerVideo.fulfilled, (state, action) => {
        const id = action.payload;
        state.videos = state.videos.filter((v) => getItemId(v) !== id);
      })

      // 4. Products Catalog
      .addCase(fetchInfluencerProducts.pending, (state) => {
        state.productsLoading = true;
        state.productsError = null;
      })
      .addCase(fetchInfluencerProducts.fulfilled, (state, action) => {
        state.productsLoading = false;
        const payload = action.payload;
        const data = extractData(payload);

        if (Array.isArray(data)) {
          state.products = data;
        } else if (data && typeof data === 'object') {
          if (Array.isArray(data.products)) {
            state.products = data.products;
          } else if (Array.isArray(data.items)) {
            state.products = data.items;
          } else if (Array.isArray(payload?.products)) {
            state.products = payload.products;
          } else if (Array.isArray(payload?.items)) {
            state.products = payload.items;
          } else if (Array.isArray(payload?.data?.products)) {
            state.products = payload.data.products;
          } else if (Array.isArray(payload?.data?.items)) {
            state.products = payload.data.items;
          }
          if (data.pagination) {
            state.productsPagination = { ...state.productsPagination, ...data.pagination };
          } else if (payload?.pagination) {
            state.productsPagination = { ...state.productsPagination, ...payload.pagination };
          }
          if (data.referralCode) {
            state.referralLink.referralCode = data.referralCode;
          }
        }
      })
      .addCase(fetchInfluencerProducts.rejected, (state, action) => {
        state.productsLoading = false;
        state.productsError = action.payload;
      })

      // Product Detail
      .addCase(fetchInfluencerProductDetail.pending, (state) => {
        state.currentProductLoading = true;
        state.currentProductError = null;
      })
      .addCase(fetchInfluencerProductDetail.fulfilled, (state, action) => {
        state.currentProductLoading = false;
        const data = extractData(action.payload);
        state.currentProduct = data?.product || data;
      })
      .addCase(fetchInfluencerProductDetail.rejected, (state, action) => {
        state.currentProductLoading = false;
        state.currentProductError = action.payload;
      })

      // 5. Commission History
      .addCase(fetchInfluencerCommissionHistory.pending, (state) => {
        state.commissionHistoryLoading = true;
        state.commissionHistoryError = null;
      })
      .addCase(fetchInfluencerCommissionHistory.fulfilled, (state, action) => {
        state.commissionHistoryLoading = false;
        const data = extractData(action.payload) || {};
        state.commissionHistory = {
          totals: data.totals || {
            earned: 0,
            pending: 0,
            available: 0,
            reversed: 0,
          },
          byProduct: Array.isArray(data.byProduct) ? data.byProduct : [],
          entries: data.entries || {
            items: Array.isArray(data.items) ? data.items : [],
            pagination: data.pagination || { page: 1, limit: 10, total: 0, pages: 1 },
          },
        };
      })
      .addCase(fetchInfluencerCommissionHistory.rejected, (state, action) => {
        state.commissionHistoryLoading = false;
        state.commissionHistoryError = action.payload;
      })

      // 6. Referral Link (oinfluence.md Section 7.1)
      .addCase(fetchInfluencerLink.pending, (state) => {
        state.referralLinkLoading = true;
        state.referralLinkError = null;
      })
      .addCase(fetchInfluencerLink.fulfilled, (state, action) => {
        state.referralLinkLoading = false;
        const data = extractData(action.payload);
        if (data && typeof data === 'object') {
          const referralCode = data.referralCode || data.code || state.referralLink.referralCode;
          const couponCode = data.couponCode || state.referralLink.couponCode || (referralCode ? `${referralCode}20` : '');
          const origin = typeof window !== 'undefined' ? window.location.origin : 'https://vendora.in';
          const referralUrl = data.referralUrl || (referralCode ? `${origin}/?inf=${referralCode}` : '');

          state.referralLink = {
            ...state.referralLink,
            ...data,
            referralCode,
            couponCode,
            referralUrl,
          };
        }
      })
      .addCase(fetchInfluencerLink.rejected, (state, action) => {
        state.referralLinkLoading = false;
        state.referralLinkError = action.payload;
      })

      // Sales Report (oinfluence.md Section 7.2)
      .addCase(fetchInfluencerSalesReport.pending, (state) => {
        state.salesReportLoading = true;
        state.salesReportError = null;
      })
      .addCase(fetchInfluencerSalesReport.fulfilled, (state, action) => {
        state.salesReportLoading = false;
        const data = extractData(action.payload) || {};
        const totals = data.totals || {};
        const items = Array.isArray(data.items) ? data.items : extractArray(action.payload);
        state.salesReport = {
          ...state.salesReport,
          ...data,
          totals,
          items,
          pagination: data.pagination || state.salesReport.pagination,
          lockedCustomersCount: Number(totals.uniqueVisitors ?? totals.customers ?? totals.orders ?? 0),
          totalClicks: Number(totals.clicks ?? 0),
          totalOrders: Number(totals.orders ?? 0),
          totalSales: Number(totals.sales ?? totals.totalSales ?? 0),
          totalCommission: Number(totals.commission ?? totals.totalCommission ?? 0),
          conversionRate: Number(totals.conversion ?? (totals.clicks > 0 ? ((totals.orders / totals.clicks) * 100).toFixed(1) : 0)),
        };
      })
      .addCase(fetchInfluencerSalesReport.rejected, (state, action) => {
        state.salesReportLoading = false;
        state.salesReportError = action.payload;
      })

      // 7. Vendor Reel Requests / Tenders (oinfluence.md Section 8)
      .addCase(fetchInfluencerTenders.pending, (state) => {
        state.tendersLoading = true;
        state.tendersError = null;
      })
      .addCase(fetchInfluencerTenders.fulfilled, (state, action) => {
        state.tendersLoading = false;
        const data = extractData(action.payload);
        if (Array.isArray(data)) {
          state.tenders = data;
        } else if (data && typeof data === 'object') {
          state.tenders = data.items || data.tenders || [];
          if (data.pagination) {
            state.tendersPagination = { ...state.tendersPagination, ...data.pagination };
          }
        }
      })
      .addCase(fetchInfluencerTenders.rejected, (state, action) => {
        state.tendersLoading = false;
        state.tendersError = action.payload;
      })
      .addCase(fetchInfluencerTenderDetail.fulfilled, (state, action) => {
        state.currentTender = extractData(action.payload);
      })
      .addCase(respondInfluencerTender.pending, (state) => {
        state.tenderActionStatus.loading = true;
        state.tenderActionStatus.success = false;
        state.tenderActionStatus.error = null;
      })
      .addCase(respondInfluencerTender.fulfilled, (state, action) => {
        state.tenderActionStatus.loading = false;
        state.tenderActionStatus.success = true;
        const updated = extractData(action.payload);
        if (updated) {
          const id = getItemId(updated);
          const idx = state.tenders.findIndex((t) => getItemId(t) === id);
          if (idx !== -1) state.tenders[idx] = { ...state.tenders[idx], ...updated };
          if (getItemId(state.currentTender) === id) {
            state.currentTender = { ...state.currentTender, ...updated };
          }
        }
      })
      .addCase(respondInfluencerTender.rejected, (state, action) => {
        state.tenderActionStatus.loading = false;
        state.tenderActionStatus.success = false;
        state.tenderActionStatus.error = action.payload;
      })
      .addCase(submitInfluencerTenderReel.pending, (state) => {
        state.tenderActionStatus.loading = true;
        state.tenderActionStatus.success = false;
        state.tenderActionStatus.error = null;
      })
      .addCase(submitInfluencerTenderReel.fulfilled, (state, action) => {
        state.tenderActionStatus.loading = false;
        state.tenderActionStatus.success = true;
        const updated = extractData(action.payload);
        if (updated) {
          const id = getItemId(updated);
          const idx = state.tenders.findIndex((t) => getItemId(t) === id);
          if (idx !== -1) state.tenders[idx] = { ...state.tenders[idx], ...updated };
          if (getItemId(state.currentTender) === id) {
            state.currentTender = { ...state.currentTender, ...updated };
          }
        }
      })
      .addCase(submitInfluencerTenderReel.rejected, (state, action) => {
        state.tenderActionStatus.loading = false;
        state.tenderActionStatus.success = false;
        state.tenderActionStatus.error = action.payload;
      })

      // 8. Influencer Wallet (oinfluence.md Section 9)
      .addCase(fetchInfluencerWallet.pending, (state) => {
        state.walletLoading = true;
        state.walletError = null;
      })
      .addCase(fetchInfluencerWallet.fulfilled, (state, action) => {
        state.walletLoading = false;
        const data = extractData(action.payload) || {};
        if (typeof data === 'object') {
          const rawBalance = data.balance;
          const balance = typeof rawBalance === 'object' && rawBalance !== null ? rawBalance : {};
          const earning = balance.earning && typeof balance.earning === 'object' ? balance.earning : balance;
          const shopping = balance.shopping && typeof balance.shopping === 'object' ? balance.shopping : {};

          const available = Number(
            earning.available ?? balance.available ?? data.availableBalance ?? (typeof rawBalance === 'number' ? rawBalance : 0)
          );
          const pending = Number(
            earning.pending ?? balance.pending ?? data.pendingHoldBalance ?? data.pendingBalance ?? 0
          );
          const withdrawn = Number(
            earning.withdrawn ?? balance.withdrawn ?? data.totalWithdrawn ?? 0
          );
          const earned = Number(
            earning.earned ?? balance.earned ?? data.totalEarned ?? (available + withdrawn)
          );

          const historyItems = Array.isArray(data.history?.items)
            ? data.history.items
            : Array.isArray(data.history)
            ? data.history
            : Array.isArray(data.transactions)
            ? data.transactions
            : Array.isArray(data.items)
            ? data.items
            : [];

          state.wallet = {
            ...state.wallet,
            ...data,
            balance: {
              ...balance,
              earning: {
                available,
                pending,
                withdrawn,
                earned,
              },
              shopping: {
                available: Number(shopping.available ?? 0),
                pending: Number(shopping.pending ?? 0),
                withdrawn: Number(shopping.withdrawn ?? 0),
                earned: Number(shopping.earned ?? 0),
              },
              available,
              pending,
              withdrawn,
              earned,
            },
            availableBalance: available,
            pendingHoldBalance: pending,
            totalWithdrawn: withdrawn,
            totalEarned: earned,
            history: data.history || { items: historyItems },
            transactions: historyItems,
            tdsPercent: Number(data.tdsPercent ?? state.wallet?.tdsPercent ?? 2),
            minWithdraw: Number(data.minWithdraw ?? state.wallet?.minWithdraw ?? 500),
            kycStatus: data.kycStatus || state.wallet?.kycStatus,
          };
        }
      })
      .addCase(fetchInfluencerWallet.rejected, (state, action) => {
        state.walletLoading = false;
        state.walletError = action.payload;
      })

      // Request Withdrawal
      .addCase(requestInfluencerWithdrawal.pending, (state) => {
        state.withdrawal.loading = true;
        state.withdrawal.success = false;
        state.withdrawal.error = null;
      })
      .addCase(requestInfluencerWithdrawal.fulfilled, (state, action) => {
        state.withdrawal.loading = false;
        state.withdrawal.success = true;
        state.withdrawal.lastRequest = extractData(action.payload);
      })
      .addCase(requestInfluencerWithdrawal.rejected, (state, action) => {
        state.withdrawal.loading = false;
        state.withdrawal.success = false;
        state.withdrawal.error = action.payload;
      })

      // Public Click Tracking
      .addCase(trackInfluencerClick.pending, (state) => {
        state.clickTracking.loading = true;
        state.clickTracking.error = null;
      })
      .addCase(trackInfluencerClick.fulfilled, (state) => {
        state.clickTracking.loading = false;
        state.clickTracking.success = true;
      })
      .addCase(trackInfluencerClick.rejected, (state, action) => {
        state.clickTracking.loading = false;
        state.clickTracking.error = action.payload;
      })

      // 9. Notifications (oinfluence.md Section 10)
      .addCase(fetchInfluencerNotifications.pending, (state) => {
        state.notificationsLoading = true;
        state.notificationsError = null;
      })
      .addCase(fetchInfluencerNotifications.fulfilled, (state, action) => {
        state.notificationsLoading = false;
        const data = extractData(action.payload);
        if (Array.isArray(data)) {
          state.notifications = data;
        } else if (data && typeof data === 'object') {
          state.notifications = data.items || [];
          if (data.unread !== undefined) state.unreadNotificationCount = data.unread;
        }
      })
      .addCase(fetchInfluencerNotifications.rejected, (state, action) => {
        state.notificationsLoading = false;
        state.notificationsError = action.payload;
      })
      .addCase(fetchInfluencerUnreadNotificationCount.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        state.unreadNotificationCount = data?.unread ?? data ?? 0;
      })
      .addCase(markAllInfluencerNotificationsRead.fulfilled, (state) => {
        state.unreadNotificationCount = 0;
        state.notifications = state.notifications.map((n) => ({ ...n, isRead: true, read: true }));
      })
      .addCase(markInfluencerNotificationRead.fulfilled, (state, action) => {
        const id = action.payload.id;
        const item = state.notifications.find((n) => getItemId(n) === id);
        if (item && !item.isRead && !item.read) {
          item.isRead = true;
          item.read = true;
          state.unreadNotificationCount = Math.max(0, state.unreadNotificationCount - 1);
        }
      })
      .addCase(deleteInfluencerNotification.fulfilled, (state, action) => {
        const id = action.payload;
        state.notifications = state.notifications.filter((n) => getItemId(n) !== id);
      })

      // Legacy fallback
      .addCase(fetchCampaigns.fulfilled, (state, action) => {
        state.campaigns = extractArray(action.payload);
      })
      .addMatcher(
        (action) => action.type === 'auth/logoutUser/fulfilled',
        (state, action) => {
          const targetRole = String(action.meta?.arg || '').toUpperCase();
          if (!targetRole || targetRole === USER_ROLES.INFLUENCER) {
            state.profile = null;
            state.kyc = null;
            state.videos = [];
            state.referralLink = {
              referralCode: '',
              couponCode: '',
              couponDiscountPercent: 0,
              isApproved: false,
              howToUse: '',
            };
            state.salesReport = initialState.salesReport;
            state.wallet = initialState.wallet;
          }
        }
      );
  },
});

export const {
  updateLocalRateCard,
  setCurrentProduct,
  setCurrentTender,
  resetWithdrawalStatus,
  resetTenderActionStatus,
  resetKycSubmitStatus,
  clearInfluencerError,
} = influencerSlice.actions;

export {
  // Auth & Profile
  loginInfluencer,
  registerInfluencer,
  fetchInfluencerProfile,
  updateInfluencerProfile,
  fetchInfluencerKyc,
  submitInfluencerKyc,
  // Videos
  fetchInfluencerVideos,
  addInfluencerVideo,
  updateInfluencerVideo,
  deleteInfluencerVideo,
  fetchCampaigns,
  // Products
  fetchInfluencerProducts,
  fetchInfluencerProductDetail,
  // Commission History
  fetchInfluencerCommissionHistory,
  // Referral & Sales
  fetchInfluencerLink,
  fetchInfluencerSalesReport,
  trackInfluencerClick,
  // Tenders
  fetchInfluencerTenders,
  fetchInfluencerTenderDetail,
  respondInfluencerTender,
  submitInfluencerTenderReel,
  // Wallet & Withdrawals
  fetchInfluencerWallet,
  requestInfluencerWithdrawal,
  // Notifications
  fetchInfluencerNotifications,
  fetchInfluencerUnreadNotificationCount,
  markAllInfluencerNotificationsRead,
  markInfluencerNotificationRead,
  deleteInfluencerNotification,
  saveInfluencerNotificationToken,
  removeInfluencerNotificationToken,
} from './influencerApi';

export default influencerSlice.reducer;
