// src/redux/auth/authApi.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';
import { USER_ROLES } from '../../utils/constants';

// ============================================================================
// RAW AUTH API SERVICE (User / Customer, Admin, Vendor, Influencer)
// ============================================================================

export const authApi = {
  // 1. User / Customer Authentication
  user: {
    register: (userData) => axiosClient.post(API_ENDPOINTS.AUTH.USER.REGISTER, userData),
    login: (credentials) => axiosClient.post(API_ENDPOINTS.AUTH.USER.LOGIN, credentials),
    getMyProfile: () => axiosClient.get(API_ENDPOINTS.AUTH.USER.MY_PROFILE),
    updateMyProfile: (data) => axiosClient.patch(API_ENDPOINTS.AUTH.USER.UPDATE_MY_PROFILE, data),
    forgotPassword: (email) => axiosClient.post(API_ENDPOINTS.AUTH.USER.FORGOT_PASSWORD, { email }),
    resetPassword: (payload) => axiosClient.post(API_ENDPOINTS.AUTH.USER.RESET_PASSWORD, payload),
    getKyc: () => axiosClient.get(API_ENDPOINTS.AUTH.USER.KYC),
    submitKyc: (payload) => axiosClient.post(API_ENDPOINTS.AUTH.USER.KYC, payload),
  },

  // 2. Admin Authentication
  admin: {
    login: (credentials) => axiosClient.post(API_ENDPOINTS.AUTH.ADMIN.LOGIN, credentials),
    getMyProfile: () => axiosClient.get(API_ENDPOINTS.AUTH.ADMIN.MY_PROFILE),
    updateMyProfile: (data) => axiosClient.patch(API_ENDPOINTS.AUTH.ADMIN.UPDATE_MY_PROFILE, data),
    changePassword: (data) => axiosClient.patch(API_ENDPOINTS.AUTH.ADMIN.CHANGE_PASSWORD, data),
  },

  // 3. Vendor Authentication
  vendor: {
    login: (credentials) => axiosClient.post(API_ENDPOINTS.AUTH.VENDOR.LOGIN, credentials),
    getMyProfile: () => axiosClient.get(API_ENDPOINTS.AUTH.VENDOR.MY_PROFILE),
    updateMyProfile: (data) => axiosClient.patch(API_ENDPOINTS.AUTH.VENDOR.UPDATE_MY_PROFILE, data),
    forgotPassword: (email) => axiosClient.post(API_ENDPOINTS.AUTH.VENDOR.FORGOT_PASSWORD, { email }),
    resetPassword: (payload) => axiosClient.post(API_ENDPOINTS.AUTH.VENDOR.RESET_PASSWORD, payload),
  },

  // 4. Influencer Authentication
  influencer: {
    login: (credentials) => axiosClient.post(API_ENDPOINTS.AUTH.INFLUENCER.LOGIN, credentials),
    getMyProfile: () => axiosClient.get(API_ENDPOINTS.AUTH.INFLUENCER.MY_PROFILE),
    updateMyProfile: (data) => axiosClient.patch(API_ENDPOINTS.AUTH.INFLUENCER.UPDATE_MY_PROFILE, data),
  },

  // 5. Sub-Admin Authentication
  subadmin: {
    login: (credentials) => axiosClient.post(API_ENDPOINTS.AUTH.SUBADMIN.LOGIN, credentials),
    getMyProfile: () => axiosClient.get(API_ENDPOINTS.AUTH.SUBADMIN.MY_PROFILE),
    updateMyProfile: (data) => axiosClient.patch(API_ENDPOINTS.AUTH.SUBADMIN.UPDATE_MY_PROFILE, data),
    changePassword: (data) => axiosClient.patch(API_ENDPOINTS.AUTH.SUBADMIN.CHANGE_PASSWORD, data),
  },

  // Legacy convenience methods
  login: (credentials) => axiosClient.post(API_ENDPOINTS.AUTH.LOGIN, credentials),
  logout: () => Promise.resolve({ success: true }),
  getMe: () => axiosClient.get(API_ENDPOINTS.AUTH.ME),
  forgotPassword: (email) => axiosClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email }),
};

