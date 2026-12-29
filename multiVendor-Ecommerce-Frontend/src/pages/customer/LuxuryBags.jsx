// src/pages/customer/LuxuryBags.jsx
import React, { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Star,
  Heart,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Package,
  Share2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import {
  setWishlistItemPresent,
  toggleCustomerWishlist,
  removeFromCustomerWishlist,
} from '../../redux/customer/customerSlice';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useCartActions } from '../../hooks/useCartActions';
import ProductCartButton from '../../components/customer/ProductCartButton';
import SquashButton from '../../components/common/SquashButton';
import { shareProduct } from '../../utils/shareProduct';
import { getWishlistProductId, isProductInWishlistList } from '../../utils/wishlistUtils';

/* ─────────────────────────────────────────────────────────────
   8 CURATED LUXURY BAG PRODUCTS (User Pinterest Images)
───────────────────────────────────────────────────────────── */
const LUXURY_BAGS = [
  {
    id: 'luxe-bag-1',
    name: 'Atelier Monogram Leather Tote',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 154000,
    displayPrice: '₹1,54,000',
    rating: 5.0,
    reviews: 48,
    image: '/images/luxury/bag1.jpg',
    tag: 'ICONIC SILHOUETTE',
    desc: 'Crafted in full-grain French calfskin with hand-painted edges and bespoke brass hardware.',
  },
  {
    id: 'luxe-bag-2',
    name: 'Sculpted Saddle Crossbody',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 118000,
    displayPrice: '₹1,18,000',
    rating: 5.0,
    reviews: 36,
    image: '/images/luxury/bag2.jpg',
    tag: 'TIMELESS CLASSIC',
    desc: 'Ergonomic architectural contour featuring adjustable shoulder strap and magnetic lock clasp.',
  },
  {
    id: 'luxe-bag-3',
    name: 'Archival Flap Bag in Espresso',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 178000,
    displayPrice: '₹1,78,000',
    rating: 5.0,
    reviews: 54,
    image: '/images/luxury/bag3.jpg',
    tag: 'HERITAGE VAULT',
    desc: 'Deep espresso vegetable-tanned leather lined with signature suede and gold-tone turnlock.',
  },
  {
    id: 'luxe-bag-4',
    name: 'Minimalist Quilted Shoulder Bag',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 139000,
    displayPrice: '₹1,39,000',
    rating: 5.0,
    reviews: 29,
    image: '/images/luxury/bag4.jpg',
    tag: 'COUTURE FINISH',
    desc: 'Micro-quilted chevron pattern in ultra-soft lambskin with convertible sliding chain strap.',
  },
  {
    id: 'luxe-bag-5',
    name: 'Croc-Embossed Structured Satchel',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 205000,
    displayPrice: '₹2,05,000',
    rating: 5.0,
    reviews: 42,
    image: '/images/luxury/bag5.jpg',
    tag: 'LIMITED EDITION',
    desc: 'Glazed crocodile-embossed leather structured with dual top handles and detachable strap.',
  },
  {
    id: 'luxe-bag-6',
    name: 'Pleated Nappa Leather Cloud Clutch',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 107000,
    displayPrice: '₹1,07,000',
    rating: 5.0,
    reviews: 31,
    image: '/images/luxury/bag6.jpg',
    tag: 'CONTEMPORARY CHIC',
    desc: 'Supple folded Italian nappa leather with magnetic frame closure for effortless evening grace.',
  },
  {
    id: 'luxe-bag-7',
    name: 'Geometric Top-Handle Mini Bag',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 128000,
    displayPrice: '₹1,28,000',
    rating: 5.0,
    reviews: 27,
    image: '/images/luxury/bag7.jpg',
    tag: 'NEW ARRIVAL',
    desc: 'Sculptural trapezoid silhouette engineered from structured smooth box leather with gold stud feet.',
  },
  {
    id: 'luxe-bag-8',
    name: 'Heritage Lock Box Bag in Cognac',
    brand: 'LUMIÈRE MAROQUINERIE',
    price: 164000,
    displayPrice: '₹1,64,000',
    rating: 5.0,
    reviews: 39,
    image: '/images/luxury/bag8.jpg',
    tag: 'VAULT ALLOCATION',
    desc: 'Reinforced trunk box construction inspired by antique vanity luggage with numbered key padlock.',
  },
];

