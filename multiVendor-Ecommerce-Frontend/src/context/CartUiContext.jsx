// src/context/CartUiContext.jsx
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { addToCart } from '../redux/cart/cartApi';
import { customerApi } from '../redux/customer/customerApi';
import {
  extractVariantsFromResponse,
  getProductId,
  getVariantId,
  isVariantOutOfStock,
} from '../utils/variantUtils';
import { normalizeValidId } from '../utils/wishlistUtils';
import VariantDrawer from '../components/customer/VariantDrawer';
import AddToCartToast from '../components/customer/AddToCartToast';
import CartDrawer from '../components/customer/CartDrawer';

const CART_UI_CONTEXT_KEY = '__VENDORA_CART_UI_CONTEXT__';
const CartUiContext =
  (typeof globalThis !== 'undefined' && globalThis[CART_UI_CONTEXT_KEY]) ||
  createContext(null);
if (typeof globalThis !== 'undefined') {
  globalThis[CART_UI_CONTEXT_KEY] = CartUiContext;
}

export const CartUiProvider = ({ children }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { requireAuth } = useRequireAuth();
  const cartItems = useAppSelector((state) => state.cart?.items || []);

  // Session-only cache of fetched product variants to map productId -> variantIds accurately
  const [variantsCache, setVariantsCache] = useState({});
  const inflightVariantsRef = useRef({});

  // Global CartDrawer state
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // Global VariantDrawer state
  const [drawerState, setDrawerState] = useState({
    isOpen: false,
    product: null,
    variants: [],
    loadingVariants: false,
    fetchError: null,
  });

  // Global AddToCartToast state + brief inline "Added ✓" feedback ID
  const [toastState, setToastState] = useState({
    visible: false,
    message: 'Item added to cart',
  });
  const [justAddedId, setJustAddedId] = useState(null);
  const justAddedTimerRef = React.useRef(null);

  const markJustAdded = useCallback((idOrProduct) => {
    const pid =
      typeof idOrProduct === 'string'
        ? normalizeValidId(idOrProduct)
        : getProductId(idOrProduct) || normalizeValidId(idOrProduct?.variantId);
    if (!pid) return;
    if (justAddedTimerRef.current) {
      clearTimeout(justAddedTimerRef.current);
    }
    setJustAddedId(pid);
    justAddedTimerRef.current = setTimeout(() => {
      setJustAddedId(null);
      justAddedTimerRef.current = null;
    }, 1600);
  }, []);

  const wasJustAdded = useCallback(
    (productOrId) => {
      if (!justAddedId || !productOrId) return false;
      const pid =
        typeof productOrId === 'string'
          ? normalizeValidId(productOrId)
          : getProductId(productOrId) || normalizeValidId(productOrId?.variantId);
      return Boolean(pid && String(justAddedId) === String(pid));
    },
    [justAddedId]
  );

  React.useEffect(() => {
    return () => {
      if (justAddedTimerRef.current) clearTimeout(justAddedTimerRef.current);
    };
  }, []);

  const cartVariantIdSet = useMemo(() => {
    const set = new Set();
    cartItems.forEach((it) => {
      const vId = normalizeValidId(it?.variantId);
      const id = normalizeValidId(it?.id);
      if (vId) set.add(vId);
      else if (id && !normalizeValidId(it?.productId)) set.add(id);
    });
    return set;
  }, [cartItems]);

  const cartProductIdSet = useMemo(() => {
    const set = new Set();
    cartItems.forEach((it) => {
      const pId = normalizeValidId(it?.productId) || (!normalizeValidId(it?.variantId) ? normalizeValidId(it?.id) : null);
      if (pId) set.add(pId);
    });
    return set;
  }, [cartItems]);

  const isVariantInCart = useCallback(
    (variantId) => {
      const validId = normalizeValidId(variantId);
      if (!validId) return false;
      return cartVariantIdSet.has(validId);
    },
    [cartVariantIdSet]
  );

  const isProductInCart = useCallback(
    (product) => {
      if (!product) return false;
      if (typeof product === 'string') {
        const targetId = normalizeValidId(product);
        if (!targetId) return false;
        if (cartProductIdSet.has(targetId) || cartVariantIdSet.has(targetId)) return true;
        const cached = variantsCache[targetId] || [];
        return cached.some((v) => {
          const vid = normalizeValidId(getVariantId(v));
          return vid && cartVariantIdSet.has(vid);
        });
      }

      const pid = normalizeValidId(getProductId(product));
      if (pid && cartProductIdSet.has(pid)) return true;

      const candidateVariantIds = new Set();
      const directVid = normalizeValidId(product.variantId);
      if (directVid) candidateVariantIds.add(directVid);
      const defVid = normalizeValidId(getVariantId(product.defaultVariant));
      if (defVid) candidateVariantIds.add(defVid);
      if (Array.isArray(product.variants)) {
        product.variants.forEach((v) => {
          const vid = normalizeValidId(getVariantId(v));
          if (vid) candidateVariantIds.add(vid);
        });
      }
      if (pid && Array.isArray(variantsCache[pid])) {
        variantsCache[pid].forEach((v) => {
          const vid = normalizeValidId(getVariantId(v));
          if (vid) candidateVariantIds.add(vid);
        });
      }

      for (const vid of candidateVariantIds) {
        if (cartVariantIdSet.has(vid)) return true;
      }
      return false;
    },
    [cartProductIdSet, cartVariantIdSet, variantsCache]
  );

  const goToCart = useCallback(() => {
    navigate('/customer/cart');
  }, [navigate]);

  const openCartDrawer = useCallback(() => {
    setCartDrawerOpen(true);
  }, []);

  const closeCartDrawer = useCallback(() => {
    setCartDrawerOpen(false);
  }, []);

  const handleDrawerCheckout = useCallback(() => {
    requireAuth(
      () => {
        navigate('/customer/checkout');
      },
      { message: 'Please log in to proceed to checkout.' }
    );
  }, [navigate, requireAuth]);

  const showAddToCartToast = useCallback((message = 'Item added to cart') => {
    setToastState({ visible: true, message });
  }, []);

  const hideAddToCartToast = useCallback(() => {
    setToastState((prev) => ({ ...prev, visible: false }));
  }, []);

  const fetchVariantsForProduct = useCallback(
    async (product) => {
      const pid = getProductId(product);
      if (!pid) return [];

      // If full multi-variant array is already embedded on the product, reuse directly
      if (Array.isArray(product?.variants) && product.variants.length > 1) {
        const cleaned = extractVariantsFromResponse({ variants: product.variants });
        if (cleaned.length > 0) {
          setVariantsCache((prev) => ({ ...prev, [pid]: cleaned }));
          return cleaned;
        }
      }

      if (variantsCache[pid]?.length > 0) {
        return variantsCache[pid];
      }

      if (inflightVariantsRef.current[pid]) {
        return inflightVariantsRef.current[pid];
      }

      const isLuxury = Boolean(
        product?.isLuxury ||
        product?.storeType === 'luxury' ||
        String(product?.link || '').includes('luxury=true') ||
        (typeof window !== 'undefined' && window.location.pathname.includes('luxury'))
      );

      const promise = (async () => {
        try {
          let res;
          if (isLuxury) {
            res = await customerApi.getLuxuryProductById(pid, { skipToast: true });
          } else {
            res = await customerApi.getProductVariants(pid, { skipToast: true });
          }
          let list = extractVariantsFromResponse(res);

          // If endpoint returned no variants array, fall back to embedded variants or defaultVariant
          if (list.length === 0) {
            const embedded = extractVariantsFromResponse({
              variants: product?.variants?.length
                ? product.variants
                : product?.defaultVariant
                  ? [product.defaultVariant]
                  : [],
            });
            list = embedded;
          }

          if (list.length > 0) {
            setVariantsCache((prev) => ({ ...prev, [pid]: list }));
          }
          return list;
        } finally {
          delete inflightVariantsRef.current[pid];
        }
      })();

      inflightVariantsRef.current[pid] = promise;
      return promise;
    },
    [variantsCache]
  );

  const openVariantDrawer = useCallback(
    async (product) => {
      const embedded = extractVariantsFromResponse({ variants: product?.variants || [] });
      if (embedded.length > 1) {
        setDrawerState({
          isOpen: true,
          product,
          variants: embedded,
          loadingVariants: false,
          fetchError: null,
        });
        return;
      }

      setDrawerState({
        isOpen: true,
        product,
        variants: [],
        loadingVariants: true,
        fetchError: null,
      });

      try {
        const fetched = await fetchVariantsForProduct(product);
        setDrawerState((prev) =>
          prev.isOpen && getProductId(prev.product) === getProductId(product)
            ? {
              ...prev,
              variants: fetched,
              loadingVariants: false,
              fetchError: fetched.length === 0 ? 'No variants available for this product.' : null,
            }
            : prev
        );
      } catch (err) {
        const msg =
          err?.response?.data?.message || err?.message || 'Failed to load product variants.';
        setDrawerState((prev) =>
          prev.isOpen && getProductId(prev.product) === getProductId(product)
            ? { ...prev, loadingVariants: false, fetchError: msg }
            : prev
        );
      }
    },
    [fetchVariantsForProduct]
  );

  const closeVariantDrawer = useCallback(() => {
    setDrawerState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleConfirmVariant = useCallback(
    async (selectedVariant) => {
      const product = drawerState.product;
      const vId = getVariantId(selectedVariant);
      if (!vId) {
        throw new Error('Please select a valid variant.');
      }
      if (isVariantOutOfStock(selectedVariant)) {
        throw new Error('Selected variant is out of stock.');
      }

      await dispatch(
        addToCart({
          variantId: vId,
          quantity: 1,
          productId: getProductId(product),
          skipToast: true,
        })
      ).unwrap();

      const confirmedPid = getProductId(product) || vId;
      markJustAdded(confirmedPid);
      setDrawerState((prev) => ({ ...prev, isOpen: false }));
      setCartDrawerOpen(true);
    },
    [dispatch, drawerState.product, markJustAdded]
  );

  const retryFetchVariants = useCallback(() => {
    if (drawerState.product) {
      const pid = getProductId(drawerState.product);
      setVariantsCache((prev) => {
        const next = { ...prev };
        delete next[pid];
        return next;
      });
      openVariantDrawer(drawerState.product);
    }
  }, [drawerState.product, openVariantDrawer]);

  const value = useMemo(
    () => ({
      isVariantInCart,
      isProductInCart,
      goToCart,
      openCartDrawer,
      closeCartDrawer,
      cartDrawerOpen,
      openVariantDrawer,
      closeVariantDrawer,
      fetchVariantsForProduct,
      showAddToCartToast,
      markJustAdded,
      wasJustAdded,
    }),
    [
      isVariantInCart,
      isProductInCart,
      goToCart,
      openCartDrawer,
      closeCartDrawer,
      cartDrawerOpen,
      openVariantDrawer,
      closeVariantDrawer,
      fetchVariantsForProduct,
      showAddToCartToast,
      markJustAdded,
      wasJustAdded,
    ]
  );

  return (
    <CartUiContext.Provider value={value}>
      {children}

      <VariantDrawer
        isOpen={drawerState.isOpen}
        product={drawerState.product}
        variants={drawerState.variants}
        loadingVariants={drawerState.loadingVariants}
        fetchError={drawerState.fetchError}
        onRetryFetch={retryFetchVariants}
        onClose={closeVariantDrawer}
        onConfirmVariant={handleConfirmVariant}
        onGoToCart={goToCart}
        isVariantInCart={isVariantInCart}
      />

      <CartDrawer
        isOpen={cartDrawerOpen}
        onClose={closeCartDrawer}
        onCheckout={handleDrawerCheckout}
        onViewCart={goToCart}
      />

      <AddToCartToast
        visible={toastState.visible}
        message={toastState.message}
        onGoToCart={goToCart}
        onClose={hideAddToCartToast}
      />
    </CartUiContext.Provider>
  );
};

export const useCartUi = () => {
  const ctx = useContext(CartUiContext);
  if (!ctx) {
    throw new Error('useCartUi must be used within a CartUiProvider');
  }
  return ctx;
};

export default CartUiContext;
