// src/components/customer/BestSellingSection.jsx
import React, { useState, useEffect, useRef } from 'react';
import ProductSlider from './ProductSlider';
import { customerApi } from '../../redux/customer/customerApi';
import {
  MIN_BEST_SELLER_COUNT,
  getProductSoldCount,
  isProductForStore,
  sortNewestLiveProducts,
  mapBestSellingProduct,
  extractBestSellingList,
} from '../../utils/bestSellingMapper';
import { useAppSelector } from '../../hooks/reduxHooks';
import { RefreshCw, AlertCircle } from 'lucide-react';

/**
 * BestSellingSection (Classic Storefront)
 * Logic:
 * 1. Call GET /api/products/best-selling?type=classic and keep only items with soldCount > 0.
 * 2. If >= MIN_BEST_SELLER_COUNT (5): heading "Best Sellers", with rank and Best Seller badge.
 * 3. Else: heading "Trending Picks", show Classic featured products from GET /api/products/featured (isLuxury === false), no rank/badge.
 * 4. If no featured products: heading "New Arrivals", newest live Classic products, no rank/badge.
 * 5. If nothing exists: hide section.
 */
export const BestSellingSection = ({ onAddToCart }) => {
  const [sectionState, setSectionState] = useState({
    heading: 'Best Sellers',
    subtitle: 'Top trending high-demand customer favorites across the network',
    viewAllLink: '/customer/categories?bestseller=true',
    showRank: true,
    products: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const isMountedRef = useRef(true);

  const reduxProducts = useAppSelector((state) => state.customer?.products || []);

  const loadBestSellingChain = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Live best sellers with soldCount > 0 (preserving backend order)
      let soldBestSellers = [];
      try {
        const res = await customerApi.getBestSellingProducts('classic');
        const rawList = extractBestSellingList(res, 'classic');
        soldBestSellers = rawList
          .filter((item) => isProductForStore(item, 'classic') && getProductSoldCount(item) > 0)
          .map((item) => mapBestSellingProduct(item, 'classic', { isBestSeller: true }))
          .filter((p) => p && p.id);
      } catch (err) {
        console.warn('[BestSellingSection] Best selling endpoint error:', err);
      }

      if (!isMountedRef.current) return;

      // 2. 5 or more sold best sellers -> "Best Sellers" with rank & Best Seller badge
      if (soldBestSellers.length >= MIN_BEST_SELLER_COUNT) {
        setSectionState({
          heading: 'Best Sellers',
          subtitle: 'Top trending high-demand customer favorites across the network',
          viewAllLink: '/customer/categories?bestseller=true',
          showRank: true,
          products: soldBestSellers,
        });
        return;
      }

      // 3. Fewer than 5 -> "Trending Picks" from GET /api/products/featured (Classic only, no rank/badge)
      let classicFeatured = [];
      try {
        const featRes = await customerApi.getFeaturedProducts();
        const featList = extractBestSellingList(featRes, 'classic');
        classicFeatured = featList
          .filter((item) => isProductForStore(item, 'classic'))
          .map((item) => mapBestSellingProduct(item, 'classic', { isBestSeller: false }))
          .filter((p) => p && p.id);
      } catch (featErr) {
        console.warn('[BestSellingSection] Featured fallback error:', featErr);
      }

      if (!isMountedRef.current) return;

      if (classicFeatured.length > 0) {
        setSectionState({
          heading: 'Trending Picks',
          subtitle: 'Curated spotlight selections across our Classic collection',
          viewAllLink: '/customer/categories',
          showRank: false,
          products: classicFeatured,
        });
        return;
      }

      // 4. No featured products -> "New Arrivals" from newest live Classic products (no dummy data)
      let classicLive = [];
      try {
        const liveRes = await customerApi.getProducts({ type: 'classic', limit: 20 }, { skipToast: true });
        classicLive = extractBestSellingList(liveRes, 'classic');
      } catch (_) {}

      if (classicLive.length === 0 && Array.isArray(reduxProducts) && reduxProducts.length > 0) {
        classicLive = reduxProducts;
      }

      const newestClassic = sortNewestLiveProducts(
        classicLive.filter((item) => isProductForStore(item, 'classic'))
      )
        .map((item) => mapBestSellingProduct(item, 'classic', { isBestSeller: false }))
        .filter((p) => p && p.id);

      if (!isMountedRef.current) return;

      if (newestClassic.length > 0) {
        setSectionState({
          heading: 'New Arrivals',
          subtitle: 'Newest additions to our Classic catalog',
          viewAllLink: '/customer/categories',
          showRank: false,
          products: newestClassic,
        });
        return;
      }

      // 5. Nothing exists -> hide section
      setSectionState((prev) => ({ ...prev, products: [] }));
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message || 'Unable to load products.');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    loadBestSellingChain();
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Loading skeleton matching Featured Products layout
  if (loading) {
    return (
      <section className="w-full bg-[#F5F7FB] pt-4 pb-6 border-none overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-6">
            <div className="space-y-2">
              <div className="h-3 w-28 bg-stone-200/80 rounded animate-pulse" />
              <div className="h-8 w-48 bg-stone-200/80 rounded animate-pulse" />
            </div>
            <div className="h-5 w-24 bg-stone-200/80 rounded animate-pulse hidden sm:block" />
          </div>
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="w-[260px] sm:w-[280px] shrink-0 h-[380px] bg-white rounded-2xl p-4 border border-stone-200/60 shadow-2xs animate-pulse flex flex-col justify-between"
              >
                <div className="w-full h-[220px] bg-stone-100 rounded-xl" />
                <div className="space-y-2 pt-2">
                  <div className="h-4 w-3/4 bg-stone-100 rounded" />
                  <div className="h-4 w-1/2 bg-stone-100 rounded" />
                  <div className="h-5 w-1/3 bg-stone-100 rounded pt-1" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const { heading, subtitle, viewAllLink, showRank, products } = sectionState;

  // Error state with retry (only if no products could be found)
  if (error && products.length === 0) {
    return (
      <section className="w-full bg-[#F5F7FB] py-6 border-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white/80 rounded-2xl border border-stone-200/80 p-6 text-center shadow-2xs max-w-lg mx-auto space-y-3">
            <div className="flex items-center justify-center text-amber-600 gap-1.5 text-xs font-semibold">
              <AlertCircle className="w-4 h-4" />
              <span>Could not load {heading || 'Best Sellers'}</span>
            </div>
            <p className="text-xs text-stone-500">{error}</p>
            <button
              type="button"
              onClick={loadBestSellingChain}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF5A00] text-white text-xs font-bold hover:bg-[#1E293B] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // If best sellers, featured, and new arrivals are all empty, hide section cleanly
  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-[#F5F7FB] py-12 border-none overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ProductSlider
          title={heading}
          subtitle={subtitle}
          products={products}
          hasMore={false}
          totalCount={products.length}
          showRank={showRank}
          showVipBadge={false}
          viewAllLink={viewAllLink}
          viewAllText="Explore All"
          compactActionButtons={true}
          onAddToCart={onAddToCart}
        />
      </div>
    </section>
  );
};

export default BestSellingSection;