// Helper to extract token and user safely from response
const extractAuthPayload = (data, defaultRole) => {
  const payload = data?.data || data;
  const token =
    payload?.token ||
    data?.token ||
    payload?.accessToken ||
    data?.accessToken ||
    payload?.jwt ||
    data?.jwt ||
    payload?.tokenString;
  const user =
    payload?.user ||
    payload?.admin ||
    payload?.subadmin ||
    payload?.vendor ||
    payload?.influencer ||
    data?.user ||
    data?.admin ||
    data?.subadmin ||
    data?.vendor ||
    data?.influencer ||
    (typeof payload === 'object' && !payload?.token ? payload : {});
  return {
    token,
    user: {
      ...user,
      role: user?.role || defaultRole,
    },
  };
};

// ============================================================================
// ASYNC THUNKS (Customer / User Auth)
// ============================================================================

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const payload = {
        email: (credentials.email || credentials.identifier || '').trim().toLowerCase(),
        password: credentials.password,
      };
      const response = await authApi.user.login(payload);
      const auth = extractAuthPayload(response, USER_ROLES.CUSTOMER);
      if (auth.token) {
        localStorage.setItem('customer_token', auth.token);
        localStorage.setItem('customer_user', JSON.stringify(auth.user));
      }
      return auth;
    } catch (err) {
      return rejectWithValue(err.message || 'Login failed');
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (userData, { rejectWithValue }) => {
    try {
      const payload = {
        name: userData.name?.trim(),
        email: userData.email?.trim().toLowerCase(),
        phone: userData.phone?.replace(/\D/g, '').slice(-10),
        password: userData.password,
        ...(userData.state?.trim() ? { state: userData.state.trim() } : {}),
        ...(userData.city?.trim() ? { city: userData.city.trim() } : {}),
        ...(userData.pincode?.trim() ? { pincode: userData.pincode.trim().replace(/\D/g, '') } : {}),
        ...(userData.referralCode ? { referralCode: userData.referralCode.trim().toUpperCase() } : {}),
      };
      const response = await authApi.user.register(payload);
      const auth = extractAuthPayload(response, USER_ROLES.CUSTOMER);
      if (auth.token) {
        localStorage.setItem('customer_token', auth.token);
        localStorage.setItem('customer_user', JSON.stringify(auth.user));
      }
      return auth;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Registration failed');
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authApi.user.getMyProfile();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch user profile');
    }
  }
);

export const updateUserProfileAsync = createAsyncThunk(
  'auth/updateUserProfile',
  async (data, { rejectWithValue }) => {
    try {
      const response = await authApi.user.updateMyProfile(data);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update user profile');
    }
  }
);

export const forgotPasswordUser = createAsyncThunk(
  'auth/forgotPasswordUser',
  async (email, { rejectWithValue }) => {
    try {
      const cleanEmail = (typeof email === 'string' ? email : email?.email || '').trim().toLowerCase();
      const response = await authApi.user.forgotPassword(cleanEmail);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Forgot password request failed');
    }
  }
);

export const resetPasswordUser = createAsyncThunk(
  'auth/resetPasswordUser',
  async (payload, { rejectWithValue }) => {
    try {
      const data = {
        email: (payload.email || '').trim().toLowerCase(),
        otp: String(payload.otp || '').trim(),
        newPassword: payload.newPassword || payload.password,
      };
      const response = await authApi.user.resetPassword(data);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Password reset failed');
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Admin Auth)
// ============================================================================

export const loginAdmin = createAsyncThunk(
  'auth/loginAdmin',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authApi.admin.login(credentials);
      const auth = extractAuthPayload(response, USER_ROLES.ADMIN);
      if (auth.token) {
        localStorage.setItem('admin_token', auth.token);
        localStorage.setItem('admin_user', JSON.stringify(auth.user));
      }
      return auth;
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Admin login failed';
      return rejectWithValue(message);
    }
  }
);

export const fetchAdminMyProfile = createAsyncThunk(
  'auth/fetchAdminMyProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authApi.admin.getMyProfile();
      return response?.data || response;
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to fetch admin profile';
      return rejectWithValue(message);
    }
  }
);

export const updateAdminMyProfile = createAsyncThunk(
  'auth/updateAdminMyProfile',
  async (data, { rejectWithValue }) => {
    try {
      const response = await authApi.admin.updateMyProfile(data);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update admin profile');
    }
  }
);

