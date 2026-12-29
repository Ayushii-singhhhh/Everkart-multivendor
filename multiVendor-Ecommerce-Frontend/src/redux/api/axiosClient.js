import axios from 'axios';
import { API_BASE_URL } from '../../utils/constants';
import { toast } from '../../context/ToastContext';
import { ensureCustomerToken } from '../../utils/customerSession';

const resolvedBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ||
  APP_CONFIG.API_BASE_URL ||
  'https://vendor.starchainlabs.in/api/'
).trim();

const axiosClient = axios.create({
  baseURL: resolvedBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 20000,
});

if (import.meta.env.DEV) {
  console.log('🚀 [Vendora Active API BaseURL]:', resolvedBaseUrl);
}

// Request Interceptor: Attach JWT Bearer Token if present & handle FormData
axiosClient.interceptors.request.use(
  async (config) => {
    // If request data is FormData, remove Content-Type header so browser sets multipart boundary
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (config.headers) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
        if (config.headers.common) {
          delete config.headers.common['Content-Type'];
          delete config.headers.common['content-type'];
        }
      }
    }

    // Normalize URL if baseURL already contains /api
    if (config.baseURL && config.baseURL.replace(/\/+$/, '').endsWith('/api') && config.url?.startsWith('/api/')) {
      config.url = config.url.replace(/^\/api/, '');
    }

    const url = (config.url || '').toLowerCase();
    const pathname = (typeof window !== 'undefined' ? window.location?.pathname : '').toLowerCase();

    // 1. Identify public unauthenticated routes that must NEVER send an Authorization header
    const cleanUrl = url.split('?')[0];
    const isExplicitPortalOrUserRoute =
      cleanUrl.includes('/admin/') ||
      cleanUrl.includes('/vendor/') ||
      cleanUrl.includes('/vender/') ||
      cleanUrl.includes('/subadmin/') ||
      cleanUrl.includes('/influencer/') ||
      cleanUrl.includes('/user/') ||
      cleanUrl.includes('/cart') ||
      cleanUrl.includes('/wishlist') ||
      cleanUrl.includes('/checkout');

    const isPublicCatalogGet =
      !isExplicitPortalOrUserRoute &&
      config.method?.toLowerCase() === 'get' &&
      (cleanUrl.includes('/products/type/') ||
        cleanUrl.includes('products/type/') ||
        cleanUrl.endsWith('/categories') ||
        cleanUrl.endsWith('categories') ||
        cleanUrl.endsWith('/banners') ||
        cleanUrl.endsWith('banners') ||
        cleanUrl.includes('/categories') ||
        cleanUrl.includes('categories') ||
        cleanUrl.includes('/subcategories'));

    const isPublicAuthRoute =
      cleanUrl.endsWith('/login') ||
      cleanUrl.endsWith('/register') ||
      cleanUrl.endsWith('/forgot-password') ||
      cleanUrl.endsWith('/reset-password') ||
      cleanUrl.endsWith('/verify-otp') ||
      cleanUrl.includes('/public/') ||
      cleanUrl.includes('/auth/login') ||
      cleanUrl.includes('/auth/register');

    if (isPublicAuthRoute || isPublicCatalogGet) {
      delete config.headers.Authorization;
      return config;
    }

    // 2. Strict role-isolated token resolution
    // Prevents cross-role token pollution by checking explicit endpoint prefix first
    let rawToken = null;

    if (
      url.startsWith('/api/admin/') ||
      url.startsWith('admin/') ||
      url.includes('/api/admin/') ||
      url.startsWith('/admin/')
    ) {
      // Explicit Admin endpoints (e.g. /api/admin/vendors, /api/admin/influencers, /api/admin/summary)
      rawToken = localStorage.getItem('admin_token');
    } else if (
      url.startsWith('/api/subadmin/') ||
      url.startsWith('subadmin/') ||
      url.includes('/api/subadmin/') ||
      url.startsWith('/subadmin/')
    ) {
      // Explicit SubAdmin endpoints
      rawToken = localStorage.getItem('subadmin_token');
    } else if (
      url.startsWith('/api/vendor/') ||
      url.startsWith('vendor/') ||
      url.includes('/api/vendor/') ||
      url.startsWith('/vendor/')
    ) {
      // Explicit Vendor endpoints (e.g. /api/vendor/dashboard/stats, /api/vendor/products)
      rawToken = localStorage.getItem('vendor_token');
    } else if (
      url.startsWith('/api/influencer/') ||
      url.startsWith('influencer/') ||
      url.includes('/api/influencer/') ||
      url.startsWith('/influencer/')
    ) {
      // Explicit Influencer endpoints
      rawToken = localStorage.getItem('influencer_token');
    } else if (
      url.startsWith('/api/user/') ||
      url.includes('/cart') ||
      url.includes('/wishlist') ||
      url.includes('/checkout')
    ) {
      // Customer specific routes - attach customer token if present
      rawToken =
        localStorage.getItem('customer_token') ||
        localStorage.getItem('user_token');
    } else {
      // Fallback matching current page context
      if (pathname.startsWith('/admin')) {
        rawToken = localStorage.getItem('admin_token');
      } else if (pathname.startsWith('/vendor') || pathname.startsWith('/vender')) {
        rawToken = localStorage.getItem('vendor_token');
      } else if (pathname.startsWith('/subadmin')) {
        rawToken = localStorage.getItem('subadmin_token');
      } else if (pathname.startsWith('/influencer')) {
        rawToken = localStorage.getItem('influencer_token');
      } else {
        // Customer storefront: only send customer_token
        rawToken = localStorage.getItem('customer_token');
      }
    }

    if (rawToken) {
      const cleanToken = String(rawToken)
        .trim()
        .replace(/^Bearer\s+/i, '')
        .replace(/^"+|"+$/g, '');
      if (
        cleanToken &&
        cleanToken !== 'undefined' &&
        cleanToken !== 'null' &&
        !cleanToken.startsWith('vendora_jwt_')
      ) {
        config.headers.Authorization = `Bearer ${cleanToken}`;
      }
    }

    // Attach stored FCM token across all role requests so backend can identify device
    const fcmToken = localStorage.getItem('fcm_token');
    if (fcmToken && !config.headers['x-fcm-token']) {
      config.headers['x-fcm-token'] = fcmToken;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let isRedirecting401 = false;
let last401ToastTime = 0;

const handleSessionExpired = (url, pathname, config = {}) => {
  if (isRedirecting401) return;
  if (config.skipAuthRedirect || config.skipToast) return;

  const lowerUrl = (url || '').toLowerCase();
  const normalizedUrl = lowerUrl.replace(/^\/api(?=\/)/, '');
  const lowerPath = (pathname || '').toLowerCase();

  // 1. Do NOT redirect if the 401 came from an explicit login/auth endpoint
  const isAuthRequest =
    normalizedUrl.includes('/login') ||
    normalizedUrl.includes('/register') ||
    normalizedUrl.includes('/forgot-password') ||
    normalizedUrl.includes('/reset-password') ||
    normalizedUrl.includes('/verify-otp');
  if (isAuthRequest) return;

  // 2. Do NOT treat public catalog routes as session expiration
  const isPublicCatalog =
    normalizedUrl.startsWith('/categories') ||
    normalizedUrl.startsWith('/subcategories') ||
    normalizedUrl.startsWith('/products') ||
    normalizedUrl.startsWith('/banners') ||
    normalizedUrl.startsWith('/store/products');
  if (isPublicCatalog) return;

  // 3. Strict Portal Isolation:
  const isStorefront =
    !lowerPath.startsWith('/admin') &&
    !lowerPath.startsWith('/vendor') &&
    !lowerPath.startsWith('/vender') &&
    !lowerPath.startsWith('/subadmin') &&
    !lowerPath.startsWith('/influencer');

  if (isStorefront) {
    // If on customer storefront, ignore 401s from admin/vendor/influencer/subadmin endpoints
    if (
      normalizedUrl.startsWith('/admin') ||
      normalizedUrl.startsWith('/vendor') ||
      normalizedUrl.startsWith('/vender') ||
      normalizedUrl.startsWith('/subadmin') ||
      normalizedUrl.startsWith('/influencer')
    ) {
      console.warn('[axiosClient] Suppressed cross-portal 401 on storefront:', lowerUrl);
      return;
    }

    const hasCustomerToken = Boolean(
      localStorage.getItem('customer_token') || localStorage.getItem('user_token')
    );

    // When 401 occurs on customer protected pages (e.g. checkout, payment, orders, profile, returns, wishlist)
    // or when calling customer APIs (/api/user/*, /cart, /checkout, /order, /payment),
    // redirect to login with the return URL saved instead of showing an error banner.
    const isCustomerOrderOrAccountRoute =
      lowerPath.includes('/checkout') ||
      lowerPath.includes('/payment') ||
      lowerPath.includes('/orders') ||
      lowerPath.includes('/profile') ||
      lowerPath.includes('/returns') ||
      lowerPath.includes('/wishlist');

    const isCustomerApiRoute =
      normalizedUrl.startsWith('/user') ||
      normalizedUrl.includes('/cart') ||
      normalizedUrl.includes('/checkout') ||
      normalizedUrl.includes('/order') ||
      normalizedUrl.includes('/payment');

    // Never show "Session expired" toast if the user was not logged in yet
    if (!hasCustomerToken) {
      if (isCustomerOrderOrAccountRoute && !isRedirecting401 && !lowerPath.includes('/login')) {
        isRedirecting401 = true;
        const returnUrl = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
        setTimeout(() => {
          window.location.href = `/auth/login?returnUrl=${returnUrl}`;
          isRedirecting401 = false;
        }, 100);
      }
      return;
    }

    // Clean up stored customer credentials
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_user');
    localStorage.removeItem('user_token');
    localStorage.removeItem('user');

    if (isCustomerOrderOrAccountRoute || isCustomerApiRoute) {
      if (!isRedirecting401 && !lowerPath.includes('/login')) {
        isRedirecting401 = true;
        const returnUrl = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
        setTimeout(() => {
          window.location.href = `/auth/login?returnUrl=${returnUrl}`;
          isRedirecting401 = false;
        }, 100);
      }
      return;
    }

    const now = Date.now();
    if (now - last401ToastTime > 3000) {
      last401ToastTime = now;
      toast.error('Session expired, please login again.', 'Authentication Expired');
    }
    return;
  }

  // Admin Portal
  if (lowerPath.startsWith('/admin')) {
    if (!lowerUrl.includes('/api/admin') && !lowerUrl.includes('/api/')) return;
    const hasAdminToken = Boolean(localStorage.getItem('admin_token'));
    if (!hasAdminToken) return;

    isRedirecting401 = true;
    const now = Date.now();
    if (now - last401ToastTime > 3000) {
      last401ToastTime = now;
      toast.error('Session expired, please login again.', 'Admin Authentication Expired');
    }
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    setTimeout(() => {
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/admin/login';
      }
      isRedirecting401 = false;
    }, 500);
    return;
  }

  // Vendor Portal
  if (lowerPath.startsWith('/vendor') || lowerPath.startsWith('/vender')) {
    if (!lowerUrl.includes('/api/vendor') && !lowerUrl.includes('/api/')) return;
    const hasVendorToken = Boolean(localStorage.getItem('vendor_token'));
    if (!hasVendorToken) return;

    isRedirecting401 = true;
    const now = Date.now();
    if (now - last401ToastTime > 3000) {
      last401ToastTime = now;
      toast.error('Session expired, please login again.', 'Vendor Authentication Expired');
    }
    localStorage.removeItem('vendor_token');
    localStorage.removeItem('vendor_user');
    setTimeout(() => {
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/vendor/login';
      }
      isRedirecting401 = false;
    }, 500);
    return;
  }

  // Influencer / Creator Portal
  if (lowerPath.startsWith('/influencer')) {
    if (!lowerUrl.includes('/api/influencer') && !lowerUrl.includes('/api/')) return;
    const hasInfluencerToken = Boolean(localStorage.getItem('influencer_token'));
    if (!hasInfluencerToken) return;

    isRedirecting401 = true;
    const now = Date.now();
    if (now - last401ToastTime > 3000) {
      last401ToastTime = now;
      toast.error('Session expired, please login again.', 'Creator Authentication Expired');
    }
    localStorage.removeItem('influencer_token');
    localStorage.removeItem('influencer_user');
    setTimeout(() => {
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/influencer/login';
      }
      isRedirecting401 = false;
    }, 500);
    return;
  }

  // Subadmin Portal
  if (lowerPath.startsWith('/subadmin')) {
    if (!lowerUrl.includes('/api/subadmin') && !lowerUrl.includes('/api/')) return;
    const hasSubadminToken = Boolean(localStorage.getItem('subadmin_token'));
    if (!hasSubadminToken) return;

    isRedirecting401 = true;
    const now = Date.now();
    if (now - last401ToastTime > 3000) {
      last401ToastTime = now;
      toast.error('Session expired, please login again.', 'SubAdmin Authentication Expired');
    }
    localStorage.removeItem('subadmin_token');
    localStorage.removeItem('subadmin_user');
    setTimeout(() => {
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/subadmin/login';
      }
      isRedirecting401 = false;
    }, 500);
    return;
  }
};

