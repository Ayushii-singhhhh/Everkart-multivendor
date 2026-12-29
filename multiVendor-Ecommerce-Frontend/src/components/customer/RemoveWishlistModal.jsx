// src/components/customer/RemoveWishlistModal.jsx
import React from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X, Heart } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export const RemoveWishlistModal = ({
  isOpen,
  onClose,
  onConfirm,
  product,
}) => {
  if (!isOpen || !product) return null;

  const name = product.name || product.title || 'Luxury Product';
  const brand = product.brand || 'Exclusive Atelier';
  const price = product.price || product.sellingPrice || product.mrp || 0;
  const image =
    product.image ||
    product.img ||
    product.thumbnail ||
    (Array.isArray(product.images) ? (typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.url) : null) ||
    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80';

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden transform transition-all p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
              <Heart className="w-4 h-4 fill-rose-600" />
            </div>
            <h3 className="font-bold text-sm text-slate-900">Remove from Wishlist</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist confirmation"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Product Preview Card */}
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-stone-50 border border-stone-200/80">
          <img
            src={image}
            alt={name}
            className="w-12 h-12 rounded-lg object-cover bg-white border border-stone-200 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block truncate">
              {brand}
            </span>
            <p className="text-xs font-bold text-slate-800 truncate">{name}</p>
            {price > 0 && (
              <p className="text-xs font-semibold text-slate-600 mt-0.5">
                {formatCurrency(price)}
              </p>
            )}
          </div>
        </div>

        {/* Confirmation Question */}
        <p className="text-xs text-slate-600 leading-relaxed">
          Are you sure you want to remove this piece from your personal wishlist? You can add it back anytime.
        </p>

        {/* Modal Buttons: Cancel and Confirm (>=44px, separated cleanly) */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs inline-flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Confirm Remove</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default RemoveWishlistModal;

