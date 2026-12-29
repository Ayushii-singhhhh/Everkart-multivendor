// src/redux/influencer/influencerApi.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';

// ============================================================================
// RAW INFLUENCER API SERVICE (Uses authInfluencer Token)
// Based on oinfluence.md & INFLUENCER_COMMISSION_API_CHANGES.md
// ============================================================================

export const influencerApi = {
  // 1. Influencer Auth (oinfluence.md Section 3)
  login: (credentials) => axiosClient.post(API_ENDPOINTS.INFLUENCER.LOGIN, credentials),
  register: (data) => axiosClient.post(API_ENDPOINTS.INFLUENCER.REGISTER, data),

  // 2. Profile & Social Links (oinfluence.md Section 4.1 & 4.2)
  getMyProfile: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.PROFILE),
  updateMyProfile: (data) => axiosClient.patch(API_ENDPOINTS.INFLUENCER.UPDATE_PROFILE, data),
  syncYouTube: (payload = {}) => axiosClient.post(API_ENDPOINTS.INFLUENCER.SYNC_YOUTUBE, payload),

  // 3. KYC Management (oinfluence.md Section 4.3 & 4.4)
  getKyc: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.KYC),
  submitKyc: (kycData) => axiosClient.post(API_ENDPOINTS.INFLUENCER.KYC, kycData),
  updateKycDocuments: (formData) => axiosClient.patch(API_ENDPOINTS.INFLUENCER.KYC_DOCUMENTS, formData),

  // 4. Videos / Portfolio (oinfluence.md Section 5)
  getVideos: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.VIDEOS),
  addVideo: (videoData) => axiosClient.post(API_ENDPOINTS.INFLUENCER.VIDEOS, videoData),
  updateVideo: (videoId, data) =>
    axiosClient.patch(API_ENDPOINTS.INFLUENCER.VIDEO_DETAIL(videoId), data),
  deleteVideo: (videoId) =>
    axiosClient.delete(API_ENDPOINTS.INFLUENCER.VIDEO_DETAIL(videoId)),

  // 5. Products & Catalog (Clean /api/products endpoint with zero 404s)
  getProducts: (params = {}) => {
    const finalParams = { page: 1, limit: 12, sort: 'top', ...params };
    return axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCTS, { params: finalParams });
  },
  getProductDetail: (id) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCT_DETAIL(id)),
  getInfluencerProducts: (params = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.INFLUENCER_PRODUCTS, { params }),
  getInfluencerProductDetail: (id) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.INFLUENCER_PRODUCT_DETAIL(id)),

  // 6. Commission History (INFLUENCER_COMMISSION_API_CHANGES.md Section 2.3)
  // Query: ?status=pending|available|reversed&page=1&limit=10
  // Returns: { totals, byProduct, entries: { items, pagination } }
  getCommissionHistory: (params = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.COMMISSION_HISTORY, { params }),

  // 7. Referral Link & Sales Report (oinfluence.md Section 7)
  getMyLink: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.MY_LINK),
  getSalesReport: (params = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.SALES, { params }),

  // 8. Public Referral Link Click Tracking (oinfluence.md Section 7.3)
  trackClick: (payloadOrCode) => {
    const body = typeof payloadOrCode === 'string' ? { code: payloadOrCode } : payloadOrCode;
    return axiosClient.post(API_ENDPOINTS.INFLUENCER.TRACK_CLICK, body);
  },

  // 9. Vendor Reel Requests / Tenders (oinfluence.md Section 8)
  getTenders: (params = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.TENDERS, { params }),
  getTenderDetail: (id) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.TENDER_DETAIL(id)),
  respondToTender: (id, payload) =>
    axiosClient.patch(API_ENDPOINTS.INFLUENCER.TENDER_RESPOND(id), payload),
  submitTenderReel: (id, payload) =>
    axiosClient.post(API_ENDPOINTS.INFLUENCER.TENDER_SUBMIT_REEL(id), payload),

  // 10. Wallet & Escrow Payouts (oinfluence.md Section 9)
  // Query: ?type=influencer_commission|commission|vendor_sale|influencer_fee|cashback|withdrawal|tender_hold
  getWallet: (params = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.WALLET, { params }),
  requestWithdrawal: (withdrawData) =>
    axiosClient.post(API_ENDPOINTS.INFLUENCER.WALLET_WITHDRAW, withdrawData),
  getPayouts: (params = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.PAYOUTS, { params }),

  // 11. Notifications (oinfluence.md Section 10)
  getNotifications: (params = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.NOTIFICATIONS, { params }),
  getUnreadNotificationCount: () =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.NOTIFICATIONS_UNREAD_COUNT),
  markAllNotificationsRead: () =>
    axiosClient.patch(API_ENDPOINTS.INFLUENCER.NOTIFICATIONS_READ_ALL),
  markNotificationRead: (id) =>
    axiosClient.patch(API_ENDPOINTS.INFLUENCER.NOTIFICATION_READ(id)),
  deleteNotification: (id) =>
    axiosClient.delete(API_ENDPOINTS.INFLUENCER.NOTIFICATION_DELETE(id)),
  saveNotificationToken: (fcmToken) =>
    axiosClient.post(API_ENDPOINTS.INFLUENCER.NOTIFICATION_TOKEN, { fcmToken }),
  removeNotificationToken: () =>
    axiosClient.delete(API_ENDPOINTS.INFLUENCER.NOTIFICATION_TOKEN),

  // Legacy compatibility helpers
  getProfile: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.PROFILE),
  getRateCard: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.PROFILE),
  updateRateCard: (rates) => axiosClient.patch(API_ENDPOINTS.INFLUENCER.UPDATE_PROFILE, rates),
  getCampaigns: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.VIDEOS),
  getMediaGallery: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.VIDEOS),
  uploadMedia: (data) => axiosClient.post(API_ENDPOINTS.INFLUENCER.VIDEOS, data),
  getAffiliateStats: () => axiosClient.get(API_ENDPOINTS.INFLUENCER.PROFILE),
};

