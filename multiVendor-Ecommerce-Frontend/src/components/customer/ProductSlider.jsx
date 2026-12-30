import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import ProductCard from './ProductCard';
import { useAppDispatch } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import { useRequireAuth } from '../../hooks/useRequireAuth';

// Auto-scroll speed (pixels per frame at 60fps)
const AUTO_SPEED = 0.5;

export const ProductSlider = ({
  title = 'Featured Products',
  subtitle = 'Handpicked for you',
  badgeText,
  products = [],
  showRank = true,
  showVipBadge = true,
  autoScroll = true,
  autoSpeed = AUTO_SPEED,
  onAddToCart,
  onBuyNow,
  viewAllLink,
  viewAllText = 'Explore All',
  hasMore = false,
  totalCount = 0,
  compactActionButtons = false,
  className = '',
}) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { requireAuth } = useRequireAuth();
  const [scrollProgress, setScrollProgress] = useState(0);

  const cardsRowRef = useRef(null);
  const posRef = useRef(0);
  const dirRef = useRef(1);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef(null);

  const pauseFor = (ms) => {
    pausedRef.current = true;
    clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, ms);
  };

  useEffect(() => {
    if (!autoScroll) return undefined;

    const el = cardsRowRef.current;
    if (!el) return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf;
    let last = performance.now();
    let pageScrolling = false;
    let pageScrollTimer;
    let max = Math.max(el.scrollWidth - el.clientWidth, 0);
    posRef.current = el.scrollLeft;

    const resizeObserver = new ResizeObserver(() => {
      max = Math.max(el.scrollWidth - el.clientWidth, 0);
    });
    resizeObserver.observe(el);

    const tick = (now) => {
      const frames = Math.min(now - last, 50) / 16.67;
      last = now;

      if (max > 0) {
        if (pausedRef.current && Math.abs(el.scrollLeft - posRef.current) > 2) {
          posRef.current = el.scrollLeft;
        }

        if (!pausedRef.current && !pageScrolling && !reduceMotion) {
          let next = posRef.current + dirRef.current * autoSpeed * frames;
          if (next >= max) {
            next = max;
            dirRef.current = -1;
          } else if (next <= 0) {
            next = 0;
            dirRef.current = 1;
          }
          posRef.current = next;
          el.scrollLeft = next;
          setScrollProgress(next / max);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onPageScroll = () => {
      pageScrolling = true;
      clearTimeout(pageScrollTimer);
      pageScrollTimer = setTimeout(() => {
        pageScrolling = false;
      }, 150);
    };
    window.addEventListener('scroll', onPageScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onPageScroll);
      resizeObserver.disconnect();
      clearTimeout(pageScrollTimer);
      clearTimeout(resumeTimerRef.current);
    };
  }, [products.length, autoScroll, autoSpeed]);

  const scrollCards = (direction) => {
    pauseFor(2500);
    dirRef.current = direction;
    cardsRowRef.current?.scrollBy({ left: direction * 320, behavior: 'smooth' });
  };

  const handleRowScroll = () => {
    const el = cardsRowRef.current;
    if (el) {
      const max = el.scrollWidth - el.clientWidth;
      if (max > 0) {
        setScrollProgress(el.scrollLeft / max);
      }
    }
  };

  const handleProductBuyNow = (product, normalized) => {
    requireAuth(() => {
      if (onBuyNow) {
        onBuyNow(product, normalized);
      } else {
        dispatch(
          addToCart({
            ...(normalized || product),
            id: (normalized || product).id || (normalized || product)._id,
            quantity: 1,
          })
        );
        navigate('/customer/checkout');
      }
    }, {
      message: 'Please log in to purchase this item.',
    });
  };

  if (!products || products.length === 0) return null;

  return (
    <div className={`w-full  ${className}`}>
      {/* ================= Section Header ================= */}
      <div className="mb-2.5 sm:mb-3 space-y-1 sm:space-y-0">
        {/* Row 1: Title & Badge on Left | Explore All & Navigation on Right */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <h2 className="font-sans text-xl sm:text-3xl font-semibold text-gray-950 tracking-tight">
              {title}
            </h2>
            {badgeText && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium font-mono uppercase tracking-widest text-prime-gold bg-prime-gold/10 px-3 py-1 rounded-full border border-prime-gold/20">
                <Sparkles className="w-3 h-3" />
                {badgeText}
              </span>
            )}
          </div>

          {/* Header Right Action: View All + < > Navigation Buttons */}
          <div className="shrink-0 flex items-center gap-2.5 sm:gap-3.5">
            {viewAllLink && (
              <Link
                to={viewAllLink}
                className="text-xs sm:text-sm font-medium text-gray-800 hover:text-black flex items-center gap-0.5 sm:gap-1 transition-colors hover:underline"
              >
                <span>{viewAllText}</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Link>
            )}

            {/* < > Buttons on the right of Explore All (>=44x44px hit targets) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCards(-1)}
                className="min-w-[44px] min-h-[44px] rounded-full border border-stone-200 bg-white hover:bg-black hover:text-white flex items-center justify-center text-stone-700 transition-all cursor-pointer shadow-xs active:scale-95"
                aria-label="Previous products"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCards(1)}
                className="min-w-[44px] min-h-[44px] rounded-full border border-stone-200 bg-white hover:bg-black hover:text-white flex items-center justify-center text-stone-700 transition-all cursor-pointer shadow-xs active:scale-95"
                aria-label="Next products"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Subtitle full-width row (on mobile single line with responsive clamp, on desktop standard) */}
        {subtitle && (
          <div className="w-full overflow-hidden">
            <p
              className="text-[clamp(10px,2.8vw,14px)] sm:text-base font-normal text-text-secondary font-sans tracking-wide whitespace-nowrap sm:whitespace-normal"
            >
              {subtitle}
            </p>
          </div>
        )}
      </div>

      {/* ================= Cards Slider Row (Clean without overlapping circle buttons) ================= */}
      <div
        className="relative group/slider w-screen relative left-1/2 -translate-x-1/2 md:w-full md:relative md:left-auto md:translate-x-0"
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          clearTimeout(resumeTimerRef.current);
          pausedRef.current = true;
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'mouse') return;
          pausedRef.current = false;
        }}
        onTouchStart={() => {
          clearTimeout(resumeTimerRef.current);
          pausedRef.current = true;
        }}
        onTouchEnd={() => pauseFor(2000)}
        onTouchCancel={() => pauseFor(2000)}
      >
        <div
          ref={cardsRowRef}
          onScroll={handleRowScroll}
          className="flex flex-nowrap items-stretch gap-[10px] sm:gap-5 overflow-x-auto overscroll-x-contain py-2.5 sm:py-3 px-2 md:px-2 [overflow-anchor:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.length === 0 ? (
            <div className="w-full py-10 px-4 text-center bg-white/70 rounded-2xl border border-stone-200/70 space-y-2">
              <Sparkles className="w-6 h-6 text-amber-500 mx-auto" />
              <p className="text-xs font-bold text-slate-800">
                No articles currently featured in spotlight
              </p>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                Admin can feature products from Admin Product Master to showcase them here.
              </p>
            </div>
          ) : (
            products.slice(0, 10).map((product, idx) => {
              const id = product.id ?? product._id ?? `prod-${idx}`;
              const rank = product.rank ?? idx + 1;
              const uniqueKey = product.compositeKey || `${id}-${product.createdBy || product.owner || (product.isAdminProduct ? 'admin' : 'vendor')}`;
              return (
                <ProductCard
                  key={uniqueKey}
                  product={product}
                  rank={rank}
                  showRank={showRank}
                  showVipBadge={showVipBadge}
                  compactActionButtons={compactActionButtons}
                  className="shrink-0 w-[46vw] basis-[46vw] min-w-0 sm:basis-auto sm:w-[250px] h-full"
                  onBuyNow={(prod, norm) => handleProductBuyNow(prod, norm)}
                />
              );
            })
          )}

          {/* Explore All Card: shown ONLY if more products exist than the 10 displayed */}
          {viewAllLink && (hasMore || totalCount > 10 || products.length > 10) && (
            <Link
              to={viewAllLink}
              className="shrink-0 w-[46vw] basis-[46vw] min-w-0 sm:basis-auto sm:w-[250px] m-0 rounded-2xl border-2 border-dashed border-stone-300 hover:border-[#8A6A2B] bg-gradient-to-b from-white via-[#FAF7F2] to-[#F5EFEB] hover:from-[#FAF2E4] hover:to-white flex flex-col items-center justify-center p-3 sm:p-6 text-center group cursor-pointer transition-all duration-300 shadow-xs hover:shadow-lg "
            >
              <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-[#FF5A00] text-[#D4AF37] flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 group-hover:bg-black transition-all shadow-md">
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37] group-hover:translate-x-0.5 transition-transform" />
              </div>
              <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-widest text-[#8A6A2B] bg-[#FAF2E4] px-2 py-0.5 rounded-full border border-[#E8D4B0] mb-1">
                <Sparkles className="w-2.5 h-2.5 text-[#8A6A2B]" />
                Full Catalog
              </span>
              <h3 className="font-sans text-xs sm:text-base font-bold text-stone-900 group-hover:text-black">
                {viewAllText || 'Explore All'}
              </h3>
              <p className="text-[10px] sm:text-xs text-stone-500 mt-0.5 sm:mt-1 line-clamp-2 hidden sm:block">
                Discover all pieces with curated luxury filters
              </p>
              <span className="mt-2.5 sm:mt-4 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-semibold bg-[#FF5A00] text-white group-hover:bg-black transition-colors shadow-xs flex items-center gap-1">
                <span>View More</span>
                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* ================= Bottom Progress Indicator ================= */}
      <div className="flex items-center justify-center pt-3 sm:pt-4">
        <div className="w-20 sm:w-28 h-1 bg-stone-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-stone-900 rounded-full transition-all duration-200"
            style={{ width: `${Math.max(20, Math.min(100, (scrollProgress || 0) * 100))}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default ProductSlider;
