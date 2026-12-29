// src/pages/customer/Cart.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { customerApi } from '../../redux/customer/customerApi';
import { syncCartWithServer } from '../../redux/cart/cartApi';
import {
  removeFromCart,
  updateQuantity,
  clearCart,
  setAppliedCoupon,
  clearAppliedCoupon,
  removeCartItemAsync,
  updateCartItemAsync,
  clearCartAsync,
} from '../../redux/cart/cartSlice';
import couponService from '../../services/couponService';
import CheckoutCouponBox from '../../components/coupons/CheckoutCouponBox';
import { getCouponErrorMessage } from '../../utils/couponUtils';
import { formatCurrency } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { Trash2, ShieldCheck, Lock, ArrowRight, ArrowLeft, ShoppingBag } from 'lucide-react';

export const Cart = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { items, subtotal, shipping, tax, total, appliedCoupon, loading, error } = useAppSelector((state) => state.cart);
  const [previewSummary, setPreviewSummary] = useState(appliedCoupon?.summary || null);
  const [couponError, setCouponError] = useState('');
  const [pendingInitialCode, setPendingInitialCode] = useState('');

  useEffect(() => {
    dispatch(syncCartWithServer());
  }, [dispatch]);

  const cartSignature = items
    .map((i) => `${i.variantId || i.id}:${i.quantity || 1}`)
    .join('|');

  const refreshCartSummary = useCallback(async () => {
    if (!isAuthenticated || items.length === 0) {
      setPreviewSummary(null);
      return;
    }

    const queryCode = searchParams.get('coupon') || '';
    let storedCode = '';
    try {
      storedCode = sessionStorage.getItem('pendingCouponCode') || '';
    } catch {
      storedCode = '';
    }

    const codeToCheck = appliedCoupon?.code || queryCode || storedCode;
    if (queryCode || storedCode) {
      setPendingInitialCode(queryCode || storedCode);
      try {
        sessionStorage.removeItem('pendingCouponCode');
      } catch {
        // ignore
      }
      if (queryCode) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('coupon');
        setSearchParams(nextParams, { replace: true });
      }
    }

    if (codeToCheck) {
      try {
        const res = await couponService.applyOrderCoupon({
          source: 'cart',
          couponCode: codeToCheck.trim(),
        });
        const data = res?.data || res || {};
        if (data.summary) {
          setPreviewSummary(data.summary);
          dispatch(
            setAppliedCoupon({
              code: data.coupon?.code || codeToCheck.trim(),
              coupon: data.coupon || { code: codeToCheck.trim() },
              summary: data.summary,
            })
          );
          setCouponError('');
          return;
        }
      } catch (err) {
        setCouponError(getCouponErrorMessage(err, 'Coupon could not be applied to your updated cart.'));
        dispatch(clearAppliedCoupon());
      }
    }

    try {
      const res = await couponService.previewOrder({ source: 'cart' });
      const data = res?.data || res || {};
      if (data.summary) {
        setPreviewSummary(data.summary);
      }
    } catch {
      setPreviewSummary(null);
    }
  }, [isAuthenticated, items.length, cartSignature, appliedCoupon?.code, dispatch, searchParams, setSearchParams]);

  useEffect(() => {
    refreshCartSummary();
  }, [refreshCartSummary]);

  const handleRemoveItem = async (item) => {
    const target = typeof item === 'object' ? item : items.find((i) => i.id === item || i._id === item || i.cartItemId === item);
    const lineId = target?.cartItemId || target?._id || target?.id || item;
    // 1. Optimistically remove from Redux state immediately
    dispatch(removeFromCart(lineId));
    if (target?.id && target.id !== lineId) {
      dispatch(removeFromCart(target.id));
    }
    // 2. Call backend DELETE /api/user/cart/:id and sync canonical cart state
    if (lineId && /^[0-9a-fA-F]{24}$/.test(String(lineId))) {
      try {
        await dispatch(removeCartItemAsync(String(lineId))).unwrap();
      } catch (_) {
        dispatch(syncCartWithServer());
      }
    }
  };

  const handleUpdateQuantity = (item, newQty) => {
    const target = typeof item === 'object' ? item : items.find((i) => i.id === item || i._id === item || i.cartItemId === item);
    const lineId = target?.cartItemId || target?._id || target?.id || item;
    if (newQty < 1) {
      handleRemoveItem(target || item);
      return;
    }
    dispatch(updateQuantity({ id: lineId, quantity: newQty }));
    if (lineId && /^[0-9a-fA-F]{24}$/.test(String(lineId))) {
      dispatch(updateCartItemAsync({ id: String(lineId), quantity: newQty }));
    }
  };

  const handleClearCart = () => {
    dispatch(clearCart());
    dispatch(clearCartAsync());
  };

  const handleCheckout = () => {
    requireAuth(() => {
      navigate('/customer/checkout');
    }, {
      message: 'Please log in to proceed to checkout and secure your order.',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 ">
      {/* Top Header Row with Back Button */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200/80">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-700 hover:text-black transition-all cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-full border border-stone-200 bg-white group-hover:bg-stone-100 flex items-center justify-center shadow-2xs transition-colors">
            <ArrowLeft className="w-4 h-4 text-stone-800 group-hover:-translate-x-0.5 transition-transform" />
          </span>
          <span className="font-sans">Back</span>
        </button>

        <Link
          to="/customer/categories"
          className="text-xs font-mono font-bold text-[#8C6226] hover:text-[#2A160E] uppercase tracking-wider"
        >
          + Continue Shopping
        </Link>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-sans font-bold text-prime-blue">My Cart & Vault</h1>
        <p className="text-xs text-text-secondary mt-1">
          Review your luxury acquisitions before escrow commitment
        </p>
      </div>

      {loading && items.length === 0 ? (
        <Card className="text-center py-20 space-y-3">
          <div className="w-8 h-8 border-2 border-[#0A1128] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-text-secondary">Syncing your vault from server...</p>
        </Card>
      ) : error && items.length === 0 ? (
        <Card className="text-center py-16 space-y-3">
          <p className="font-sans text-base font-bold text-rose-600">{error}</p>
          <p className="text-xs text-text-secondary">Could not fetch your cart from the server.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => dispatch(syncCartWithServer())}
            className="mt-2"
          >
            Retry Sync
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="text-center py-16 space-y-3">
          <p className="font-sans text-xl text-text-secondary">Your cart is currently empty.</p>
          <p className="text-xs text-text-secondary">
            Discover exquisite releases in our storefront or VIP drop salon.
          </p>
          <Link to="/">
            <Button variant="gold" size="sm" className="mt-2">
              Explore Collections
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Items list */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <Card key={item.id} className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between p-4">
                <div className="flex items-center gap-4 min-w-0">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
                      }}
                      className="w-16 h-16 object-cover rounded bg-surface border shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <h4 className="font-sans font-semibold text-prime-blue text-sm truncate">
                      {item.name}
                    </h4>
                    <p className="text-xs font-sans font-medium text-text-secondary">
                      {formatCurrency(item.price)} each
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto">
                  <div className="flex items-center border rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleUpdateQuantity(item, item.quantity - 1)}
                      className="min-w-[44px] min-h-[44px] text-sm hover:bg-stone-100 cursor-pointer font-bold transition-colors flex items-center justify-center"
                      title="Decrease quantity"
                      aria-label={`Decrease quantity of ${item.name}`}
                    >
                      -
                    </button>
                    <span className="px-3 text-xs font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => handleUpdateQuantity(item, item.quantity + 1)}
                      className="min-w-[44px] min-h-[44px] text-sm hover:bg-stone-100 cursor-pointer font-bold transition-colors flex items-center justify-center"
                      title="Increase quantity"
                      aria-label={`Increase quantity of ${item.name}`}
                    >
                      +
                    </button>
                  </div>

                  <span className="font-sans font-bold text-sm text-gray-900 min-w-[70px] text-right tabular-nums">
                    {formatCurrency(item.price * item.quantity)}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item)}
                    className="min-w-[44px] min-h-[44px] ml-2 text-stone-400 hover:text-rose-600 rounded-lg border border-transparent hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                    title="Remove item from cart"
                    aria-label={`Remove ${item.name} from cart`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>

          {/* Checkout & Escrow Details */}
          <Card className="space-y-4 h-fit">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-sans font-bold text-lg text-prime-blue">
                Order Summary
              </h3>
              <span className="text-xs font-mono font-medium text-stone-500">
                {items.length} {items.length === 1 ? 'Piece' : 'Pieces'}
              </span>
            </div>

            {/* Itemized Bill with Products, Quantities & Prices */}
            <div className="space-y-3 pb-3 border-b border-stone-200/80 max-h-64 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 text-xs py-1">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
                        }}
                        className="w-10 h-10 object-cover rounded-lg border border-stone-200/80 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="font-sans font-medium text-stone-900 truncate text-xs leading-snug">
                        {item.name}
                      </h4>
                      <p className="text-[11px] font-mono text-stone-500">
                        Qty: <strong className="text-stone-800">{item.quantity}</strong> × {formatCurrency(item.price)}
                      </p>
                    </div>
                  </div>
                  <span className="font-sans font-bold text-xs text-stone-950 tabular-nums shrink-0">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-1 pb-2 border-b border-stone-200/80">
              <CheckoutCouponBox
                source="cart"
                appliedCoupon={appliedCoupon}
                externalError={couponError}
                initialCode={pendingInitialCode}
                isAuthenticated={isAuthenticated}
                onClearExternalError={() => setCouponError('')}
                onApplySuccess={({ code, coupon, summary }) => {
                  setPreviewSummary(summary);
                  dispatch(setAppliedCoupon({ code, coupon, summary }));
                }}
                onRemoveSuccess={({ summary }) => {
                  setPreviewSummary(summary);
                  dispatch(clearAppliedCoupon());
                }}
              />
            </div>

            {(() => {
              const effectiveSubtotal = previewSummary?.subtotal ?? subtotal;
              const effectiveGst = previewSummary?.gstAmount ?? tax;
              const effectiveCouponDiscount = Number(previewSummary?.couponDiscount ?? appliedCoupon?.summary?.couponDiscount ?? 0);
              const effectiveFinalPrice = previewSummary?.finalPrice ?? total;
              return (
                <div className="space-y-2 text-xs text-text-secondary pt-1">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-sans font-bold text-gray-900 tabular-nums">{formatCurrency(effectiveSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST</span>
                    <span className="font-sans font-semibold text-gray-900 tabular-nums">{formatCurrency(effectiveGst)}</span>
                  </div>
                  {!previewSummary && shipping > 0 && (
                    <div className="flex justify-between">
                      <span>Insured White-Glove Delivery</span>
                      <span className="font-sans font-semibold text-emerald-700 tabular-nums">{formatCurrency(shipping)}</span>
                    </div>
                  )}
                  {appliedCoupon?.code && effectiveCouponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Coupon ({appliedCoupon.code})</span>
                      <span className="font-sans font-bold tabular-nums">-{formatCurrency(effectiveCouponDiscount)}</span>
                    </div>
                  )}
                  <div className="border-t border-stone-200/80 pt-3 flex justify-between text-sm font-sans font-bold text-slate-900">
                    <span>Total to pay</span>
                    <span className="font-sans font-bold text-base text-gray-950 tabular-nums">{formatCurrency(effectiveFinalPrice)}</span>
                  </div>
                </div>
              );
            })()}

            {/* Full-width Checkout CTA placed directly below Total to pay */}
            <Button
              variant="gold"
              className="w-full min-h-[48px] flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-wider"
              onClick={handleCheckout}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Button>

            <div className="p-3 bg-surface rounded text-[11px] space-y-2 border border-prime-gold/20">
              <div className="flex items-center gap-1.5 text-prime-gold font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>15-Day Escrow Buffer Active</span>
              </div>
              <p className="text-text-secondary leading-tight">
                Funds are held in secure escrow. The vendor is paid only after your 15-day unboxing and inspection period clears.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs pt-2 border-t border-stone-200/80">
              <Link
                to="/"
                className="min-h-[44px] text-text-secondary hover:text-prime-blue inline-flex items-center gap-1 font-semibold transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Continue Shopping</span>
              </Link>
              <button
                type="button"
                onClick={handleClearCart}
                className="min-h-[44px] px-2 text-rose-600 hover:text-rose-800 underline transition-colors cursor-pointer font-medium"
              >
                Clear Cart
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Cart;