export const changeAdminPassword = createAsyncThunk(
  'auth/changeAdminPassword',
  async (data, { rejectWithValue }) => {
    try {
      const response = await authApi.admin.changePassword(data);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to change admin password');
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Vendor Auth)
// Note: loginVendor and registerVendor are defined and exported from redux/vendor/vendorApi
// ============================================================================

export const fetchVendorMyProfile = createAsyncThunk(
  'auth/fetchVendorMyProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authApi.vendor.getMyProfile();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch vendor profile');
    }
  }
);

export const updateVendorMyProfile = createAsyncThunk(
  'auth/updateVendorMyProfile',
  async (data, { rejectWithValue }) => {
    try {
      const response = await authApi.vendor.updateMyProfile(data);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update vendor profile');
    }
  }
);

export const forgotPasswordVendor = createAsyncThunk(
  'auth/forgotPasswordVendor',
  async (email, { rejectWithValue }) => {
    try {
      const response = await authApi.vendor.forgotPassword(email);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Vendor forgot password request failed');
    }
  }
);

export const resetPasswordVendor = createAsyncThunk(
  'auth/resetPasswordVendor',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await authApi.vendor.resetPassword(payload);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Vendor reset password failed');
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Influencer Auth)
// Note: loginInfluencer and registerInfluencer are defined and exported from redux/influencer/influencerApi
// ============================================================================

export const fetchInfluencerMyProfile = createAsyncThunk(
  'auth/fetchInfluencerMyProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authApi.influencer.getMyProfile();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch influencer profile');
    }
  }
);

export const updateInfluencerMyProfile = createAsyncThunk(
  'auth/updateInfluencerMyProfile',
  async (data, { rejectWithValue }) => {
    try {
      const response = await authApi.influencer.updateMyProfile(data);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update influencer profile');
    }
  }
);

// ============================================================================
// ASYNC THUNKS (Sub-Admin Auth)
// ============================================================================

export const loginSubAdmin = createAsyncThunk(
  'auth/loginSubAdmin',
  async (credentials, { rejectWithValue }) => {
    try {
      const payload = {
        email: (credentials.email || credentials.identifier || '').trim().toLowerCase(),
        password: credentials.password,
      };
      const response = await authApi.subadmin.login(payload);
      const auth = extractAuthPayload(response, USER_ROLES.SUB_ADMIN);
      if (auth.token) {
        localStorage.setItem('subadmin_token', auth.token);
        localStorage.setItem('subadmin_user', JSON.stringify(auth.user));
      }
      return auth;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || 'Sub-Admin authentication failed'
      );
    }
  }
);

export const fetchSubAdminMyProfile = createAsyncThunk(
  'auth/fetchSubAdminMyProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authApi.subadmin.getMyProfile();
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch sub-admin profile');
    }
  }
);

export const updateSubAdminMyProfile = createAsyncThunk(
  'auth/updateSubAdminMyProfile',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await authApi.subadmin.updateMyProfile(payload);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update sub-admin profile');
    }
  }
);

export const changeSubAdminPassword = createAsyncThunk(
  'auth/changeSubAdminPassword',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await authApi.subadmin.changePassword(payload);
      return response?.data || response;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to change sub-admin password');
    }
  }
);

// ============================================================================
// GLOBAL LOGOUT
// ============================================================================

export const logoutUser = createAsyncThunk('auth/logoutUser', async (targetRole) => {
  try {
    await authApi.logout();
  } catch (e) {
    // Continue silent client logout
  } finally {
    const pathname = (typeof window !== 'undefined' ? window.location?.pathname : '').toLowerCase();
    const role = (typeof targetRole === 'string' ? targetRole : '').toUpperCase();
    if (role === 'ADMIN' || pathname.startsWith('/admin')) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
    } else if (role === 'SUB_ADMIN' || pathname.startsWith('/subadmin')) {
      localStorage.removeItem('subadmin_token');
      localStorage.removeItem('subadmin_user');
    } else if (role === 'VENDOR' || pathname.startsWith('/vendor') || pathname.startsWith('/vender')) {
      localStorage.removeItem('vendor_token');
      localStorage.removeItem('vendor_user');
    } else if (role === 'INFLUENCER' || pathname.startsWith('/influencer')) {
      localStorage.removeItem('influencer_token');
      localStorage.removeItem('influencer_user');
    } else {
      localStorage.removeItem('customer_token');
      localStorage.removeItem('customer_user');
    }
  }
});
