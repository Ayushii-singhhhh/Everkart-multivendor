// src/redux/payment/paymentSlice.js
import { createSlice } from '@reduxjs/toolkit';
import {
  previewOrderAsync,
  createOrderAsync,
  verifyPaymentAsync,
  getPaymentStatusAsync,
  retryPaymentAsync,
  cancelOrderPaymentAsync,
} from './paymentApi';

const PENDING_ORDER_KEY = 'vendora_pending_order_id';

const getInitialPendingOrderId = () => {
  try {
    return localStorage.getItem(PENDING_ORDER_KEY) || null;
  } catch {
    return null;
  }
};

const initialState = {
  // Current order and Razorpay transaction details
  currentOrder: null,
  paymentDetails: null, // { keyId, razorpayOrderId, amount, currency, orderNumber, expiresAt }
  paymentStatus: null,  // { state, orderStatus, canRetry, expiresAt, lastFailure }
  preview: null,

  // Status flags
  loading: false,
  verifying: false,
  checkingStatus: false,
  error: null,
  lastFailure: null,

  // Stored order ID to recover abandoned/closed checkouts
  pendingOrderId: getInitialPendingOrderId(),
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    setPendingOrderId: (state, action) => {
      state.pendingOrderId = action.payload;
      try {
        if (action.payload) {
          localStorage.setItem(PENDING_ORDER_KEY, action.payload);
        } else {
          localStorage.removeItem(PENDING_ORDER_KEY);
        }
      } catch {}
    },
    setLastFailure: (state, action) => {
      state.lastFailure = action.payload;
    },
    clearPaymentState: (state) => {
      state.currentOrder = null;
      state.paymentDetails = null;
      state.paymentStatus = null;
      state.loading = false;
      state.verifying = false;
      state.checkingStatus = false;
      state.error = null;
      state.lastFailure = null;
      state.pendingOrderId = null;
      try {
        localStorage.removeItem(PENDING_ORDER_KEY);
      } catch {}
    },
    resetPaymentErrors: (state) => {
      state.error = null;
      state.lastFailure = null;
    },
  },
  extraReducers: (builder) => {
    // 1. Preview Bill
    builder
      .addCase(previewOrderAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(previewOrderAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.preview = action.payload;
      })
      .addCase(previewOrderAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // 2. Create Order & Generate Razorpay Checkout Token
    builder
      .addCase(createOrderAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.lastFailure = null;
      })
      .addCase(createOrderAsync.fulfilled, (state, action) => {
        state.loading = false;
        const data = action.payload || {};
        state.currentOrder = data.order || null;
        state.paymentDetails = data.payment || null;

        const orderId = data.order?._id || data.order?.id;
        if (orderId && data.payment) {
          state.pendingOrderId = orderId;
          try {
            localStorage.setItem(PENDING_ORDER_KEY, orderId);
          } catch {}
        }
      })
      .addCase(createOrderAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // 3. Verify Razorpay Payment Signature
    builder
      .addCase(verifyPaymentAsync.pending, (state) => {
        state.verifying = true;
        state.error = null;
      })
      .addCase(verifyPaymentAsync.fulfilled, (state, action) => {
        state.verifying = false;
        state.currentOrder = action.payload;
        state.paymentStatus = {
          state: 'paid',
          orderStatus: action.payload?.status || 'placed',
          paidAt: new Date().toISOString(),
        };
        // Clean up pending order ID
        state.pendingOrderId = null;
        try {
          localStorage.removeItem(PENDING_ORDER_KEY);
        } catch {}
      })
      .addCase(verifyPaymentAsync.rejected, (state, action) => {
        state.verifying = false;
        state.error = action.payload;
      });

    // 4. Check Payment Status
    builder
      .addCase(getPaymentStatusAsync.pending, (state) => {
        state.checkingStatus = true;
      })
      .addCase(getPaymentStatusAsync.fulfilled, (state, action) => {
        state.checkingStatus = false;
        state.paymentStatus = action.payload;
        if (action.payload?.lastFailure) {
          state.lastFailure = action.payload.lastFailure;
        }
        if (action.payload?.state === 'paid') {
          state.pendingOrderId = null;
          try {
            localStorage.removeItem(PENDING_ORDER_KEY);
          } catch {}
        }
      })
      .addCase(getPaymentStatusAsync.rejected, (state, action) => {
        state.checkingStatus = false;
        state.error = action.payload;
      });

    // 5. Retry Payment
    builder
      .addCase(retryPaymentAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(retryPaymentAsync.fulfilled, (state, action) => {
        state.loading = false;
        const { orderId, payment } = action.payload || {};
        state.paymentDetails = payment;
        state.pendingOrderId = orderId;
        try {
          localStorage.setItem(PENDING_ORDER_KEY, orderId);
        } catch {}
      })
      .addCase(retryPaymentAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // 6. Cancel Order
    builder
      .addCase(cancelOrderPaymentAsync.pending, (state) => {
        state.loading = true;
      })
      .addCase(cancelOrderPaymentAsync.fulfilled, (state, action) => {
        state.loading = false;
        if (state.currentOrder && (state.currentOrder._id === action.payload.orderId || state.currentOrder.id === action.payload.orderId)) {
          state.currentOrder.status = 'cancelled';
        }
        state.pendingOrderId = null;
        try {
          localStorage.removeItem(PENDING_ORDER_KEY);
        } catch {}
      })
      .addCase(cancelOrderPaymentAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setPendingOrderId,
  setLastFailure,
  clearPaymentState,
  resetPaymentErrors,
} = paymentSlice.actions;

export default paymentSlice.reducer;

