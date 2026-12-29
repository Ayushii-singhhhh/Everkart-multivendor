// src/redux/auth/authSlice.js
import { createSlice } from '@reduxjs/toolkit';
import { USER_ROLES } from '../../utils/constants';
import {
  loginUser,
  registerUser,
  fetchCurrentUser,
  updateUserProfileAsync,
  forgotPasswordUser,
  resetPasswordUser,
  loginAdmin,
  fetchAdminMyProfile,
  updateAdminMyProfile,
  changeAdminPassword,
  loginSubAdmin,
  fetchSubAdminMyProfile,
  updateSubAdminMyProfile,
  fetchVendorMyProfile,
  updateVendorMyProfile,
  forgotPasswordVendor,
  resetPasswordVendor,
  fetchInfluencerMyProfile,
  updateInfluencerMyProfile,
  logoutUser,
} from './authApi';
import { loginVendor, registerVendor } from '../vendor/vendorApi';
import { loginInfluencer, registerInfluencer } from '../influencer/influencerApi';
import {
  getStoredAuth,
  setStoredAuth,
  clearStoredAuth,
  migrateLegacyAuthStorage,
  normalizeRole,
} from '../../utils/authStorage';

// One-time execution to migrate any generic legacy keys ('auth_token', 'user', 'user_role')
migrateLegacyAuthStorage();

const customerAuth = getStoredAuth(USER_ROLES.CUSTOMER);
const vendorAuth = getStoredAuth(USER_ROLES.VENDOR);
const adminAuth = getStoredAuth(USER_ROLES.ADMIN);
const subadminAuth = getStoredAuth(USER_ROLES.SUB_ADMIN);
const influencerAuth = getStoredAuth(USER_ROLES.INFLUENCER);

const getInitialActiveRole = () => {
  if (typeof window === 'undefined') return USER_ROLES.CUSTOMER;
  const path = (window.location?.pathname || '').toLowerCase();
  if (path.startsWith('/admin')) return USER_ROLES.ADMIN;
  if (path.startsWith('/subadmin')) return USER_ROLES.SUB_ADMIN;
  if (path.startsWith('/vendor') || path.startsWith('/vender')) return USER_ROLES.VENDOR;
  if (path.startsWith('/influencer')) return USER_ROLES.INFLUENCER;
  return USER_ROLES.CUSTOMER;
};

const initialRole = getInitialActiveRole();
const initialActiveAuth =
  initialRole === USER_ROLES.ADMIN
    ? adminAuth
    : initialRole === USER_ROLES.SUB_ADMIN
    ? subadminAuth
    : initialRole === USER_ROLES.VENDOR
    ? vendorAuth
    : initialRole === USER_ROLES.INFLUENCER
    ? influencerAuth
    : customerAuth;