// ============================================================================
// ASYNC THUNKS (Influencer Portal)
// ============================================================================

const extractInfluencerAuth = (response) => {
  const data = response?.data || response || {};
  const nestedData = data?.data || {};
  const token =
    data?.token ||
    data?.accessToken ||
    data?.access_token ||
    data?.jwt ||
    nestedData?.token ||
    nestedData?.accessToken ||
    response?.token ||
    response?.accessToken;

  const rawInfluencer =
    data?.influencer ||
    data?.user ||
    data?.creator ||
    nestedData?.influencer ||
    nestedData?.user ||
    response?.influencer ||
    response?.user ||
    (typeof data === 'object' && !data?.token && !data?.accessToken ? data : {});

  const user = { ...(typeof rawInfluencer === 'object' ? rawInfluencer : {}), role: 'INFLUENCER' };
  return { token, user, influencer: user };
};

// 1. Auth
export const loginInfluencer = createAsyncThunk(
  'influencer/loginInfluencer',
  async (credentials, { rejectWithValue }) => {
    try {
      const payload = {
        email: (credentials.email || credentials.identifier || '').trim().toLowerCase(),
        password: credentials.password,
        ...(credentials.fcmToken ? { fcmToken: credentials.fcmToken } : {}),
      };
      const response = await influencerApi.login(payload);
      const { token, user, influencer } = extractInfluencerAuth(response);

      if (!token) {
        return rejectWithValue(response?.message || 'Authentication token missing from server response.');
      }

      localStorage.setItem('influencer_token', token);
      localStorage.setItem('influencer_user', JSON.stringify(user));
      return { token, user, influencer };
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Influencer login failed'
      );
    }
  }
);

export const registerInfluencer = createAsyncThunk(
  'influencer/registerInfluencer',
  async (registrationData, { rejectWithValue }) => {
    try {
      const cleanSocialLinks = {};
      if (registrationData.socialLinks && typeof registrationData.socialLinks === 'object') {
        ['instagram', 'youtube', 'facebook'].forEach((platform) => {
          const val = String(registrationData.socialLinks[platform] || '').trim();
          if (val) cleanSocialLinks[platform] = val;
        });
      }

      const payload = {
        name: (registrationData.name || '').trim(),
        phone: (registrationData.phone || registrationData.mobile || '').trim(),
        email: (registrationData.email || '').trim().toLowerCase(),
        password: registrationData.password,
        preferredLanguage: (registrationData.preferredLanguage || 'Hindi').trim(),
        socialLinks: cleanSocialLinks,
        ...(registrationData.country?.trim()
          ? { country: registrationData.country.trim() }
          : {}),
        ...(registrationData.state?.trim()
          ? { state: registrationData.state.trim() }
          : {}),
        ...(registrationData.city?.trim()
          ? { city: registrationData.city.trim() }
          : {}),
        ...(registrationData.followers && typeof registrationData.followers === 'object' && Object.keys(registrationData.followers).length > 0
          ? { followers: registrationData.followers }
          : {}),
        ...(registrationData.panNumber?.trim()
          ? { panNumber: registrationData.panNumber.trim().toUpperCase() }
          : {}),
        ...(registrationData.accountHolderName?.trim()
          ? { accountHolderName: registrationData.accountHolderName.trim() }
          : {}),
        ...(registrationData.accountNumber?.trim()
          ? { accountNumber: registrationData.accountNumber.trim() }
          : {}),
        ...(registrationData.ifscCode?.trim()
          ? { ifscCode: registrationData.ifscCode.trim().toUpperCase() }
          : {}),
        ...(registrationData.bankName?.trim()
          ? { bankName: registrationData.bankName.trim() }
          : {}),
        ...(registrationData.upiId?.trim()
          ? { upiId: registrationData.upiId.trim() }
          : {}),
      };
      const response = await influencerApi.register(payload);
      const { token, user, influencer } = extractInfluencerAuth(response);

      if (token) {
        localStorage.setItem('influencer_token', token);
        localStorage.setItem('influencer_user', JSON.stringify(user));
      }
      return { token, user, influencer };
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Influencer registration failed'
      );
    }
  }
);