// Response Interceptor: Global Error handling & 401 handling
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('[axiosClient] 401 Unauthorized received for:', error.config?.url);
      handleSessionExpired(error.config?.url || '', window.location.pathname || '', error.config || {});
    }

    const respData = error.response?.data;
    let extractedErrors = [];

    if (Array.isArray(respData?.errors)) {
      extractedErrors = respData.errors.map((e) =>
        typeof e === 'string'
          ? e
          : e?.msg || e?.message || e?.error || (e?.field ? `${e.field} is invalid` : JSON.stringify(e))
      );
    } else if (respData?.errors && typeof respData.errors === 'object') {
      extractedErrors = Object.entries(respData.errors).map(([field, errVal]) => {
        if (typeof errVal === 'string') return `${field}: ${errVal}`;
        return errVal?.msg || errVal?.message || `${field} is invalid`;
      });
    }

    let message =
      (extractedErrors.length > 0 ? extractedErrors.join(' • ') : null) ||
      respData?.message ||
      respData?.error ||
      respData?.msg ||
      (typeof respData === 'string' ? respData : null) ||
      error.message ||
      'An unexpected error occurred';

    // Do NOT show automatic popup toasts for background GET requests (especially 404 Not Found)
    // Background GET requests fetch optional or secondary endpoints where UI provides rich fallbacks.
    // Toasts should only be triggered automatically for user mutations (POST, PUT, PATCH, DELETE) when not 404.
    const method = (error.config?.method || 'get').toLowerCase();
    const isMutation = method === 'post' || method === 'put' || method === 'patch' || method === 'delete';
    const status = error.response?.status;

    // Suppress toasts for background calls, explicit skipToast flags, or raw 404 Route Not Found errors
    const isSkipToast = Boolean(error.config?.skipToast);

    const shouldShowToast =
      !isSkipToast &&
      status !== 401 &&
      (error.config?.showToast || (isMutation && status !== 404));

    if (shouldShowToast) {
      let title = 'Request Failed';
      if (status === 403) title = 'Access Denied';
      else if (status === 404) title = 'Not Found';
      else if (status === 422 || status === 400) title = 'Validation Error';
      else if (status >= 500) title = 'Server Error';

      toast.error(message, title);
    }

    if (error.response?.data?.errors && Array.isArray(error.response.data.errors) && error.response.data.errors.length > 0) {
      const fieldErrors = error.response.data.errors
        .map(e => (typeof e === 'string' ? e : e.message || `${e.field} is invalid`))
        .join(', ');
      message = `${message}: ${fieldErrors}`;
    }
    const err = new Error(message);
    err.status = status;
    err.rawMessage = respData?.message || message;
    err.errors = Array.isArray(respData?.errors) ? respData.errors : [];
    err.data = respData;
    return Promise.reject(err);
  }
);

export default axiosClient;
