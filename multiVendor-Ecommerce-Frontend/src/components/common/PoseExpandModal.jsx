// src/components/common/PoseExpandModal.jsx
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { X, ArrowRight, Zap, Sparkles, Star } from 'lucide-react';
import { useAppSelector } from '../../hooks/reduxHooks';
import { formatCurrency } from '../../utils/formatters';
import ProductCartButton from '../customer/ProductCartButton';
import SquashButton from './SquashButton';

export const capitalizeFirst = (val) => {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

const isLuxuryBrandLabel = (label) =>
  /^(luxe atelier|exclusive atelier|luxury partner|luxury atelier|luxury vault|luxury product|luxury article)$/i.test(
    String(label || '').trim()
  );

const HARDCODED_BOILERPLATE_DESCRIPTIONS = new Set([
  'exquisite luxury craftsmanship with provenance documentation.',
  'hand-finished luxury article constructed using certified haute horlogerie/metallurgy standards.',
]);

export const sanitizeProductDescription = (desc) => {
  if (typeof desc !== 'string') return '';
  const trimmed = desc.trim();
  if (!trimmed) return '';
  if (HARDCODED_BOILERPLATE_DESCRIPTIONS.has(trimmed.toLowerCase())) {
    return '';
  }
  return trimmed;
};

/**
 * Reusable Pose-to-Pose quick view modal powered by Framer Motion geometry FLIP.
 *
 * Poses:
 *  1. Compact: clicked card image rect in the grid (`sourceRect`)
 *  2. Intermediate -> Expanded: floating `object-cover` hero layer smoothly translates
 *     to center & grows from compact card size to expanded image slot (~400ms ease-out),
 *     never stretching or distorting aspect ratio.
 *  3. Details fade in smoothly once the hero image arrives, then shrink back to the
 *     compact card on close (X button, backdrop click, or Escape).
 */
export const PoseExpandModal = ({
  isOpen,
  item,
  sourceRect,
  sourceElRef,
  returnFocusRef,
  theme = 'classic', // 'classic' | 'luxury'
  storeLabel,
  sectionLabel,
  onClose,
}) => {
  const prefersReduced = useReducedMotion();

  const dialogRef = useRef(null);
  const heroSlotRef = useRef(null);
  const closeBtnRef = useRef(null);
  const closeFallbackTimerRef = useRef(null);

  // 'idle' | 'opening' | 'open' | 'closing'
  const [motionPhase, setMotionPhase] = useState('idle');
  const [flightTargetRect, setFlightTargetRect] = useState(null);
  const [closingFlight, setClosingFlight] = useState(null); // { from, to }
  const [imgError, setImgError] = useState(false);

  const authModalOpen = useAppSelector((state) => Boolean(state.auth?.authModalOpen));

  const isLuxury = theme === 'luxury';
  const isCategory = item?.kind === 'category';

  const resolvedStoreLabel = storeLabel || (isLuxury ? 'Luxury Store' : 'Classic Store');
  const resolvedSectionLabel = sectionLabel || (isCategory ? 'Our Categories' : '');
  const headerEyebrow = [resolvedStoreLabel, resolvedSectionLabel].filter(Boolean).join(' · ');

  const rawBrand = item?.brand ? String(item.brand).trim() : '';
  const displayBrand = !isLuxury && isLuxuryBrandLabel(rawBrand) ? '' : rawBrand;
  const displayCategory =
    !isLuxury && isLuxuryBrandLabel(item?.category) ? '' : (item?.category || '');
  const cleanDescription = sanitizeProductDescription(item?.description);

  const clearCloseTimer = useCallback(() => {
    if (closeFallbackTimerRef.current) {
      clearTimeout(closeFallbackTimerRef.current);
      closeFallbackTimerRef.current = null;
    }
  }, []);

  const finalizeClose = useCallback(() => {
    clearCloseTimer();
    setMotionPhase('idle');
    setFlightTargetRect(null);
    setClosingFlight(null);
    onClose?.();

    const focusTarget = returnFocusRef?.current;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      requestAnimationFrame(() => {
        try {
          focusTarget.focus({ preventScroll: true });
        } catch {
          focusTarget.focus();
        }
      });
    }
  }, [clearCloseTimer, onClose, returnFocusRef]);

  // Measure target hero slot once synchronously on open (never re-runs on parent re-renders)
  useLayoutEffect(() => {
    if (!isOpen || !item?.id) {
      setMotionPhase('idle');
      setFlightTargetRect(null);
      setClosingFlight(null);
      return undefined;
    }

    setImgError(false);
    setClosingFlight(null);

    if (prefersReduced || !sourceRect || sourceRect.width <= 0 || sourceRect.height <= 0) {
      setMotionPhase('open');
      return undefined;
    }

    const slotEl = heroSlotRef.current;
    if (slotEl) {
      const rect = slotEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFlightTargetRect({
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        });
        setMotionPhase('opening');
        return undefined;
      }
    }

    setMotionPhase('open');
    return undefined;
  }, [isOpen, item?.id, prefersReduced, sourceRect]);

  // Auto-close immediately if LoginModal opens on top (z-50)
  useEffect(() => {
    if (isOpen && authModalOpen) {
      finalizeClose();
    }
  }, [isOpen, authModalOpen, finalizeClose]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  const handleClose = useCallback(() => {
    if (!isOpen || motionPhase === 'closing') return;

    if (prefersReduced) {
      setMotionPhase('closing');
      clearCloseTimer();
      closeFallbackTimerRef.current = setTimeout(finalizeClose, 180);
      return;
    }

    const liveReturnRect = sourceElRef?.current?.getBoundingClientRect?.();
    const destRect =
      liveReturnRect && liveReturnRect.width > 0 && liveReturnRect.height > 0
        ? {
          left: liveReturnRect.left,
          top: liveReturnRect.top,
          width: liveReturnRect.width,
          height: liveReturnRect.height,
        }
        : sourceRect;

    const liveHeroRect = heroSlotRef.current?.getBoundingClientRect?.();
    const fromRect =
      liveHeroRect && liveHeroRect.width > 0 && liveHeroRect.height > 0
        ? {
          left: liveHeroRect.left,
          top: liveHeroRect.top,
          width: liveHeroRect.width,
          height: liveHeroRect.height,
        }
        : flightTargetRect;

    if (fromRect && destRect && destRect.width > 0 && destRect.height > 0) {
      setClosingFlight({ from: fromRect, to: destRect });
      setMotionPhase('closing');
      clearCloseTimer();
      closeFallbackTimerRef.current = setTimeout(finalizeClose, 420);
    } else {
      finalizeClose();
    }
  }, [
    isOpen,
    motionPhase,
    prefersReduced,
    sourceElRef,
    sourceRect,
    flightTargetRect,
    clearCloseTimer,
    finalizeClose,
  ]);

  // Body scroll lock, Escape key, and focus trap inside dialog
  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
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

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, handleClose]);

  if (!isOpen || !item || typeof document === 'undefined') return null;

  const formattedPrice =
    typeof item.displayPrice === 'string' && item.displayPrice.trim()
      ? item.displayPrice
      : typeof item.price === 'number' && item.price > 0
        ? formatCurrency(item.price)
        : item.price || '';

  const formattedTitle = capitalizeFirst(item.title);
  const subMetaLabel = [displayBrand, displayCategory].filter(Boolean).join(' · ');

  const isOpeningFlight = motionPhase === 'opening' && Boolean(flightTargetRect && sourceRect);
  const isClosingFlight = motionPhase === 'closing' && Boolean(closingFlight);
  const isFlying = isOpeningFlight || isClosingFlight;
  const detailsReady = motionPhase === 'open';

  const renderHeroMedia = (className = 'w-full h-full object-cover') =>
    item.image && !imgError ? (
      <img
        src={item.image}
        alt={formattedTitle}
        onError={() => setImgError(true)}
        className={className}
      />
    ) : (
      <div
        className={`w-full h-full flex flex-col items-center justify-center p-6 text-center ${isLuxury ? 'bg-[#FF5A00] text-[#FAF7F2]' : 'bg-[#FF5A00] text-white'
          }`}
      >
        <Sparkles
          className={`w-8 h-8 mb-2 ${isLuxury ? 'text-[#C5A25D]' : 'text-amber-300'}`}
          aria-hidden="true"
        />
        <span className={`text-base font-semibold tracking-wide ${isLuxury ? 'font-serif' : 'font-sans'}`}>
          {formattedTitle}
        </span>
      </div>
    );

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-6 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pose-expand-title"
    >
      {/* Dimmed Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: motionPhase === 'closing' ? 0 : 1 }}
        transition={{
          duration: prefersReduced ? 0.16 : motionPhase === 'closing' ? 0.32 : 0.28,
          ease: 'easeOut',
        }}
        onClick={handleClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[3px]"
        aria-hidden="true"
      />

      {/* Modal Card Surface */}
      <motion.div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0 }}
        animate={
          motionPhase === 'closing'
            ? { opacity: 0 }
            : { opacity: motionPhase === 'open' || flightTargetRect || prefersReduced ? 1 : 0 }
        }
        transition={{
          duration: prefersReduced ? 0.18 : motionPhase === 'closing' ? 0.2 : 0.24,
          delay: prefersReduced || motionPhase === 'closing' ? 0 : 0.16,
          ease: 'easeOut',
        }}
        className={`relative z-10 w-full sm:max-w-3xl max-h-[94dvh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-3xl shadow-2xl border overflow-hidden font-sans ${isLuxury
          ? 'bg-[#FAF7F2] border-[#C5A25D]/40'
          : 'bg-white border-stone-200/90'
          }`}
      >
        {/* Close (X) Button */}
        <button
          ref={closeBtnRef}
          type="button"
          onClick={handleClose}
          aria-label="Close expanded view"
          className={`absolute top-3 right-3 sm:top-4 sm:right-4 z-30 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shadow-sm cursor-pointer border ${isLuxury
            ? 'bg-[#FAF7F2]/95 hover:bg-[#FF5A00] text-[#1E0D05] hover:text-[#C5A25D] border-[#C5A25D]/35'
            : 'bg-white/95 hover:bg-[#FF5A00] text-stone-700 hover:text-white border-stone-200'
            }`}
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Scrollable Content Grid */}
        <div className="overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 p-4 sm:p-6">
          {/* Left / Top: Large Hero Image Slot */}
          <div className="md:col-span-6 flex items-center justify-center">
            <div
              ref={heroSlotRef}
              className={`relative w-full aspect-square rounded-2xl overflow-hidden flex items-center justify-center ${isLuxury
                ? 'bg-[#ECE6DC] border border-[#C5A25D]/25'
                : 'bg-[#FAF8F5] border border-stone-200/70'
                }`}
            >
              <div className={`w-full h-full ${isFlying ? 'opacity-0' : 'opacity-100'}`}>
                {renderHeroMedia()}
              </div>

              {item.badgeType && !isFlying && (
                <span
                  className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase shadow-sm ${isLuxury
                    ? 'bg-[#FF5A00] text-[#C5A25D] font-mono border border-[#C5A25D]/40'
                    : 'bg-[#FF5A00] text-white font-sans'
                    }`}
                >
                  {item.badgeType}
                </span>
              )}
            </div>
          </div>

          {/* Right / Bottom: Details & Actions fade in AFTER image arrives */}
          <motion.div
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            animate={
              detailsReady || prefersReduced
                ? { opacity: motionPhase === 'closing' ? 0 : 1, y: 0 }
                : { opacity: 0, y: 8 }
            }
            transition={{
              duration: prefersReduced ? 0.14 : motionPhase === 'closing' ? 0.12 : 0.22,
              ease: 'easeOut',
            }}
            className={`md:col-span-6 flex flex-col justify-center space-y-3.5 ${!detailsReady && !prefersReduced ? 'pointer-events-none' : ''
              }`}
          >
            <div className="space-y-2 pr-8 md:pr-9">
              {headerEyebrow && (
                <p
                  className={`text-[11px] uppercase tracking-[0.16em] font-semibold ${isLuxury
                    ? 'font-mono text-[#735E47]'
                    : 'font-sans text-[#0A1128]/75'
                    }`}
                >
                  {headerEyebrow}
                </p>
              )}

              <h2
                id="pose-expand-title"
                className={`text-xl sm:text-2xl font-bold leading-snug ${isLuxury
                  ? 'font-serif text-[#1D1B18]'
                  : 'font-sans text-gray-950'
                  }`}
              >
                {formattedTitle}
              </h2>

              {subMetaLabel && (
                <p
                  className={`text-xs font-medium ${isLuxury ? 'font-mono text-[#735E47]' : 'font-sans text-stone-500'
                    }`}
                >
                  {subMetaLabel}
                </p>
              )}

              {!isCategory && formattedPrice && (
                <div className="flex flex-wrap items-baseline gap-2.5 pt-0.5">
                  <span
                    className={`text-xl sm:text-2xl font-bold ${isLuxury ? 'font-poppins text-[#1E0D05]' : 'font-sans text-gray-950'
                      }`}
                  >
                    {formattedPrice}
                  </span>
                  {item.originalPrice && item.originalPrice > item.price && (
                    <span className="text-sm text-stone-400 line-through">
                      {formatCurrency(item.originalPrice)}
                    </span>
                  )}
                  {item.discountPercent > 0 && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {item.discountPercent}% OFF
                    </span>
                  )}
                </div>
              )}

              {!isCategory && Number(item.reviews) > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-stone-500">
                  <Star className="w-3.5 h-3.5 fill-[#C5A25D] text-[#C5A25D]" aria-hidden="true" />
                  <span className="font-semibold text-stone-800">
                    {Number(item.rating || 5).toFixed(1)}
                  </span>
                  <span>({item.reviews} reviews)</span>
                </div>
              )}

              {cleanDescription && (
                <p
                  className={`text-xs sm:text-sm leading-relaxed line-clamp-3 pt-0.5 ${isLuxury ? 'text-[#5C544B] font-sans' : 'text-stone-600 font-sans'
                    }`}
                >
                  {cleanDescription}
                </p>
              )}
            </div>

            {isCategory ? (
              <div className="pt-3 border-t border-stone-200/80">
                <Link
                  to={item.detailLink}
                  onClick={() => finalizeClose()}
                  className={`w-full min-h-[48px] rounded-xl px-5 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-md ${isLuxury
                    ? 'bg-[#FF5A00] hover:bg-[#C5A25D] text-[#FAF7F2] hover:text-[#1E0D05] font-mono'
                    : 'bg-[#FF5A00] hover:bg-[#162244] text-white font-sans'
                    }`}
                >
                  <span>Shop this category</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 pt-3 border-t border-stone-200/80">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <ProductCartButton
                    variant="detail"
                    inCart={Boolean(item.inCart)}
                    loading={Boolean(item.loadingCart)}
                    outOfStock={Boolean(item.outOfStock)}
                    onClick={() => item.onAddToCart?.()}
                    idleLabel="Add to Cart"
                    className="w-full min-h-[48px]"
                    surfaceClassName={
                      isLuxury && !item.inCart && !item.outOfStock
                        ? '!bg-[#FF5A00] hover:!bg-[#2F180E] !text-[#FAF7F2] font-mono uppercase tracking-wider !text-xs min-h-[48px]'
                        : !isLuxury && !item.inCart && !item.outOfStock
                          ? '!bg-[#FF5A00] hover:!bg-[#162244] !text-white py-3 text-xs sm:text-sm font-sans min-h-[48px]'
                          : 'py-3 text-xs sm:text-sm min-h-[48px]'
                    }
                  />

                  <SquashButton
                    onClick={() => {
                      finalizeClose();
                      item.onBuyNow?.();
                    }}
                    className="w-full min-h-[48px] rounded-xl"
                    surfaceClassName={`w-full min-h-[48px] rounded-xl py-3 px-4 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs ${isLuxury
                      ? 'bg-[#C5A25D] hover:bg-[#D4B370] text-[#1E0D05] font-mono uppercase tracking-wider'
                      : 'bg-[#FAF8F5] hover:bg-stone-200 text-[#0A1128] border border-stone-300 font-sans'
                      }`}
                    title="Buy Now"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Buy Now</span>
                  </SquashButton>
                </div>

                {item.detailLink && (
                  <Link
                    to={item.detailLink}
                    state={item.detailState}
                    onClick={() => finalizeClose()}
                    className={`w-full min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${isLuxury
                      ? 'border-[#C5A25D]/40 text-[#1E0D05] hover:bg-[#FF5A00]/5 font-mono uppercase tracking-wider'
                      : 'border-stone-200 text-[#0A1128] hover:text-black hover:bg-[#FAF8F5] font-sans'
                      }`}
                  >
                    <span>View full details</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* Shared Floating FLIP Hero Image Layer (animates x, y, width, height without stretching) */}
      {!prefersReduced && isOpeningFlight && sourceRect && flightTargetRect && (
        <motion.div
          key={`open-flight-${item.id}`}
          style={{ left: 0, top: 0 }}
          className="fixed z-20 overflow-hidden shadow-2xl pointer-events-none"
          initial={{
            x: sourceRect.left,
            y: sourceRect.top,
            width: sourceRect.width,
            height: sourceRect.height,
            borderRadius: 12,
          }}
          animate={{
            x: flightTargetRect.left,
            y: flightTargetRect.top,
            width: flightTargetRect.width,
            height: flightTargetRect.height,
            borderRadius: 16,
          }}
          transition={{
            duration: 0.4,
            ease: [0.16, 1, 0.3, 1],
          }}
          onAnimationComplete={() => {
            setMotionPhase((prev) => (prev === 'opening' ? 'open' : prev));
          }}
        >
          {renderHeroMedia()}
        </motion.div>
      )}

      {!prefersReduced && isClosingFlight && closingFlight && (
        <motion.div
          key={`close-flight-${item.id}`}
          style={{ left: 0, top: 0 }}
          className="fixed z-20 overflow-hidden shadow-2xl pointer-events-none"
          initial={{
            x: closingFlight.from.left,
            y: closingFlight.from.top,
            width: closingFlight.from.width,
            height: closingFlight.from.height,
            borderRadius: 16,
            opacity: 1,
          }}
          animate={{
            x: closingFlight.to.left,
            y: closingFlight.to.top,
            width: closingFlight.to.width,
            height: closingFlight.to.height,
            borderRadius: 12,
            opacity: 0.9,
          }}
          transition={{
            duration: 0.38,
            ease: [0.22, 1, 0.36, 1],
          }}
          onAnimationComplete={finalizeClose}
        >
          {renderHeroMedia()}
        </motion.div>
      )}
    </div>,
    document.body
  );
};

export default PoseExpandModal;