// 2. Profile
export const fetchInfluencerProfile = createAsyncThunk(
  'influencer/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      return await influencerApi.getMyProfile();
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);

export const updateInfluencerProfile = createAsyncThunk(
  'influencer/updateProfile',
  async (data, { rejectWithValue }) => {
    try {
      return await influencerApi.updateMyProfile(data);
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);

// 3. KYC (oinfluence.md Section 4.3 & 4.4)
export const fetchInfluencerKyc = createAsyncThunk(
  'influencer/fetchKyc',
  async (_, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getKyc();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);

export const submitInfluencerKyc = createAsyncThunk(
  'influencer/submitKyc',
  async (kycData, { rejectWithValue }) => {
    try {
      const response = await influencerApi.submitKyc(kycData);
      return response?.data || response;
    } catch (err) {
      const errData = err?.response?.data;
      const status = err?.response?.status;
      const validationMsg =
        (Array.isArray(errData?.errors) && errData.errors.map((e) => e.message).filter(Boolean).join('; ')) ||
        errData?.message ||
        errData?.error ||
        err?.message ||
        'KYC submission failed';
      return rejectWithValue({
        status,
        message: validationMsg,
        data: errData,
      });
    }
  }
);

// 4. Videos (oinfluence.md Section 5)
export const fetchInfluencerVideos = createAsyncThunk(
  'influencer/fetchVideos',
  async (_, { rejectWithValue }) => {
    try {
      return await influencerApi.getVideos();
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);

export const addInfluencerVideo = createAsyncThunk(
  'influencer/addVideo',
  async (videoData, { rejectWithValue }) => {
    try {
      return await influencerApi.addVideo(videoData);
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);

export const updateInfluencerVideo = createAsyncThunk(
  'influencer/updateVideo',
  async ({ videoId, data }, { rejectWithValue }) => {
    try {
      return await influencerApi.updateVideo(videoId, data);
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);

export const deleteInfluencerVideo = createAsyncThunk(
  'influencer/deleteVideo',
  async (videoId, { rejectWithValue }) => {
    try {
      await influencerApi.deleteVideo(videoId);
      return videoId;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);

// 5. Products Catalog (Clean /api/products endpoint with zero 404s)
export const fetchInfluencerProducts = createAsyncThunk(
  'influencer/fetchProducts',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getProducts(params);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch products'
      );
    }
  }
);

export const fetchInfluencerProductDetail = createAsyncThunk(
  'influencer/fetchProductDetail',
  async (productId, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getProductDetail(productId);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch product details'
      );
    }
  }
);

// 6. Commission History
export const fetchInfluencerCommissionHistory = createAsyncThunk(
  'influencer/fetchCommissionHistory',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getCommissionHistory(params);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch commission history'
      );
    }
  }
);

// 7. Referral Link & Sales Report (oinfluence.md Section 7)
export const fetchInfluencerLink = createAsyncThunk(
  'influencer/fetchLink',
  async (_, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getMyLink();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch referral link'
      );
    }
  }
);

export const fetchInfluencerSalesReport = createAsyncThunk(
  'influencer/fetchSalesReport',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getSalesReport(params);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch sales report'
      );
    }
  }
);

