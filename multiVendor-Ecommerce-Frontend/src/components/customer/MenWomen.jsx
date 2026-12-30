// src/components/customer/MenWomen.jsx
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Heart, ChevronRight, ChevronLeft, Plus, Check, Sparkles, AlertCircle, Share2, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import SquashButton from '../common/SquashButton';
import ProductCard from './ProductCard';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import {
  fetchCustomerCategories,
  setWishlistItemPresent,
  toggleCustomerWishlist,
  removeFromCustomerWishlist,
} from '../../redux/customer/customerSlice';
import axiosClient from '../../redux/api/axiosClient';
import { useAuth } from '../../hooks/useAuth';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useCartActions } from '../../hooks/useCartActions';
import { formatCurrency } from '../../utils/formatters';
import { shareProduct } from '../../utils/shareProduct';
import { getWishlistProductId, isProductInWishlistList } from '../../utils/wishlistUtils';

const MEN_THEME = {
  primaryText: 'text-[#131A2E]',
  subtitleText: 'text-[#131A2E]/75',
  accentBg: 'bg-[#1F5FD6]',
  accentText: 'text-[#1F5FD6]',
  activePill: 'bg-[#131A2E] text-white shadow-sm',
  inactivePill: 'text-[#131A2E]/75 hover:text-[#131A2E]',
  tabBorder: 'border-[#131A2E]/15',
  tabActive: 'border-b-2 border-[#1F5FD6] text-[#131A2E] font-bold -mb-[1px]',
  tabInactive: 'text-[#131A2E]/70 hover:text-[#131A2E]',
  brandText: 'text-[#1F5FD6]',
};

const WOMEN_THEME = {
  primaryText: 'text-[#131A2E]',
  subtitleText: 'text-[#131A2E]/75',
  accentBg: 'bg-[#FF5A00]',
  accentText: 'text-[#FF5A00]',
  activePill: 'bg-[#131A2E] text-white shadow-sm',
  inactivePill: 'text-[#131A2E]/75 hover:text-[#131A2E]',
  tabBorder: 'border-[#131A2E]/15',
  tabActive: 'border-b-2 border-[#FF5A00] text-[#131A2E] font-bold -mb-[1px]',
  tabInactive: 'text-[#131A2E]/70 hover:text-[#131A2E]',
  brandText: 'text-[#FF5A00]',
};

const TAB_CONFIG = {
  MEN: {
    endpoint: '/api/products/type/male',
    subtitle: 'Rare Fragrances, Fine Jewellery & Leather for Men',
    bgClass: 'bg-[#DCEBFF]',
    theme: MEN_THEME,
  },
  WOMEN: {
    endpoint: '/api/products/type/female',
    subtitle: 'High Jewellery, Niche Parfumerie, Clinical Skincare & Couture Makeup',
    bgClass: 'bg-[#FFE8DC]',
    theme: WOMEN_THEME,
  },
};

