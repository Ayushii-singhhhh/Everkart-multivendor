// src/components/customer/VariantDrawer.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Check, AlertCircle, Loader2, ArrowRight, RefreshCw } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import SquashButton from '../common/SquashButton';
import {
  buildAttributeGroups,
  findBestMatchingEntry,
  getNormalizedVariantAttrs,
  getProductId,
  getVariantId,
  getVariantImage,
  getVariantMrp,
  getVariantPrice,
  isVariantOutOfStock,
} from '../../utils/variantUtils';

/**
 * Flipkart-style "Select variant" slide-in drawer (desktop right / mobile bottom-sheet).
 * Shared across Classic & Luxury stores.
 */
export const VariantDrawer = ({
  isOpen,
  product,
  variants = [],
  loadingVariants = false,
  fetchError = null,
  onRetryFetch,
  onClose,
  onConfirmVariant, // async (variant) => void (throws or rejects with string error message)
  onGoToCart,
  isVariantInCart,
}) => {
  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  const [selectedAttrs, setSelectedAttrs] = useState({});
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const { groups, variantAttrsList } = useMemo(
    () => buildAttributeGroups(variants),
    [variants]
  );

  // Initialize selection when drawer opens or product/variants load
  useEffect(() => {
    if (!isOpen) return;
    setSubmitError('');
    setSubmitting(false);

    if (variantAttrsList.length === 0) {
      setSelectedAttrs({});
      setSelectedVariantId('');
      return;
    }

    // Prefer product's defaultVariant if present and in stock, otherwise first in-stock variant
    const defId = getVariantId(product?.defaultVariant);
    const defaultEntry =
      variantAttrsList.find((e) => e.variantId === defId && !e.outOfStock) ||
      variantAttrsList.find((e) => !e.outOfStock) ||
      null;

    if (defaultEntry) {
      setSelectedAttrs({ ...defaultEntry.attrs });
      setSelectedVariantId(defaultEntry.variantId);
    } else {
      const first = variantAttrsList[0];
      setSelectedAttrs({ ...(first?.attrs || {}) });
      setSelectedVariantId('');
    }
  }, [isOpen, getProductId(product), variantAttrsList.length]);

  // Focus management + Escape key close + body scroll lock
  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose?.();
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const firstEl = focusables[0];
        const lastEl = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, submitting, onClose]);

  const activeVariant = useMemo(() => {
    if (!selectedVariantId) return variants[0] || product?.defaultVariant || null;
    return (
      variants.find((v) => getVariantId(v) === selectedVariantId) ||
      variants[0] ||
      product?.defaultVariant ||
      null
    );
  }, [variants, selectedVariantId, product]);

  const selectedOutOfStock = activeVariant ? isVariantOutOfStock(activeVariant) : false;
  const isSelectedValid = Boolean(
    selectedVariantId && activeVariant && !selectedOutOfStock
  );
  const selectedAlreadyInCart = Boolean(
    selectedVariantId && isVariantInCart?.(selectedVariantId)
  );

  const sellingPrice = getVariantPrice(activeVariant, product);
  const mrpPrice = getVariantMrp(activeVariant, product);
  const discountPercent =
    mrpPrice > sellingPrice && mrpPrice > 0
      ? Math.round(((mrpPrice - sellingPrice) / mrpPrice) * 100)
      : 0;
  const displayImage = getVariantImage(activeVariant, product);
  const brandName = product?.brand || product?.designer || product?.vendorName || '';
  const productName = product?.name || product?.title || 'Product';

  const handleSelectOption = (attrKey, attrValue) => {
    setSubmitError('');
    const nextAttrs = { ...selectedAttrs, [attrKey]: attrValue };
    const matched = findBestMatchingEntry(variantAttrsList, nextAttrs, attrKey);

    if (matched) {
      setSelectedAttrs(getNormalizedVariantAttrs(matched.variant));
      setSelectedVariantId(matched.outOfStock ? '' : matched.variantId);
    } else {
      setSelectedAttrs(nextAttrs);
      setSelectedVariantId('');
    }
  };

  const handleContinue = async () => {
    if (submitting || loadingVariants) return;
    if (selectedAlreadyInCart) {
      onClose?.();
      onGoToCart?.();
      return;
    }
    if (!isSelectedValid || !activeVariant) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      await onConfirmVariant?.(activeVariant);
    } catch (err) {
      const msg =
        typeof err === 'string'
          ? err
          : err?.response?.data?.message || err?.message || 'Unable to add item to cart.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[95] flex justify-end items-end sm:items-stretch">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity"
        onClick={() => {
          if (!submitting) onClose?.();
        }}
        aria-hidden="true"
      />

      {/* Drawer Panel: Bottom sheet on mobile, right drawer on desktop */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="variant-drawer-title"
        className="relative z-10 w-full sm:w-[420px] sm:max-w-[92vw] max-h-[88vh] sm:max-h-full sm:h-full bg-white text-stone-900 shadow-2xl rounded-t-2xl sm:rounded-none flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 shrink-0">
          <h2
            id="variant-drawer-title"
            className="text-base font-bold text-stone-900 tracking-tight"
          >
            Select variant
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => !submitting && onClose?.()}
            disabled={submitting}
            aria-label="Close variant drawer"
            className="min-w-[44px] min-h-[44px] rounded-full text-stone-500 hover:text-stone-900 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Summary Header */}
        <div className="flex items-center gap-3.5 px-5 py-4 bg-stone-50/70 border-b border-stone-200/80 shrink-0">
          <img
            src={displayImage}
            alt={productName}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src =
                'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
            }}
            className="w-16 h-16 rounded-xl object-cover border border-stone-200 bg-white shrink-0"
          />
          <div className="min-w-0 flex-1">
            {brandName && (
              <p className="text-[10px] font-mono uppercase tracking-wider text-stone-500 truncate">
                {brandName}
              </p>
            )}
            <p className="text-sm font-semibold text-stone-900 line-clamp-2 leading-snug">
              {productName}
            </p>
            <div className="flex items-baseline flex-wrap gap-2 mt-1">
              <span className="text-base font-bold text-stone-950">
                {formatCurrency(sellingPrice)}
              </span>
              {mrpPrice > sellingPrice && (
                <span className="text-xs text-stone-400 line-through">
                  {formatCurrency(mrpPrice)}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="text-[11px] font-bold text-emerald-700">
                  {discountPercent}% off
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Body: Attribute Chips */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {loadingVariants ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-stone-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#2A160E]" />
              <span className="text-xs font-medium">Loading variants...</span>
            </div>
          ) : fetchError ? (
            <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 space-y-2.5">
              <div className="flex items-start gap-2 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fetchError}</span>
              </div>
              {onRetryFetch && (
                <button
                  type="button"
                  onClick={onRetryFetch}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
              )}
            </div>
          ) : groups.length === 0 ? (
            <p className="text-xs text-stone-500">No selectable variants available.</p>
          ) : (
            groups.map((group) => (
              <div key={group.key} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-700">
                    {group.label}
                  </span>
                  {selectedAttrs[group.key] && (
                    <span className="text-xs font-semibold text-stone-900">
                      {selectedAttrs[group.key]}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {group.options.map((opt) => {
                    const isSelected = selectedAttrs[group.key] === opt.value;

                    // Determine exact variant when clicking this option given other selections
                    const candidateMatch = findBestMatchingEntry(
                      variantAttrsList,
                      { ...selectedAttrs, [group.key]: opt.value },
                      group.key
                    );
                    const isDisabled = !opt.hasAnyInStock || (candidateMatch && candidateMatch.outOfStock && !opt.hasAnyInStock);
                    const chipInCart =
                      groups.length === 1
                        ? opt.variantIds.some((vid) => isVariantInCart?.(vid))
                        : candidateMatch
                        ? isVariantInCart?.(candidateMatch.variantId)
                        : opt.variantIds.some((vid) => isVariantInCart?.(vid));

                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isDisabled}
                        aria-disabled={isDisabled}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectOption(group.key, opt.value)}
                        className={`relative px-3.5 py-2 rounded-lg border text-xs font-semibold transition-all flex items-center gap-1.5 ${
                          isDisabled
                            ? 'border-stone-200 bg-stone-100 text-stone-400 line-through cursor-not-allowed opacity-70'
                            : isSelected
                            ? 'border-[#2A160E] bg-[#FF5A00] text-white shadow-xs cursor-pointer'
                            : 'border-stone-300 bg-white text-stone-800 hover:border-stone-500 cursor-pointer'
                        }`}
                      >
                        <span>{opt.value}</span>
                        {chipInCart && (
                          <span
                            title="In cart"
                            className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-emerald-500 text-white'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5" />
                            <span>In cart</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}

          {/* Selected Variant Stock / Cart Notice */}
          {!loadingVariants && !fetchError && activeVariant && selectedOutOfStock && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>This variant is currently out of stock. Please choose another option.</span>
            </div>
          )}

          {/* Backend submission error (keeps drawer open) */}
          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-5 py-4 border-t border-stone-200 bg-white shrink-0">
          {selectedAlreadyInCart ? (
            <SquashButton
              onClick={handleContinue}
              className="w-full rounded-xl"
              surfaceClassName="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>Go to Cart</span>
              <ArrowRight className="w-4 h-4" />
            </SquashButton>
          ) : (
            <SquashButton
              onClick={handleContinue}
              disabled={!isSelectedValid || loadingVariants || submitting}
              loading={submitting}
              className="w-full rounded-xl"
              surfaceClassName={`w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                !isSelectedValid || loadingVariants || submitting
                  ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                  : 'bg-[#FF5A00] hover:bg-[#E04F00] text-white cursor-pointer shadow-sm'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Adding to Cart...</span>
                </>
              ) : (
                <span>Continue</span>
              )}
            </SquashButton>
          )}
        </div>
      </div>
    </div>
  );
};

export default VariantDrawer;
