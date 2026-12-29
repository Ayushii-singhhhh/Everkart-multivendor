// src/pages/customer/LuxuryStore.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ChevronLeft,
  Star,
  Heart,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Award,
  Leaf,
  Check,
  CheckCircle2,
  Share2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useCartActions } from '../../hooks/useCartActions';
import ProductCartButton from '../../components/customer/ProductCartButton';
import BestSellerCard from '../../components/customer/BestSellerCard';
import SquashButton from '../../components/common/SquashButton';
import { capitalizeFirst } from '../../utils/formatters';
import {
  fetchLuxuryCategories,
  fetchCustomerCategories,
  fetchLuxuryProducts,
  fetchLuxuryFeaturedProducts,
  fetchCustomerBanners,
  setWishlistItemPresent,
  toggleCustomerWishlist,
  removeFromCustomerWishlist,
} from '../../redux/customer/customerSlice';
import { fetchAdminBanners } from '../../redux/admin/adminApi';
import { customerApi } from '../../redux/customer/customerApi';
import {
  MIN_BEST_SELLER_COUNT,
  getProductSoldCount,
  isProductForStore,
  sortNewestLiveProducts,
  extractBestSellingList,
  mapBestSellingProduct,
} from '../../utils/bestSellingMapper';
import useDominantColor, { preloadDominantColor } from '../../hooks/useDominantColor';
import { shareProduct } from '../../utils/shareProduct';
import { getWishlistProductId, isProductInWishlistList } from '../../utils/wishlistUtils';
import LuxuryHeroSlider from '../../components/customer/LuxuryHeroSlider';
import LuxurySplash from '../../components/customer/LuxurySplash';

// Helper to parse and split Campaign Title into [firstLine, secondLine (italic)]
// - If title contains "|": text before "|" = normal line 1, text after "|" = italic line 2
// - If no "|": split words roughly in half; first half normal line 1, second half italic line 2
// - Fallback: "Essence That | Captures Your Spirit"
const formatHeroHeading = (rawTitle) => {
  let title = typeof rawTitle === 'string' ? rawTitle.trim() : '';

  // Filter out empty or generic placeholder titles
  if (
    !title ||
    title.toLowerCase() === 'haute joaillerie & couture' ||
    title.toLowerCase() === 'promotional banner'
  ) {
    title = 'Essence That | Captures Your Spirit';
  }

  // Trim max ~90 chars
  if (title.length > 90) {
    title = title.slice(0, 90).trim();
  }

  if (title.includes('|')) {
    const parts = title.split('|');
    const firstLine = (parts[0] || '').trim();
    const secondLine = parts.slice(1).join('|').trim();
    return {
      firstLine: firstLine || 'Essence That',
      secondLine: secondLine || 'Captures Your Spirit',
    };
  }

  const words = title.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    return {
      firstLine: title,
      secondLine: '',
    };
  }

  // Split words roughly in half (first half rounded up)
  const mid = Math.ceil(words.length / 2);
  const firstLine = words.slice(0, mid).join(' ');
  const secondLine = words.slice(mid).join(' ');

  return { firstLine, secondLine };
};

// Helper to extract image URL
const extractImageUrl = (img) => {
  if (!img) return '';
  if (typeof img === 'string') return img;
  if (typeof img === 'object') return img.url || img.secure_url || img.path || '';
  return '';
};

/* ─────────────────────────────────────────────────────────────
   EXACT LUMIÈRE LUXURY COLOR PALETTE (Rich Chocolate Maroon / Brown Theme):
   - Page Background: Warm Alabaster / Ivory (#F5F7FB)
   - Primary Accent: Deep Chocolate Maroon / Rich Brown (#131A2E)
   - Secondary Maroon: (#131A2E)
   - Hover / Warm Brown: (#1B243E / #1B243E)
   - Warm Gold: (#D4AF37)
   - Card Surface: Crisp White (#FFFFFF) / Soft Cream (#FDFBF7)
   - Dark Text: (#1A1A1A / #2B2620)
   - Muted Text: (#78716C)
───────────────────────────────────────────────────────────── */

/* ─────────────────────────────────────────────────────────────
   1. FEATURED ARCHED COLLECTIONS (With Hover Product Details & Pinterest Images)
───────────────────────────────────────────────────────────── */
const FEATURED_COLLECTIONS = [
  {
    id: 'col-lipstick',
    title: 'LIPSTICK',
    category: 'Haute Pigments & Velvet Finish',
    price: '₹4,200',
    numericPrice: 4200,
    description:
      'Luminous satin and velvet-matte formulas enriched with hydrating botanicals, delivering rich couture color with a weightless feel.',
    image: '/images/luxury/feat_new1.jpg',
    link: '/customer/categories?vertical=makeup&luxury=true',
  },
  {
    id: 'col-moisturizer',
    title: 'MOISTURIZER',
    category: 'Hydration & Barrier Care',
    price: '₹6,500',
    numericPrice: 6500,
    description:
      'Velvety textures infused with deep-nourishing botanicals, meticulously crafted to lock in moisture and restore your natural radiance.',
    image: '/images/luxury/feat_new2.jpg',
    link: '/customer/categories?vertical=skincare&luxury=true',
  },
  {
    id: 'col-serum',
    title: 'SERUM',
    category: 'Targeted Elixirs & Actives',
    price: '₹8,900',
    numericPrice: 8900,
    description:
      'High-potency concentrated formulas engineered to deeply penetrate skin layers, visibly boosting firmness and youthful glow.',
    image: '/images/luxury/feat_new3.jpg',
    link: '/customer/categories?vertical=skincare&luxury=true',
  },
  {
    id: 'col-conditioner',
    title: 'CONDITIONER',
    category: 'Nourishing Hair & Scalp Therapy',
    price: '₹5,400',
    numericPrice: 5400,
    description:
      'Featherlight restorative blends formulated to effortlessly detangle, seal split ends, and leave hair silky smooth all day.',
    image: '/images/luxury/feat_new4.jpg',
    link: '/customer/categories?vertical=haircare&luxury=true',
  },
];

/* ─────────────────────────────────────────────────────────────
   3. SCENTS & HOROLOGY ATELIER (Arched Shape, Hover Details & Pinterest Images)
───────────────────────────────────────────────────────────── */
const SCENTS_HOROLOGY = [
  {
    id: 'luxe-scent-1',
    title: 'HAUTE PARFUM',
    subtitle: 'Extrait de Rose & Oud',
    price: '₹38,500',
    numericPrice: 38500,
    description:
      'Distilled Damascus rose petals layered over 25-year aged Cambodian oud, smoked amber, and warm saffron.',
    image: '/images/luxury/scent1.jpg',
    link: '/customer/categories?vertical=perfumes&luxury=true',
  },
  {
    id: 'luxe-scent-2',
    title: 'LUXURY TIMEPIECE',
    subtitle: 'Manufacture Chronograph',
    price: '₹2,45,000',
    numericPrice: 245000,
    description:
      'Swiss automatic caliber encased in hand-polished 18K gold with scratchproof sapphire crystal & alligator strap.',
    image: '/images/luxury/scent2.jpg',
    link: '/customer/categories?vertical=watches',
  },
  {
    id: 'luxe-scent-3',
    title: 'PRIVATE FLACON',
    subtitle: 'Ambergris & Golden Nectar',
    price: '₹42,000',
    numericPrice: 42000,
    description:
      'Artisanal crystal flacon containing rare marine ambergris, sun-drenched orange blossom, and frankincense.',
    image: '/images/luxury/scent3.jpg',
    link: '/customer/categories?vertical=perfumes&luxury=true',
  },
  {
    id: 'luxe-scent-4',
    title: 'BOTANICAL ELIXIR',
    subtitle: 'Rare Jasmine & White Musk',
    price: '₹29,000',
    numericPrice: 29000,
    description:
      'Pure cold-extracted Indian jasmine sambac wrapped in velvet white musk and Madagascar vanilla bean.',
    image: '/images/luxury/scent4.jpg',
    link: '/customer/categories?vertical=perfumes&luxury=true',
  },
];




