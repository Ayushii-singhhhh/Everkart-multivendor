// src/components/common/LoginRequiredModal.jsx
import React from 'react';
import { createPortal } from 'react-dom';
import { LogIn, X, KeyRound } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

/**
 * Reusable LoginRequiredModal
 * 
 * Props:
 * - isOpen: boolean
 * - onClose: () => void
 * - title?: string
 * - message?: string
 * - onConfirm?: () => void (optional custom handler before navigating)
 */
export const LoginRequiredModal = ({
  isOpen,
  onClose,
  title = 'Please log in first',
  message = 'You need to be logged in to add items to your cart or wishlist.',
  onConfirm,
}) => {
  const { openLoginModal } = useAuth();

  if (!isOpen || typeof document === 'undefined') return null;

  const handleLoginClick = () => {
    if (onConfirm) onConfirm();
    onClose();
    openLoginModal('signin');
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-required-title"
      className="fixed inset-0 z-[9999999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm bg-[#FDFBF7] rounded-3xl shadow-[0_24px_60px_rgba(20,12,8,0.35)] border border-[#C5A25D]/30 overflow-hidden transform transition-all p-7 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Top Gold Accent */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#2A160E] via-[#C5A25D] to-[#2A160E]" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-2 right-2 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer"
        >
          <span className="w-8 h-8 rounded-full bg-stone-100/90 hover:bg-stone-200 text-stone-500 hover:text-stone-900 flex items-center justify-center transition-colors">
            <X className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        {/* Luxury Icon Badge */}
        <div className="relative w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#FAF3E0] to-[#F2E2B8] border border-[#C5A25D]/45 ring-4 ring-[#C5A25D]/15 text-[#2A160E] flex items-center justify-center shadow-sm">
          <KeyRound className="w-6 h-6 text-[#2A160E]" />
        </div>

        {/* Title & Message */}
        <h3
          id="login-required-title"
          className="font-serif font-bold text-xl text-[#1E0D05] tracking-tight"
        >
          {title}
        </h3>
        <p className="font-sans text-xs text-stone-500 mt-1.5 leading-relaxed max-w-[260px] mx-auto">
          {message}
        </p>

        {/* Buttons */}
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-stone-700 bg-white hover:bg-stone-100 border border-stone-200 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleLoginClick}
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#FF5A00] hover:bg-[#E04F00] transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
          >
            <LogIn className="w-3.5 h-3.5 text-[#D4B26A]" />
            <span>Sign In</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default LoginRequiredModal;
