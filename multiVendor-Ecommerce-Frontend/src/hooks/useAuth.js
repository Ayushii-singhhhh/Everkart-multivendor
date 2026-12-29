// src/hooks/useAuth.js
import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from './reduxHooks';
import {
  logoutUser,
  setRole,
  setCredentials,
  openAuthModal,
  closeAuthModal,
  loginUser,
  registerUser,
  loginAdmin,
  loginVendor,
  loginSubAdmin,
  fetchCurrentUser,
  fetchAdminMyProfile,
  fetchSubAdminMyProfile,
  fetchVendorMyProfile,
  fetchInfluencerMyProfile,
  forgotPasswordUser,
  resetPasswordUser,
} from '../redux';
import { USER_ROLES } from '../utils/constants';
import { requestLocationOnLogin } from '../utils/managelocation';
import { requestNotificationPermission } from '../utils/messagePermisson';
import { getStoredAuth, normalizeRole } from '../utils/authStorage';

export const useAuth = (forcedRole) => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const authState = useAppSelector((state) => state.auth);

  // Context-aware role detection: determines which portal is currently active
  const currentRole = useMemo(() => {
    if (forcedRole) return normalizeRole(forcedRole);
    const path = (location?.pathname || (typeof window !== 'undefined' ? window.location?.pathname : '') || '').toLowerCase();
    if (path.startsWith('/admin')) return USER_ROLES.ADMIN;
    if (path.startsWith('/subadmin')) return USER_ROLES.SUB_ADMIN;
    if (path.startsWith('/vendor') || path.startsWith('/vender')) return USER_ROLES.VENDOR;
    if (path.startsWith('/influencer')) return USER_ROLES.INFLUENCER;
    return USER_ROLES.CUSTOMER;
  }, [forcedRole, location?.pathname]);

  // Read stored role-isolated session from Redux or localStorage fallback
  const roleKey = currentRole.toLowerCase();
  const storedSession = getStoredAuth(currentRole);
  const reduxSession = authState.sessions?.[roleKey];
  const roleSession =
    reduxSession?.token && reduxSession?.user ? reduxSession : storedSession;

  const user = roleSession?.user || (authState.role === currentRole ? authState.user : null);
  const token = roleSession?.token || (authState.role === currentRole ? authState.token : null);
  const isAuthenticated = Boolean(token && user);

  // Role profiles shortcut
  const customerUser = authState.sessions?.customer?.user || getStoredAuth(USER_ROLES.CUSTOMER).user;
  const vendorUser = authState.sessions?.vendor?.user || getStoredAuth(USER_ROLES.VENDOR).user;
  const adminUser = authState.sessions?.admin?.user || getStoredAuth(USER_ROLES.ADMIN).user;

  /**
   * Real Redux API login handler with role target
   */

  const login = async (credentials) => {
    if (credentials?.token && credentials?.user) {
      dispatch(setCredentials(credentials));
      return { success: true, data: credentials };
    }

    const targetRole = normalizeRole(credentials?.role || currentRole || USER_ROLES.CUSTOMER);
    try {
      let resultAction;
      if (targetRole === USER_ROLES.ADMIN) {
        resultAction = await dispatch(loginAdmin(credentials));
      } else if (targetRole === USER_ROLES.VENDOR) {
        resultAction = await dispatch(loginVendor(credentials));
      } else if (targetRole === USER_ROLES.SUB_ADMIN) {
        resultAction = await dispatch(loginSubAdmin(credentials));
      } else {
        resultAction = await dispatch(loginUser(credentials));
      }

      if (resultAction.type.endsWith('/fulfilled')) {
        requestNotificationPermission().catch(() => { });
        requestLocationOnLogin().catch(() => { });
        return { success: true, data: resultAction.payload };
      } else {
        return { success: false, error: resultAction.payload || 'Login failed' };
      }
    } catch (err) {
      return { success: false, error: err.message || 'Login failed' };
    }
  };

  /**
   * Real Redux API register handler for customer
   */
  const register = async (userData) => {
    try {
      const resultAction = await dispatch(registerUser(userData));
      if (resultAction.type.endsWith('/fulfilled')) {
        requestNotificationPermission().catch(() => { });
        requestLocationOnLogin().catch(() => { });
        return { success: true, data: resultAction.payload };
      } else {
        return { success: false, error: resultAction.payload || 'Registration failed' };
      }
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed' };
    }
  };

  /**
   * Deprecated demo login - returns failure to prevent fake auth sessions
   */
  const loginDemo = () => {
    return { success: false, error: 'Demo mode is disabled. Please log in with real credentials.' };
  };

  /**
   * Scoped logout - clears only the targeted role's session
   */
  const logout = (roleToLogout) => {
    dispatch(logoutUser(roleToLogout || currentRole));
  };

  const switchRole = (newRole) => {
    dispatch(setRole(newRole));
  };

  const openLoginModal = (pending) => {
    dispatch(openAuthModal(pending));
  };

  const closeLoginModal = () => {
    dispatch(closeAuthModal());
  };

  const loadUserProfile = () => {
    if (currentRole === USER_ROLES.SUB_ADMIN) return dispatch(fetchSubAdminMyProfile());
    if (currentRole === USER_ROLES.ADMIN) return dispatch(fetchAdminMyProfile());
    if (currentRole === USER_ROLES.VENDOR) return dispatch(fetchVendorMyProfile());
    if (currentRole === USER_ROLES.INFLUENCER) return dispatch(fetchInfluencerMyProfile());
    return dispatch(fetchCurrentUser());
  };

  const forgotPassword = async (email) => {
    try {
      const res = await dispatch(forgotPasswordUser(email)).unwrap();
      return { success: true, data: res };
    } catch (err) {
      return { success: false, error: err.message || err || 'Failed to send OTP' };
    }
  };

  const resetPassword = async (payload) => {
    try {
      const res = await dispatch(resetPasswordUser(payload)).unwrap();
      return { success: true, data: res };
    } catch (err) {
      return { success: false, error: err.message || err || 'Failed to reset password' };
    }
  };

  return {
    user,
    role: currentRole,
    token,
    isAuthenticated,
    authModalOpen: authState.authModalOpen,
    pendingAction: authState.pendingAction,
    loading: authState.loading,
    error: authState.error,
    login,
    register,
    loginDemo,
    logout,
    switchRole,
    openLoginModal,
    closeLoginModal,
    loadUserProfile,
    forgotPassword,
    resetPassword,
    customerUser,
    vendorUser,
    adminUser,
  };
};

export default useAuth;
