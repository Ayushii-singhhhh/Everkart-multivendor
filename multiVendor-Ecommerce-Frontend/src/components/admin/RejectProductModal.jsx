// src/components/admin/RejectProductModal.jsx
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Loader2, X, XCircle } from 'lucide-react';

const MIN_REASON_LENGTH = 10;

/**
 * Shared "Reject product" confirmation modal requiring a rejection reason (>= 10 chars).
 * Keeps modal open and renders real backend errors inline on failure.
 */
export const RejectProductModal = ({
  isOpen,
  productName = '',
  isSubmitting = false,
  apiError = '',
  onClose,
  onConfirm, // async (reason: string) => void
}) => {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setValidationError('');
    }
  }, [isOpen, productName]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const trimmedLength = reason.trim().length;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = reason.trim();
    if (!trimmed) {
      setValidationError('Rejection reason is required.');
      return;
    }
    if (trimmed.length < MIN_REASON_LENGTH) {
      setValidationError(`Please enter at least ${MIN_REASON_LENGTH} characters.`);
      return;
    }

    setValidationError('');
    onConfirm?.(trimmed);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans"
      onClick={() => !isSubmitting && onClose?.()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-product-modal-title"
        className="w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden animate-fade-in"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-rose-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <XCircle className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 id="reject-product-modal-title" className="text-sm font-bold">
                Reject product
              </h3>
              {productName && (
                <p className="text-[11px] text-rose-100 truncate max-w-[260px]">
                  {productName}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onClose?.()}
            aria-label="Close reject modal"
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5">
          <p className="text-xs text-slate-600 leading-relaxed">
            Provide a clear reason so the vendor or curator knows what needs to be fixed before resubmitting.
          </p>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="product-rejection-reason"
                className="block text-xs font-bold text-slate-800"
              >
                Rejection reason <span className="text-rose-600">*</span>
              </label>
              <span
                className={`text-[10.5px] font-mono ${
                  trimmedLength >= MIN_REASON_LENGTH ? 'text-emerald-600' : 'text-slate-400'
                }`}
              >
                {trimmedLength}/{MIN_REASON_LENGTH} min chars
              </span>
            </div>

            <textarea
              id="product-rejection-reason"
              rows={4}
              value={reason}
              disabled={isSubmitting}
              onChange={(e) => {
                setReason(e.target.value);
                if (validationError) setValidationError('');
              }}
              placeholder="e.g., Product images are blurry and description is missing material specifications..."
              className={`w-full px-3.5 py-2.5 bg-stone-50 border rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 resize-none disabled:opacity-60 ${
                validationError
                  ? 'border-rose-400 focus:ring-rose-500'
                  : 'border-stone-200 focus:ring-rose-500'
              }`}
              autoFocus
            />

            {validationError && (
              <p role="alert" className="mt-1.5 text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{validationError}</span>
              </p>
            )}
          </div>

          {apiError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{apiError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onClose?.()}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Rejecting...</span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5" />
                <span>Confirm Reject</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

export default RejectProductModal;
