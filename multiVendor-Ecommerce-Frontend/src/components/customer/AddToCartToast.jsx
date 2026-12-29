// src/components/customer/AddToCartToast.jsx
import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Flipkart-style compact "Item added to cart | GO TO CART" toast.
 * Shared across both Classic and Luxury stores.
 */
export const AddToCartToast = ({
  visible,
  message = 'Item added to cart',
  onGoToCart,
  onClose,
  duration = 3500,
}) => {
  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [visible, duration, onClose, message]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[100] w-[calc(100%-24px)] sm:w-auto sm:min-w-[300px] max-w-sm"
    >
      <div className="bg-[#1E1E1E] text-white px-4 py-3 rounded-lg shadow-2xl border border-white/10 flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-white truncate">{message}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onGoToCart?.();
            }}
            className="text-xs sm:text-sm font-bold tracking-wide uppercase text-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
          >
            GO TO CART
          </button>
          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Dismiss notification"
            className="text-white/50 hover:text-white p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddToCartToast;
