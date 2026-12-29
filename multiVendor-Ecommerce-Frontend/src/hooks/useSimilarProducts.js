import { useEffect, useMemo, useState } from 'react';
import axiosClient from '../redux/api/axiosClient';
import { API_ENDPOINTS } from '../redux/api/apiEndpoints';
import { useAppDispatch, useAppSelector } from './reduxHooks';
import { setSimilarProductsCache } from '../redux/customer/customerSlice';
import { getCategoryIds } from '../utils/categoryIds';

const SIMILAR_FETCH_LIMIT = 12;
const MIN_SUBCATEGORY_RESULTS = 6;
const MAX_DISPLAY_RESULTS = 10;

const extractProductList = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data?.items)) return res.data.items;
  if (Array.isArray(res.data?.products)) return res.data.products;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.items)) return res.items;
  if (Array.isArray(res.products)) return res.products;
  return [];
};

const getCanonicalProductId = (item) => {
  if (!item || typeof item !== 'object') return null;
  if (item.productId && typeof item.productId === 'object') {
    const id = item.productId._id || item.productId.id;
    return id ? String(id).trim() : null;
  }
  if (typeof item.productId === 'string' && item.productId.trim()) {
    return item.productId.trim();
  }
  const raw = item._id || item.id;
  return raw ? String(raw).trim() : null;
};

const isEligibleProduct = (item) => {
  if (!item || typeof item !== 'object') return false;
  if (item.isActive === false) return false;
  const status = String(item.status || '').toLowerCase();
  if (status === 'inactive' || status === 'rejected' || status === 'draft') {
    return false;
  }
  return Boolean(getCanonicalProductId(item));
};

const dedupeByProduct = (lists, storeKey) => {
  const seen = new Set();
  const result = [];

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!isEligibleProduct(item)) continue;
      const pid = getCanonicalProductId(item);
      if (!pid || seen.has(pid)) continue;
      seen.add(pid);
      result.push(
        storeKey === 'luxury'
          ? { ...item, isLuxury: true, storeType: item.storeType || 'luxury' }
          : item
      );
    }
  }

  return result;
};

/**
 * Fetches and caches similar products for Classic and Luxury storefronts.
 * Cache key in Redux follows ["similar", store, subCategoryId] (with category fallback).
 */
export const useSimilarProducts = (product, store = 'classic') => {
  const dispatch = useAppDispatch();
  const storeKey = String(store || '').toLowerCase() === 'luxury' ? 'luxury' : 'classic';
  const currentProductId = getCanonicalProductId(product);
  const { categoryId, subCategoryId } = getCategoryIds(product);

  const primaryCacheGroup = subCategoryId || (categoryId ? `cat:${categoryId}` : null);
  const cacheKey = primaryCacheGroup
    ? JSON.stringify(['similar', storeKey, primaryCacheGroup])
    : null;

  const cachedPool = useAppSelector((state) =>
    cacheKey ? state.customer.similarProductsCache?.[cacheKey] : undefined
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (!product || !cacheKey) {
      setIsLoading(false);
      setIsError(false);
      return undefined;
    }

    if (Array.isArray(cachedPool)) {
      setIsLoading(false);
      setIsError(false);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    const loadSimilarProducts = async () => {
      setIsLoading(true);
      setIsError(false);

      // Axios config-only flags (skipToast / skipAuthRedirect); never pass custom x-* headers
      const requestConfig = {
        skipToast: true,
        skipAuthRedirect: true,
        signal: controller.signal,
      };

      let subItems = [];
      let subFailed = false;
      let catItems = [];
      let catFailed = false;
      let attemptedSub = false;
      let attemptedCat = false;

      if (subCategoryId) {
        attemptedSub = true;
        try {
          const res =
            storeKey === 'luxury'
              ? await axiosClient.get(API_ENDPOINTS.LUXURY.SUBCATEGORY_PRODUCTS(subCategoryId), {
                  ...requestConfig,
                  params: { limit: SIMILAR_FETCH_LIMIT },
                })
              : await axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCTS, {
                  ...requestConfig,
                  params: { subCategoryId, limit: SIMILAR_FETCH_LIMIT },
                });
          subItems = dedupeByProduct([extractProductList(res)], storeKey);
        } catch (err) {
          if (err?.name === 'CanceledError' || controller.signal.aborted) return;
          subFailed = true;
        }
      }

      if (cancelled) return;

      const subExcludingCurrent = currentProductId
        ? subItems.filter((item) => getCanonicalProductId(item) !== currentProductId)
        : subItems;

      if (subExcludingCurrent.length < MIN_SUBCATEGORY_RESULTS && categoryId) {
        attemptedCat = true;
        try {
          const res =
            storeKey === 'luxury'
              ? await axiosClient.get(API_ENDPOINTS.LUXURY.PRODUCTS, {
                  ...requestConfig,
                  params: { categoryId, limit: SIMILAR_FETCH_LIMIT },
                })
              : await axiosClient.get(API_ENDPOINTS.CUSTOMER.PRODUCTS, {
                  ...requestConfig,
                  params: { categoryId, limit: SIMILAR_FETCH_LIMIT },
                });
          catItems = dedupeByProduct([extractProductList(res)], storeKey);
        } catch (err) {
          if (err?.name === 'CanceledError' || controller.signal.aborted) return;
          catFailed = true;
        }
      }

      if (cancelled) return;

      const allAttemptedFailed =
        (attemptedSub || attemptedCat) &&
        (!attemptedSub || subFailed) &&
        (!attemptedCat || catFailed);

      if (allAttemptedFailed) {
        setIsError(true);
        setIsLoading(false);
        return;
      }

      // Merge sub-category items first, followed by category fallback items, deduped by product ID
      const mergedPool = dedupeByProduct([subItems, catItems], storeKey);
      dispatch(setSimilarProductsCache({ cacheKey, items: mergedPool }));
      setIsLoading(false);
    };

    loadSimilarProducts();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [product, storeKey, subCategoryId, categoryId, cacheKey, cachedPool, currentProductId, dispatch]);

  const items = useMemo(() => {
    if (!Array.isArray(cachedPool)) return [];
    const filtered = currentProductId
      ? cachedPool.filter((item) => getCanonicalProductId(item) !== currentProductId)
      : cachedPool;
    return filtered.slice(0, MAX_DISPLAY_RESULTS);
  }, [cachedPool, currentProductId]);

  return {
    items,
    isLoading: Boolean(product && cacheKey && isLoading && !Array.isArray(cachedPool)),
    isError,
    categoryId,
    subCategoryId,
  };
};

export default useSimilarProducts;
