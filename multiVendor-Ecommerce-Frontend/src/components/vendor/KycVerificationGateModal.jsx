// src/components/vendor/KycVerificationGateModal.jsx
import React from 'react';
import { createPortal } from 'react-dom';
import { ShieldAlert, Clock, AlertTriangle, ArrowRight, X, ShieldCheck } from 'lucide-react';

/**
 * KycVerificationGateModal
 * Intercepts vendor actions (like "+ Add Product") when their merchant KYC is not yet approved.
 *
 * Statuses:
 * - 'not_submitted': Vendor has not uploaded KYC proofs yet.
 * - 'pending': Vendor submitted KYC, waiting for admin approval ("your request is in pending").
 * - 'rejected': Admin rejected KYC, shows reason and "Re-submit your request" button.
 */
export const KycVerificationGateModal = ({
  isOpen,
  onClose,
  status = 'not_submitted', // 'not_submitted' | 'pending' | 'rejected'
  reason = '',
  onNavigateKyc,
}) => {
  if (!isOpen) return null;

  const contentMap = {
    not_submitted: {
      badge: 'Verification Required',
      badgeClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
      icon: ShieldAlert,
      iconColor: 'text-[#0F766E]',
      iconBg: 'bg-[#E6F7F6] border-[#0EA5A4]/30',
      title: 'Submit KYC to List Products',
      subtitle: 'Statutory merchant compliance required',
      description:
        'To ensure customer safety and vendor authenticity, all merchants must complete statutory KYC verification (PAN, Aadhaar, and settlement bank) before adding products to the marketplace.',
      actionLabel: 'Complete KYC Now',
      actionClass: 'bg-[#FF5A00] hover:bg-[#E04F00] text-white',
      showReason: false,
    },
    pending: {
      badge: 'Under Review',
      badgeClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
      icon: Clock,
      iconColor: 'text-amber-600',
      iconBg: 'bg-amber-50 border-amber-200',
      title: 'Your Request is in Pending',
      subtitle: 'Administrative approval in progress',
      description:
        'Your merchant KYC documents have been submitted and are currently in the verification queue. Once our administrative compliance team reviews and approves your account, you will be able to list and publish products.',
      actionLabel: 'Check KYC Status',
      actionClass: 'bg-[#FF5A00] hover:bg-[#E04F00] text-white',
      showReason: false,
    },
    rejected: {
      badge: 'Action Required',
      badgeClass: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
      icon: AlertTriangle,
      iconColor: 'text-rose-600',
      iconBg: 'bg-rose-50 border-rose-200',
      title: 'KYC Verification Rejected',
      subtitle: 'Documentation review flagged an issue',
      description:
        'Your KYC verification request was rejected by the administration. Please review the feedback below, correct your documents, and re-submit your application to enable product listing.',
      actionLabel: 'Re-submit your request',
      actionClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      showReason: true,
    },
  };

  const current = contentMap[status] || contentMap.not_submitted;
  const IconComponent = current.icon;

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans animate-fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-stone-200 overflow-hidden relative">
        {/* Header Close */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${current.badgeClass}`}
            >
              {current.badge}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 text-center space-y-4">
          <div
            className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border shadow-xs ${current.iconBg} ${current.iconColor}`}
          >
            <IconComponent className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              {current.title}
            </h3>
            <p className="text-xs text-slate-500">{current.subtitle}</p>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed text-left sm:text-center px-1">
            {current.description}
          </p>

          {/* Rejection Reason Card (if rejected) */}
          {current.showReason && (
            <div className="text-left bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 space-y-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700 block">
                Admin Rejection Note:
              </span>
              <p className="text-xs text-rose-900 leading-normal">
                {reason ||
                  'Mismatched documentation details or unclear identity scan. Please re-upload verified PAN and Aadhaar copies.'}
              </p>
            </div>
          )}

          {/* Pending Status Helper (if pending) */}
          {status === 'pending' && (
            <div className="text-left bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 space-y-1">
              <div className="flex items-center gap-2 text-amber-800 font-semibold text-xs">
                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Verification SLA: Within 24-48 business hours</span>
              </div>
              <p className="text-[11px] text-amber-700">
                You will receive a notification and your dashboard status will change to{' '}
                <strong className="text-amber-900">Approved • Merchant Active</strong> once cleared.
              </p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-4 sm:p-5 bg-stone-50 border-t border-stone-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-stone-200/70 transition-colors cursor-pointer"
          >
            Dismiss
          </button>
          <button
            type="button"
            onClick={onNavigateKyc}
            className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${current.actionClass}`}
          >
            <span>{current.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default KycVerificationGateModal;

