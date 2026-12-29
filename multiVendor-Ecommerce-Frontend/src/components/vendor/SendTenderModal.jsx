// src/components/vendor/SendTenderModal.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Send,
  AlertTriangle,
  Clock,
  Sparkles,
  Check,
  AlertCircle,
  Package,
  Layers,
  Calendar,
} from 'lucide-react';
import { useAppDispatch } from '../../hooks/reduxHooks';
import { createVendorTender, vendorApi } from '../../redux/vendor/vendorApi';
import { toast } from '../../context/ToastContext';
import { useNavigate } from 'react-router-dom';

export const SendTenderModal = ({ influencer, onClose, onSuccess }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  // Form states: prefill from chargePerVideo only if positive number
  const initialAmount =
    influencer?.chargePerVideo && Number(influencer.chargePerVideo) > 0
      ? String(influencer.chargePerVideo)
      : '';

  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [amount, setAmount] = useState(initialAmount);
  const [message, setMessage] = useState('');
  const [deliveryDays, setDeliveryDays] = useState(7);

  // Data fetching states
  const [approvedProducts, setApprovedProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    // Fetch approved products owned by vendor
    const fetchApprovedProducts = async () => {
      setLoadingProducts(true);
      try {
        const res = await vendorApi.getProducts({
          status: 'approved',
          isActive: true,
          page: 1,
          limit: 20,
        });
        const items = res?.data?.items || res?.data?.products || (Array.isArray(res?.data) ? res.data : []);
        if (isMounted) setApprovedProducts(items);
      } catch (err) {
        console.warn('Could not load vendor approved products:', err);
      } finally {
        if (isMounted) setLoadingProducts(false);
      }
    };

    fetchApprovedProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  // Lock body scroll while modal is mounted
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Esc key closes modal if not submitting
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isSubmitting]);

  const toggleProduct = (productId) => {
    setSelectedProductIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 10) {
        toast.warning('Maximum 10 products can be included in a single tender.');
        return prev;
      }
      return [...prev, productId];
    });
    if (validationErrors.products) {
      setValidationErrors((prev) => ({ ...prev, products: null }));
    }
  };

  const numAmount = parseFloat(amount) || 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = {};
    if (selectedProductIds.length === 0) {
      errors.products = 'Please select at least 1 approved product for the campaign.';
    }

    // Amount validation: Must be a number between 1 and 10,000,000 with up to 2 decimal places
    const amountRegex = /^\d+(\.\d{1,2})?$/;
    if (!amount || isNaN(numAmount) || numAmount < 1) {
      errors.amount = 'Amount must be at least ₹1.';
    } else if (numAmount > 10000000) {
      errors.amount = 'Amount cannot exceed ₹1,00,00,000.';
    } else if (!amountRegex.test(String(amount).trim())) {
      errors.amount = 'Amount can have at most 2 decimal places.';
    }

    if (deliveryDays < 1 || deliveryDays > 60) {
      errors.deliveryDays = 'Delivery timeline must be between 1 and 60 days.';
    }

    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.warning(Object.values(errors)[0], 'Validation Error');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        influencerId: influencer?._id || influencer?.id,
        productIds: selectedProductIds,
        amount: Number(numAmount.toFixed(2)),
        deliveryDays: Number(deliveryDays),
        ...(message.trim() ? { message: message.trim() } : {}),
      };

      const res = await dispatch(createVendorTender(payload)).unwrap();
      const successMessage = res?.message || 'Request sent to the influencer';
      toast.success(successMessage, 'Tender Submitted');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Tender submission error:', err);
      const status = err?.response?.status || err?.status;
      const msg = err?.response?.data?.message || err?.message || 'Failed to send tender.';

      if (status === 401) {
        toast.error('Session expired, please login again.', 'Authentication Error');
        navigate('/vendor/login');
        return;
      }

      if (status === 409) {
        toast.error(msg, 'Tender Conflict (409)');
      } else if (status === 422) {
        toast.error(msg, 'Validation Error (422)');
      } else if (status === 404) {
        toast.error(msg, 'Not Found (404)');
      } else {
        toast.error(msg, 'Submission Failed');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return typeof document !== 'undefined' && createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-sans"
    >
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden relative z-[110]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 pb-3.5 bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E6F7F6] text-[#0F766E] border border-[#0EA5A4]/30 flex items-center justify-center shadow-2xs shrink-0">
              <Send className="w-5 h-5 text-[#0EA5A4]" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Send Tender Request
              </h3>
              <p className="text-slate-500 text-xs">
                Offer a sponsored reel collaboration to{' '}
                <strong className="text-slate-900">{influencer?.name}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Creator Profile Badge */}
          <div className="flex items-center justify-between gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200/80">
            <div className="flex items-center gap-2.5">
              <img
                src={
                  influencer?.avatar ||
                  influencer?.profileImage ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(influencer?.name || 'Creator')}&background=0A1128&color=F1D779&bold=true`
                }
                alt={influencer?.name}
                className="w-9 h-9 rounded-full object-cover border border-stone-200 shadow-2xs"
              />
              <div>
                <p className="font-bold text-slate-900">{influencer?.name}</p>
                <p className="text-[11px] text-slate-500">
                  {influencer?.city && influencer?.state
                    ? `${influencer.city}, ${influencer.state}`
                    : influencer?.location || 'India'}
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-semibold">Standard Rate:</span>
              <span className="font-bold text-slate-900 text-xs">
                {influencer?.chargePerVideo && Number(influencer.chargePerVideo) > 0
                  ? `₹${Number(influencer.chargePerVideo).toLocaleString('en-IN')} / video`
                  : 'Custom Rate'}
              </span>
            </div>
          </div>

          {/* 1. Products Selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>Select Products to Feature (Min 1, Max 10)*</span>
              </label>
              <span className="text-[10.5px] font-semibold text-slate-500">
                Selected: {selectedProductIds.length}
              </span>
            </div>

            {loadingProducts ? (
              <div className="p-4 bg-stone-50 rounded-xl text-center text-slate-400">
                Loading approved catalogue products...
              </div>
            ) : approvedProducts.length === 0 ? (
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-[11.5px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  Please add approved products first. You currently have no approved products in your catalogue.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-1 bg-stone-50/70 rounded-xl border border-stone-200">
                {approvedProducts.map((p) => {
                  const pid = p._id || p.id;
                  const isSelected = selectedProductIds.includes(pid);
                  const img = p.images?.[0]?.url || p.images?.[0] || p.thumbnail;
                  return (
                    <div
                      key={pid}
                      onClick={() => toggleProduct(pid)}
                      className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center gap-2 select-none ${
                        isSelected
                          ? 'bg-[#E6F7F6] border-[#0EA5A4] shadow-2xs'
                          : 'bg-white border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="w-8 h-8 rounded bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                        {img ? (
                          <img src={img} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-4 h-4 m-auto mt-2 text-stone-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-[11px] text-slate-900 truncate">{p.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          ₹{p.price || p.msrp || 0}
                        </p>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#0EA5A4] shrink-0" />}
                    </div>
                  );
                })}
              </div>
            )}
            {validationErrors.products && (
              <p className="text-rose-600 text-[11px] font-semibold">{validationErrors.products}</p>
            )}
          </div>

          {/* 2. Amount and Delivery Days */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Tender Budget / Amount (₹)*
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="10000000"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (validationErrors.amount) {
                      setValidationErrors((prev) => ({ ...prev, amount: null }));
                    }
                  }}
                  placeholder="Enter amount"
                  className={`w-full pl-7 pr-3 py-2 rounded-xl border bg-white text-slate-900 font-bold focus:outline-none focus:ring-2 ${
                    validationErrors.amount
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                      : 'border-stone-200 focus:border-[#0EA5A4] focus:ring-[#0EA5A4]/20'
                  }`}
                />
              </div>
              {validationErrors.amount && (
                <p className="text-rose-600 text-[10.5px] font-semibold mt-1">
                  {validationErrors.amount}
                </p>
              )}
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>Delivery Days Timeline*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={deliveryDays}
                  onChange={(e) => setDeliveryDays(Math.max(1, Math.min(60, Number(e.target.value))))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-slate-900 font-bold focus:outline-none focus:border-[#0EA5A4] focus:ring-2 focus:ring-[#0EA5A4]/20"
                />
                <span className="text-slate-500 font-semibold whitespace-nowrap">Days</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Timeline for creator to upload reel</p>
            </div>
          </div>

          {/* 3. Campaign Message & Brief */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-700 font-bold">
                Campaign Brief / Message (Optional)
              </label>
              <span className="text-[10px] text-slate-400">{message.length}/500</span>
            </div>
            <textarea
              value={message}
              maxLength={500}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe deliverables, key angles, tags, or styling requests for this product reel..."
              rows={3}
              className="w-full p-2.5 rounded-xl border border-stone-200 bg-white text-slate-900 focus:outline-none focus:border-[#0EA5A4] focus:ring-2 focus:ring-[#0EA5A4]/20"
            />
          </div>

          {/* Escrow Note Banner */}
          <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Escrow Protection Notice:</strong> Funds will be held in escrow once the creator accepts your tender. The request is valid for 7 days. Payment will be released to the creator upon reel approval.
            </p>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-stone-200 text-slate-600 font-bold hover:bg-stone-50 cursor-pointer transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isSubmitting ||
                approvedProducts.length === 0 ||
                selectedProductIds.length === 0
              }
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#0EA5A4] hover:from-[#115E59] hover:to-[#0F766E] text-white font-bold shadow-xs flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Sending Request...' : 'Send Tender Offer'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default SendTenderModal;
