// src/components/customer/CartDrawer.jsx
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  removeFromCart,
  updateQuantity,
  removeCartItemAsync,
  updateCartItemAsync,
  syncCartWithServer,
} from '../../redux/cart/cartSlice';
import { formatCurrency } from '../../utils/formatters';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80';

/**
 * Right-side slide-over Shopping Cart Drawer (Jakob's Law standard).
 * Reuses existing Redux `state.cart` & server cart thunks without inventing local cart state.
 * Closes via Close (X) button, backdrop click, or Escape key.
 */
export const CartDrawer = ({
  isOpen,
  onClose,
  onCheckout,
  onViewCart,
}) => {
  const dispatch = useAppDispatch();
  const { items = [], subtotal = 0, loading = false } = useAppSelector((state) => state.cart || {});
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  // Sync focus & Escape key handling while drawer is open
  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current =
      typeof document !== 'undefined' ? document.activeElement : null;

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  const handleRemoveItem = async (item) => {
    const lineId = item?.cartItemId || item?._id || item?.id;
    dispatch(removeFromCart(lineId));
    if (item?.id && item.id !== lineId) {
      dispatch(removeFromCart(item.id));
    }
    if (lineId && /^[0-9a-fA-F]{24}$/.test(String(lineId))) {
      try {
        await dispatch(removeCartItemAsync(String(lineId))).unwrap();
      } catch {
        dispatch(syncCartWithServer());
      }
    }
  };

  const handleUpdateQty = (item, nextQty) => {
    const lineId = item?.cartItemId || item?._id || item?.id;
    if (nextQty < 1) {
      handleRemoveItem(item);
      return;
    }
    dispatch(updateQuantity({ id: lineId, quantity: nextQty }));
    if (lineId && /^[0-9a-fA-F]{24}$/.test(String(lineId))) {
      dispatch(updateCartItemAsync({ id: String(lineId), quantity: nextQty }));
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const itemCount = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
  const computedSubtotal =
    Number(subtotal) ||
    items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
    >
      {/* Outside Backdrop Click */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity motion-reduce:transition-none"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Right Slide-Over Panel */}
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-stone-200 motion-reduce:transition-none">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-stone-200/80 flex items-center justify-between bg-[#FAF9F7] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF5A00] text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sans font-bold text-base text-gray-950 leading-tight">
                Shopping Cart
              </h2>
              <p className="text-[11px] font-mono text-stone-500">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 hover:text-black flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 divide-y divide-stone-100">
          {loading && items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-7 h-7 border-2 border-[#2A160E] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-stone-500 font-medium">Loading your cart...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-sans font-bold text-base text-gray-900">Your cart is empty</p>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Explore our collections and add items to your cart to proceed to checkout.
                </p>
              </div>
              <Link
                to="/customer/categories"
                onClick={onClose}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          ) : (
            items.map((item, idx) => {
              const lineKey = item.cartItemId || item._id || item.id || idx;
              const qty = Math.max(1, Number(item.quantity) || 1);
              const unitPrice = Number(item.price) || 0;
              const prodHref = item.productId
                ? `/customer/product/${item.productId}`
                : item.id
                ? `/customer/product/${item.id}`
                : null;

              return (
                <div key={lineKey} className="py-4 first:pt-1 flex items-start gap-3.5">
                  {/* Thumbnail */}
                  {prodHref ? (
                    <Link
                      to={prodHref}
                      onClick={onClose}
                      className="w-20 h-20 rounded-xl bg-stone-50 border border-stone-200/80 overflow-hidden shrink-0 block"
                    >
                      <img
                        src={item.image || FALLBACK_IMG}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-stone-50 border border-stone-200/80 overflow-hidden shrink-0">
                      <img
                        src={item.image || FALLBACK_IMG}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Name, variant, quantity stepper & price */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {prodHref ? (
                          <Link
                            to={prodHref}
                            onClick={onClose}
                            className="font-sans font-semibold text-sm text-gray-950 hover:text-[#2A160E] line-clamp-2 leading-snug block"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <p className="font-sans font-semibold text-sm text-gray-950 line-clamp-2 leading-snug">
                            {item.name}
                          </p>
                        )}
                        {(item.color || item.size) && (
                          <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                            {[item.color, item.size].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item)}
                        aria-label={`Remove ${item.name} from cart`}
                        title="Remove item"
                        className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-0.5">
                      {/* Quantity Controls (44px hit height) */}
                      <div className="inline-flex items-center border border-stone-200 rounded-xl bg-stone-50 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item, qty - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-700 hover:bg-stone-200/70 transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span
                          aria-label={`Quantity: ${qty}`}
                          className="w-8 text-center text-xs font-mono font-bold text-gray-950 select-none"
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item, qty + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-700 hover:bg-stone-200/70 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-sans font-bold text-sm text-gray-950 tabular-nums shrink-0">
                        {formatCurrency(unitPrice * qty)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer (Subtotal + Full-width Checkout CTA) */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-stone-200 bg-[#FAF9F7] space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Subtotal
              </span>
              <span className="font-sans font-bold text-lg text-gray-950 tabular-nums">
                {formatCurrency(computedSubtotal)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose?.();
                onCheckout?.();
              }}
              className="w-full min-h-[48px] rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
            >
              <span>Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-stone-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Taxes and coupon discounts calculated at checkout.</span>
            </p>

            <button
              type="button"
              onClick={() => {
                onClose?.();
                onViewCart?.();
              }}
              className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              View Full Cart & Apply Coupon
            </button>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
};

export default CartDrawer;
