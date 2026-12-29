// src/components/customer/ProductCard.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, CheckCircle2, Sparkles, TrendingDown, Flame, Zap, Heart, Play, Share2, Check } from 'lucide-react';
import Badge from '../ui/Badge';
import { formatCurrency } from '../../utils/formatters';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import {
  setWishlistItemPresent,
  toggleCustomerWishlist,
  removeFromCustomerWishlist,
} from '../../redux/customer/customerSlice';
import { addToCart } from '../../redux/cart/cartSlice';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useCartActions } from '../../hooks/useCartActions';
import ProductCartButton from './ProductCartButton';
import RemoveWishlistModal from './RemoveWishlistModal';
import { getProductImage, getAllProductCandidateImages } from '../../utils/productImage';
import { ProductVideo, getProductVideo } from '../common/ProductVideo';
import { shareProduct } from '../../utils/shareProduct';
import SquashButton from '../common/SquashButton';
import { capitalizeFirst, sanitizeProductDescription } from '../../utils/formatters';
import { getWishlistProductId, isProductInWishlistList } from '../../utils/wishlistUtils';

export const ProductCard = ({
  product,
  rank,
  showRank = true,
  showVipBadge = true,
  isAdded = false,
  onAddToCart,
  onBuyNow,
  compactActionButtons = false,
  className = '',
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, customerUser, user } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { handleCardCartClick, isProductInCart, isAddingProduct, wasJustAdded, getCartError } = useCartActions();
  const wishlist = useAppSelector((state) => state.customer.wishlist) || [];
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [wishlistError, setWishlistError] = useState(null);
  const wishlistErrTimerRef = React.useRef(null);
  const [heartPop, setHeartPop] = useState(false);

  const showInlineWishlistError = (msg) => {
    if (wishlistErrTimerRef.current) clearTimeout(wishlistErrTimerRef.current);
    setWishlistError(msg);
    wishlistErrTimerRef.current = setTimeout(() => {
      setWishlistError(null);
      wishlistErrTimerRef.current = null;
    }, 3500);
  };

  useEffect(() => {
    return () => {
      if (wishlistErrTimerRef.current) clearTimeout(wishlistErrTimerRef.current);
    };
  }, []);

  const isLuxuryContext = useMemo(() => {
    if (Boolean(product?.isLuxury || product?.type === 'luxury')) return true;
    if (typeof window !== 'undefined' && location) {
      const params = new URLSearchParams(location.search);
      if (params.get('luxury') === 'true' || location.pathname.includes('luxury')) return true;
    }
    return false;
  }, [product, location]);

  const isCustomerLoggedIn = Boolean(
    isAuthenticated && (customerUser || user || (typeof window !== 'undefined' && localStorage.getItem('customer_token')))
  );

  const [isHovered, setIsHovered] = useState(false);

  if (!product) return null;

  const canonicalId = getWishlistProductId(product);
  const id = canonicalId || '';
  const name = product.name ?? product.title ?? 'Curated Product';
  const rawCardBrand = product.brand ?? product.designer ?? product.category ?? '';
  const resolvedCategoryLabel =
    typeof product.category === 'object' ? (product.category?.name || '') : (product.category || '');
  const brand =
    !isLuxuryContext && /^(luxe atelier|exclusive atelier|luxury.*)/i.test(String(rawCardBrand).trim())
      ? resolvedCategoryLabel
      : (rawCardBrand || (isLuxuryContext ? 'Exclusive Atelier' : resolvedCategoryLabel));

  const videoUrl = useMemo(() => {
    return getProductVideo(product);
  }, [product]);

  const candidateImages = useMemo(() => {
    return getAllProductCandidateImages(product);
  }, [product]);

  const [candidateIdx, setCandidateIdx] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  // Reset image fallback index when product id or images change
  useEffect(() => {
    setCandidateIdx(0);
    setImageFailed(false);
  }, [id, candidateImages.length]);

  const primaryResolvedImage = useMemo(() => {
    return getProductImage(product);
  }, [product]);

  const currentImgSrc = candidateImages[candidateIdx] || primaryResolvedImage;
  const secondaryHoverImage = useMemo(() => {
    if (Boolean(videoUrl)) return null;
    return candidateImages.find((img) => img && img !== currentImgSrc) || null;
  }, [candidateImages, currentImgSrc, videoUrl]);
  const image = currentImgSrc;
  const rawPrice = product.price ?? product.numericPrice ?? product.defaultVariant?.sellingPrice ?? product.defaultVariant?.price ?? 0;
  const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
  const rawOriginalPrice = product.originalPrice ?? product.mrp ?? product.numericOriginalPrice ?? product.defaultVariant?.mrp ?? null;
  const originalPrice = rawOriginalPrice
    ? (typeof rawOriginalPrice === 'number' ? rawOriginalPrice : Number(String(rawOriginalPrice).replace(/[^0-9.-]+/g, '')) || null)
    : null;
  const hasDiscount = Boolean(originalPrice && originalPrice > price);
  const discountPercent = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  const badgeType = useMemo(() => {
    const raw = product.badgeType ?? product.tag ?? product.badge ?? null;
    if (!raw || String(raw).toUpperCase() === 'EXCLUSIVE') return null;
    return raw;
  }, [product]);
  const hasMultipleSizes = useMemo(() => {
    const rawSizes = Array.isArray(product.sizes) ? product.sizes : [];
    const validSizes = rawSizes.filter(
      (s) => typeof s === 'string' && s.trim().length > 0 && !['standard', 'default'].includes(s.trim().toLowerCase())
    );
    const variantCount = Number(product.variantCount || product.variants?.length || 0);
    return validSizes.length > 1 || variantCount > 1;
  }, [product]);

  const rawVendorId =
    product.vendorId ||
    product.vendor?._id ||
    product.vendor?.id ||
    (typeof product.vendor === 'string' && /^[0-9a-fA-F]{24}$/.test(product.vendor) ? product.vendor : null) ||
    (product.createdBy && /^[0-9a-fA-F]{24}$/.test(String(product.createdBy)) ? String(product.createdBy) : null);

  const rawVendorName =
    product.vendor?.companyName ||
    product.vendorName ||
    (typeof product.vendor === 'string' && !/^[0-9a-fA-F]{24}$/.test(product.vendor) ? product.vendor : null) ||
    product.brand ||
    '';

  const isAdmin = Boolean(
    product.isAdminProduct ||
    product.owner === 'admin' ||
    product.createdBy === 'admin' ||
    rawVendorId === 'admin' ||
    String(rawVendorName).toLowerCase().includes('admin')
  );

  const vendorName = isAdmin ? 'Everkart Official (Admin Direct)' : (rawVendorName || 'Exclusive Atelier');
  const vendorId = isAdmin ? 'admin' : (rawVendorId || null);

  const variantId =
    product.variantId ||
    product.defaultVariant?._id ||
    product.defaultVariant?.id ||
    product.variants?.[0]?._id ||
    product.variants?.[0]?.id ||
    null;

  const normalized = {
    id,
    _id: product._id || id,
    productId: product._id || id,
    variantId,
    defaultVariant: product.defaultVariant,
    variants: product.variants,
    name,
    brand: product.brand || vendorName,
    image,
    price,
    originalPrice,
    badgeType,
    rank,
    vendorId,
    sellerId: vendorId,
    vendor: product.vendor || (vendorName ? { companyName: vendorName } : null),
    vendorName,
    sellerName: vendorName,
    isAdminProduct: isAdmin,
    owner: isAdmin ? 'admin' : 'vendor',
    isLuxury: isLuxuryContext,
    variantCount: product.variantCount,
  };
  const isWishlisted = isCustomerLoggedIn && isProductInWishlistList(wishlist, canonicalId);
  const prevWishlistedRef = React.useRef(isWishlisted);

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

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!canonicalId) return;

    // Guard with LoginRequiredModal
    requireAuth(async () => {
      // If already wishlisted, ask confirmation before removing
      if (isWishlisted) {
        setShowRemoveModal(true);
        return;
      }

      setWishlistError(null);
      const wishlistPayload = { ...product, id: canonicalId, _id: canonicalId, productId: canonicalId };
      // Instant optimistic update; roll back and show inline error if API fails
      dispatch(setWishlistItemPresent({ product: wishlistPayload, present: true }));
      try {
        await dispatch(
          toggleCustomerWishlist({
            productId: canonicalId,
            product: wishlistPayload,
            mode: 'add',
            skipToast: true,
          })
        ).unwrap();
      } catch (err) {
        dispatch(setWishlistItemPresent({ product: wishlistPayload, present: false }));
        showInlineWishlistError(typeof err === 'string' ? err : err?.message || 'Could not update wishlist');
      }
    }, {
      message: 'Please log in to add products to your wishlist.',
    });
  };

  const handleConfirmRemove = async () => {
    setShowRemoveModal(false);
    if (!canonicalId) return;
    setWishlistError(null);
    const wishlistPayload = { ...product, id: canonicalId, _id: canonicalId, productId: canonicalId };
    dispatch(setWishlistItemPresent({ product: wishlistPayload, present: false }));
    if (isAuthenticated) {
      try {
        await dispatch(
          removeFromCustomerWishlist({
            productId: canonicalId,
            product: wishlistPayload,
            skipToast: true,
          })
        ).unwrap();
      } catch (err) {
        dispatch(setWishlistItemPresent({ product: wishlistPayload, present: true }));
        showInlineWishlistError(typeof err === 'string' ? err : err?.message || 'Could not update wishlist');
      }
    }
  };

  const productDetailPath = id ? `/customer/product/${id}${isLuxuryContext ? '?luxury=true' : ''}` : '/customer/products';

  const [isShared, setIsShared] = useState(false);
  const handleShareClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await shareProduct(product, {
      title: name,
      isLuxury: isLuxuryContext,
    });
    if (res?.success) {
      setIsShared(true);
      setTimeout(() => setIsShared(false), 2000);
    }
  };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group overflow-hidden flex flex-col min-w-0 transition-colors duration-200 bg-white border border-slate-200 hover:border-slate-300 shadow-sm rounded-2xl relative ${className || 'shrink-0 w-[46vw] sm:w-[250px]'}`}
    >
      {/* Product Image Frame (1/1 on mobile, 220px height on desktop, object-cover) */}
      <Link
        to={productDetailPath}
        state={{ product, owner: product.owner || (product.isAdminProduct ? 'admin' : 'vendor') }}
        draggable={false}
        className="block p-2 pb-0 sm:p-2.5 sm:pb-0"
      >
        <div
          className="relative aspect-square w-full overflow-hidden bg-slate-100 rounded-xl flex items-center justify-center border border-slate-200/60 group-hover:border-slate-300 transition-colors"
        >
          {/* Top Left Tag: #Rank and non-Exclusive badges */}
          <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5 pointer-events-none">
            {showRank && rank && (
              <span className="w-5 h-5 rounded-full bg-[#131A2E]/85 backdrop-blur-md text-white border border-white/20 text-[10px] font-sans font-bold flex items-center justify-center shadow-xs">
                #{rank}
              </span>
            )}
            {badgeType && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-[2px] rounded-full text-[9px] font-sans font-semibold tracking-wider uppercase backdrop-blur-md shadow-xs ${
                  badgeType === 'PRICE DROP'
                    ? 'bg-rose-950/85 text-rose-100 border border-rose-400/35'
                    : badgeType === 'BEST SELLER'
                      ? 'bg-[#FFF9ED]/95 text-[#7A5316] border border-[#DFC287]/75'
                      : 'bg-white/95 text-[#131A2E] border border-slate-200'
                }`}
              >
                {badgeType === 'PRICE DROP' && <TrendingDown className="w-2.5 h-2.5 text-rose-300" />}
                {badgeType === 'BEST SELLER' && <Flame className="w-2.5 h-2.5 text-[#C47B19] fill-[#C47B19]/20" />}
                {badgeType}
              </span>
            )}
          </div>

          {/* Video Indicator Badge */}
          {Boolean(videoUrl) && (
            <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-black/65 text-white border border-white/20 backdrop-blur-xs shadow-xs">
                <Play className="w-2.5 h-2.5 fill-white text-white" />
                Video
              </span>
            </div>
          )}

          {/* Top Right: Wishlist & Share (28px/13px mobile, 30px/14px desktop, gap 6px, 8px from top-right) */}
          <div className="absolute top-2 right-2 z-20 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={handleWishlistClick}
              className="w-7 h-7 sm:w-[30px] sm:h-[30px] rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer bg-white/90 hover:bg-white text-slate-600 hover:text-rose-600 border border-slate-200/80 shadow-xs"
              title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
            >
              <Heart
                className={`w-[13px] h-[13px] sm:w-[14px] sm:h-[14px] transition-transform active:scale-125 ${heartPop ? 'animate-heart-pop' : ''} ${
                  isWishlisted ? 'fill-rose-600 text-rose-600' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={handleShareClick}
              className={`hidden sm:flex w-7 h-7 sm:w-[30px] sm:h-[30px] rounded-full items-center justify-center transition-all duration-200 cursor-pointer border shadow-xs ${
                isShared
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-300'
                  : 'bg-white/90 hover:bg-white text-slate-600 hover:text-[#131A2E] border-slate-200/80'
              }`}
              title="Share product link"
              aria-label="Share product"
            >
              {isShared ? (
                <Check className="w-[13px] h-[13px] sm:w-[14px] sm:h-[14px] text-emerald-600 stroke-[2.5]" aria-hidden="true" />
              ) : (
                <Share2 className="w-[13px] h-[13px] sm:w-[14px] sm:h-[14px] transition-transform active:scale-110" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Media Presentation: Video on hover / in-view, else image fallback */}
          {videoUrl && (isHovered || true) ? (
            <div className="w-full h-full relative rounded-lg overflow-hidden shadow-xs">
              {/* Show image as underlying poster/default */}
              <div className={`w-full h-full ${isHovered ? 'hidden' : 'block'}`}>
                {currentImgSrc && !imageFailed ? (
                  <img
                    src={currentImgSrc}
                    alt={name}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => {
                      if (candidateIdx + 1 < candidateImages.length) {
                        setCandidateIdx((prev) => prev + 1);
                      } else {
                        setImageFailed(true);
                      }
                    }}
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[#0B132B] text-white p-3 rounded-lg text-center">
                    <span className="font-serif text-amber-200 text-xs sm:text-sm font-semibold tracking-wide drop-shadow-sm line-clamp-2 px-1">
                      {name}
                    </span>
                  </div>
                )}
              </div>
              {/* Active hover video */}
              {isHovered && (
                <div className="w-full h-full absolute inset-0">
                  <ProductVideo
                    src={videoUrl}
                    poster={currentImgSrc || ''}
                    mode="card"
                    isHovered={isHovered}
                  />
                </div>
              )}
            </div>
          ) : currentImgSrc && !imageFailed ? (
            <div className="w-full h-full relative rounded-lg overflow-hidden shadow-xs">
              <img
                src={currentImgSrc}
                alt={name}
                draggable={false}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => {
                  if (candidateIdx + 1 < candidateImages.length) {
                    setCandidateIdx((prev) => prev + 1);
                  } else {
                    setImageFailed(true);
                  }
                }}
                className={`w-full h-full object-cover rounded-lg transition-opacity duration-300 ${
                  secondaryHoverImage && isHovered ? 'opacity-0' : 'opacity-100'
                }`}
              />
              {secondaryHoverImage && (
                <img
                  src={secondaryHoverImage}
                  alt={`${name} preview`}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className={`w-full h-full object-cover rounded-lg absolute inset-0 transition-opacity duration-300 ${
                    isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
              )}
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#0B132B] text-white p-3 rounded-lg text-center">
              <span className="font-serif text-amber-200 text-xs sm:text-sm font-semibold tracking-wide drop-shadow-sm line-clamp-2 px-1">
                {capitalizeFirst(name)}
              </span>
            </div>
          )}
        </div>
      </Link>



      {/* Compact Product Details & Actions (8px mobile padding, 10-12px desktop padding) */}
      <div className="p-2 sm:p-3 flex-1 flex flex-col justify-between gap-1 sm:gap-1.5 min-w-0">
        <div className="flex flex-col gap-0.5 sm:gap-1 min-w-0">
          {brand && (
            <span className="notranslate text-[10px] sm:text-[11px] font-semibold font-sans uppercase tracking-wider text-[#1F5FD6] block truncate">
              {brand}
            </span>
          )}
          <Link
            to={productDetailPath}
            state={{ product, owner: product.owner || (product.isAdminProduct ? 'admin' : 'vendor') }}
            draggable={false}
          >
            <h3 className="notranslate font-sans font-semibold text-[12px] sm:text-sm text-[#131A2E] group-hover:text-[#1F5FD6] transition-colors truncate leading-snug">
              {capitalizeFirst(name)}
            </h3>
          </Link>
        </div>

        {/* Pricing Row + Side-by-Side Buttons (32px mobile, 36px desktop) */}
        <div className="pt-1 sm:pt-1.5 border-t border-slate-100 flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-1.5 gap-y-0.5">
            <div className="flex flex-wrap sm:flex-nowrap items-baseline gap-x-1.5 gap-y-0 min-w-0">
              <span className="font-sans text-[14px] sm:text-sm font-bold text-[#131A2E]">
                {formatCurrency(price)}
              </span>
              {hasDiscount && (
                <span className="text-[11px] text-slate-400 line-through font-normal">
                  {formatCurrency(originalPrice)}
                </span>
              )}
            </div>

            {hasDiscount && (
              <span className="text-[10px] font-sans font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full shrink-0">
                {discountPercent}% OFF
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <ProductCartButton
              variant="classic-card"
              inCart={isProductInCart(normalized)}
              justAdded={wasJustAdded(normalized)}
              loading={isAddingProduct(normalized)}
              onClick={() => handleCardCartClick(normalized)}
              className="!flex-none !w-9 sm:!flex-1 sm:!w-auto !min-h-[32px] !h-[32px] sm:!min-h-[36px] sm:!h-[36px]"
              surfaceClassName="!min-h-[32px] !h-[32px] sm:!min-h-[36px] sm:!h-[36px] !py-1 !px-1.5 sm:!px-2"
            />

            <SquashButton
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (hasMultipleSizes) {
                  navigate(productDetailPath, {
                    state: { product, owner: product.owner || (product.isAdminProduct ? 'admin' : 'vendor') },
                  });
                  return;
                }
                requireAuth(() => {
                  if (onBuyNow) {
                    onBuyNow(product, normalized);
                  } else {
                    if (onAddToCart) {
                      onAddToCart(product, normalized);
                    } else {
                      dispatch(
                        addToCart({
                          ...normalized,
                          quantity: 1,
                        })
                      );
                    }
                    navigate('/customer/checkout');
                  }
                }, {
                  message: 'Please log in to purchase this item.',
                });
              }}
              className="flex-1 min-w-0 rounded-lg !min-h-[32px] !h-[32px] sm:!min-h-[36px] sm:!h-[36px]"
              surfaceClassName="!min-h-[32px] !h-[32px] sm:!min-h-[36px] sm:!h-[36px] !py-1 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer bg-[#FF5A00] hover:bg-[#E04F00] text-white shadow-xs"
              title="Buy Now"
            >
              <Zap className="w-3 h-3 shrink-0 text-amber-300 fill-amber-300" aria-hidden="true" />
              <span className="truncate">Buy Now</span>
            </SquashButton>
          </div>
          {(wishlistError || getCartError(normalized)) && (
            <p role="alert" className="text-[10.5px] font-medium text-rose-600 leading-tight">
              {wishlistError || getCartError(normalized)}
            </p>
          )}
        </div>
      </div>

      {/* Confirmation Modal on Again Click */}
      <RemoveWishlistModal
        isOpen={showRemoveModal}
        onClose={() => setShowRemoveModal(false)}
        onConfirm={handleConfirmRemove}
        product={{ ...product, name, brand, image, price }}
      />
    </div>
  );
};

export default ProductCard;
