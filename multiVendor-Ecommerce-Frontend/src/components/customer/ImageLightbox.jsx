// src/components/customer/ImageLightbox.jsx
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * Multi-image product preview lightbox.
 * Fits any aspect ratio tightly inside the viewport without cropping or black side bars,
 * supports keyboard navigation (Esc, Left/Right), touch swipe, thumbnail strip, and scroll lock.
 */
export const ImageLightbox = ({
  isOpen = false,
  images = [],
  initialIndex = 0,
  alt = 'Product preview',
  onClose,
}) => {
  const safeImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const count = safeImages.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const stripRef = useRef(null);
  const thumbRefs = useRef([]);
  const touchStartXRef = useRef(null);

  // Sync index whenever modal opens or initialIndex changes
  useEffect(() => {
    if (!isOpen || count === 0) return;
    const bounded = ((Number(initialIndex) || 0) % count + count) % count;
    setCurrentIndex(bounded);
  }, [isOpen, initialIndex, count]);

  // Lock body scroll while open and restore on close / unmount
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Keyboard navigation: Escape closes, ArrowLeft/ArrowRight switch images
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      } else if (e.key === 'ArrowRight' && count > 1) {
        e.preventDefault();
        setCurrentIndex((prev) => (prev + 1) % count);
      } else if (e.key === 'ArrowLeft' && count > 1) {
        e.preventDefault();
        setCurrentIndex((prev) => (prev - 1 + count) % count);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, count, onClose]);

  // Keep active thumbnail visible inside horizontal strip without scrolling the page
  useEffect(() => {
    if (!isOpen || count <= 1) return;
    const strip = stripRef.current;
    const btn = thumbRefs.current[currentIndex];
    if (!strip || !btn || strip.scrollWidth <= strip.clientWidth + 1) return;

    const stripRect = strip.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    if (btnRect.left < stripRect.left) {
      strip.scrollLeft -= stripRect.left - btnRect.left + 8;
    } else if (btnRect.right > stripRect.right) {
      strip.scrollLeft += btnRect.right - stripRect.right + 8;
    }
  }, [isOpen, currentIndex, count]);

  if (!isOpen || count === 0 || typeof document === 'undefined') return null;

  const hasMultiple = count > 1;
  const goPrev = () => setCurrentIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setCurrentIndex((prev) => (prev + 1) % count);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={() => onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} preview`}
    >
      <style>{`
        @keyframes vendoraLightboxFade {
          from { opacity: 0.25; }
          to { opacity: 1; }
        }
        .lb-fade-img {
          animation: vendoraLightboxFade 220ms ease-out;
        }
        @media (prefers-reduced-motion: reduce) {
          .lb-fade-img { animation: none; }
        }
      `}</style>

      {/* Tight modal wrapper around image + optional thumbnail strip */}
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          if (hasMultiple && e.touches?.length === 1) {
            touchStartXRef.current = e.touches[0].clientX;
          }
        }}
        onTouchEnd={(e) => {
          if (!hasMultiple || touchStartXRef.current == null) {
            touchStartXRef.current = null;
            return;
          }
          const endX = e.changedTouches?.[0]?.clientX;
          if (typeof endX === 'number') {
            const delta = endX - touchStartXRef.current;
            if (delta < -40) goNext();
            else if (delta > 40) goPrev();
          }
          touchStartXRef.current = null;
        }}
        className="relative inline-flex flex-col items-center max-w-[90vw] max-h-[90vh]"
      >
        {/* Image stage wrapped tightly around the rendered image */}
        <div className="relative inline-flex items-center justify-center rounded-2xl overflow-hidden bg-white shadow-2xl">
          <img
            key={currentIndex}
            src={safeImages[currentIndex]}
            alt={`${alt} - ${currentIndex + 1} of ${count}`}
            draggable={false}
            style={hasMultiple ? { maxHeight: 'min(85vh, calc(90vh - 76px))' } : undefined}
            className="lb-fade-img max-h-[85vh] max-w-full w-auto h-auto object-contain block select-none"
          />

          {/* Close (X) button inside top-right corner */}
          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Close image preview"
            className="absolute top-3 right-3 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center transition-colors cursor-pointer backdrop-blur-xs focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Left / Right navigation arrows + Bottom counter (hidden for single image) */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous image"
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs shadow-md focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next image"
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs shadow-md focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <div
                aria-live="polite"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-medium tabular-nums backdrop-blur-xs pointer-events-none"
              >
                {currentIndex + 1} / {count}
              </div>
            </>
          )}
        </div>

        {/* Horizontal scrollable thumbnail strip */}
        {hasMultiple && (
          <div
            ref={stripRef}
            className="mt-2.5 flex items-center gap-2 max-w-full overflow-x-auto px-1 py-1 no-scrollbar"
          >
            {safeImages.map((src, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={`${src}-${idx}`}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`View image ${idx + 1}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-white p-1 transition-all cursor-pointer ${
                    isActive
                      ? 'border-2 border-[#D4AF37] ring-2 ring-white/80 opacity-100 scale-105'
                      : 'border border-white/25 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`${alt} thumbnail ${idx + 1}`}
                    draggable={false}
                    className="w-full h-full object-contain rounded-lg"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default ImageLightbox;