export const MenWomen = () => {
  const dispatch = useAppDispatch();
  const { isAuthenticated, customerUser, user } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { handleCardCartClick, isProductInCart, isAddingProduct, wasJustAdded, getCartError } = useCartActions();
  const [heartPopId, setHeartPopId] = useState(null);
  const [wishlistErrors, setWishlistErrors] = useState({});
  const popTimerRef = useRef(null);
  const errTimersRef = useRef({});

  useEffect(() => () => {
    clearTimeout(popTimerRef.current);
    Object.values(errTimersRef.current).forEach(clearTimeout);
  }, []);

  const triggerHeartPop = (id) => {
    setHeartPopId(null);
    requestAnimationFrame(() => setHeartPopId(String(id)));
    clearTimeout(popTimerRef.current);
    popTimerRef.current = setTimeout(() => setHeartPopId(null), 320);
  };

  const setWishlistErrorFor = (id, msg) => {
    const key = String(id);
    setWishlistErrors((prev) => ({ ...prev, [key]: msg }));
    clearTimeout(errTimersRef.current[key]);
    errTimersRef.current[key] = setTimeout(() => {
      setWishlistErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 3500);
  };

  const isCustomerLoggedIn = Boolean(
    isAuthenticated && (customerUser || user || (typeof window !== 'undefined' && localStorage.getItem('customer_token')))
  );

  // Redux Categories and Wishlist
  const categories = useAppSelector((state) => state.customer.categories) || [];
  const reduxProducts = useAppSelector((state) => state.customer.products) || [];
  const wishlist = useAppSelector((state) => state.customer.wishlist) || [];

  // Active Tab & Filter State
  const [activeTab, setActiveTab] = useState('MEN');
  const [activeCategory, setActiveCategory] = useState('All');

  // Per-Tab In-Memory Cache (No localStorage)
  const [tabState, setTabState] = useState({
    MEN: {
      items: null,
      pagination: null,
      loading: false,
      error: null,
    },
    WOMEN: {
      items: null,
      pagination: null,
      loading: false,
      error: null,
    },
  });

  const tabStateRef = useRef(tabState);
  useEffect(() => {
    tabStateRef.current = tabState;
  }, [tabState]);

  const loadingRef = useRef({ MEN: false, WOMEN: false });
  const hasFetchedCategoriesRef = useRef(false);

  // Scroll Progress Ref
  const [scrollProgress, setScrollProgress] = useState(0);
  const carouselRef = useRef(null);

  // 1. Fetch categories if not yet present in Redux (once on mount)
  useEffect(() => {
    if (hasFetchedCategoriesRef.current) return;
    if (!categories || categories.length === 0) {
      hasFetchedCategoriesRef.current = true;
      dispatch(fetchCustomerCategories());
    }
  }, [dispatch, categories]);

  // 2. Fetch products for a tab with limit=20 (Strictly stable callback: no re-renders, zero infinite loops)
  // USER REQUIREMENT: Show unisex/other products and categories in both MEN and WOMEN tabs, and filter to CLASSIC products only.
  const fetchTabProducts = useCallback(async (tabKey, force = false) => {
    if (!tabKey || !TAB_CONFIG[tabKey]) return;

    // Prevent duplicate in-flight requests for the same tab
    if (loadingRef.current[tabKey]) return;

    // Use cached data if already loaded and not forced
    if (!force && tabStateRef.current[tabKey]?.items !== null) {
      return;
    }

    loadingRef.current[tabKey] = true;

    setTabState((prev) => ({
      ...prev,
      [tabKey]: { ...prev[tabKey], loading: true, error: null },
    }));

    try {
      const endpoint = TAB_CONFIG[tabKey].endpoint;
      // Valid backend endpoints: /api/products/type/male, /api/products/type/female, /api/products/type/other
      // Fetch gender endpoint and other (unisex) endpoint in parallel (only valid backend routes)
      const [genderRes, otherRes] = await Promise.all([
        axiosClient.get(endpoint, { params: { page: 1, limit: 50 } }).catch((err) => {
          console.warn(`[MenWomen] Failed to fetch ${endpoint}:`, err?.message);
          return null;
        }),
        axiosClient.get('/api/products/type/other', { params: { page: 1, limit: 50 } }).catch((err) => {
          console.warn('[MenWomen] Failed to fetch /api/products/type/other:', err?.message);
          return null;
        }),
      ]);

      const genderRaw = genderRes?.data ?? genderRes;
      const genderItems = Array.isArray(genderRaw)
        ? genderRaw
        : (genderRaw?.items || genderRes?.items || []);
      const otherRaw = otherRes?.data ?? otherRes;
      const otherItems = Array.isArray(otherRaw)
        ? otherRaw
        : (otherRaw?.items || otherRes?.items || []);

      // Combine products from gender and other endpoints
      const combined = [...genderItems, ...otherItems];
      const seenIds = new Set();
      const uniqueItems = [];

      for (const p of combined) {
        if (!p || typeof p !== 'object') continue;
        const pId = String(p._id || p.id || '');
        if (!pId || seenIds.has(pId)) continue;

        // Rule 5: Classic storefront -> strictly classic products only (exclude luxury, must be approved)
        if (!isClassicProduct(p)) continue;

        // Rule 2 & 3: Gender strictly from product's type/gender field
        if (!matchesGenderTab(p, tabKey)) continue;

        seenIds.add(pId);
        uniqueItems.push(p);
      }

      const pagination = genderRes?.pagination || genderRes?.data?.pagination || null;

      setTabState((prev) => ({
        ...prev,
        [tabKey]: {
          items: uniqueItems,
          pagination,
          loading: false,
          error: null,
        },
      }));
    } catch (err) {
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to load products';
      setTabState((prev) => ({
        ...prev,
        [tabKey]: {
          items: prev[tabKey]?.items || [],
          pagination: null,
          loading: false,
          error: errMsg,
        },
      }));
    } finally {
      loadingRef.current[tabKey] = false;
    }
  }, []);

  // Trigger fetch when activeTab changes or on initial mount
  useEffect(() => {
    fetchTabProducts(activeTab);
  }, [activeTab, fetchTabProducts]);

  // Category mapping: categoryId -> Category Name
  const categoryMap = useMemo(() => {
    const map = {};
    if (Array.isArray(categories)) {
      categories.forEach((c) => {
        const id = String(c._id || c.id || '');
        if (id && c.name) {
          map[id] = c.name;
        }
      });
    }
    return map;
  }, [categories]);

  // Helper to extract category name from a product
  const getProductCategoryName = useCallback((p) => {
    if (!p) return '';
    // 1. Direct string category or populated object name
    if (typeof p.category === 'string' && p.category && !/^[0-9a-fA-F]{24}$/.test(p.category)) {
      return p.category;
    }
    if (p.category?.name) return p.category.name;
    if (p.categoryName) return p.categoryName;
    if (p.categoryId?.name) return p.categoryId.name;

    // 2. Lookup via categoryMap with categoryId or category ObjectId
    const cId = String(p.categoryId?._id || p.categoryId?.id || p.categoryId || p.category?._id || p.category?.id || p.category || '');
    if (cId && categoryMap[cId]) {
      return categoryMap[cId];
    }
    return '';
  }, [categoryMap]);

  // Helper to extract product's official type/gender
  // Allowed backend values: 'male', 'female', 'other'
  const getProductType = (p) => {
    if (!p || typeof p !== 'object') return '';
    const raw = String(
      p.type ||
      p.gender ||
      p.specifications?.Type ||
      p.specifications?.Gender ||
      p.specifications?.['Target Audience'] ||
      ''
    ).trim().toLowerCase();

    if (raw === 'other' || raw === 'unisex' || raw === 'universal' || raw === 'all') return 'other';
    if (raw === 'male' || raw === 'men' || raw === "men's" || raw === 'man') return 'male';
    if (raw === 'female' || raw === 'women' || raw === "women's" || raw === 'woman') return 'female';
    return '';
  };

  // Helper to detect if a product belongs to target gender tab
  // STRICT RULES (no keyword guessing from title/name/description):
  // - Men tab: type === 'male' OR type === 'other' (unisex)
  // - Women tab: type === 'female' OR type === 'other' (unisex)
  // - "other" (unisex) is in both tabs
  // - male is strictly Men tab, female is strictly Women tab
  // - If a product does not have a type, do not show it in either tab
  const matchesGenderTab = (p, targetTab) => {
    const prodType = getProductType(p);
    if (!prodType) return false;

    if (prodType === 'other') return true;
    if (targetTab === 'MEN') return prodType === 'male';
    if (targetTab === 'WOMEN') return prodType === 'female';
    return false;
  };

  // Helper to check if a product is strictly Classic (exclude luxury)
  const isClassicProduct = (p) => {
    if (!p || typeof p !== 'object') return false;
    const isLuxury = Boolean(
      p.isLuxury === true ||
      String(p.storeType || '').toLowerCase() === 'luxury' ||
      String(p.luxuryStatus || '').toLowerCase() === 'approved'
    );
    if (isLuxury) return false;
    if (p.status && String(p.status).toLowerCase() !== 'approved') return false;
    if (p.isActive === false) return false;
    return true;
  };

  const currentTabState = tabState[activeTab];
  const currentProducts = currentTabState.items || [];
  const currentLoading = currentTabState.loading;
  const currentError = currentTabState.error;
  const currentPagination = currentTabState.pagination;

  // Build unique category ribbon labels from the loaded products
  const availableCategories = useMemo(() => {
    const cats = ['All'];
    if (!currentProducts || currentProducts.length === 0) return cats;

    const seen = new Set();
    currentProducts.forEach((p) => {
      const catName = getProductCategoryName(p);
      if (catName && !seen.has(catName)) {
        seen.add(catName);
        cats.push(catName);
      }
    });

    return cats;
  }, [currentProducts, getProductCategoryName]);

  // Filter products by selected category
  const filteredProducts = useMemo(() => {
    if (!currentProducts) return [];
    if (activeCategory === 'All' || activeCategory === 'ALL') return currentProducts;
    return currentProducts.filter((p) => {
      const catName = getProductCategoryName(p);
      return catName.toLowerCase().trim() === activeCategory.toLowerCase().trim();
    });
  }, [currentProducts, activeCategory, getProductCategoryName]);

  // Check if entire section should be hidden (both tabs loaded and both empty)
  const bothLoaded = tabState.MEN.items !== null && tabState.WOMEN.items !== null;
  const bothEmpty = bothLoaded && tabState.MEN.items.length === 0 && tabState.WOMEN.items.length === 0;

  const isMen = activeTab === 'MEN';
  const currentConfig = TAB_CONFIG[activeTab];
  const theme = currentConfig.theme;

  const handleScroll = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      const maxScroll = scrollWidth - clientWidth;
      if (maxScroll > 0) {
        setScrollProgress(scrollLeft / maxScroll);
      } else {
        setScrollProgress(0);
      }
    }
  };

  // Reset carousel scroll position whenever tab or category changes
  useEffect(() => {
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' });
      setScrollProgress(0);
    }
    setActiveCategory('All');
  }, [activeTab]);

  const scrollCarousel = (direction) => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({ left: direction * 320, behavior: 'smooth' });
    }
  };

  // Wishlist check helper
  const isProductWishlisted = (productOrId) =>
    isCustomerLoggedIn && isProductInWishlistList(wishlist, productOrId);

  // Wishlist Toggle with optimistic update + rollback on error
  const handleWishlistClick = async (e, product) => {
    e.preventDefault();
    e.stopPropagation();

    const prodId = getWishlistProductId(product);
    if (!prodId) return;

    requireAuth(async () => {
      const wishlisted = isProductWishlisted(prodId);
      const wishlistPayload = { ...product, id: prodId, _id: prodId, productId: prodId };

      if (wishlisted) {
        dispatch(setWishlistItemPresent({ product: wishlistPayload, present: false }));
        triggerHeartPop(prodId);
        try {
          await dispatch(
            removeFromCustomerWishlist({ productId: prodId, product: wishlistPayload, skipToast: true })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: wishlistPayload, present: true }));
          setWishlistErrorFor(prodId, typeof err === 'string' ? err : err?.message || 'Failed to update wishlist');
        }
      } else {
        dispatch(setWishlistItemPresent({ product: wishlistPayload, present: true }));
        triggerHeartPop(prodId);
        try {
          await dispatch(
            toggleCustomerWishlist({ productId: prodId, product: wishlistPayload, mode: 'add', skipToast: true })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: wishlistPayload, present: false }));
          setWishlistErrorFor(prodId, typeof err === 'string' ? err : err?.message || 'Failed to update wishlist');
        }
      }
    }, {
      message: 'Please log in to add products to your wishlist.',
    });
  };

  // Normalization matching ProductCard.jsx
  const getNormalizedProduct = (product) => {
    const id = product._id;
    const name = product.name || 'Luxury Product';
    const brand = product.brand || 'Exclusive Atelier';
    const image = product.thumbnail || '';
    const sellingPrice = product.defaultVariant?.sellingPrice ?? 0;
    const mrp = product.defaultVariant?.mrp ?? null;
    const variantId = product.defaultVariant?._id || product.variants?.[0]?._id || null;

    return {
      id,
      _id: id,
      productId: id,
      variantId,
      defaultVariant: product.defaultVariant,
      variants: product.variants,
      name,
      brand,
      image,
      price: sellingPrice,
      originalPrice: mrp,
      vendorId: product.vendorId || product.createdBy || null,
      sellerId: product.vendorId || product.createdBy || null,
    };
  };

  // Add to Cart handler
  const handleAddToCart = (e, product) => {
    e.preventDefault();
    e.stopPropagation();

    const normalized = getNormalizedProduct(product);
    if (product.defaultVariant?.stock === 0 && !isProductInCart(normalized)) return;
    handleCardCartClick(normalized);
  };

  const hasMore = currentPagination && currentPagination.total > currentProducts.length;

  // Hide section completely when it has no products
  if (bothEmpty || (!currentLoading && currentProducts.length === 0 && (tabState.MEN.items?.length ?? 0) === 0 && (tabState.WOMEN.items?.length ?? 0) === 0 && bothLoaded)) {
    return null;
  }

  return (
    <section
      className={`w-full transition-colors duration-300 ${currentConfig.bgClass} px-3 sm:px-6 lg:px-8 py-6 relative z-0 overflow-hidden font-sans`}
    >
      <div className="relative z-[1] max-w-7xl mx-auto">
        {/* Top White Pill Toggle Switch */}
        <div className="flex items-center rounded-full p-1 border border-black/10 bg-white w-fit mb-4 sm:mb-5 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('MEN')}
            className={`px-6 sm:px-8 py-1.5 sm:py-2 rounded-full text-xs font-sans font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer ${
              isMen ? theme.activePill : theme.inactivePill
            }`}
          >
            MEN
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('WOMEN')}
            className={`px-6 sm:px-8 py-1.5 sm:py-2 rounded-full text-xs font-sans font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer ${
              !isMen ? theme.activePill : theme.inactivePill
            }`}
          >
            WOMEN
          </button>
        </div>

        {/* Header Section: Title, Subtitle & View All Pill */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
          <div className="w-full sm:w-auto overflow-hidden">
            {isMen ? (
              <h2 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight leading-none text-[#131A2E]">
                The Man Cave
              </h2>
            ) : (
              <h2 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight leading-none text-[#131A2E]">
                Curated for Her
              </h2>
            )}
            <div className="w-full overflow-hidden mt-1 sm:mt-1.5">
              <p className={`text-[clamp(9px,2.45vw,15px)] sm:text-base font-normal font-sans tracking-tight whitespace-nowrap sm:whitespace-normal ${theme.subtitleText}`}>
                {currentConfig.subtitle}
              </p>
            </div>
          </div>

          {hasMore && (
            <Link
              to={`/customer/categories?vertical=${activeTab.toLowerCase()}`}
              className={`w-fit px-5 sm:px-6 py-2 rounded-full text-sm font-medium tracking-wide flex items-center gap-1.5 shadow-sm transition-all active:scale-95 ${theme.accentBg} text-white hover:opacity-90`}
            >
              <span>View All</span>
              <ChevronRight size={15} />
            </Link>
          )}
        </div>

        {/* Category Navigation Ribbon */}
        <div
          className={`flex gap-4 sm:gap-6 overflow-x-auto border-b pb-0 mb-5 sm:mb-6 no-scrollbar text-sm font-medium font-sans transition-colors duration-300 ${theme.tabBorder}`}
        >
          {availableCategories.map((cat, index) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={index}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`pb-2.5 whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  isActive ? theme.tabActive : theme.tabInactive
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Product Cards Row Carousel */}
        {currentLoading ? (
          <div className="flex gap-[10px] sm:gap-4 overflow-x-auto pb-4 no-scrollbar w-screen relative left-1/2 -translate-x-1/2 md:w-full md:relative md:left-auto md:translate-x-0 px-3 md:px-0">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="w-[46vw] basis-[46vw] min-w-0 sm:basis-auto sm:w-[230px] lg:w-[245px] shrink-0 flex flex-col space-y-2 animate-pulse"
              >
                <div className="bg-white/20 rounded-2xl aspect-[3/4]" />
                <div className="h-3 bg-white/20 rounded w-1/3" />
                <div className="h-4 bg-white/20 rounded w-3/4" />
                <div className="h-4 bg-white/20 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : currentError ? (
          <div className="w-full py-12 text-center text-white space-y-3 bg-black/10 rounded-2xl p-6 backdrop-blur-xs">
            <AlertCircle className="w-8 h-8 text-rose-300 mx-auto" />
            <p className="font-sans text-sm font-semibold text-rose-200">{currentError}</p>
            <button
              type="button"
              onClick={() => fetchTabProducts(activeTab, true)}
              className="px-5 py-2 rounded-full bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition-colors shadow-sm cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="w-full py-10 text-center text-[#131A2E]">
            <p className="font-sans text-base font-semibold">New arrivals coming soon</p>
          </div>
        ) : (
          <div
            ref={carouselRef}
            onScroll={handleScroll}
            className="flex items-stretch gap-[10px] sm:gap-4 overflow-x-auto overscroll-x-contain pb-4 no-scrollbar snap-x snap-mandatory scroll-smooth w-screen relative left-1/2 -translate-x-1/2 md:w-full md:relative md:left-auto md:translate-x-0 px-3 md:px-0 scroll-pl-3 scroll-pr-3 md:scroll-pl-0 md:scroll-pr-0"
          >
            {filteredProducts.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                showRank={false}
                showVipBadge={false}
                className="shrink-0 w-[46vw] basis-[46vw] min-w-0 sm:basis-auto sm:w-[250px] snap-start !rounded-[12px] bg-white"
              />
            ))}
          </div>
        )}

        {/* Carousel Navigation Indicator & Arrows */}
        {filteredProducts.length > 0 && (
          <div className="flex justify-center items-center gap-4 mt-4 sm:mt-5">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              className="min-w-[44px] min-h-[44px] rounded-full border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center text-[#131A2E] transition-all active:scale-95 cursor-pointer"
              aria-label="Previous items"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="h-[2px] w-24 bg-slate-200 relative rounded-full overflow-hidden">
              <div
                className="h-full w-1/3 bg-[#131A2E] rounded-full transition-transform duration-150 ease-out"
                style={{
                  transform: `translateX(${scrollProgress * 200}%)`,
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              className="min-w-[44px] min-h-[44px] rounded-full border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center text-[#131A2E] transition-all active:scale-95 cursor-pointer"
              aria-label="Next items"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default MenWomen;