export const LuxuryBags = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { requireAuth, isCustomerLoggedIn } = useRequireAuth();
  const { handleCardCartClick, isProductInCart, isAddingProduct, wasJustAdded, getCartError } = useCartActions();
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get('q') || '').trim().toLowerCase();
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

  const wishlist = useAppSelector((state) => state.customer?.wishlist) || [];

  const isProductInWishlist = (itemOrId) =>
    isCustomerLoggedIn && isProductInWishlistList(wishlist, itemOrId);

  const filteredBags = LUXURY_BAGS.filter((item) => {
    if (!searchQuery) return true;
    return (
      item.name.toLowerCase().includes(searchQuery) ||
      item.brand.toLowerCase().includes(searchQuery) ||
      item.desc.toLowerCase().includes(searchQuery) ||
      item.tag.toLowerCase().includes(searchQuery)
    );
  });

  const toggleWishlist = (itemOrId) => {
    requireAuth(async () => {
      const item = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId : LUXURY_BAGS.find((b) => b.id === itemOrId) || { id: itemOrId };
      const targetId = getWishlistProductId(item);
      if (!targetId) return;
      const isWishlisted = isProductInWishlist(targetId);

      const rawPrice = item.price ?? 0;
      const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
      const enriched = {
        id: targetId,
        _id: targetId,
        productId: targetId,
        name: item.name ?? 'Luxury Bag',
        title: item.name ?? 'Luxury Bag',
        price,
        sellingPrice: price,
        image: item.image,
        thumbnail: item.image,
        brand: item.brand ?? 'LUMIÈRE MAROQUINERIE',
        isLuxury: true,
      };

      if (isWishlisted) {
        dispatch(setWishlistItemPresent({ product: enriched, present: false }));
        triggerHeartPop(targetId);
        try {
          await dispatch(
            removeFromCustomerWishlist({ productId: targetId, product: enriched, skipToast: true })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: enriched, present: true }));
          setWishlistErrorFor(targetId, typeof err === 'string' ? err : err?.message || 'Failed to update wishlist');
        }
      } else {
        dispatch(setWishlistItemPresent({ product: enriched, present: true }));
        triggerHeartPop(targetId);
        try {
          await dispatch(
            toggleCustomerWishlist({ productId: targetId, product: enriched, mode: 'add', skipToast: true })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: enriched, present: false }));
          setWishlistErrorFor(targetId, typeof err === 'string' ? err : err?.message || 'Failed to update wishlist');
        }
      }
    }, {
      message: 'Please log in to add products to your wishlist.',
    });
  };

  const handleBuyNow = (product) => {
    requireAuth(() => {
      const rawPrice = product.price ?? 0;
      const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
      dispatch(
        addToCart({
          id: product.id,
          name: product.name,
          price,
          image: product.image,
          brand: product.brand,
        })
      );
      navigate('/customer/cart');
    }, {
      message: 'Please log in to purchase this item.',
    });
  };

  return (
    <div className="w-full bg-[#FAF7F2] text-[#221F1B] selection:bg-[#FF5A00] selection:text-white overflow-x-hidden font-sans">

      {/* ═════════════════════════════════════════════════════════════
          TOP SECTION: VIDEO BANNER (Pinterest Video: https://pin.it/2KcMul2KN)
      ═════════════════════════════════════════════════════════════ */}
      <section className="relative w-full bg-[#FF5A00] text-white overflow-hidden shadow-2xl">

        {/* Video Background Container */}
        <div className="relative w-full h-[360px] sm:h-[460px] lg:h-[540px] overflow-hidden">
          <video
            src="/images/luxury/bags_video.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover object-center transform scale-102"
          />
          {/* Ambient overlays for typography contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E0D05] via-[#1E0D05]/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1E0D05]/80 via-transparent to-[#1E0D05]/40" />
        </div>

        {/* Video Overlay Content / Title */}
        <div className="absolute inset-0 z-10 flex flex-col justify-between max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">

          {/* Breadcrumb Back Link */}
          <div className="flex items-center gap-3">
            <Link
              to="/luxury-store"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#C5A25D] text-white hover:text-[#1E0D05] text-[10.5px] font-mono font-bold tracking-wider uppercase transition-all backdrop-blur-md border border-white/20"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Luxury Store</span>
            </Link>
          </div>

          {/* Editorial Headline */}
          <div className="space-y-2 sm:space-y-3 max-w-2xl">
            <h1 className="font-serif text-5xl font-bold text-[#FAF7F2] leading-tight tracking-tight">
              The Luxury <br />
              <span className="italic font-normal text-[#C5A25D]">Leathercraft Vault</span>
            </h1>

            <p className="text-base font-normal text-[#D1C9BE] leading-relaxed max-w-lg">
              Iconic silhouettes, ethically sourced calfskin, and hand-stitched archival bags crafted to endure for generations.
            </p>
          </div>

        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════
          TRUST BAR: 3 PILLARS OF LUXURY BAGS
      ═════════════════════════════════════════════════════════════ */}
      <div className="w-full bg-[#F2EDE4] border-b border-[#E3DCCE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#C5A25D] shrink-0" />
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1E0D05] block">
                  100% Certified Authentic
                </span>
                <span className="text-[10px] text-gray-500 font-sans">
                  Dual-layer expert atelier inspection
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-3">
              <Package className="w-4 h-4 text-[#C5A25D] shrink-0" />
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1E0D05] block">
                  Complimentary Insured Transit
                </span>
                <span className="text-[10px] text-gray-500 font-sans">
                  White-glove delivery in custom vault dustbag
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-3">
              <Lock className="w-4 h-4 text-[#C5A25D] shrink-0" />
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1E0D05] block">
                  15-Day Escrow Protection
                </span>
                <span className="text-[10px] text-gray-500 font-sans">
                  Funds protected until you inspect in hand
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════
          SECTION 2: 8 CURATED BAG PRODUCTS (User Pinterest Images)
      ═════════════════════════════════════════════════════════════ */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12 border-b border-black/[0.06] pb-4">
          <div className="space-y-1">
            <h2 className="font-serif text-3xl font-semibold text-[#1D1B18] tracking-tight">
              Artisanal Handbags & Totes
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-[#8C6B2D] uppercase tracking-wider">
              {filteredBags.length} {filteredBags.length === 1 ? 'Piece' : 'Pieces'} Found
            </span>
          </div>
        </div>

        {/* 8 Product Cards Grid */}
        {filteredBags.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-black/[0.06] p-8 shadow-xs">
            <p className="font-serif text-lg text-[#1D1B18]">No luxury bags match "{searchQuery}"</p>
            <p className="text-xs text-gray-500 mt-1">Try searching for tote, clutch, flap, or saddle.</p>
            <button
              onClick={() => navigate('/luxury-bags')}
              className="mt-4 px-4 py-2 rounded-full bg-[#FF5A00] hover:bg-[#C5A25D] text-white hover:text-[#1E0D05] text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {filteredBags.map((item) => {
              const targetId = getWishlistProductId(item);
              const isLiked = isProductInWishlist(item);
              const isAdded = isProductInCart({ ...item, isLuxury: true });
              const isJustAdded = wasJustAdded({ ...item, isLuxury: true });
              const inlineError = (targetId && wishlistErrors[String(targetId)]) || getCartError({ ...item, isLuxury: true });

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-black/[0.06] p-4 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
                >
                  {/* Product Image Stage */}
                  <div className="relative aspect-square rounded-xl bg-[#FAF8F5] overflow-hidden flex items-center justify-center p-2 mb-3.5">

                    {/* Tag Pill */}
                    <span className="absolute top-2.5 left-2.5 z-10 text-[8.5px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/75 text-[#FAF7F2] backdrop-blur-xs">
                      {item.tag}
                    </span>

                    {/* Share & Wishlist Actions (>=44x44px stacked hit targets, zero overlap) */}
                    <div className="absolute top-1.5 right-1.5 z-10 flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          shareProduct(item, { isLuxury: true });
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer"
                        aria-label="Share product"
                        title="Share product"
                      >
                        <span className="w-7 h-7 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm text-gray-400 hover:text-black">
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item)}
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={isLiked ? 'Remove from Wishlist' : 'Add to Wishlist'}
                        title={isLiked ? "Remove from Wishlist" : "Add to Wishlist"}
                      >
                        <span className="w-7 h-7 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm text-gray-400 hover:text-rose-500">
                          <Heart
                            className={`w-3.5 h-3.5 transition-transform ${isLiked ? 'fill-rose-500 text-rose-500' : 'text-gray-400'} ${heartPopId && String(targetId) === heartPopId ? 'animate-heart-pop' : ''}`}
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    </div>

                    <Link
                      to={`/customer/product/${item.id}?luxury=true`}
                      state={{ product: item, isLuxury: true }}
                      className="w-full h-full block rounded-lg overflow-hidden"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover rounded-lg group-hover:scale-108 transition-transform duration-500 ease-out"
                      />
                    </Link>
                  </div>

                  {/* Product Info */}
                  <div className="space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[9.5px] font-mono tracking-widest uppercase text-[#735E47] font-semibold block">
                        {item.brand}
                      </span>
                      <Link
                        to={`/customer/product/${item.id}?luxury=true`}
                        state={{ product: item, isLuxury: true }}
                        className="block mt-0.5"
                      >
                        <h3 className="font-serif text-sm font-semibold text-[#1A1A1A] line-clamp-1 group-hover:text-[#1E0D05] hover:underline transition-colors">
                          {item.name}
                        </h3>
                      </Link>
                      <p className="text-[11px] text-[#78716C] leading-snug line-clamp-2 mt-1 font-sans">
                        {item.desc}
                      </p>
                      <p className="font-poppins text-base font-bold text-gray-950 mt-2 tracking-tight">
                        {item.displayPrice}
                      </p>
                    </div>

                    {/* Rating Stars & Add to Cart + Buy Now */}
                    <div className="flex items-center justify-between pt-3 border-t border-black/[0.04] gap-2">
                      <div className="flex items-center gap-1">
                        <div className="flex text-[#C5A25D]">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-[#C5A25D]" />
                          ))}
                        </div>
                        <span className="text-[10px] text-[#78716C] font-mono">
                          ({item.reviews})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <ProductCartButton
                          variant="luxury-pill"
                          inCart={isAdded}
                          justAdded={isJustAdded}
                          loading={isAddingProduct(item)}
                          onClick={() => handleCardCartClick({ ...item, isLuxury: true })}
                          className="min-w-[44px] min-h-[44px]"
                        />

                        <SquashButton
                          compactVisual
                          onClick={() => handleBuyNow(item)}
                          className="min-w-[44px] min-h-[44px] rounded"
                          surfaceClassName="min-h-[32px] text-[9.5px] font-mono font-bold tracking-wider uppercase px-3 py-1.5 rounded bg-[#FF5A00] hover:bg-[#C5A25D] text-white hover:text-[#1E0D05] transition-colors shadow-xs cursor-pointer flex items-center justify-center"
                          title="Buy Now"
                        >
                          BUY
                        </SquashButton>
                      </div>
                    </div>
                    {inlineError && (
                      <p role="alert" className="text-[11px] font-medium text-rose-600 leading-tight pt-0.5">
                        {inlineError}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default LuxuryBags;

