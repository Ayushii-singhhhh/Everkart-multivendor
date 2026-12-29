// src/redux/payment/paymentApi.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';

// ============================================================================
// LOW-LEVEL PAYMENT API SERVICE
// ============================================================================

export const paymentService = {
  // 1. Preview order bill (cart or direct variant)
  previewOrder: (payload) =>
    axiosClient.post(API_ENDPOINTS.PAYMENT.PREVIEW, payload),

  // 2. Place order (ONLINE generates Razorpay order, COD creates order directly)
  createOrder: (payload) =>
    axiosClient.post(API_ENDPOINTS.PAYMENT.CREATE_ORDER, payload),

  // 3. Verify Razorpay Payment Signature
  verifyPayment: (orderId, { razorpayPaymentId, razorpaySignature }) =>
    axiosClient.post(API_ENDPOINTS.PAYMENT.VERIFY(orderId), {
      razorpayPaymentId,
      razorpaySignature,
    }),

  // 4. Check Payment Status (settles order if paid, recovers after popup dismissal)
  getPaymentStatus: (orderId) =>
    axiosClient.get(API_ENDPOINTS.PAYMENT.STATUS(orderId)),

  // 5. Retry Payment on an unpaid order
  retryPayment: (orderId) =>
    axiosClient.post(API_ENDPOINTS.PAYMENT.PAY(orderId)),

  // 6. Cancel unpaid online order or cancel item
  cancelOrder: (orderId, payload = {}) =>
    axiosClient.patch(API_ENDPOINTS.PAYMENT.CANCEL(orderId), payload),
};

// ============================================================================
// ASYNC THUNKS FOR REDUX STATE MANAGEMENT
// ============================================================================

/**
 * Preview bill calculation before checkout
 * payload: { source: 'cart' } | { source: 'direct', variantId, quantity, addressId? }
 */
export const previewOrderAsync = createAsyncThunk(
  'payment/previewOrder',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await paymentService.previewOrder(payload);
      return response.data || response;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || 'Failed to preview order bill'
      );
    }
  }
);

/**
 * Place a new order
 * payload: {
 *   source: 'cart' | 'direct',
 *   addressId: string, // 24-char hex MongoDB ObjectId
 *   paymentMethod: 'ONLINE' | 'COD',
 *   variantId?: string,
 *   quantity?: number
 * }
 */
export const createOrderAsync = createAsyncThunk(
  'payment/createOrder',
  async (payload, { rejectWithValue }) => {
    try {
      const finalPayload = { ...payload };
      if (!finalPayload.influencerRefs) {
        try {
          const storedRefs = JSON.parse(localStorage.getItem('vendora_influencer_refs') || '[]');
          if (Array.isArray(storedRefs) && storedRefs.length > 0) {
            finalPayload.influencerRefs = storedRefs;
          }
        } catch {
          // ignore parsing error
        }
      }
      const response = await paymentService.createOrder(finalPayload);
      return response.data || response;
    } catch (err) {
      const errorData = err.response?.data || err.data;
      return rejectWithValue({
        message: err.rawMessage || errorData?.message || err.message || 'Failed to create order',
        status: err.status || err.response?.status,
        errors: err.errors || errorData?.errors || [],
      });
    }
  }
);

/**
 * Verify Razorpay payment callback with signature
 * payload: {
 *   orderId: string,
 *   razorpayPaymentId: string,
 *   razorpaySignature: string
 * }
 */
export const verifyPaymentAsync = createAsyncThunk(
  'payment/verifyPayment',
  async ({ orderId, razorpayPaymentId, razorpaySignature }, { rejectWithValue }) => {
    try {
      const response = await paymentService.verifyPayment(orderId, {
        razorpayPaymentId,
        razorpaySignature,
      });
      return response.data || response;
    } catch (err) {
      const errorData = err.response?.data;
      return rejectWithValue({
        message: errorData?.message || err.message || 'Payment verification failed',
        status: err.response?.status,
      });
    }
  }
);

/**
 * Query current payment status from Razorpay & Backend
 * payload: orderId (string)
 */
export const getPaymentStatusAsync = createAsyncThunk(
  'payment/getPaymentStatus',
  async (orderId, { rejectWithValue }) => {
    try {
      const response = await paymentService.getPaymentStatus(orderId);
      return response.data || response;
    } catch (err) {
      const errorData = err.response?.data;
      return rejectWithValue({
        message: errorData?.message || err.message || 'Failed to fetch payment status',
        status: err.response?.status,
      });
    }
  }
);

/**
 * Re-trigger Razorpay checkout on pending order
 * payload: orderId (string)
 */
export const retryPaymentAsync = createAsyncThunk(
  'payment/retryPayment',
  async (orderId, { rejectWithValue }) => {
    try {
      const response = await paymentService.retryPayment(orderId);
      return { orderId, payment: response.data || response };
    } catch (err) {
      const errorData = err.response?.data;
      return rejectWithValue({
        message: errorData?.message || err.message || 'Failed to re-initiate payment',
        status: err.response?.status,
      });
    }
  }
);

/**
 * Cancel an unpaid online order or request refund for paid items
 * payload: { orderId: string, reason?: string, itemId?: string }
 */
export const cancelOrderPaymentAsync = createAsyncThunk(
  'payment/cancelOrder',
  async ({ orderId, reason, itemId }, { rejectWithValue }) => {
    try {
      const response = await paymentService.cancelOrder(orderId, { reason, itemId });
      return { orderId, data: response.data || response };
    } catch (err) {
      const errorData = err.response?.data;
      return rejectWithValue({
        message: errorData?.message || err.message || 'Failed to cancel order',
        status: err.response?.status,
      });
    }
  }
);