/* ─────────────────────────────────────────────────────────────
   4. REVIEW NORMALIZER FOR "WHAT OUR CUSTOMERS SAY" (API-DRIVEN)
───────────────────────────────────────────────────────────── */
const extractReviewItems = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data?.items)) return res.data.items;
  if (Array.isArray(res.data?.reviews)) return res.data.reviews;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.items)) return res.items;
  if (Array.isArray(res.reviews)) return res.reviews;
  return [];
};

const normalizeApiReview = (rv) => {
  if (!rv || typeof rv !== 'object') return null;
  const quote = String(rv.comment || rv.text || rv.review || '').trim();
  if (!quote) return null;

  const id = String(rv._id || rv.id || '').trim();
  const author = String(
    rv.user?.name ||
    rv.userId?.name ||
    rv.customer?.name ||
    rv.name ||
    rv.userName ||
    rv.customerName ||
    'Verified Buyer'
  ).trim();
  const rating = Math.min(5, Math.max(1, Math.round(Number(rv.rating) || 5)));
  const createdAt = rv.createdAt ? new Date(rv.createdAt).getTime() : 0;

  return {
    id: id || `${author}-${quote.slice(0, 24)}`,
    quote,
    author,
    rating,
    createdAt: Number.isFinite(createdAt) ? createdAt : 0,
  };
};

