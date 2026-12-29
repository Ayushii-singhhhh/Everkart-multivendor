// src/utils/authStorage.js
import { USER_ROLES } from './constants';

export const ROLE_KEYS = {
  [USER_ROLES.CUSTOMER]: {
    tokenKey: 'customer_token',
    userKey: 'customer_user',
  },
  [USER_ROLES.VENDOR]: {
    tokenKey: 'vendor_token',
    userKey: 'vendor_user',
  },
  [USER_ROLES.ADMIN]: {
    tokenKey: 'admin_token',
    userKey: 'admin_user',
  },
  [USER_ROLES.SUB_ADMIN]: {
    tokenKey: 'subadmin_token',
    userKey: 'subadmin_user',
  },
  [USER_ROLES.INFLUENCER]: {
    tokenKey: 'influencer_token',
    userKey: 'influencer_user',
  },
};

/**
 * Normalizes any role input string to a standard USER_ROLES constant
 */
export const normalizeRole = (role) => {
  const norm = String(role || '').trim().toUpperCase();
  if (norm === 'VENDOR') return USER_ROLES.VENDOR;
  if (norm === 'ADMIN') return USER_ROLES.ADMIN;
  if (norm === 'SUB_ADMIN' || norm === 'SUBADMIN') return USER_ROLES.SUB_ADMIN;
  if (norm === 'INFLUENCER') return USER_ROLES.INFLUENCER;
  return USER_ROLES.CUSTOMER;
};

/**
 * Get storage keys for a role
 */
export const getRoleStorageKeys = (role) => {
  const normalized = normalizeRole(role);
  return ROLE_KEYS[normalized] || ROLE_KEYS[USER_ROLES.CUSTOMER];
};

/**
 * Safely parse JSON from localStorage
 */
const safeParse = (value) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch (_) {
    return null;
  }
};

/**
 * Retrieve token and user for a specific role
 */
export const getStoredAuth = (role) => {
  if (typeof window === 'undefined') {
    return { token: null, user: null, isAuthenticated: false };
  }
  const { tokenKey, userKey } = getRoleStorageKeys(role);
  const token = localStorage.getItem(tokenKey) || null;
  const user = safeParse(localStorage.getItem(userKey));
  return {
    token,
    user,
    isAuthenticated: Boolean(token && user),
  };
};

/**
 * Persist credentials for a specific role only
 */
export const setStoredAuth = (role, { token, user }) => {
  if (typeof window === 'undefined') return;
  const { tokenKey, userKey } = getRoleStorageKeys(role);
  if (token) {
    localStorage.setItem(tokenKey, token);
  }
  if (user) {
    const serialized = typeof user === 'string' ? user : JSON.stringify(user);
    localStorage.setItem(userKey, serialized);
  }
};

/**
 * Remove stored credentials for a specific role without affecting other roles
 */
export const clearStoredAuth = (role) => {
  if (typeof window === 'undefined') return;
  const { tokenKey, userKey } = getRoleStorageKeys(role);
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
};

/**
 * Purges any demo or mock tokens and obsolete localStorage caches.
 * Ensures only real JWT tokens from backend remain.
 */
export const purgeMockTokens = () => {
  if (typeof window === 'undefined') return false;

  const tokenKeys = [
    'vendor_token',
    'admin_token',
    'subadmin_token',
    'influencer_token',
    'customer_token',
    'auth_token',
    'token',
    'user_token',
  ];

  let cleaned = false;

  tokenKeys.forEach((key) => {
    const val = localStorage.getItem(key);
    if (
      val &&
      (val.startsWith('demo_') ||
        val.startsWith('mock_') ||
        val.startsWith('vendora_jwt_') ||
        val.startsWith('subadmin_session_token_'))
    ) {
      localStorage.removeItem(key);
      cleaned = true;
    }
  });

  const adminUser = localStorage.getItem('admin_user');
  if (adminUser && adminUser.includes('admin-super-001')) {
    localStorage.removeItem('admin_user');
    cleaned = true;
  }

  const vendorUser = localStorage.getItem('vendor_user');
  if (vendorUser && (vendorUser.includes('Vendor Maison') || vendorUser.includes('demo_'))) {
    localStorage.removeItem('vendor_user');
    cleaned = true;
  }

  const influencerUser = localStorage.getItem('influencer_user');
  if (influencerUser && influencerUser.includes('Alex Morgan')) {
    localStorage.removeItem('influencer_user');
    cleaned = true;
  }

  // Wipe obsolete platform caches
  localStorage.removeItem('admin_categories');
  localStorage.removeItem('admin_subcategories');
  localStorage.removeItem('platform_categories');
  localStorage.removeItem('platform_subcategories');
  localStorage.removeItem('approved_kyc_vendors');
  localStorage.removeItem('rejected_kyc_vendors');

  return cleaned;
};

/**
 * One-time migration for legacy generic keys ('auth_token', 'user', 'user_data', 'user_role')
 * Migrates existing session to the appropriate role-specific key and cleans up legacy keys
 */
export const migrateLegacyAuthStorage = () => {
  if (typeof window === 'undefined') return;

  try {
    purgeMockTokens();

    const legacyToken = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const legacyUserRaw = localStorage.getItem('user') || localStorage.getItem('user_data');
    const legacyUser = safeParse(legacyUserRaw);
    const legacyRole = (localStorage.getItem('user_role') || legacyUser?.role || '').toUpperCase();

    if (legacyToken || legacyUser) {
      if (legacyRole === 'VENDOR') {
        if (!localStorage.getItem('vendor_token') && legacyToken) {
          localStorage.setItem('vendor_token', legacyToken);
        }
        if (!localStorage.getItem('vendor_user') && legacyUser) {
          localStorage.setItem('vendor_user', JSON.stringify(legacyUser));
        }
      } else if (legacyRole === 'ADMIN') {
        if (!localStorage.getItem('admin_token') && legacyToken) {
          localStorage.setItem('admin_token', legacyToken);
        }
        if (!localStorage.getItem('admin_user') && legacyUser) {
          localStorage.setItem('admin_user', JSON.stringify(legacyUser));
        }
      } else if (legacyRole === 'SUB_ADMIN' || legacyRole === 'SUBADMIN') {
        if (!localStorage.getItem('subadmin_token') && legacyToken) {
          localStorage.setItem('subadmin_token', legacyToken);
        }
        if (!localStorage.getItem('subadmin_user') && legacyUser) {
          localStorage.setItem('subadmin_user', JSON.stringify(legacyUser));
        }
      } else if (legacyRole === 'INFLUENCER') {
        if (!localStorage.getItem('influencer_token') && legacyToken) {
          localStorage.setItem('influencer_token', legacyToken);
        }
        if (!localStorage.getItem('influencer_user') && legacyUser) {
          localStorage.setItem('influencer_user', JSON.stringify(legacyUser));
        }
      } else if (legacyRole === 'CUSTOMER') {
        if (!localStorage.getItem('customer_token') && legacyToken) {
          localStorage.setItem('customer_token', legacyToken);
        }
        if (!localStorage.getItem('customer_user') && legacyUser) {
          localStorage.setItem('customer_user', JSON.stringify(legacyUser));
        }
      }

      // Clean up legacy generic keys to prevent cross-contamination
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('user_data');
      localStorage.removeItem('user_role');
    }

    // If no customer is logged in, wipe any stale guest wishlist from localStorage
    if (!localStorage.getItem('customer_user')) {
      localStorage.removeItem('vendora_wishlist');
      localStorage.removeItem('vendora_wishlist_removed');
    }
  } catch (e) {
    console.warn('[authStorage] Migration error:', e);
  }
};

