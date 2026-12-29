// src/redux/promoter/promoterSlice.js
import { createSlice } from '@reduxjs/toolkit';
import {
  fetchPromoterOverview,
  fetchPromoterNetwork,
  fetchPromoterIncome,
  fetchPromoterWallet,
  withdrawPromoterEarnings,
  fetchPromoterKYC,
  submitPromoterKYC,
  fetchPromoterMetrics,
  fetchPromoterWallets,
} from './promoterApi';

const extractData = (payload, fallback = null) => {
  if (payload === undefined || payload === null) return fallback;
  if (payload.data !== undefined) return payload.data;
  return payload;
};

const initialState = {
  overview: null,
  network: null,
  income: {
    items: [],
    pagination: null,
    grouped: [],
  },
  wallet: {
    balance: 0,
    withdrawable: 0,
    transactions: [],
  },
  kyc: null,
  metrics: {
    totalClicks: 0,
    conversions: 0,
    conversionRate: '0%',
    networkCount: 0,
  },
  wallets: {
    withdrawableEarnings: 0,
    shoppingIncentiveBalance: 0,
    pendingClearance: 0,
  },
  links: [],
  loading: false,
  error: null,
};

const promoterSlice = createSlice({
  name: 'promoter',
  initialState,
  reducers: {
    addReferralLink: (state, action) => {
      state.links.unshift(action.payload);
    },
    clearPromoterError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Overview
      .addCase(fetchPromoterOverview.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchPromoterOverview.fulfilled, (state, action) => {
        state.loading = false;
        const data = extractData(action.payload);
        if (data) {
          state.overview = data;
          state.metrics = {
            totalClicks: data.clicks || data.totalClicks || 0,
            conversions: data.conversions || 0,
            conversionRate: data.conversionRate || '0%',
            networkCount: data.networkCount || data.networkSize || 0,
          };
          if (data.referralLink || data.referralCode) {
            state.links = [
              {
                id: 'primary-ref',
                code: data.referralCode,
                url: data.referralLink,
                clicks: data.clicks || 0,
              },
            ];
          }
        }
      })
      .addCase(fetchPromoterOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Network
      .addCase(fetchPromoterNetwork.fulfilled, (state, action) => {
        state.network = extractData(action.payload);
      })

      // Income
      .addCase(fetchPromoterIncome.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        if (data) state.income = data;
      })

      // Wallet
      .addCase(fetchPromoterWallet.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        if (data) {
          state.wallet = data;
          state.wallets = {
            withdrawableEarnings: data.balance || data.withdrawable || 0,
            shoppingIncentiveBalance: data.shoppingBalance || 0,
            pendingClearance: data.pendingAmount || 0,
          };
        }
      })

      // KYC
      .addCase(fetchPromoterKYC.fulfilled, (state, action) => {
        state.kyc = extractData(action.payload);
      })
      .addCase(submitPromoterKYC.fulfilled, (state, action) => {
        state.kyc = extractData(action.payload);
      })

      // Legacy fallback
      .addCase(fetchPromoterMetrics.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        if (data) state.metrics = { ...state.metrics, ...data };
      })
      .addCase(fetchPromoterWallets.fulfilled, (state, action) => {
        const data = extractData(action.payload);
        if (data) state.wallets = { ...state.wallets, ...data };
      });
  },
});

export const { addReferralLink, clearPromoterError } = promoterSlice.actions;

export {
  fetchPromoterOverview,
  fetchPromoterNetwork,
  fetchPromoterIncome,
  fetchPromoterWallet,
  withdrawPromoterEarnings,
  fetchPromoterKYC,
  submitPromoterKYC,
  fetchPromoterMetrics,
  fetchPromoterWallets,
} from './promoterApi';

export default promoterSlice.reducer;
