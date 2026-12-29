// src/hooks/useCartActions.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch } from './reduxHooks';
import { useRequireAuth } from './useRequireAuth';
import { useCartUi } from '../context/CartUiContext';
import { addToCart as addToCartThunk } from '../redux/cart/cartApi';
import {
  extractVariantsFromResponse,
  getProductId,
  getVariantId,
  isVariantOutOfStock,
} from '../utils/variantUtils';

/**
 * Shared Add-to-Cart / Go-to-Cart hook for both Classic & Luxury storefronts.
 */
export const useCartActions = () => {
  const dispatch = useAppDispatch();
  const { requireAuth } = useRequireAuth();
  const {
    isVariantInCart,
    isProductInCart,
    goToCart,
    openCartDrawer,
    openVariantDrawer,
    fetchVariantsForProduct,
    markJustAdded,
    wasJustAdded,
  } = useCartUi();

  const [pendingProductId, setPendingProductId] = useState(null);
  const [cartErrors, setCartErrors] = useState({});
  const errorTimersRef = useRef({});

  useEffect(() => {
    return () => {
      Object.values(errorTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  const setInlineCartError = useCallback((idOrProduct, msg) => {
    const key =
      typeof idOrProduct === 'string'
        ? idOrProduct
        : getProductId(idOrProduct) || String(idOrProduct?.variantId || 'global');
    if (!key) return;
    if (errorTimersRef.current[key]) clearTimeout(errorTimersRef.current[key]);
    setCartErrors((prev) => ({ ...prev, [key]: msg }));
    errorTimersRef.current[key] = setTimeout(() => {
      setCartErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      delete errorTimersRef.current[key];
    }, 3500);
  }, []);

  const clearCartError = useCallback((idOrProduct) => {
    const key =
      typeof idOrProduct === 'string'
        ? idOrProduct
        : getProductId(idOrProduct) || String(idOrProduct?.variantId || '');
    if (!key) return;
    if (errorTimersRef.current[key]) {
      clearTimeout(errorTimersRef.current[key]);
      delete errorTimersRef.current[key];
    }
    setCartErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const getCartError = useCallback(
    (idOrProduct) => {
      const key =
        typeof idOrProduct === 'string'
          ? idOrProduct
          : getProductId(idOrProduct) || String(idOrProduct?.variantId || '');
      return key ? cartErrors[key] || null : null;
    },
    [cartErrors]
  );

  /**
   * Direct add for a known variantId (used by single-variant listings and ProductDetail).
   */
  const addToCart = useCallback(
    async ({ variantId, productId, quantity = 1 }) => {
      const errorKey = productId || String(variantId || '');
      if (!variantId) {
        setInlineCartError(errorKey, 'Please select a variant.');
        return false;
      }

      clearCartError(errorKey);
      setPendingProductId(errorKey);
      try {
        await dispatch(
          addToCartThunk({
            variantId: String(variantId),
            productId,
            quantity: Math.max(1, Number(quantity) || 1),
            skipToast: true,
          })
        ).unwrap();

        markJustAdded(productId || String(variantId));
        openCartDrawer();
        return true;
      } catch (err) {
        const msg =
          typeof err === 'string'
            ? err
            : err?.response?.data?.message || err?.message || 'Could not add to cart.';
        setInlineCartError(errorKey, msg);
        return false;
      } finally {
        setPendingProductId(null);
      }
    },
    [dispatch, openCartDrawer, markJustAdded, clearCartError, setInlineCartError]
  );

  /**
   * Card / listing click handler:
   * - If not authenticated -> open login modal
   * - If >1 variant -> open Flipkart-style VariantDrawer
   * - If 1 variant -> add directly and flash "Added ✓"
   */
  const handleCardCartClick = useCallback(
    (product) => {
      if (!product) return;

      requireAuth(
        async () => {
          const pid = getProductId(product);
          clearCartError(pid || product);
          const embedded = extractVariantsFromResponse({ variants: product.variants || [] });

          // Case 1: Listing already carries >1 variants -> open drawer immediately
          if (embedded.length > 1) {
            openVariantDrawer(product);
            return;
          }

          // Case 2: Listing explicitly carries single variant and no extra variantCount
          const hasOnlyOneVariantFlag =
            embedded.length === 1 &&
            (product.variantCount === undefined || Number(product.variantCount) <= 1);

          if (hasOnlyOneVariantFlag) {
            const single = embedded[0];
            if (isVariantOutOfStock(single)) {
              setInlineCartError(pid || product, 'Currently out of stock.');
              return;
            }
            await addToCart({
              variantId: getVariantId(single),
              productId: pid,
              quantity: 1,
            });
            return;
          }

          // Case 3: Listing omitted variants or may have >1 -> fetch from documented API
          setPendingProductId(pid || 'loading');
          let variants = [];
          try {
            variants = await fetchVariantsForProduct(product);
          } catch (err) {
            setPendingProductId(null);
            // Fallback to defaultVariant if present & variant endpoint isn't available
            const fallbackVid =
              product.variantId || getVariantId(product.defaultVariant);
            if (fallbackVid) {
              await addToCart({
                variantId: fallbackVid,
                productId: pid,
                quantity: 1,
              });
              return;
            }
            setInlineCartError(
              pid || product,
              err?.response?.data?.message || err?.message || 'Failed to load variants.'
            );
            return;
          }
          setPendingProductId(null);

          if (variants.length > 1) {
            openVariantDrawer({ ...product, variants });
            return;
          }

          const singleVariant =
            variants[0] ||
            product.defaultVariant ||
            (product.variantId ? { _id: product.variantId } : null);
          const singleVid = getVariantId(singleVariant);

          if (!singleVid) {
            setInlineCartError(pid || product, 'Variant unavailable.');
            return;
          }
          if (isVariantOutOfStock(singleVariant)) {
            setInlineCartError(pid || product, 'Currently out of stock.');
            return;
          }

          await addToCart({
            variantId: singleVid,
            productId: pid,
            quantity: 1,
          });
        },
        {
          message: 'Please log in to add items to your cart.',
        }
      );
    },
    [
      requireAuth,
      openVariantDrawer,
      addToCart,
      fetchVariantsForProduct,
      clearCartError,
      setInlineCartError,
    ]
  );

  const isAddingProduct = useCallback(
    (productOrId) => {
      if (!pendingProductId) return false;
      const targetId =
        typeof productOrId === 'string' ? productOrId : getProductId(productOrId);
      return Boolean(targetId && String(pendingProductId) === String(targetId));
    },
    [pendingProductId]
  );

  return {
    addToCart,
    handleCardCartClick,
    openVariantDrawer,
    isVariantInCart,
    isProductInCart,
    isAddingProduct,
    wasJustAdded,
    getCartError,
    clearCartError,
    pendingProductId,
    goToCart,
  };
};

export default useCartActions;
