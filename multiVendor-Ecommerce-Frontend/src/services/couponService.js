// src/services/couponService.js
import axiosClient from '../redux/api/axiosClient';
import { API_ENDPOINTS } from '../redux/api/apiEndpoints';

/**
 * Centralized Coupon API service covering Admin, Vendor, Influencer,
 * Customer, Promoter, and Order Apply/Preview coupon endpoints.
 * All axios responses already unwrap `response.data` (`{ success, message, data }`)
 * via axiosClient interceptors.
 */
export const couponService = {
  // ---------------- ADMIN ----------------
  createAdminCoupon: (payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.COUPONS.CREATE, payload, { skipToast: true, ...config }),

  getAdminCoupons: (params = {}, config = {}) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.COUPONS.LIST, { params, skipToast: true, ...config }),

  updateAdminCoupon: (id, payload, config = {}) =>
    axiosClient.patch(API_ENDPOINTS.ADMIN.COUPONS.UPDATE(id), payload, { skipToast: true, ...config }),

  getAdminCouponUsage: (id, params = {}, config = {}) =>
    axiosClient.get(API_ENDPOINTS.ADMIN.COUPONS.USAGE(id), { params, skipToast: true, ...config }),

  shareAdminCoupon: (id, payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.ADMIN.COUPONS.SHARE(id), payload, { skipToast: true, ...config }),

  // ---------------- VENDOR ----------------
  getVendorCoupons: (params = {}, config = {}) =>
    axiosClient.get(API_ENDPOINTS.VENDOR.COUPONS, { params, skipToast: true, ...config }),

  shareVendorCoupon: (id, payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.VENDOR.COUPON_SHARE(id), payload, { skipToast: true, ...config }),

  // ---------------- INFLUENCER ----------------
  getInfluencerCoupons: (params = {}, config = {}) =>
    axiosClient.get(API_ENDPOINTS.INFLUENCER.COUPONS, { params, skipToast: true, ...config }),

  shareInfluencerCoupon: (id, payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.INFLUENCER.COUPON_SHARE(id), payload, { skipToast: true, ...config }),

  // ---------------- CUSTOMER PROMOTER (user token) ----------------
  getPromoterCoupons: (params = {}, config = {}) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.PROMOTER_COUPONS, { params, skipToast: true, ...config }),

  sharePromoterCoupon: (id, payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.CUSTOMER.PROMOTER_COUPON_SHARE(id), payload, { skipToast: true, ...config }),

  // ---------------- CUSTOMER ----------------
  getUserCoupons: (params = {}, config = {}) =>
    axiosClient.get(API_ENDPOINTS.CUSTOMER.COUPONS, { params, skipToast: true, ...config }),

  applyOrderCoupon: (payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDERS_APPLY_COUPON, payload, { skipToast: true, ...config }),

  previewOrder: (payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDERS_PREVIEW, payload, { skipToast: true, ...config }),

  placeOrder: (payload, config = {}) =>
    axiosClient.post(API_ENDPOINTS.CUSTOMER.ORDERS, payload, { skipToast: true, ...config }),
};

export default couponService;
