import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const extractCatImg = (cat) => {
  if (!cat) return '';
  if (typeof cat.image === 'string') return cat.image;
  return cat.image?.url || cat.image?.secure_url || cat.imageUrl || '';
};

export const ShopByCategoryRow = ({ categories = [] }) => {
  const rowRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = rowRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(updateScrollButtons);
    ro.observe(el);
    window.addEventListener('resize', updateScrollButtons);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [categories.length, updateScrollButtons]);

  const scrollByAmount = (direction) => {
    const el = rowRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 380, behavior: 'smooth' });
  };

  if (!Array.isArray(categories) || categories.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-[#F5F7FB] py-6 border-t border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-[#131A2E] tracking-tight">
            Shop by New Launch
          </h2>
          <Link
            to="/customer/categories"
            className="text-xs sm:text-sm font-semibold text-[#1F5FD6] hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="relative">
          {/* Left 48px Round White Arrow Button (shown only when more cards exist to the left) */}
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label="Scroll categories left"
              className="hidden sm:flex items-center justify-center w-12 h-12 rounded-full bg-white hover:bg-slate-50 text-[#131A2E] shadow-lg border border-slate-200 absolute left-2 top-1/2 -translate-y-1/2 z-20 cursor-pointer transition-transform active:scale-95"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {/* Right 48px Round White Arrow Button (shown only when more cards exist to the right) */}
          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label="Scroll categories right"
              className="hidden sm:flex items-center justify-center w-12 h-12 rounded-full bg-white hover:bg-slate-50 text-[#131A2E] shadow-lg border border-slate-200 absolute right-2 top-1/2 -translate-y-1/2 z-20 cursor-pointer transition-transform active:scale-95"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {/* Horizontal Snap Row (gap 20px, hidden scrollbar) */}
          <div
            ref={rowRef}
            onScroll={updateScrollButtons}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
          >
            {categories.map((cat, idx) => {
              const catId = cat._id || cat.id || idx;
              const imgUrl = extractCatImg(cat);
              return (
                <Link
                  key={catId}
                  to={`/customer/categories?categoryId=${cat._id || cat.id}&category=${encodeURIComponent(cat.name || '')}`}
                  className="group relative shrink-0 w-[75vw] sm:w-[360px] aspect-[2/1] rounded-[24px] overflow-hidden snap-start bg-[#131A2E] shadow-sm hover:shadow-md transition-shadow"
                >
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-200 text-[#131A2E] text-2xl font-bold">
                      {(cat.name || 'C').charAt(0).toUpperCase()}
                    </div>
                  )}

                  {/* Bottom Transparent-to-Black Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-4">
                    <span className="text-white text-[18px] font-bold leading-snug line-clamp-1">
                      {cat.name}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ShopByCategoryRow;
