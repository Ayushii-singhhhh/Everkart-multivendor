// src/redux/promoter/promoterApi.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';

// ============================================================================
// RAW PROMOTER API SERVICE (Uses Customer/User Token)
// ============================================================================

export const promoterApi = {
  // Official Backend Endpoints
  getOverview: () => axiosClient.get(API_ENDPOINTS.PROMOTER.OVERVIEW),
  getNetwork: () => axiosClient.get(API_ENDPOINTS.PROMOTER.NETWORK),
  getIncome: (params) => axiosClient.get(API_ENDPOINTS.PROMOTER.INCOME, { params }),
  getWallet: (params) => axiosClient.get(API_ENDPOINTS.PROMOTER.WALLET, { params }),
  requestWithdrawal: (amount) =>
    axiosClient.post(API_ENDPOINTS.PROMOTER.WITHDRAW, { amount: Number(amount) }),
  getKYC: () => axiosClient.get(API_ENDPOINTS.PROMOTER.KYC),
  submitKYC: (payload) => axiosClient.post(API_ENDPOINTS.PROMOTER.KYC, payload),

  // Backwards compatibility methods
  getMetrics: () => axiosClient.get(API_ENDPOINTS.PROMOTER.OVERVIEW),
  getLinks: () => axiosClient.get(API_ENDPOINTS.PROMOTER.OVERVIEW),
  generateLink: () => axiosClient.get(API_ENDPOINTS.PROMOTER.OVERVIEW),
  getNetworkTree: () => axiosClient.get(API_ENDPOINTS.PROMOTER.NETWORK),
  getWallets: (params) => axiosClient.get(API_ENDPOINTS.PROMOTER.WALLET, { params }),
  getReports: (params) => axiosClient.get(API_ENDPOINTS.PROMOTER.INCOME, { params }),
};

// ============================================================================
// ASYNC THUNKS (Promoter)
// ============================================================================

export const fetchPromoterOverview = createAsyncThunk(
  'promoter/fetchOverview',
  async (_, { rejectWithValue }) => {
    try {
      return await promoterApi.getOverview();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchPromoterNetwork = createAsyncThunk(
  'promoter/fetchNetwork',
  async (_, { rejectWithValue }) => {
    try {
      return await promoterApi.getNetwork();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchPromoterIncome = createAsyncThunk(
  'promoter/fetchIncome',
  async (params, { rejectWithValue }) => {
    try {
      return await promoterApi.getIncome(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchPromoterWallet = createAsyncThunk(
  'promoter/fetchWallet',
  async (params, { rejectWithValue }) => {
    try {
      return await promoterApi.getWallet(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const withdrawPromoterEarnings = createAsyncThunk(
  'promoter/withdrawEarnings',
  async (amount, { rejectWithValue }) => {
    try {
      return await promoterApi.requestWithdrawal(amount);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchPromoterKYC = createAsyncThunk(
  'promoter/fetchKYC',
  async (_, { rejectWithValue }) => {
    try {
      return await promoterApi.getKYC();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const submitPromoterKYC = createAsyncThunk(
  'promoter/submitKYC',
  async (payload, { rejectWithValue }) => {
    try {
      return await promoterApi.submitKYC(payload);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// Backward Compatibility Thunks
export const fetchPromoterMetrics = createAsyncThunk(
  'promoter/fetchMetrics',
  async (_, { rejectWithValue }) => {
    try {
      return await promoterApi.getOverview();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchPromoterWallets = createAsyncThunk(
  'promoter/fetchWallets',
  async (params, { rejectWithValue }) => {
    try {
      return await promoterApi.getWallet(params);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);
