// src/components/customer/ProductCartButton.jsx
import React from 'react';
import { Check, CheckCircle2, Loader2, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import SquashButton from '../common/SquashButton';

/**
 * Shared Add-to-Cart CTA button used across Classic & Luxury stores.
 * Briefly flashes "Added ✓" when `justAdded` is true, then returns to normal
 * while the Navbar cart badge reflects total cart count.
 * Animates via reusable inner-layer SquashButton so layout & hit targets never shift.
 */
export const ProductCartButton = ({
  inCart = false,
  justAdded = false,
  loading = false,
  disabled = false,
  outOfStock = false,
  variant = 'classic-card', // 'classic-card' | 'luxury-circle' | 'luxury-pill' | 'detail'
  onClick,
  className = '',
  surfaceClassName = '',
  idleLabel,
}) => {
  const isBlocked = disabled || loading || outOfStock;

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isBlocked) return;
    onClick?.(e);
  };

  if (variant === 'luxury-circle') {
    const label = justAdded
      ? 'Added ✓'
      : outOfStock
      ? 'Out of Stock'
      : 'Add to Cart';

    return (
      <SquashButton
        onClick={handleClick}
        disabled={isBlocked}
        loading={loading}
        compactVisual
        title={label}
        aria-label={label}
        className={`min-w-[44px] min-h-[44px] shrink-0 rounded-full ${className}`}
        surfaceClassName={`w-7 h-7 rounded-full border transition-colors flex items-center justify-center ${
          outOfStock
            ? 'border-stone-300 bg-stone-200 text-stone-400 cursor-not-allowed opacity-60'
            : justAdded
            ? 'border-emerald-600 bg-emerald-600 text-white cursor-pointer shadow-xs'
            : 'border-[#D4AF37]/60 hover:border-[#FF5A00] bg-[#131A2E] hover:bg-[#FF5A00] hover:text-white text-[#D4AF37] cursor-pointer'
        } ${surfaceClassName}`}
      >
        {loading ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : justAdded ? (
          <Check className="w-3.5 h-3.5" />
        ) : (
          <Plus className="w-3.5 h-3.5" />
        )}
      </SquashButton>
    );
  }

  if (variant === 'luxury-pill') {
    return (
      <SquashButton
        onClick={handleClick}
        disabled={isBlocked}
        loading={loading}
        compactVisual
        title={justAdded ? 'Added ✓' : outOfStock ? 'Out of Stock' : 'Add to Cart'}
        className={`min-w-[44px] min-h-[44px] rounded ${className}`}
        surfaceClassName={`min-h-[32px] text-[9.5px] font-mono font-bold tracking-wider uppercase px-2.5 py-1 rounded transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
          outOfStock
            ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
            : justAdded
            ? 'bg-emerald-700 text-white cursor-pointer shadow-xs'
            : 'bg-[#FF5A00] hover:bg-[#E04F00] text-white border border-[#FF5A00] shadow-2xs cursor-pointer'
        } ${surfaceClassName}`}
      >
        {loading ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : justAdded ? (
          <span>Added ✓</span>
        ) : outOfStock ? (
          'SOLD OUT'
        ) : (
          idleLabel || 'ADD'
        )}
      </SquashButton>
    );
  }

  if (variant === 'detail') {
    return (
      <SquashButton
        onClick={handleClick}
        disabled={isBlocked}
        loading={loading}
        className={`rounded-xl ${className}`}
        surfaceClassName={`rounded-xl py-2.5 sm:py-3 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-xs ${
          outOfStock
            ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
            : justAdded
            ? 'bg-emerald-700 text-white cursor-pointer hover:shadow-md'
            : 'bg-[#FF5A00] hover:bg-[#E04F00] text-white cursor-pointer hover:shadow-md'
        } ${surfaceClassName}`}
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Adding...</span>
          </>
        ) : justAdded ? (
          <span>Added ✓</span>
        ) : outOfStock ? (
          <span>Out of Stock</span>
        ) : (
          <span>{idleLabel || 'Add to Cart'}</span>
        )}
      </SquashButton>
    );
  }

  // Default: 'classic-card'
  return (
    <SquashButton
      onClick={handleClick}
      disabled={isBlocked}
      loading={loading}
      title={justAdded ? 'Added ✓' : outOfStock ? 'Out of Stock' : 'Add to Cart'}
      className={`flex-1 min-h-[32px] sm:min-h-[44px] rounded-lg ${className}`}
      surfaceClassName={`min-h-[32px] sm:min-h-[44px] py-1 sm:py-1.5 px-2 rounded-lg text-[10.5px] sm:text-xs font-medium flex items-center justify-center gap-1 transition-colors border ${
        outOfStock
          ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed'
          : justAdded
          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs cursor-pointer'
          : 'bg-white hover:bg-[#FF5A00]/5 text-[#FF5A00] border-[#FF5A00] cursor-pointer'
      } ${surfaceClassName}`}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : justAdded ? (
        <Check className="w-3.5 h-3.5 shrink-0" />
      ) : outOfStock ? (
        <span className="truncate text-[10px]">Sold</span>
      ) : (
        <>
          <ShoppingBag className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0 text-[#FF5A00]" />
          <span className="hidden sm:inline truncate">{idleLabel || 'Cart'}</span>
        </>
      )}
    </SquashButton>
  );
};

export default ProductCartButton;
