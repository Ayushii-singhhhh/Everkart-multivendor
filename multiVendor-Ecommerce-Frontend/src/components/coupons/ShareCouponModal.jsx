// src/components/coupons/ShareCouponModal.jsx
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Send, Mail, Phone, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import {
  formatCouponOfferText,
  getCouponErrorMessage,
  mapCouponValidationErrors,
  parseShareRecipients,
} from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';

/**
 * Shared modal to share a coupon by emails and/or phones (max 50 each).
 * Used across Admin, Vendor, Influencer, and Customer Promoter coupon pages.
 */
const SHARE_MODAL_BTN_THEME = {
  vendor: 'bg-[#FF5A00] hover:bg-[#0D5F58] text-white',
  influencer: 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:opacity-95 text-white shadow-sm shadow-rose-500/20',
  promoter: 'bg-stone-900 hover:bg-black text-white',
  admin: 'bg-[#FF5A00] hover:bg-black text-white',
};

export default function ShareCouponModal({
  isOpen,
  coupon,
  onClose,
  onShare, // async (couponId, { emails, phones }) => response
  themeVariant = 'admin',
}) {
  const [emailsInput, setEmailsInput] = useState('');
  const [phonesInput, setPhonesInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [resultInfo, setResultInfo] = useState(null);

  if (!isOpen || !coupon) return null;

  const couponId = coupon._id || coupon.id || coupon.couponId;

  const handleClose = () => {
    if (submitting) return;
    setEmailsInput('');
    setPhonesInput('');
    setErrorMsg('');
    setFieldErrors({});
    setResultInfo(null);
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});
    setResultInfo(null);

    const emails = parseShareRecipients(emailsInput);
    const phones = parseShareRecipients(phonesInput);

    if (emails.length === 0 && phones.length === 0) {
      setErrorMsg('Send at least one email or phone number.');
      return;
    }
    if (emails.length > 50) {
      setFieldErrors((prev) => ({ ...prev, emails: 'Maximum 50 emails allowed per share.' }));
      return;
    }
    if (phones.length > 50) {
      setFieldErrors((prev) => ({ ...prev, phones: 'Maximum 50 phone numbers allowed per share.' }));
      return;
    }

    const payload = {};
    if (emails.length > 0) payload.emails = emails;
    if (phones.length > 0) payload.phones = phones;

    setSubmitting(true);
    try {
      const res = await onShare(couponId, payload);
      const data = res?.data || res || {};
      const usersFound = Number(data.usersFound ?? 0);
      const newlyShared = Number(data.newlyShared ?? 0);

      setResultInfo({
        usersFound,
        newlyShared,
        message: res?.message || 'Coupon shared',
      });
      toast.success(
        `${usersFound} user(s) found, ${newlyShared} newly shared.`,
        `Coupon ${coupon.code} Shared`
      );
      setEmailsInput('');
      setPhonesInput('');
    } catch (err) {
      const mapped = mapCouponValidationErrors(err);
      if (Object.keys(mapped).length > 0) {
        setFieldErrors(mapped);
      }
      const msg = getCouponErrorMessage(err, 'Failed to share coupon.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-[#FAF9F7]">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Share Coupon</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              <span className="font-mono font-bold text-slate-800">{coupon.code}</span>
              {' • '}
              <span>{formatCouponOfferText(coupon)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resultInfo && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <div>
                <p className="font-bold">{resultInfo.message}</p>
                <p className="text-[11px] mt-0.5">
                  Users found: <strong>{resultInfo.usersFound}</strong> · Newly shared:{' '}
                  <strong>{resultInfo.newlyShared}</strong>
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>Customer Emails (up to 50)</span>
              </span>
              <span className="text-[10px] font-normal text-slate-400">Comma or newline separated</span>
            </label>
            <textarea
              rows={3}
              value={emailsInput}
              onChange={(e) => setEmailsInput(e.target.value)}
              disabled={submitting}
              placeholder="rahul@gmail.com, priya@gmail.com"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:border-stone-400 focus:outline-none text-xs"
            />
            {fieldErrors.emails && (
              <p className="text-[11px] text-rose-600 font-medium">{fieldErrors.emails}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>Customer Phones (up to 50)</span>
              </span>
              <span className="text-[10px] font-normal text-slate-400">Comma or newline separated</span>
            </label>
            <textarea
              rows={2}
              value={phonesInput}
              onChange={(e) => setPhonesInput(e.target.value)}
              disabled={submitting}
              placeholder="9999999999, 9876543210"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:border-stone-400 focus:outline-none text-xs"
            />
            {fieldErrors.phones && (
              <p className="text-[11px] text-rose-600 font-medium">{fieldErrors.phones}</p>
            )}
          </div>

          <p className="text-[11px] text-slate-500">
            At least one email or phone is required. Only active, existing users will receive this coupon in their list.
          </p>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-stone-100">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all ${
                SHARE_MODAL_BTN_THEME[themeVariant] || SHARE_MODAL_BTN_THEME.admin
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sharing...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Share Coupon</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
