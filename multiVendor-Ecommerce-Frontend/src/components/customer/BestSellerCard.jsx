import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Loader2, ShoppingCart, Star } from 'lucide-react';
import SquashButton from '../common/SquashButton';
import { formatCurrency } from '../../utils/formatters';

/**
 * Dedicated Luxury Best Sellers card component.
 * Uses CSS-variable-backed Tailwind tokens and preserves existing
 * cart, buy-now, wishlist, and product-detail routing behavior.
 */
export const BestSellerCard = ({
  product,
  isLiked = false,
  isAdded = false,
  justAdded = false,
  isAdding = false,
  actionError = null,
  onWishlistToggle,
  onAddToCart,
  onBuyNow,
}) => {
  const [heartPop, setHeartPop] = useState(false);
  const prevLikedRef = useRef(isLiked);

  useEffect(() => {
    if (isLiked && !prevLikedRef.current) {
      setHeartPop(true);
      const t = setTimeout(() => setHeartPop(false), 300);
      prevLikedRef.current = isLiked;
      return () => clearTimeout(t);
    }
    prevLikedRef.current = isLiked;
    return undefined;
  }, [isLiked]);

  if (!product) return null;

  const productId = product.id || product._id;
  const linkTo = product.link || `/customer/product/${productId}?luxury=true`;
  const linkState = { product, isLuxury: true };

  const title = product.name || product.title || 'Luxury Piece';
  const categoryLabel =
    product.categoryName ||
    (typeof product.category === 'object' ? product.category?.name : '') ||
    (typeof product.category === 'string' && !/^[0-9a-fA-F]{24}$/.test(product.category.trim())
      ? product.category
      : '') ||
    product.brand ||
    '';

  const defVar = product.defaultVariant || product.variants?.[0] || {};
  const numericPrice = Number(product.price ?? defVar.sellingPrice ?? defVar.price ?? 0) || 0;
  const numericMrp = Number(product.originalPrice ?? product.mrp ?? defVar.mrp ?? 0) || 0;
  const hasDiscount = numericMrp > numericPrice && numericPrice > 0;
  const discountPercentage = hasDiscount
    ? Math.round(((numericMrp - numericPrice) / numericMrp) * 100)
    : 0;

  const numericRating = Number(product.avgRating ?? product.rating ?? 0) || 0;
  const ratingCount = Number(product.ratingCount ?? product.totalReviews ?? product.reviewCount ?? product.reviews ?? 0) || 0;

  const rawStock = product.stock ?? defVar.stock;
  const outOfStock = rawStock !== undefined && rawStock !== null && Number(rawStock) <= 0;

  const isCartBlocked = isAdding || outOfStock;
  const isBuyBlocked = isAdding || outOfStock;

  return (
    <article className="w-full max-w-[300px] mx-auto sm:mx-0 sm:w-[248px] sm:max-w-[248px] h-full bg-luxury-card-bg border border-luxury-card-border rounded-[16px] p-[10px] flex flex-col transition-[transform,box-shadow] duration-200 hover:-translate-y-[3px] hover:shadow-luxury-card-hover">
      {/* 1. Image area: fixed height 200px mobile / 215px sm+, single stage */}
      <div className="relative w-full h-[200px] sm:h-[215px] rounded-[12px] overflow-hidden bg-luxury-image-bg shrink-0">
        <Link
          to={linkTo}
          state={linkState}
          className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxury-ink focus-visible:ring-offset-2 rounded-[12px]"
        >
          {product.image ? (
            <img
              src={product.image}
              alt={title}
              className="w-full h-full object-cover object-center"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-4 text-center">
              <span className="font-serif font-semibold text-base text-luxury-ink line-clamp-2">
                {title}
              </span>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onWishlistToggle?.(product);
          }}
          aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={isLiked}
          title={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
          className="group/wish absolute top-1 right-1 z-10 w-[44px] h-[44px] rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxury-ink focus-visible:ring-offset-2"
        >
          <span className="w-[28px] h-[28px] rounded-full bg-white/[0.94] group-hover/wish:bg-white flex items-center justify-center shadow-sm transition-colors">
            <Heart
              className={`w-[13px] h-[13px] transition-colors ${heartPop ? 'animate-heart-pop' : ''} ${
                isLiked ? 'fill-rose-600 text-rose-600' : 'text-luxury-ink'
              }`}
              aria-hidden="true"
            />
          </span>
        </button>
      </div>

      {/* 2. Body: compact 12px 6px 6px padding, 4px gap */}
      <div className="pt-[12px] px-[6px] pb-[6px] flex flex-col gap-[4px] flex-1 font-sans">
        {categoryLabel && (
          <span className="text-[10.5px] leading-tight font-semibold uppercase tracking-[0.12em] text-luxury-category font-sans truncate">
            {categoryLabel}
          </span>
        )}

        <Link
          to={linkTo}
          state={linkState}
          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxury-ink focus-visible:ring-offset-2 rounded"
        >
          <h3
            title={title}
            className="font-serif font-semibold text-[18px] leading-[24px] text-luxury-ink tracking-normal truncate"
          >
            {title}
          </h3>
        </Link>

        {/* Rating row (hidden when ratingCount is 0) */}
        {ratingCount > 0 && (
          <div className="flex items-center gap-1.5 text-[13px] leading-[18px] font-sans">
            <Star className="w-[13px] h-[13px] fill-luxury-star text-luxury-star shrink-0" aria-hidden="true" />
            <span className="font-semibold text-luxury-ink">{numericRating.toFixed(1)}</span>
            <span className="text-luxury-muted">
              ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}

        {/* Price row */}
        <div className="mt-[6px] flex flex-wrap items-baseline gap-[8px] font-sans">
          <span className="text-[20px] leading-none font-bold text-luxury-ink">
            {formatCurrency(numericPrice)}
          </span>
          {hasDiscount && discountPercentage > 0 && (
            <>
              <span className="text-[13px] leading-none line-through text-luxury-mrp">
                {formatCurrency(numericMrp)}
              </span>
              <span className="text-[12px] leading-none font-semibold text-luxury-discount">
                {discountPercentage}% off
              </span>
            </>
          )}
        </div>

        {/* Action buttons: flex-1, height 38px, radius 10px, whitespace-nowrap */}
        <div className="mt-auto pt-[8px] flex items-center gap-[6px] font-sans">
          <SquashButton
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onAddToCart?.(product);
            }}
            disabled={isCartBlocked}
            loading={isAdding}
            aria-label={justAdded ? 'Added ✓' : outOfStock ? 'Out of stock' : 'Add to cart'}
            className={`flex-1 min-w-0 h-[38px] rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxury-ink focus-visible:ring-offset-2 ${
              isCartBlocked ? 'opacity-50' : ''
            }`}
            surfaceClassName={`w-full h-[38px] px-[6px] rounded-[10px] text-[12.5px] font-semibold font-sans whitespace-nowrap flex items-center justify-center gap-[5px] transition-colors ${
              outOfStock
                ? 'bg-luxury-image-bg border-[1.5px] border-luxury-card-border text-luxury-muted cursor-not-allowed'
                : justAdded
                ? 'bg-emerald-700 border-[1.5px] border-emerald-700 text-white'
                : 'bg-luxury-card-bg hover:bg-luxury-image-bg border-[1.5px] border-luxury-ink text-luxury-ink'
            }`}
          >
            {isAdding ? (
              <Loader2 className="w-[15px] h-[15px] animate-spin shrink-0" aria-hidden="true" />
            ) : !justAdded ? (
              <ShoppingCart className="w-[15px] h-[15px] shrink-0" aria-hidden="true" />
            ) : null}
            <span className="whitespace-nowrap">
              {isAdding ? 'Adding...' : justAdded ? 'Added ✓' : outOfStock ? 'Out of stock' : 'Add to cart'}
            </span>
          </SquashButton>

          <SquashButton
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onBuyNow?.(product);
            }}
            disabled={isBuyBlocked}
            className={`flex-1 min-w-0 h-[38px] rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxury-ink focus-visible:ring-offset-2 ${
              isBuyBlocked ? 'opacity-50' : ''
            }`}
            surfaceClassName={`w-full h-[38px] px-[6px] rounded-[10px] text-[12.5px] font-semibold font-sans whitespace-nowrap flex items-center justify-center transition-colors ${
              outOfStock
                ? 'bg-luxury-muted text-white cursor-not-allowed'
                : 'bg-luxury-ink hover:bg-luxury-ink-hover text-white'
            }`}
          >
            <span className="whitespace-nowrap">Buy now</span>
          </SquashButton>
        </div>

        {actionError && (
          <p role="alert" className="text-[11px] font-medium text-rose-600 mt-1 leading-tight">
            {actionError}
          </p>
        )}
      </div>
    </article>
  );
};

export default BestSellerCard;