const initialState = {
  // Role-isolated sessions
  sessions: {
    customer: customerAuth,
    vendor: vendorAuth,
    admin: adminAuth,
    subadmin: subadminAuth,
    influencer: influencerAuth,
  },
  // Backward compatibility: Active context state
  user: initialActiveAuth.user,
  token: initialActiveAuth.token,
  role: initialRole,
  isAuthenticated: initialActiveAuth.isAuthenticated,
  authModalOpen: false,
  pendingAction: null,
  loading: false,
  error: null,
  // Role profiles cache
  profiles: {
    customer: customerAuth.user,
    admin: adminAuth.user,
    subadmin: subadminAuth.user,
    vendor: vendorAuth.user,
    influencer: influencerAuth.user,
  },
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    openAuthModal: (state, action) => {
      state.authModalOpen = true;
      const payload = action.payload;
      state.pendingAction =
        payload?.pendingAction ||
        (typeof payload === 'string' && payload.startsWith('/') ? payload : null);
      state.initialTab =
        payload?.initialTab ||
        (payload === 'signup' ? 'signup' : 'signin');
    },
    closeAuthModal: (state) => {
      state.authModalOpen = false;
      state.pendingAction = null;
    },
    setRole: (state, action) => {
      const newRole = normalizeRole(action.payload);
      state.role = newRole;
      const targetSession = state.sessions[newRole.toLowerCase()] || { token: null, user: null, isAuthenticated: false };
      state.user = targetSession.user;
      state.token = targetSession.token;
      state.isAuthenticated = targetSession.isAuthenticated;
    },
    setCredentials: (state, action) => {
      const { user, token } = action.payload;
      const targetRole = normalizeRole(user?.role || state.role || USER_ROLES.CUSTOMER);
      setStoredAuth(targetRole, { token, user });
      const sessionObj = { token, user, isAuthenticated: Boolean(token && user) };
      state.sessions[targetRole.toLowerCase()] = sessionObj;
      state.profiles[targetRole.toLowerCase()] = user;
      if (state.role === targetRole) {
        state.user = user;
        state.token = token;
        state.isAuthenticated = sessionObj.isAuthenticated;
      }
      state.authModalOpen = false;
      state.error = null;
    },
    // Synchronous profile update helper
    updateUserProfile: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
      const targetRole = normalizeRole(state.role || USER_ROLES.CUSTOMER).toLowerCase();
      if (state.sessions[targetRole]?.user) {
        state.sessions[targetRole].user = { ...state.sessions[targetRole].user, ...action.payload };
      }
      if (state.profiles[targetRole]) {
        state.profiles[targetRole] = { ...state.profiles[targetRole], ...action.payload };
      }
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // ================= User / Customer Auth =================
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth;
        setStoredAuth(USER_ROLES.CUSTOMER, { token, user });
        state.sessions.customer = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.customer = user;
        state.authModalOpen = false;
        if (state.role === USER_ROLES.CUSTOMER) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth;
        setStoredAuth(USER_ROLES.CUSTOMER, { token, user });
        state.sessions.customer = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.customer = user;
        state.authModalOpen = false;
        if (state.role === USER_ROLES.CUSTOMER) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        const user = action.payload?.user || action.payload;
        if (user) {
          state.sessions.customer.user = user;
          state.profiles.customer = user;
          localStorage.setItem('customer_user', JSON.stringify(user));
          if (state.role === USER_ROLES.CUSTOMER) {
            state.user = user;
          }
        }
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.sessions.customer = { token: null, user: null, isAuthenticated: false };
        state.profiles.customer = null;
        if (state.role === USER_ROLES.CUSTOMER) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
        localStorage.removeItem('customer_token');
        localStorage.removeItem('customer_user');
      })
      .addCase(updateUserProfileAsync.fulfilled, (state, action) => {
        const updated = action.payload?.user || action.payload;
        if (updated) {
          const merged = { ...(state.profiles.customer || {}), ...updated };
          state.sessions.customer.user = merged;
          state.profiles.customer = merged;
          localStorage.setItem('customer_user', JSON.stringify(merged));
          if (state.role === USER_ROLES.CUSTOMER) {
            state.user = merged;
          }
        }
      });

    // ================= Admin Auth =================
    builder
      .addCase(loginAdmin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth?.admin || auth;
        setStoredAuth(USER_ROLES.ADMIN, { token, user });
        state.sessions.admin = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.admin = user;
        if (state.role === USER_ROLES.ADMIN) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(loginAdmin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchAdminMyProfile.fulfilled, (state, action) => {
        const user = action.payload;
        if (user) {
          state.profiles.admin = user;
          state.sessions.admin.user = user;
          localStorage.setItem('admin_user', JSON.stringify(user));
          if (state.role === USER_ROLES.ADMIN) {
            state.user = user;
          }
        }
      })
      .addCase(fetchAdminMyProfile.rejected, (state) => {
        state.sessions.admin = { token: null, user: null, isAuthenticated: false };
        state.profiles.admin = null;
        if (state.role === USER_ROLES.ADMIN) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
      })
      .addCase(updateAdminMyProfile.fulfilled, (state, action) => {
        const updated = action.payload;
        if (updated) {
          const merged = { ...(state.profiles.admin || {}), ...updated };
          state.profiles.admin = merged;
          state.sessions.admin.user = merged;
          localStorage.setItem('admin_user', JSON.stringify(merged));
          if (state.role === USER_ROLES.ADMIN) {
            state.user = merged;
          }
        }
      });

    // ================= Sub-Admin Auth =================
    builder
      .addCase(loginSubAdmin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginSubAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth?.subadmin || auth;
        setStoredAuth(USER_ROLES.SUB_ADMIN, { token, user });
        state.sessions.subadmin = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.subadmin = user;
        if (state.role === USER_ROLES.SUB_ADMIN) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(loginSubAdmin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchSubAdminMyProfile.fulfilled, (state, action) => {
        const user = action.payload;
        if (user) {
          state.profiles.subadmin = user;
          state.sessions.subadmin.user = user;
          localStorage.setItem('subadmin_user', JSON.stringify(user));
          if (state.role === USER_ROLES.SUB_ADMIN) {
            state.user = user;
          }
        }
      })
      .addCase(updateSubAdminMyProfile.fulfilled, (state, action) => {
        const updated = action.payload;
        if (updated) {
          const merged = { ...(state.profiles.subadmin || {}), ...updated };
          state.profiles.subadmin = merged;
          state.sessions.subadmin.user = merged;
          localStorage.setItem('subadmin_user', JSON.stringify(merged));
          if (state.role === USER_ROLES.SUB_ADMIN) {
            state.user = merged;
          }
        }
      });

    // ================= Vendor Auth =================
    builder
      .addCase(loginVendor.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginVendor.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth?.vendor || auth;
        setStoredAuth(USER_ROLES.VENDOR, { token, user });
        state.sessions.vendor = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.vendor = user;
        if (state.role === USER_ROLES.VENDOR) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(loginVendor.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerVendor.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerVendor.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth?.vendor || auth;
        setStoredAuth(USER_ROLES.VENDOR, { token, user });
        state.sessions.vendor = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.vendor = user;
        if (state.role === USER_ROLES.VENDOR) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(registerVendor.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchVendorMyProfile.fulfilled, (state, action) => {
        const user = action.payload;
        if (user) {
          state.profiles.vendor = user;
          state.sessions.vendor.user = user;
          localStorage.setItem('vendor_user', JSON.stringify(user));
          if (state.role === USER_ROLES.VENDOR) {
            state.user = user;
          }
        }
      })
      .addCase(fetchVendorMyProfile.rejected, (state) => {
        state.sessions.vendor = { token: null, user: null, isAuthenticated: false };
        state.profiles.vendor = null;
        if (state.role === USER_ROLES.VENDOR) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
        localStorage.removeItem('vendor_token');
        localStorage.removeItem('vendor_user');
      })
      .addCase(updateVendorMyProfile.fulfilled, (state, action) => {
        const updated = action.payload;
        if (updated) {
          const merged = { ...(state.profiles.vendor || {}), ...updated };
          state.profiles.vendor = merged;
          state.sessions.vendor.user = merged;
          localStorage.setItem('vendor_user', JSON.stringify(merged));
          if (state.role === USER_ROLES.VENDOR) {
            state.user = merged;
          }
        }
      });

    // ================= Influencer Auth =================
    builder
      .addCase(loginInfluencer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginInfluencer.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth?.influencer || auth;
        setStoredAuth(USER_ROLES.INFLUENCER, { token, user });
        state.sessions.influencer = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.influencer = user;
        if (state.role === USER_ROLES.INFLUENCER) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(loginInfluencer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerInfluencer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerInfluencer.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const auth = action.payload;
        const token = auth?.token;
        const user = auth?.user || auth?.influencer || auth;
        setStoredAuth(USER_ROLES.INFLUENCER, { token, user });
        state.sessions.influencer = { token, user, isAuthenticated: Boolean(token && user) };
        state.profiles.influencer = user;
        if (state.role === USER_ROLES.INFLUENCER) {
          state.user = user;
          state.token = token;
          state.isAuthenticated = Boolean(token && user);
        }
      })
      .addCase(registerInfluencer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchInfluencerMyProfile.fulfilled, (state, action) => {
        const user = action.payload;
        if (user) {
          state.profiles.influencer = user;
          state.sessions.influencer.user = user;
          localStorage.setItem('influencer_user', JSON.stringify(user));
          if (state.role === USER_ROLES.INFLUENCER) {
            state.user = user;
          }
        }
      })
      .addCase(fetchInfluencerMyProfile.rejected, (state) => {
        state.sessions.influencer = { token: null, user: null, isAuthenticated: false };
        state.profiles.influencer = null;
        if (state.role === USER_ROLES.INFLUENCER) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
        localStorage.removeItem('influencer_token');
        localStorage.removeItem('influencer_user');
      })
      .addCase(updateInfluencerMyProfile.fulfilled, (state, action) => {
        const updated = action.payload;
        if (updated) {
          const merged = { ...(state.profiles.influencer || {}), ...updated };
          state.profiles.influencer = merged;
          state.sessions.influencer.user = merged;
          localStorage.setItem('influencer_user', JSON.stringify(merged));
          if (state.role === USER_ROLES.INFLUENCER) {
            state.user = merged;
          }
        }
      });

    // ================= Role-Specific Logout =================
    builder.addCase(logoutUser.fulfilled, (state, action) => {
      const targetRole = action.meta?.arg;
      const pathname = typeof window !== 'undefined' ? (window.location?.pathname || '').toLowerCase() : '';
      const roleToLogout =
        (typeof targetRole === 'string' ? targetRole : '').toUpperCase() ||
        (pathname.startsWith('/admin')
          ? USER_ROLES.ADMIN
          : pathname.startsWith('/subadmin')
          ? USER_ROLES.SUB_ADMIN
          : pathname.startsWith('/vendor') || pathname.startsWith('/vender')
          ? USER_ROLES.VENDOR
          : pathname.startsWith('/influencer')
          ? USER_ROLES.INFLUENCER
          : USER_ROLES.CUSTOMER);

      if (roleToLogout === USER_ROLES.ADMIN) {
        clearStoredAuth(USER_ROLES.ADMIN);
        state.sessions.admin = { token: null, user: null, isAuthenticated: false };
        state.profiles.admin = null;
        if (state.role === USER_ROLES.ADMIN) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
      } else if (roleToLogout === USER_ROLES.SUB_ADMIN) {
        clearStoredAuth(USER_ROLES.SUB_ADMIN);
        state.sessions.subadmin = { token: null, user: null, isAuthenticated: false };
        state.profiles.subadmin = null;
        if (state.role === USER_ROLES.SUB_ADMIN) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
      } else if (roleToLogout === USER_ROLES.VENDOR) {
        clearStoredAuth(USER_ROLES.VENDOR);
        state.sessions.vendor = { token: null, user: null, isAuthenticated: false };
        state.profiles.vendor = null;
        if (state.role === USER_ROLES.VENDOR) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
      } else if (roleToLogout === USER_ROLES.INFLUENCER) {
        clearStoredAuth(USER_ROLES.INFLUENCER);
        state.sessions.influencer = { token: null, user: null, isAuthenticated: false };
        state.profiles.influencer = null;
        if (state.role === USER_ROLES.INFLUENCER) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
      } else {
        clearStoredAuth(USER_ROLES.CUSTOMER);
        state.sessions.customer = { token: null, user: null, isAuthenticated: false };
        state.profiles.customer = null;
        if (state.role === USER_ROLES.CUSTOMER) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
      }
      state.error = null;
    });
  },
});

export const {
  setRole,
  setCredentials,
  clearAuthError,
  openAuthModal,
  closeAuthModal,
  updateUserProfile,
} = authSlice.actions;

export default authSlice.reducer;
