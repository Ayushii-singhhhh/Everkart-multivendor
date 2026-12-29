// src/redux/store.js
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './auth/authSlice';
import customerReducer from './customer/customerSlice';
import cartReducer from './cart/cartSlice';
import vendorReducer from './vendor/vendorSlice';
import promoterReducer from './promoter/promoterSlice';
import influencerReducer from './influencer/influencerSlice';
import adminReducer from './admin/adminSlice';
import paymentReducer from './payment/paymentSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    customer: customerReducer,
    cart: cartReducer,
    payment: paymentReducer,
    vendor: vendorReducer,
    promoter: promoterReducer,
    influencer: influencerReducer,
    admin: adminReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export default store;