const renderTestimonialCard = (t, key) => (
  <div
    key={key}
    className="w-[280px] sm:w-[320px] shrink-0 bg-[#F8F5EE] border border-[#E9E3D8] rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3.5 shadow-xs hover:shadow-lg hover:border-[#D4AF37]/50 transition-all duration-300"
  >
    <div className="space-y-2">
      <span className="text-2xl font-serif text-[#D4AF37] leading-none block">
        “
      </span>
      <p className="text-xs sm:text-[12.5px] text-[#4A453E] leading-relaxed italic line-clamp-4 font-sans">
        {t.quote}
      </p>
    </div>

    <div className="pt-2.5 border-t border-[#E3DCCE]/70 flex items-center justify-between">
      <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-[#131A2E] truncate pr-2">
        {t.author}
      </span>
      <div className="flex text-[#D4AF37] shrink-0">
        {[...Array(t.rating)].map((_, i) => (
          <Star key={i} className="w-3 h-3 fill-[#D4AF37]" />
        ))}
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────────────────────────
   Shared Arch Card used by Featured Collections & New Luxury Launch
───────────────────────────────────────────────────────────── */
const LuxuryArchCard = ({
  linkTo,
  linkState,
  image,
  onImageError,
  title,
  price,
  topTagline,
  hoverLabel,
  hoverDesc,
  hoverActionText = 'EXPLORE',
  isWishlisted,
  onWishlistToggle,
  onShare,
  isAdded,
  justAdded = false,
  isAddingToCart,
  actionError = null,
  onAddToCart,
  onBuyNow,
}) => {
  const [heartPop, setHeartPop] = useState(false);
  const prevWishlistedRef = useRef(isWishlisted);

  useEffect(() => {
    if (isWishlisted && !prevWishlistedRef.current) {
      setHeartPop(true);
      const t = setTimeout(() => setHeartPop(false), 300);
      prevWishlistedRef.current = isWishlisted;
      return () => clearTimeout(t);
    }
    prevWishlistedRef.current = isWishlisted;
    return undefined;
  }, [isWishlisted]);

  return (
  <div className="group flex flex-col cursor-pointer overflow-hidden rounded-t-[70px] sm:rounded-t-[120px] rounded-b-md shadow-sm hover:shadow-xl transition-all duration-300 shrink-0 w-[calc(48vw-0.75rem)] min-w-[155px] max-w-[220px] sm:w-auto sm:max-w-none snap-start">
    {/* Arched Photo Window */}
    <div className="relative w-full aspect-[3/4] overflow-hidden bg-[#ECE6DC]">
      <Link to={linkTo} state={linkState} className="block w-full h-full">
        <img
          src={image}
          alt={title}
          className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-700 ease-out"
          onError={onImageError}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/25 opacity-80 group-hover:opacity-0 transition-opacity duration-300" />

        {topTagline && (
          <div className="absolute top-5 sm:top-7 left-0 right-0 px-7 sm:px-12 text-center pointer-events-none group-hover:opacity-0 transition-opacity duration-300">
            <span className="text-[8px] sm:text-[9px] font-mono tracking-wider sm:tracking-[0.2em] uppercase text-white/95 drop-shadow-sm font-semibold truncate block">
              {topTagline}
            </span>
          </div>
        )}

        {/* Hover Overlay: Transparent Soft Gradient with NO blur (Product remains clearly visible) */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#131A2E]/90 via-[#131A2E]/35 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-2.5 sm:p-5 text-left">
          {hoverLabel && (
            <span className="text-[8px] sm:text-[9px] font-mono tracking-[0.22em] uppercase text-[#D4AF37] font-bold block mb-0.5 truncate">
              {hoverLabel}
            </span>
          )}
          {hoverDesc && (
            <p className="text-[10px] sm:text-xs text-[#F5F7FB]/95 leading-tight sm:leading-relaxed font-sans line-clamp-2 sm:line-clamp-3">
              {hoverDesc}
            </p>
          )}
          <div className="pt-1.5 sm:pt-2.5 flex items-center justify-between text-[8.5px] sm:text-[9.5px] font-mono font-bold tracking-wider text-[#D4AF37] uppercase">
            <span>{price}</span>
            <span className="flex items-center gap-0.5 sm:gap-1">
              {hoverActionText} <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </div>
      </Link>

      {/* Top Right: Wishlist Heart & Share (positioned below the tagline and clear of the arch curve) */}
      <div className="absolute top-12 right-3 sm:top-[76px] sm:right-4 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onWishlistToggle}
          className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center shadow-xs transition-all cursor-pointer ${isWishlisted
            ? 'border-rose-500 bg-rose-500 text-white'
            : 'border-[#D4AF37]/60 hover:border-[#D4AF37] bg-white/90 text-[#131A2E] hover:bg-[#D4AF37]'
            }`}
          title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          <Heart className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${heartPop ? 'animate-heart-pop ' : ''}${isWishlisted ? 'fill-white' : ''}`} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onShare}
          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-[#D4AF37]/60 hover:border-[#D4AF37] bg-white/90 text-[#131A2E] hover:bg-[#D4AF37] flex items-center justify-center shadow-xs transition-all cursor-pointer"
          title="Share Product"
          aria-label="Share Product"
        >
          <Share2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
        </button>
      </div>
    </div>

    {/* Compact Dark Brown Bottom Panel: Single-row layout on normal cards, wraps on tiny screens if needed */}
    <div className="bg-[#131A2E] group-hover:bg-[#1B243E] text-white px-3 py-2.5 sm:px-4 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 transition-colors duration-300">
      <Link to={linkTo} state={linkState} className="min-w-[90px] sm:min-w-0 flex-1 block">
        <span className="text-[11px] sm:text-[12px] font-mono font-bold tracking-normal sm:tracking-[0.06em] uppercase block truncate hover:text-[#D4AF37] transition-colors leading-tight">
          {title}
        </span>
        <span className="text-[10.5px] sm:text-[11.5px] font-poppins text-[#D4AF37] font-bold block mt-0.5 truncate leading-tight">
          {price}
        </span>
      </Link>

      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
        <ProductCartButton
          variant="luxury-circle"
          inCart={isAdded}
          justAdded={justAdded}
          loading={isAddingToCart}
          onClick={onAddToCart}
          className="!min-w-[28px] !min-h-[28px] sm:!min-w-[34px] sm:!min-h-[34px]"
          surfaceClassName="!w-6 !h-6 sm:!w-7 sm:!h-7"
        />
        <SquashButton
          compactVisual
          onClick={onBuyNow}
          className="!min-w-0 !min-h-[28px] sm:!min-h-[32px] rounded"
          surfaceClassName="min-h-[24px] sm:min-h-[28px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded bg-[#D4AF37] hover:bg-white text-[#131A2E] transition-colors text-[8px] sm:text-[9px] font-mono font-bold tracking-wider uppercase cursor-pointer flex items-center justify-center shadow-xs whitespace-nowrap"
          title="Buy Now"
        >
          BUY
        </SquashButton>
      </div>
    </div>
    {actionError && (
      <p role="alert" className="bg-[#131A2E] text-rose-300 text-[10.5px] font-medium px-3 pb-2 leading-tight">
        {actionError}
      </p>
    )}
  </div>
  );
};

export const LuxuryStore = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { requireAuth, isCustomerLoggedIn } = useRequireAuth();
  const { handleCardCartClick, isProductInCart, isAddingProduct, wasJustAdded, getCartError } = useCartActions();
  const [wishlistErrors, setWishlistErrors] = useState({});
  const wishlistErrTimersRef = useRef({});

  useEffect(() => {
    return () => {
      Object.values(wishlistErrTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  const setInlineWishlistError = (pid, msg) => {
    if (!pid) return;
    if (wishlistErrTimersRef.current[pid]) clearTimeout(wishlistErrTimersRef.current[pid]);
    setWishlistErrors((prev) => ({ ...prev, [pid]: msg }));
    wishlistErrTimersRef.current[pid] = setTimeout(() => {
      setWishlistErrors((prev) => {
        const next = { ...prev };
        delete next[pid];
        return next;
      });
      delete wishlistErrTimersRef.current[pid];
    }, 3500);
  };

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSent, setNewsletterSent] = useState(false);

  const categoriesRowRef = useRef(null);
  const featuredRowRef = useRef(null);
  const newLaunchRowRef = useRef(null);

  // Redux Luxury Store State connected to /api/luxury/*
  const reduxLuxuryCategories = useAppSelector((state) => state.customer.luxuryCategories) || [];
  const reduxCustomerCategories = useAppSelector((state) => state.customer.categories) || [];
  const luxuryCategoriesLoading = useAppSelector((state) => state.customer.luxuryLoading);
  const reduxProducts = useAppSelector((state) => state.customer.products) || [];
  const reduxLuxuryProducts = useAppSelector((state) => state.customer.luxuryProducts) || [];
  const reduxLuxuryFeaturedProducts = useAppSelector((state) => state.customer.luxuryFeaturedProducts) || [];
  const luxuryFeaturedLoading = useAppSelector((state) => state.customer.luxuryFeaturedLoading);
  const reduxProductReviewsMap = useAppSelector((state) => state.customer.productReviews) || {};
  const reduxLuxuryBanners = useAppSelector((state) => state.customer.luxuryBanners) || [];
  const reduxBanners = useAppSelector((state) => state.customer.banners) || [];
  const adminBanners = useAppSelector((state) => state.admin?.banners) || [];
  const wishlist = useAppSelector((state) => state.customer?.wishlist) || [];

  const isProductInWishlist = (itemOrId) =>
    isCustomerLoggedIn && isProductInWishlistList(wishlist, itemOrId);

  const [heroSlideIndex, setHeroSlideIndex] = useState(0);

  // Dedicated Luxury Best Sellers / Trending Picks / New Arrivals state strictly for Luxury Store
  const [luxuryBestSellingProducts, setLuxuryBestSellingProducts] = useState([]);
  const [luxuryFeaturedFallback, setLuxuryFeaturedFallback] = useState([]);
  const [luxuryBestSellingLoading, setLuxuryBestSellingLoading] = useState(true);

  // Live API customer reviews across storefront products (replaces dummy TESTIMONIALS)
  const [fetchedApiReviews, setFetchedApiReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [classicProductIds, setClassicProductIds] = useState([]);
  const [classicFetchDone, setClassicFetchDone] = useState(false);
  const fetchedReviewProductIdsRef = useRef(new Set());

  useEffect(() => {
    dispatch(fetchLuxuryCategories());
    dispatch(fetchCustomerCategories());
    dispatch(fetchLuxuryProducts({ limit: 50 }));
    dispatch(fetchLuxuryFeaturedProducts({ limit: 20 }));
    dispatch(fetchCustomerBanners({ type: 'luxury' }));
    dispatch(fetchAdminBanners());

    // Fetch luxury best sellers from dedicated endpoint with strict type="luxury" and soldCount > 0
    let isCurrent = true;
    setLuxuryBestSellingLoading(true);
    customerApi
      .getBestSellingProducts('luxury')
      .then(async (res) => {
        if (!isCurrent) return;
        const rawList = extractBestSellingList(res, 'luxury');
        const soldOnly = rawList
          .filter((item) => isProductForStore(item, 'luxury') && getProductSoldCount(item) > 0)
          .map((item) => mapBestSellingProduct(item, 'luxury', { isBestSeller: true }))
          .filter((p) => p && p.id);
        setLuxuryBestSellingProducts(soldOnly);

        if (soldOnly.length < MIN_BEST_SELLER_COUNT) {
          try {
            const featRes = await customerApi.getFeaturedProducts();
            if (!isCurrent) return;
            const featList = extractBestSellingList(featRes, 'luxury');
            const luxFeatured = featList
              .filter((item) => isProductForStore(item, 'luxury'))
              .map((item) => mapBestSellingProduct(item, 'luxury', { isBestSeller: false }))
              .filter((p) => p && p.id);
            setLuxuryFeaturedFallback(luxFeatured);
          } catch (_) {
            if (isCurrent) setLuxuryFeaturedFallback([]);
          }
        } else {
          setLuxuryFeaturedFallback([]);
        }
      })
      .catch(async (err) => {
        console.warn('[LuxuryStore] Could not load luxury best sellers endpoint:', err);
        if (!isCurrent) return;
        setLuxuryBestSellingProducts([]);
        try {
          const featRes = await customerApi.getFeaturedProducts();
          if (!isCurrent) return;
          const featList = extractBestSellingList(featRes, 'luxury');
          const luxFeatured = featList
            .filter((item) => isProductForStore(item, 'luxury'))
            .map((item) => mapBestSellingProduct(item, 'luxury', { isBestSeller: false }))
            .filter((p) => p && p.id);
          setLuxuryFeaturedFallback(luxFeatured);
        } catch (_) {
          if (isCurrent) setLuxuryFeaturedFallback([]);
        }
      })
      .finally(() => {
        if (isCurrent) setLuxuryBestSellingLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [dispatch]);

  // Ensure Classic catalog product IDs are available even when landing directly on /luxury-store
  useEffect(() => {
    if (reduxProducts.length > 0) {
      setClassicFetchDone(true);
      return undefined;
    }
    let alive = true;
    customerApi
      .getProducts({ limit: 50 }, { skipToast: true, skipAuthRedirect: true })
      .then((res) => {
        if (!alive) return;
        const items = res?.data?.items || res?.data?.products || (Array.isArray(res?.data) ? res.data : []) || [];
        const ids = items
          .map((p) => String(p?._id || p?.id || '').trim())
          .filter((pid) => /^[0-9a-fA-F]{24}$/.test(pid));
        setClassicProductIds(ids);
      })
      .catch(() => { })
      .finally(() => {
        if (alive) setClassicFetchDone(true);
      });
    return () => {
      alive = false;
    };
  }, [reduxProducts.length]);

  // Fetch real reviews via GET /api/products/:productId/reviews across website products
  useEffect(() => {
    const candidateIds = [
      ...reduxLuxuryProducts,
      ...reduxLuxuryFeaturedProducts,
      ...luxuryBestSellingProducts,
      ...reduxProducts,
    ]
      .map((p) => String(p?._id || p?.id || '').trim())
      .concat(classicProductIds)
      .filter((pid) => /^[0-9a-fA-F]{24}$/.test(pid));

    const uniqueIds = [...new Set(candidateIds)].slice(0, 25);
    const pendingIds = uniqueIds.filter((pid) => !fetchedReviewProductIdsRef.current.has(pid));

    if (pendingIds.length === 0) {
      if (uniqueIds.length > 0 || (classicFetchDone && !luxuryCategoriesLoading)) {
        setReviewsLoading(false);
      }
      return undefined;
    }

    let alive = true;
    setReviewsLoading(true);

    Promise.all(
      pendingIds.map((pid) => {
        fetchedReviewProductIdsRef.current.add(pid);
        return customerApi
          .getProductReviews(
            pid,
            { page: 1, limit: 10 },
            { skipToast: true, skipAuthRedirect: true }
          )
          .then((res) => extractReviewItems(res))
          .catch(() => []);
      })
    )
      .then((batches) => {
        if (!alive) return;
        const normalized = batches.flat().map(normalizeApiReview).filter(Boolean);
        if (normalized.length > 0) {
          setFetchedApiReviews((prev) => {
            const byId = new Map();
            [...prev, ...normalized].forEach((item) => {
              if (item && item.id && !byId.has(item.id)) {
                byId.set(item.id, item);
              }
            });
            return Array.from(byId.values());
          });
        }
      })
      .finally(() => {
        if (alive) setReviewsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [
    reduxLuxuryProducts,
    reduxLuxuryFeaturedProducts,
    luxuryBestSellingProducts,
    reduxProducts,
    classicProductIds,
    classicFetchDone,
    luxuryCategoriesLoading,
  ]);

  const customerTestimonials = useMemo(() => {
    const map = new Map();
    const reduxReviewsList = Object.values(reduxProductReviewsMap || {})
      .flat()
      .map(normalizeApiReview)
      .filter(Boolean);

    [...fetchedApiReviews, ...reduxReviewsList].forEach((item) => {
      if (item && item.id && !map.has(item.id)) {
        map.set(item.id, item);
      }
    });

    return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [fetchedApiReviews, reduxProductReviewsMap]);

  // Filter only active luxury banners
  const liveLuxuryBanners = useMemo(() => {
    let source = [];
    if (Array.isArray(reduxLuxuryBanners) && reduxLuxuryBanners.length > 0) {
      source = reduxLuxuryBanners;
    } else if (Array.isArray(reduxBanners) && reduxBanners.length > 0) {
      source = reduxBanners.filter((b) => (b.type || '').toLowerCase() === 'luxury');
    } else if (Array.isArray(adminBanners) && adminBanners.length > 0) {
      source = adminBanners.filter((b) => (b.type || '').toLowerCase() === 'luxury');
    }

    return source
      .filter((b) => b && b.isActive !== false && (b.type || '').toLowerCase() === 'luxury')
      .map((b, idx) => ({
        id: b._id || b.id || `lux-banner-${idx}`,
        title: (b.title || b.campaignTitle || b.name || '').trim(),
        src: extractImageUrl(b.image) || b.imageUrl || b.src,
        link: b.link && b.link !== 'none' && b.link !== '' ? b.link : '/customer/categories?luxury=true',
      }))
      .filter((b) => Boolean(b.src));
  }, [reduxLuxuryBanners, reduxBanners, adminBanners]);

  // Auto-slide for luxury banners if multiple exist
  useEffect(() => {
    if (liveLuxuryBanners.length <= 1) return;
    const timer = setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % liveLuxuryBanners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [liveLuxuryBanners.length]);

  // Current active luxury hero image & dynamic dominant accent color
  const activeHeroBanner = liveLuxuryBanners[heroSlideIndex] || liveLuxuryBanners[0];
  const activeHeroImg = activeHeroBanner?.src || '/images/luxury/hero_arch.jpg';
  const { gradient: archGradient, isDarkColor: isArchDark } = useDominantColor(activeHeroImg);

  // Preload dominant color for the next slide
  useEffect(() => {
    if (liveLuxuryBanners.length > 1) {
      const nextIndex = (heroSlideIndex + 1) % liveLuxuryBanners.length;
      const nextImg = liveLuxuryBanners[nextIndex]?.src;
      if (nextImg) {
        preloadDominantColor(nextImg);
      }
    }
  }, [heroSlideIndex, liveLuxuryBanners]);

  // Normalized Featured Collections (STRICTLY REAL API PRODUCTS from Luxury Catalog)
  const displayFeaturedCollections = useMemo(() => {
    // 1. Gather all products returned from the real luxury endpoints
    const featuredItems = Array.isArray(reduxLuxuryFeaturedProducts) ? reduxLuxuryFeaturedProducts : [];
    const allLuxuryItems = Array.isArray(reduxLuxuryProducts) ? reduxLuxuryProducts : [];

    // Filter only genuine products loaded from backend API
    const isRealApiProduct = (p) => {
      if (!p || typeof p !== 'object') return false;
      const pid = String(p._id || p.id || '');
      // Exclude hardcoded dummy ids like "col-lipstick", "luxe-bs-1"
      if (!pid || pid.startsWith('col-') || pid.startsWith('luxe-')) return false;
      return true;
    };

    // Filter to ensure product is active & not expired
    const isUsable = (p) => {
      if (!isRealApiProduct(p)) return false;
      if (p.isActive === false) return false;
      if (p.featuredTill) {
        return new Date(p.featuredTill).getTime() > Date.now();
      }
      return true;
    };

    // 2. First look for featured products from API
    let candidates = featuredItems.filter(isUsable);

    // 3. Check if general luxury catalog has items with isFeatured
    if (candidates.length === 0) {
      candidates = allLuxuryItems.filter((p) => isUsable(p) && Boolean(p.isFeatured));
    }

    // STRICT: Only genuine products explicitly marked as featured are shown.
    // If no product is featured by admin, do NOT fallback to non-featured luxury products.

    // Map genuine API products to card display format
    return candidates.map((p) => {
      // Find starting price from cheapest variant
      const variants = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants : [];
      let minPrice = Infinity;
      let matchingVariant = null;

      if (variants.length > 0) {
        variants.forEach((v) => {
          if (v && v.isActive !== false) {
            const vPrice = Number(v.sellingPrice ?? v.price ?? v.mrp) || 0;
            if (vPrice > 0 && vPrice < minPrice) {
              minPrice = vPrice;
              matchingVariant = v;
            }
          }
        });
      }

      if (minPrice === Infinity) {
        const defVar = p.defaultVariant || {};
        minPrice = Number(defVar.sellingPrice ?? defVar.price ?? p.price ?? 0) || 0;
        matchingVariant = defVar;
      }

      const img =
        p.thumbnail ||
        p.images?.[0]?.url ||
        p.images?.[0]?.secure_url ||
        (typeof p.images?.[0] === 'string' ? p.images[0] : null) ||
        matchingVariant?.images?.[0]?.url ||
        matchingVariant?.images?.[0]?.secure_url ||
        (typeof matchingVariant?.images?.[0] === 'string' ? matchingVariant.images[0] : null) ||
        '';

      const catName = p.category?.name || p.categoryName || (typeof p.category === 'string' && !/^[0-9a-fA-F]{24}$/.test(p.category) ? p.category : 'Luxury Vault');
      const desc = p.shortDescription || p.description || 'Certified genuine luxury product.';

      return {
        id: p._id || p.id,
        _id: p._id || p.id,
        title: (p.name || p.title || 'Luxury Product').toUpperCase(),
        name: p.name || p.title || 'Luxury Product',
        category: catName,
        price: `₹${minPrice.toLocaleString('en-IN')}`,
        numericPrice: minPrice,
        defaultVariant: matchingVariant,
        variants: p.variants,
        variantCount: p.variantCount,
        isLuxury: true,
        description: desc,
        image: img,
        link: `/customer/product/${p._id || p.id}?luxury=true`,
      };
    });
  }, [reduxLuxuryFeaturedProducts, reduxLuxuryProducts]);

  const bestSellerSection = useMemo(() => {
    const categoryNameById = new Map();
    [...(reduxCustomerCategories || []), ...(reduxLuxuryCategories || [])].forEach((cat) => {
      if (!cat) return;
      const cid = String(cat._id || cat.id || '').trim();
      const cname = String(cat.name || '').trim();
      if (cid && cname && !categoryNameById.has(cid)) {
        categoryNameById.set(cid, cname);
      }
    });

    const formatBestSellerTitle = (rawTitle) => {
      const trimmed = String(rawTitle || '').trim();
      if (!trimmed) return 'Luxury Product';
      const fixed = trimmed
        .replace(/\bdiamon\s+necklace\b/gi, 'Diamond Necklace')
        .replace(/\bsling\s+name\b/gi, 'Sling Bag');
      return capitalizeFirst(fixed);
    };

    const resolveCategoryLabel = (p) => {
      const catId = String(p?.categoryId?._id || p?.categoryId?.id || p?.categoryId || p?.category?._id || '').trim();
      return (
        (typeof p?.category === 'object' ? p.category?.name : '') ||
        p?.categoryName ||
        (catId ? categoryNameById.get(catId) : '') ||
        (typeof p?.category === 'string' && !/^[0-9a-fA-F]{24}$/.test(p.category.trim()) ? p.category.trim() : '') ||
        p?.brand ||
        ''
      );
    };

    const toCardItem = (p, isBestSellerMode = false) => {
      const defVar = p.defaultVariant || p.variants?.[0] || {};
      const numPrice = Number(p.price ?? defVar.sellingPrice ?? defVar.price ?? 0) || 0;
      const rawMrp = Number(p.originalPrice ?? p.mrp ?? defVar.mrp ?? 0) || 0;
      const validMrp = rawMrp > numPrice ? rawMrp : null;
      const img =
        p.image ||
        p.thumbnail ||
        p.images?.[0]?.url ||
        p.images?.[0]?.secure_url ||
        (typeof p.images?.[0] === 'string' ? p.images[0] : null) ||
        defVar.images?.[0]?.url ||
        '';
      const avgRating = Number(p.avgRating ?? p.rating ?? 0) || 0;
      const ratingCount = Number(p.ratingCount ?? p.totalReviews ?? p.reviewCount ?? p.reviews ?? 0) || 0;

      return {
        ...p,
        id: p._id || p.id,
        _id: p._id || p.id,
        productId: p._id || p.id,
        name: formatBestSellerTitle(p.name || p.title),
        brand: p.brand || p.vendorName || 'Luxury Partner',
        categoryName: resolveCategoryLabel(p),
        price: numPrice,
        originalPrice: validMrp,
        mrp: validMrp,
        displayPrice: `₹${numPrice.toLocaleString('en-IN')}`,
        defaultVariant: defVar,
        variants: p.variants,
        variantId: p.variantId || defVar._id || defVar.id || p.variants?.[0]?._id,
        variantCount: p.variantCount,
        isLuxury: true,
        avgRating,
        rating: avgRating,
        ratingCount,
        reviews: ratingCount,
        badgeType: isBestSellerMode ? (p.badgeType || 'BEST SELLER') : null,
        isBestseller: Boolean(isBestSellerMode),
        image: img,
        isNew: Boolean(p.isFeatured),
        description: p.shortDescription || p.description || '',
        isLiveFromApi: true,
        link: `/customer/product/${p._id || p.id}?luxury=true`,
      };
    };

    // 1. 5 or more sold best sellers -> "Best Sellers"
    if (luxuryBestSellingProducts.length >= MIN_BEST_SELLER_COUNT) {
      return {
        heading: 'Best Sellers',
        viewAllTo: '/customer/categories?luxury=true&bestseller=true',
        items: luxuryBestSellingProducts.map((p) => toCardItem(p, true)),
      };
    }

    // 2. Fewer than 5 -> "Trending Picks" from GET /api/products/featured (isLuxury === true)
    if (luxuryFeaturedFallback.length > 0) {
      return {
        heading: 'Trending Picks',
        viewAllTo: '/customer/categories?luxury=true',
        items: luxuryFeaturedFallback.map((p) => toCardItem(p, false)),
      };
    }

    // 3. No featured products -> "New Arrivals" from newest live luxury products (no dummy data)
    const liveLuxuryOnly = sortNewestLiveProducts(
      (reduxLuxuryProducts || []).filter((p) => isProductForStore(p, 'luxury'))
    );
    if (liveLuxuryOnly.length > 0) {
      return {
        heading: 'New Arrivals',
        viewAllTo: '/customer/categories?luxury=true',
        items: liveLuxuryOnly.map((p) => toCardItem(p, false)),
      };
    }

    return {
      heading: '',
      viewAllTo: '/customer/categories?luxury=true',
      items: [],
    };
  }, [
    luxuryBestSellingProducts,
    luxuryFeaturedFallback,
    reduxLuxuryProducts,
    reduxCustomerCategories,
    reduxLuxuryCategories,
  ]);

  const displayBestSellers = bestSellerSection.items;

  // Filter categories for Luxury Store:
  // Show categories that have at least one active approved luxury piece
  const displayCategories = useMemo(() => {
    // 1. Gather all luxury product category IDs/names strictly from approved luxury products
    const luxuryProductCatIds = new Set();
    const luxuryProductCatNames = new Set();
    (reduxLuxuryProducts || []).forEach((p) => {
      const isApproved = p.status ? String(p.status).toLowerCase() === 'approved' : true;
      if (!isApproved) return;
      const cId = p.categoryId?._id || p.categoryId?.id || p.categoryId || p.category?._id || p.category?.id || p.category;
      if (cId) luxuryProductCatIds.add(String(cId));
      const cName = p.categoryId?.name || p.category?.name || p.categoryName;
      if (cName) luxuryProductCatNames.add(String(cName).toLowerCase().trim());
    });

    // 2. Candidate categories pool: Use /api/luxury/categories or categories list for metadata (name, image, slug)
    const candidateList = [
      ...(Array.isArray(reduxLuxuryCategories) ? reduxLuxuryCategories : []),
      ...(Array.isArray(reduxCustomerCategories) ? reduxCustomerCategories : []),
    ];

    const seen = new Set();
    const result = [];

    for (const c of candidateList) {
      if (!c) continue;
      const id = String(c._id || c.id || '').trim();
      const name = String(c.name || '').trim();
      if (!name) continue;

      // Active check
      const isActive = c.isActive !== false;
      if (!isActive) continue;

      // BUG 4 FIX: Category visibility must be filtered by real luxury products.
      // Category is only shown if it currently has at least one approved luxury piece.
      const hasApprovedLuxuryProduct =
        luxuryProductCatIds.has(id) ||
        luxuryProductCatNames.has(name.toLowerCase());

      // If no luxury products are loaded yet, or category has no luxury pieces, do not display
      if (!hasApprovedLuxuryProduct) {
        continue;
      }

      const dedupeKey = id || name.toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const imageUrl = extractImageUrl(c.image);
      const subtitle = typeof c.description === 'string' && c.description.trim()
        ? c.description.trim()
        : '';
      const slugOrId = c.slug || id;

      result.push({
        id,
        name,
        subtitle,
        image: imageUrl,
        link: `/customer/categories?categoryId=${id || slugOrId}&luxury=true`,
      });
    }

    return result;
  }, [reduxLuxuryCategories, reduxCustomerCategories, reduxLuxuryProducts]);

  const toggleWishlist = (itemOrId) => {
    requireAuth(async () => {
      const item = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId : { id: itemOrId };
      const targetId = getWishlistProductId(item);
      if (!targetId) return;
      const isWishlisted = isProductInWishlist(targetId);

      const rawPrice = item.price ?? item.numericPrice ?? item.defaultVariant?.sellingPrice ?? 0;
      const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
      const enriched = {
        id: targetId,
        _id: targetId,
        productId: targetId,
        name: item.name ?? item.title ?? 'Luxury Item',
        title: item.title ?? item.name ?? 'Luxury Item',
        price,
        sellingPrice: price,
        image: item.image,
        thumbnail: item.image,
        brand: item.brand ?? item.subtitle ?? 'LUMIÈRE',
        isLuxury: true,
      };

      if (isWishlisted) {
        dispatch(setWishlistItemPresent({ product: enriched, present: false }));
        try {
          await dispatch(
            removeFromCustomerWishlist({ productId: targetId, product: enriched, skipToast: true })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: enriched, present: true }));
          setInlineWishlistError(targetId, typeof err === 'string' ? err : err?.message || 'Could not update wishlist');
        }
      } else {
        dispatch(setWishlistItemPresent({ product: enriched, present: true }));
        try {
          await dispatch(
            toggleCustomerWishlist({ productId: targetId, product: enriched, mode: 'add', skipToast: true })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: enriched, present: false }));
          setInlineWishlistError(targetId, typeof err === 'string' ? err : err?.message || 'Could not update wishlist');
        }
      }
    }, {
      message: 'Please log in to add products to your wishlist.',
    });
  };

  const handleBuyNow = (product) => {
    requireAuth(() => {
      const item = product;
      const rawPrice = item.price ?? item.numericPrice ?? item.defaultVariant?.sellingPrice ?? 0;
      const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;

      dispatch(
        addToCart({
          id: item.id || item._id,
          _id: item._id || item.id,
          productId: item.productId || item._id || item.id,
          variantId: item.variantId || item.defaultVariant?._id || item.defaultVariant?.id || item.variants?.[0]?._id,
          defaultVariant: item.defaultVariant,
          name: item.name ?? item.title,
          price,
          image: item.image,
          brand: item.brand ?? 'LUMIÈRE',
          vendorId: item.vendorId || item.vendor?._id,
          vendorName: item.vendor?.companyName || item.vendorName,
        })
      );
      navigate('/customer/cart');
    }, {
      message: 'Please log in to purchase this item.',
    });
  };

  const scrollContainer = (ref, dir) => {
    ref.current?.scrollBy({ left: dir * 300, behavior: 'smooth' });
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setNewsletterSent(true);
    }
  };

  return (
    <div className="w-full bg-[#F5F7FB] text-[#221F1B] selection:bg-[#131A2E] selection:text-white overflow-x-hidden font-sans">
      {/* Luxury Atmospheric Splash Screen */}
      <LuxurySplash />

      {/* ═════════════════════════════════════════════════════════════
          SECTION 1: HERO (Restored Fixed Arch Frame Layout with Live Luxury Banners)
      ═════════════════════════════════════════════════════════════ */}
      {(() => {
        const activeBanner = liveLuxuryBanners[heroSlideIndex] || liveLuxuryBanners[0];
        const headingData = formatHeroHeading(activeBanner?.title);
        const heroImg = activeBanner?.src || '/images/luxury/hero_arch.jpg';
        const heroLink = activeBanner?.link || '/customer/categories?vertical=jewellery&luxury=true';

        return (
          <section className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-10 sm:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

              {/* Left Column: Editorial Headline & Story */}
              <div className="lg:col-span-5 space-y-5 sm:space-y-6">
                <h1
                  key={`hero-heading-${heroSlideIndex}-${activeBanner?.title || 'default'}`}
                  className="font-serif text-4xl sm:text-5xl font-bold leading-[1.08] text-[#1D1B18] tracking-tight transition-opacity duration-400 animate-fade-in"
                >
                  <span>{headingData.firstLine}</span>
                  {headingData.secondLine && (
                    <>
                      <br />
                      <span className="font-serif italic font-normal text-[#131A2E]">
                        {headingData.secondLine}
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-base font-normal text-[#6B655D] leading-relaxed max-w-md">
                  Nourishing formulas and bespoke haute horology, thoughtfully crafted to elevate your daily luxury ritual.
                </p>

                <div className="pt-2 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={(e) => e.preventDefault()}
                    className="inline-flex items-center gap-2.5 px-6 sm:px-7 py-3 rounded-none bg-[#131A2E] hover:bg-[#1B243E] text-white text-sm font-medium font-mono tracking-[0.2em] uppercase transition-all duration-300 shadow-sm active:scale-95 group cursor-pointer"
                  >
                    <span>SHOP THE COLLECTION</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#D4AF37] group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

                {/* Banner Indicators if multiple luxury banners are uploaded */}
                {liveLuxuryBanners.length > 1 && (
                  <div className="flex items-center gap-2 pt-2">
                    {liveLuxuryBanners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setHeroSlideIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${heroSlideIndex === idx
                          ? 'w-7 bg-[#131A2E]'
                          : 'w-2 bg-[#735E47]/30 hover:bg-[#735E47]/60'
                          }`}
                        aria-label={`Show luxury banner ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Arch-Topped Image Frame & Dark Maroon Badge Pillar */}
              <div className="lg:col-span-7 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 justify-end">

                {/* Arched Luxury Frame (Fixed aspect ratio 4/5 with rounded-t-full) */}
                <div className="relative w-full sm:w-[420px] lg:w-[450px] aspect-[4/5] rounded-t-[180px] sm:rounded-t-[200px] rounded-b-[20px] overflow-hidden shadow-xl border border-black/[0.04] bg-[#FAF8F5] group">
                  <div className="block w-full h-full">
                    <img
                      key={heroImg}
                      src={heroImg}
                      alt={activeBanner?.title || 'Luxury showcase and handcrafted radiance'}
                      className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
                  </div>

                  {/* Subtle Carousel Arrows on Arch Frame */}
                  {liveLuxuryBanners.length > 1 && (
                    <div className="absolute bottom-3 right-3 flex items-center gap-2 z-10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setHeroSlideIndex((prev) => (prev - 1 + liveLuxuryBanners.length) % liveLuxuryBanners.length);
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer shadow-md"
                        aria-label="Previous Luxury Slide"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setHeroSlideIndex((prev) => (prev + 1) % liveLuxuryBanners.length);
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer shadow-md"
                        aria-label="Next Luxury Slide"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Dark Maroon/Brown Vertical Badge Column (Dynamic accent gradient matching big arch image) */}
                <div
                  className="hidden sm:flex flex-col items-center justify-center w-28 lg:w-32 h-[340px] lg:h-[400px] rounded-t-full rounded-b-2xl p-4 text-center shadow-lg relative overflow-hidden transition-all duration-700 ease-out"
                  style={{
                    background: archGradient || 'linear-gradient(to bottom, #131A2E, #140803)',
                  }}
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,162,93,0.18)_0%,transparent_70%)] pointer-events-none" />

                  {/* Gold Circular Stamp Seal */}
                  <div className={`w-20 h-20 rounded-full border ${isArchDark ? 'border-[#D4AF37]/50 hover:border-[#D4AF37]' : 'border-[#131A2E]/50 hover:border-[#131A2E]'} flex flex-col items-center justify-center p-2 text-center relative group transition-colors`}>
                    <Sparkles className={`w-4 h-4 ${isArchDark ? 'text-[#D4AF37]' : 'text-[#3E2312]'} mb-1`} />
                    <span className={`text-[7.5px] font-mono tracking-[0.16em] uppercase ${isArchDark ? 'text-[#EADEC9]' : 'text-[#2A1408]'} font-bold leading-tight`}>
                      FINE CRAFTSMANSHIP
                    </span>
                    <span className={`text-[6.5px] font-mono tracking-[0.12em] ${isArchDark ? 'text-[#D4AF37]' : 'text-[#5A381E]'} mt-0.5`}>
                      TIMELESS
                    </span>
                  </div>

                  <div className="mt-8 text-center">
                    <span className={`text-[9px] font-mono tracking-[0.25em] uppercase ${isArchDark ? 'text-[#D4AF37]' : 'text-[#3E2312]'} block font-semibold`}>
                      EST. 1928
                    </span>
                    <span className={`text-[8px] font-serif italic ${isArchDark ? 'text-white/70' : 'text-black/70'} block mt-1`}>
                      Haute Joaillerie
                    </span>
                  </div>
                </div>

              </div>

            </div>
          </section>
        );
      })()}

      {/* ═════════════════════════════════════════════════════════════
          SECTION 2: FEATURED COLLECTIONS (Strictly API-Driven Luxury Featured Products)
      ═════════════════════════════════════════════════════════════ */}
      {displayFeaturedCollections.length > 0 || luxuryFeaturedLoading ? (
        <section id="luxury-collections" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">

          {/* Section Header */}
          <div className="flex items-center justify-between mb-6 sm:mb-10">
            <div className="flex-1 text-center">
              <div className="flex items-center justify-center gap-3 sm:gap-4">
                <span className="h-px w-8 sm:w-16 bg-[#D4AF37]/40" />
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D1B18] tracking-tight">
                  Featured Collections
                </h2>
                <span className="h-px w-8 sm:w-16 bg-[#D4AF37]/40" />
              </div>
            </div>
            {displayFeaturedCollections.length > 4 && (
              <div className="hidden sm:flex items-center gap-2 ml-4 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollContainer(featuredRowRef, -1)}
                  className="min-w-[44px] min-h-[44px] rounded-full border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center text-gray-700 transition-all cursor-pointer shadow-sm"
                  aria-label="Previous featured"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainer(featuredRowRef, 1)}
                  className="min-w-[44px] min-h-[44px] rounded-full border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center text-gray-700 transition-all cursor-pointer shadow-sm"
                  aria-label="Next featured"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Loading Skeleton */}
          {luxuryFeaturedLoading && displayFeaturedCollections.length === 0 ? (
            <div className="flex items-stretch gap-3 sm:gap-6 overflow-x-auto pb-4 scroll-smooth no-scrollbar sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="shrink-0 w-[calc(48vw-0.75rem)] min-w-[155px] max-w-[220px] sm:w-auto sm:max-w-none animate-pulse flex flex-col rounded-t-[70px] sm:rounded-t-[120px] rounded-b-md overflow-hidden bg-stone-200 aspect-[3/5]" />
              ))}
            </div>
          ) : (
            /* Arched Column Cards: 2 Cards visible per view on Mobile, Grid on sm/lg Desktop */
            <div
              ref={featuredRowRef}
              className="flex items-stretch gap-3 sm:gap-6 overflow-x-auto pb-4 scroll-smooth no-scrollbar snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {displayFeaturedCollections.map((col) => {
                const isAdded = isProductInCart(col);
                const isColWishlisted = isProductInWishlist(col);
                return (
                  <LuxuryArchCard
                    key={col.id}
                    linkTo={col.link}
                    image={col.image}
                    onImageError={(e) => {
                      e.target.src = '/images/luxury/feat_new1.jpg';
                    }}
                    title={col.title}
                    price={col.price}
                    hoverLabel={col.category}
                    hoverDesc={col.description}
                    hoverActionText="EXPLORE"
                    isWishlisted={isColWishlisted}
                    onWishlistToggle={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleWishlist(col);
                    }}
                    onShare={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      shareProduct(col, { isLuxury: true });
                    }}
                    isAdded={isAdded}
                    justAdded={wasJustAdded(col)}
                    isAddingToCart={isAddingProduct(col)}
                    actionError={wishlistErrors[col.id] || getCartError(col)}
                    onAddToCart={() => handleCardCartClick(col)}
                    onBuyNow={(e) => {
                      e.stopPropagation();
                      handleBuyNow(col);
                    }}
                  />
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* ═════════════════════════════════════════════════════════════
          SECTION 3: BEST SELLERS / TRENDING PICKS / NEW ARRIVALS
      ═════════════════════════════════════════════════════════════ */}
      {!luxuryBestSellingLoading && bestSellerSection.items.length === 0 ? null : (
        <section className="w-full bg-luxury-section-bg">
          <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
            {/* Section Header aligned with grid edges */}
            <div className="flex items-center justify-between gap-4 mb-6 sm:mb-8">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-luxury-ink tracking-tight">
                {bestSellerSection.heading || 'Best Sellers'}
              </h2>

              <Link
                to={bestSellerSection.viewAllTo}
                className="text-xs font-mono font-bold tracking-[0.16em] uppercase text-luxury-ink hover:text-luxury-category flex items-center gap-1.5 transition-colors shrink-0"
              >
                <span>VIEW ALL</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Fixed-size Best Sellers Grid: 248px slimmer cards on sm+, mobile 100% up to 300px */}
            <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,248px)] gap-4 sm:gap-5 justify-start">
              {displayBestSellers.map((item) => (
                <BestSellerCard
                  key={item.id}
                  product={item}
                  isLiked={isProductInWishlist(item)}
                  isAdded={isProductInCart(item)}
                  justAdded={wasJustAdded(item)}
                  isAdding={isAddingProduct(item)}
                  actionError={wishlistErrors[item.id] || getCartError(item)}
                  onWishlistToggle={toggleWishlist}
                  onAddToCart={handleCardCartClick}
                  onBuyNow={handleBuyNow}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═════════════════════════════════════════════════════════════
          SECTION 4: MASTER PERFUMERY HERO CAROUSEL (/luxury-store)
      ═════════════════════════════════════════════════════════════ */}
      <LuxuryHeroSlider />

      {/* ═════════════════════════════════════════════════════════════
          SECTION 5: SCENTS & HOROLOGY ATELIER
          (Exact Same Arched Shape as Featured Collections + Hover Product Details)
      ═════════════════════════════════════════════════════════════ */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">

        {/* Section Header */}
        <div className="flex items-center justify-between mb-6 sm:mb-10">
          <div className="flex-1 text-center">
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              <span className="h-px w-8 sm:w-16 bg-[#D4AF37]/40" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D1B18] tracking-tight">
                New Luxury Launch
              </h2>
              <span className="h-px w-8 sm:w-16 bg-[#D4AF37]/40" />
            </div>
          </div>
          {SCENTS_HOROLOGY.length > 4 && (
            <div className="hidden sm:flex items-center gap-2 ml-4 shrink-0">
              <button
                type="button"
                onClick={() => scrollContainer(newLaunchRowRef, -1)}
                className="min-w-[44px] min-h-[44px] rounded-full border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center text-gray-700 transition-all cursor-pointer shadow-sm"
                aria-label="Previous launch"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollContainer(newLaunchRowRef, 1)}
                className="min-w-[44px] min-h-[44px] rounded-full border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center text-gray-700 transition-all cursor-pointer shadow-sm"
                aria-label="Next launch"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Arched Column Cards: 2 Cards visible per view on Mobile, Grid on sm/lg Desktop */}
        <div
          ref={newLaunchRowRef}
          className="flex items-stretch gap-3 sm:gap-6 overflow-x-auto pb-4 scroll-smooth no-scrollbar snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {SCENTS_HOROLOGY.map((item) => {
            const isItemWishlisted = isProductInWishlist(item);
            return (
              <LuxuryArchCard
                key={item.id}
                linkTo={`/customer/product/${item.id}?luxury=true`}
                linkState={{ product: item, isLuxury: true }}
                image={item.image}
                title={item.title}
                price={item.price}
                topTagline={item.subtitle}
                hoverLabel={item.subtitle}
                hoverDesc={item.description}
                hoverActionText="VIEW ATELIER"
                isWishlisted={isItemWishlisted}
                onWishlistToggle={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleWishlist(item);
                }}
                onShare={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  shareProduct(item, { isLuxury: true });
                }}
                isAdded={isProductInCart(item)}
                justAdded={wasJustAdded(item)}
                isAddingToCart={isAddingProduct(item)}
                actionError={wishlistErrors[item.id] || getCartError(item)}
                onAddToCart={() => handleCardCartClick({ ...item, isLuxury: true })}
                onBuyNow={(e) => {
                  e.stopPropagation();
                  handleBuyNow(item);
                }}
              />
            );
          })}
        </div>
      </section>


      {/* ═════════════════════════════════════════════════════════════
          SECTION 5b: OUR CATEGORIES (Square Cards with In-Card Bottom Labels)
          (Placed below Scents & Horology and above Gift Guide)
      ═════════════════════════════════════════════════════════════ */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">

        {/* Section Header with Navigation Arrows if scrollable */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 sm:mb-12">
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <h2 className="font-serif text-3xl font-semibold text-[#1D1B18] tracking-tight">
                Our Categories
              </h2>
              <span className="h-px w-8 sm:w-16 bg-[#D4AF37]/40 hidden sm:inline-block" />
            </div>
          </div>

          {displayCategories.length > 4 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollContainer(categoriesRowRef, -1)}
                className="min-w-[44px] min-h-[44px] rounded-full border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center text-gray-700 transition-all cursor-pointer shadow-sm"
                aria-label="Previous category"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollContainer(categoriesRowRef, 1)}
                className="min-w-[44px] min-h-[44px] rounded-full border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center text-gray-700 transition-all cursor-pointer shadow-sm"
                aria-label="Next category"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Category Cards Row */}
        {luxuryCategoriesLoading && displayCategories.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-8 h-8 border-2 border-[#131A2E] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-mono uppercase tracking-widest text-[#735E47]">Loading Categories...</p>
          </div>
        ) : displayCategories.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[#D4AF37]/30 rounded-2xl bg-white/40">
            <p className="text-sm font-serif text-[#1D1B18]">No categories yet</p>
          </div>
        ) : (
          <div
            ref={categoriesRowRef}
            className="flex items-stretch gap-4 sm:gap-6 overflow-x-auto pb-4 scroll-smooth no-scrollbar snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {displayCategories.map((cat) => (
              <Link
                key={cat.id}
                to={cat.link}
                className="group relative shrink-0 w-[calc(85vw-1rem)] sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)] aspect-square rounded-2xl overflow-hidden bg-[#ECE6DC] border border-black/[0.06] shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer flex flex-col justify-end snap-start"
              >
                {/* Product Background Image (Square) */}
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-700 ease-out"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#ECE6DC] to-[#DFD7CA]" />
                )}

                {/* Ambient bottom gradient so category name is perfectly legible */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#131A2E]/85 via-[#131A2E]/20 to-transparent opacity-90 group-hover:opacity-100 transition-opacity duration-300" />

                {/* In-Card Bottom Category Label */}
                <div className="relative z-10 p-3.5 sm:p-4 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <span className="text-xs sm:text-sm font-mono font-bold tracking-[0.22em] uppercase text-[#F5F7FB] drop-shadow-sm group-hover:text-[#D4AF37] transition-colors block truncate">
                      {cat.name}
                    </span>
                    {cat.subtitle ? (
                      <span className="text-[9.5px] font-mono tracking-wider text-[#D4AF37] uppercase opacity-90 block mt-0.5 truncate">
                        {cat.subtitle}
                      </span>
                    ) : null}
                  </div>

                  <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full bg-white/10 group-hover:bg-[#D4AF37] text-white group-hover:text-[#131A2E] flex items-center justify-center transition-all duration-300 backdrop-blur-xs border border-white/20 group-hover:border-[#D4AF37]">
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ═════════════════════════════════════════════════════════════
          SECTION 7: WHAT OUR CUSTOMERS SAY (Live API Reviews, No Dummy Data)
          (Placed BELOW Gift Guide as requested)
      ═════════════════════════════════════════════════════════════ */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 overflow-hidden">

        <div className="text-center space-y-1.5 mb-8 sm:mb-10">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D1B18] tracking-tight">
            What Our Customers Say
          </h2>
        </div>

        {reviewsLoading && customerTestimonials.length === 0 ? (
          <div className="flex flex-wrap justify-center gap-4 py-2">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="w-[280px] sm:w-[320px] h-[168px] shrink-0 bg-[#F8F5EE] border border-[#E9E3D8] rounded-2xl p-4 sm:p-5 animate-pulse"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : customerTestimonials.length === 0 ? (
          <div className="py-10 px-6 text-center rounded-2xl bg-[#F8F5EE] border border-[#E9E3D8] max-w-lg mx-auto">
            <p className="text-xs sm:text-sm text-[#6B655D] font-sans">
              No customer reviews yet. Verified buyers can share their experience on any product page.
            </p>
          </div>
        ) : customerTestimonials.length < 4 ? (
          <div className="flex flex-wrap justify-center items-stretch gap-4 py-2">
            {customerTestimonials.map((t) => renderTestimonialCard(t, t.id))}
          </div>
        ) : (
          /* 1 Row Infinite Continuous Auto-Scroll Carousel (Pauses on Hover or Touch) */
          <div className="relative w-full overflow-hidden mask-fade-edges">
            {/* Subtle gradient fades on left & right edges for luxury marquee look */}
            <div className="absolute top-0 bottom-0 left-0 w-8 sm:w-16 bg-gradient-to-r from-[#FAF9F7] to-transparent z-10 pointer-events-none" />
            <div className="absolute top-0 bottom-0 right-0 w-8 sm:w-16 bg-gradient-to-l from-[#FAF9F7] to-transparent z-10 pointer-events-none" />

            <div
              className="flex items-stretch gap-4 animate-ticker-marquee py-2 cursor-grab active:cursor-grabbing hover:[animation-play-state:paused]"
              style={{ width: 'max-content' }}
            >
              {[...customerTestimonials, ...customerTestimonials].map((t, idx) =>
                renderTestimonialCard(t, `${t.id}-${idx}`)
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default LuxuryStore;