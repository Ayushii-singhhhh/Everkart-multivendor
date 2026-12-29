// src/redux/cart/cartApi.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/apiEndpoints';

export const cartApi = {
  getCart: (config = {}) => axiosClient.get(API_ENDPOINTS.CART.GET, config),
  addItem: (payload, config = {}) => {
    const variantId =
      payload?.variantId ||
      payload?.defaultVariant?._id ||
      payload?.defaultVariant?.id ||
      payload?.variants?.[0]?._id ||
      payload?.variants?.[0]?.id ||
      payload?.product?.defaultVariant?._id ||
      payload?.product?.variants?.[0]?._id ||
      payload?.id ||
      payload?._id;

    const quantity = Math.max(1, Number(payload?.quantity) || 1);
    return axiosClient.post(
      API_ENDPOINTS.CART.ADD_ITEM,
      {
        variantId: String(variantId),
        quantity,
      },
      config
    );
  },
  updateItem: (id, quantity, config = {}) =>
    axiosClient.patch(
      API_ENDPOINTS.CART.UPDATE_ITEM(id),
      { quantity: Math.max(1, Number(quantity) || 1) },
      config
    ),
  removeItem: (id, config = {}) =>
    axiosClient.delete(API_ENDPOINTS.CART.REMOVE_ITEM(id), config),
  clearCart: (config = {}) => axiosClient.delete(API_ENDPOINTS.CART.CLEAR, config),
  previewCheckout: (payload) => axiosClient.post(API_ENDPOINTS.CART.PREVIEW, payload),
  checkout: (checkoutData) => axiosClient.post(API_ENDPOINTS.CART.CHECKOUT, checkoutData),
  applyCoupon: (code) => axiosClient.post(API_ENDPOINTS.CART.APPLY_COUPON, { code }),
};

export const syncCartWithServer = createAsyncThunk(
  'cart/syncCart',
  async (config = {}, { rejectWithValue }) => {
    try {
      return await cartApi.getCart(config);
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || 'Failed to sync cart with server'
      );
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (rawItem, { getState, rejectWithValue }) => {
    try {
      const item = rawItem || {};
      let variantId =
        item.variantId ||
        item.defaultVariant?._id ||
        item.defaultVariant?.id ||
        item.variants?.[0]?._id ||
        item.variants?.[0]?.id ||
        item.product?.defaultVariant?._id ||
        item.product?.variants?.[0]?._id;

      const targetProdId = item.productId || item._id || item.id;

      // If no variantId yet, attempt to find from loaded catalog/variants in Redux
      if (!variantId && targetProdId) {
        const state = getState();
        const cachedVariants = state.customer?.productVariants?.[String(targetProdId)];
        if (Array.isArray(cachedVariants) && cachedVariants.length > 0) {
          variantId = cachedVariants[0]?._id || cachedVariants[0]?.id;
        }
        if (!variantId) {
          const allCatalog = [
            ...(state.customer?.products || []),
            ...(state.customer?.luxuryProducts || []),
            ...(state.customer?.luxuryFeaturedProducts || []),
          ];
          const found = allCatalog.find(
            (p) => String(p._id || p.id) === String(targetProdId)
          );
          if (found) {
            variantId =
              found.defaultVariant?._id ||
              found.defaultVariant?.id ||
              found.variants?.[0]?._id ||
              found.variants?.[0]?.id;
          }
        }
      }

      if (!variantId) {
        return rejectWithValue('Unable to resolve product variant. Please select a variant.');
      }

      const axiosConfig = item.skipToast ? { skipToast: true } : {};
      const response = await cartApi.addItem(
        {
          variantId: String(variantId),
          quantity: Math.max(1, Number(item.quantity) || 1),
        },
        axiosConfig
      );

      // Refetch GET /api/user/cart so local state always reflects canonical server state
      let serverCart = null;
      try {
        serverCart = await cartApi.getCart({ skipToast: true });
      } catch (_) {
        serverCart = response;
      }

      return { item, variantId: String(variantId), serverCart: serverCart || response };
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to add item to server cart';
      console.warn('[cart/addToCart] Server error:', msg);
      return rejectWithValue(msg);
    }
  }
);

// Backward-compatible alias for existing call sites
export const addCartItemAsync = addToCart;

export const updateCartItemAsync = createAsyncThunk(
  'cart/updateItem',
  async ({ id, quantity }, { rejectWithValue }) => {
    try {
      const res = await cartApi.updateItem(id, quantity);
      try {
        const synced = await cartApi.getCart({ skipToast: true });
        return synced || res;
      } catch (_) {
        return res;
      }
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const removeCartItemAsync = createAsyncThunk(
  'cart/removeItem',
  async (id, { rejectWithValue }) => {
    try {
      const res = await cartApi.removeItem(id);
      let synced = null;
      try {
        synced = await cartApi.getCart({ skipToast: true });
      } catch (_) {}
      return { removedId: id, serverCart: synced, response: res };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const clearCartAsync = createAsyncThunk('cart/clearCart', async (_, { rejectWithValue }) => {
  try {
    return await cartApi.clearCart();
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});