// 8. Public Referral Link Click Tracking (oinfluence.md Section 7.3)
export const trackInfluencerClick = createAsyncThunk(
  'influencer/trackClick',
  async (payloadOrCode, { rejectWithValue }) => {
    try {
      const response = await influencerApi.trackClick(payloadOrCode);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to track influencer click'
      );
    }
  }
);

// 9. Vendor Reel Requests / Tenders (oinfluence.md Section 8)
export const fetchInfluencerTenders = createAsyncThunk(
  'influencer/fetchTenders',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getTenders(params);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch tenders'
      );
    }
  }
);

export const fetchInfluencerTenderDetail = createAsyncThunk(
  'influencer/fetchTenderDetail',
  async (tenderId, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getTenderDetail(tenderId);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch tender details'
      );
    }
  }
);

export const respondInfluencerTender = createAsyncThunk(
  'influencer/respondTender',
  async ({ tenderId, action, reason }, { rejectWithValue }) => {
    try {
      const normalizedAction = String(action || 'accept').toLowerCase();
      const payload = { action: normalizedAction, ...(reason ? { reason } : {}) };
      const response = await influencerApi.respondToTender(tenderId, payload);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to respond to tender'
      );
    }
  }
);

export const submitInfluencerTenderReel = createAsyncThunk(
  'influencer/submitTenderReel',
  async ({ tenderId, url, reelUrl, linkAdded = true, note = '', notes = '' }, { rejectWithValue }) => {
    try {
      const finalUrl = url || reelUrl;
      const finalNote = note || notes;
      const payload = { url: finalUrl, linkAdded: true, ...(finalNote ? { note: finalNote } : {}) };
      const response = await influencerApi.submitTenderReel(tenderId, payload);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to submit tender reel'
      );
    }
  }
);

// 10. Influencer Wallet & Escrow Payouts (oinfluence.md Section 9)
export const fetchInfluencerWallet = createAsyncThunk(
  'influencer/fetchWallet',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getWallet(params);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch influencer wallet'
      );
    }
  }
);

export const requestInfluencerWithdrawal = createAsyncThunk(
  'influencer/requestWithdrawal',
  async (withdrawData, { rejectWithValue }) => {
    try {
      const response = await influencerApi.requestWithdrawal(withdrawData);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Withdrawal request failed'
      );
    }
  }
);

// 11. Notifications (oinfluence.md Section 10)
export const fetchInfluencerNotifications = createAsyncThunk(
  'influencer/fetchNotifications',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getNotifications(params);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch notifications'
      );
    }
  }
);

export const fetchInfluencerUnreadNotificationCount = createAsyncThunk(
  'influencer/fetchUnreadNotificationCount',
  async (_, { rejectWithValue }) => {
    try {
      const response = await influencerApi.getUnreadNotificationCount();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to fetch unread notification count'
      );
    }
  }
);

export const markAllInfluencerNotificationsRead = createAsyncThunk(
  'influencer/markAllNotificationsRead',
  async (_, { rejectWithValue }) => {
    try {
      const response = await influencerApi.markAllNotificationsRead();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to mark all notifications as read'
      );
    }
  }
);

export const markInfluencerNotificationRead = createAsyncThunk(
  'influencer/markNotificationRead',
  async (notificationId, { rejectWithValue }) => {
    try {
      const response = await influencerApi.markNotificationRead(notificationId);
      return { id: notificationId, data: response?.data || response };
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to mark notification as read'
      );
    }
  }
);

export const deleteInfluencerNotification = createAsyncThunk(
  'influencer/deleteNotification',
  async (notificationId, { rejectWithValue }) => {
    try {
      await influencerApi.deleteNotification(notificationId);
      return notificationId;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to delete notification'
      );
    }
  }
);

export const saveInfluencerNotificationToken = createAsyncThunk(
  'influencer/saveNotificationToken',
  async (fcmToken, { rejectWithValue }) => {
    try {
      const response = await influencerApi.saveNotificationToken(fcmToken);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to save notification token'
      );
    }
  }
);

export const removeInfluencerNotificationToken = createAsyncThunk(
  'influencer/removeNotificationToken',
  async (_, { rejectWithValue }) => {
    try {
      const response = await influencerApi.removeNotificationToken();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || err?.message || 'Failed to remove notification token'
      );
    }
  }
);

// Legacy Thunks
export const fetchCampaigns = createAsyncThunk(
  'influencer/fetchCampaigns',
  async (_, { rejectWithValue }) => {
    try {
      return await influencerApi.getVideos();
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || err.message);
    }
  }
);
