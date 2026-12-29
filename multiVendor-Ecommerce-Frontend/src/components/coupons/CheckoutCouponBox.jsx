// src/components/coupons/CheckoutCouponBox.jsx
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Tag,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  Ticket,
  Sparkles,
} from 'lucide-react';
import couponService from '../../services/couponService';
import CouponTicket, { CouponTicketSkeleton } from './CouponTicket';
import {
  formatCouponOfferText,
  getCouponErrorMessage,
  normalizeCouponCode,
} from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';

/**
 * Shared Coupon Apply / Remove / Available-Coupons Picker box for Cart, Checkout,
 * Payment, and Direct Buy-Now flows.
 *
 * Strictly calls:
 * - POST /api/user/orders/apply-coupon on apply
 * - POST /api/user/orders/preview (without couponCode) on remove
 * Never calculates discounts locally; always delegates to API `summary`.
 */
export default function CheckoutCouponBox({
  source = 'cart',
  variantId,
  quantity = 1,
  addressId,
  appliedCoupon,
  externalError = '',
  onApplySuccess,
  onRemoveSuccess,
  onClearExternalError,
  disabled = false,
  isAuthenticated = true,
  initialCode = '',
}) {
  const [inputCode, setInputCode] = useState(initialCode || '');
  const [applying, setApplying] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Drawer/modal state for picking from My Coupons
  const [pickerOpen, setPickerOpen] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [pickerError, setPickerError] = useState('');

  useEffect(() => {
    if (initialCode && !appliedCoupon?.code) {
      setInputCode(initialCode);
    }
  }, [initialCode, appliedCoupon?.code]);

  const displayedError = errorMsg || externalError || '';

  const buildBasePayload = () => {
    const payload = { source };
    if (source === 'direct') {
      payload.variantId = variantId;
      payload.quantity = Number(quantity) || 1;
    }
    if (addressId) {
      payload.addressId = addressId;
    }
    return payload;
  };

  const applyCode = async (rawCode) => {
    const code = normalizeCouponCode(rawCode);
    setErrorMsg('');
    onClearExternalError?.();

    if (!code) {
      setErrorMsg('Please enter a coupon code.');
      return;
    }
    if (!isAuthenticated) {
      setErrorMsg('Please log in to apply a coupon.');
      return;
    }

    setApplying(true);
    try {
      const payload = {
        ...buildBasePayload(),
        couponCode: code,
      };
      const res = await couponService.applyOrderCoupon(payload);
      const data = res?.data || res || {};
      const couponObj = data.coupon || { code };
      const summary = data.summary || null;
      const finalCode = couponObj.code || code;

      setInputCode('');
      setPickerOpen(false);
      onApplySuccess?.({
        code: finalCode,
        coupon: couponObj,
        summary,
        raw: data,
      });
      toast.success(res?.message || `Coupon ${finalCode} applied!`);
    } catch (err) {
      setErrorMsg(getCouponErrorMessage(err, 'Unable to apply coupon.'));
    } finally {
      setApplying(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (applying || disabled) return;
    applyCode(inputCode);
  };

  const handleRemove = async () => {
    if (removing || disabled) return;
    setErrorMsg('');
    onClearExternalError?.();
    setRemoving(true);
    try {
      const res = await couponService.previewOrder(buildBasePayload());
      const data = res?.data || res || {};
      onRemoveSuccess?.({
        summary: data.summary || null,
        raw: data,
      });
      toast.success('Coupon removed.');
    } catch (err) {
      // Even if preview fails transiently, clear coupon UI and surface error
      onRemoveSuccess?.({ summary: null });
      setErrorMsg(getCouponErrorMessage(err, 'Coupon removed; unable to refresh order summary.'));
    } finally {
      setRemoving(false);
    }
  };

  const openPicker = async () => {
    if (!isAuthenticated) {
      setErrorMsg('Please log in to view your coupons.');
      return;
    }
    setPickerOpen(true);
    setPickerError('');
    setLoadingCoupons(true);
    try {
      const res = await couponService.getUserCoupons({ page: 1, limit: 50 });
      const data = res?.data || res || {};
      const list = Array.isArray(data.coupons)
        ? data.coupons
        : Array.isArray(data.items)
        ? data.items
        : [];
      setAvailableCoupons(
        list.filter((c) => String(c.status || '').toLowerCase() === 'available')
      );
    } catch (err) {
      setPickerError(getCouponErrorMessage(err, 'Could not load your coupons.'));
      setAvailableCoupons([]);
    } finally {
      setLoadingCoupons(false);
    }
  };

  const appliedCode = appliedCoupon?.code || appliedCoupon?.coupon?.code;
  const appliedDiscount = Number(
    appliedCoupon?.summary?.couponDiscount ?? appliedCoupon?.discount ?? 0
  );

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-amber-700" />
          Have a Coupon?
        </span>
        {isAuthenticated && (
          <button
            type="button"
            onClick={openPicker}
            disabled={disabled || applying}
            className="inline-flex items-center gap-0.5 text-xs font-bold text-[#0F766E] hover:underline disabled:opacity-50"
          >
            <span>My Coupons</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Applied Coupon Chip OR Apply Input */}
      {appliedCode ? (
        <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-extrabold text-xs text-emerald-900 bg-white border border-emerald-200 px-2 py-0.5 rounded">
                  {appliedCode}
                </span>
                {appliedDiscount > 0 && (
                  <span className="text-xs font-bold text-emerald-800">
                    -₹{appliedDiscount.toLocaleString('en-IN')} saved
                  </span>
                )}
              </div>
              {appliedCoupon?.coupon && (
                <p className="text-[11px] text-emerald-700 mt-0.5 truncate">
                  {formatCouponOfferText(appliedCoupon.coupon)}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRemove}
            disabled={removing || disabled}
            title="Remove coupon"
            aria-label="Remove coupon"
            className="p-1.5 rounded-lg text-emerald-800 hover:bg-emerald-100 transition-colors disabled:opacity-50 shrink-0"
          >
            {removing ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
          </button>
        </div>
      ) : (
        <form onSubmit={handleFormSubmit} className="flex items-stretch gap-2">
          <input
            type="text"
            value={inputCode}
            onChange={(e) => {
              setInputCode(e.target.value);
              if (errorMsg) setErrorMsg('');
              if (externalError) onClearExternalError?.();
            }}
            placeholder="Enter coupon code"
            disabled={disabled || applying}
            className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm font-mono uppercase rounded-xl border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900 disabled:bg-stone-100"
          />
          <button
            type="submit"
            disabled={disabled || applying || !inputCode.trim()}
            className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 shrink-0"
          >
            {applying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{applying ? 'Applying' : 'Apply'}</span>
          </button>
        </form>
      )}

      {/* Inline error directly beneath coupon box */}
      {displayedError && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{displayedError}</span>
        </div>
      )}

      {/* Available Coupons Picker Modal */}
      {pickerOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl border border-stone-200 w-full max-w-lg max-h-[82vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-amber-700" />
                  <h3 className="text-sm font-bold text-stone-900">Available Coupons</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="Close available coupons"
                  className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3 bg-[#FAF8F5]">
                {loadingCoupons && (
                  <div className="space-y-3" aria-busy="true" aria-label="Loading available coupons">
                    <CouponTicketSkeleton compact />
                    <CouponTicketSkeleton compact />
                  </div>
                )}

                {!loadingCoupons && pickerError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {pickerError}
                  </div>
                )}

                {!loadingCoupons && !pickerError && availableCoupons.length === 0 && (
                  <div className="flex flex-col items-center text-center py-8 px-4">
                    <Sparkles className="w-6 h-6 text-stone-300 mb-2" />
                    <p className="text-xs font-bold text-stone-700">No available coupons right now</p>
                    <p className="text-[11px] text-stone-500 mt-1">
                      If you received a promo code directly, enter it manually in the coupon box.
                    </p>
                  </div>
                )}

                {!loadingCoupons &&
                  availableCoupons.map((c) => {
                    const id = c._id || c.id || c.couponId || c.code;
                    return (
                      <CouponTicket
                        key={id}
                        coupon={c}
                        variant="user"
                        themeVariant="customer"
                        compact
                        actions={
                          <button
                            type="button"
                            onClick={() => applyCode(c.code)}
                            disabled={applying}
                            className="w-full sm:w-auto px-4 py-1.5 rounded-xl bg-[#FF5A00] hover:bg-black text-white text-xs font-bold shrink-0 disabled:opacity-50 cursor-pointer transition-colors"
                          >
                            {applying ? '...' : 'Apply'}
                          </button>
                        }
                      />
                    );
                  })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
