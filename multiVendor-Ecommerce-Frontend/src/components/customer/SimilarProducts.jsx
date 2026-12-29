import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';
import { useSimilarProducts } from '../../hooks/useSimilarProducts';

const SKELETON_COUNT = 5;

const SimilarProductSkeleton = () => (
  <div
    className="shrink-0 w-[225px] sm:w-[245px] rounded-2xl bg-white border border-stone-200/90 p-2 space-y-3 animate-pulse"
    aria-hidden="true"
  >
    <div className="aspect-square rounded-xl bg-stone-200/80" />
    <div className="px-1 pb-2 space-y-2">
      <div className="h-2.5 w-16 rounded bg-stone-200/80" />
      <div className="h-3.5 w-4/5 rounded bg-stone-200" />
      <div className="h-3 w-2/5 rounded bg-stone-200/80" />
      <div className="pt-2 flex gap-1.5">
        <div className="h-9 flex-1 rounded-lg bg-stone-200/80" />
        <div className="h-9 flex-1 rounded-lg bg-stone-300/70" />
      </div>
    </div>
  </div>
);

/**
 * Shared Similar Products carousel for both Classic and Luxury product detail pages.
 * Automatically hides the entire section on error or when no related products exist.
 */
export const SimilarProducts = ({
  product,
  store = 'classic',
  isProductLoading = false,
}) => {
  const scrollRef = useRef(null);
  const { items, isLoading, isError } = useSimilarProducts(product, store);
  const activeProductId = product?._id || product?.id || null;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0;
    }
  }, [activeProductId, store]);

  const showSkeleton = isLoading || (isProductLoading && !product);

  if (!showSkeleton && (isError || items.length === 0)) {
    return null;
  }

  const scrollSimilar = (dir) => {
    scrollRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <section className="mt-12 sm:mt-16 space-y-6" aria-label="Similar Products">
      <div className="flex items-center justify-center gap-4 sm:gap-6 px-4">
        <span className="h-px w-10 sm:w-24 bg-gray-400" />
        <h2 className="font-sans text-2xl sm:text-4xl font-bold text-gray-950 tracking-tight text-center">
          Similar Products
        </h2>
        <span className="h-px w-10 sm:w-24 bg-gray-400" />
      </div>

      {showSkeleton ? (
        <div className="flex flex-nowrap gap-5 overflow-hidden py-2 px-1">
          {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
            <SimilarProductSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div className="relative">
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => scrollSimilar(-1)}
                className="hidden sm:flex absolute -left-3 lg:-left-5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full bg-white/95 hover:bg-black hover:text-white border border-gray-200/90 shadow-md items-center justify-center text-gray-700 transition-all z-20 active:scale-95 cursor-pointer"
                aria-label="Scroll similar products left"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollSimilar(1)}
                className="hidden sm:flex absolute -right-3 lg:-right-5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full bg-white/95 hover:bg-black hover:text-white border border-gray-200/90 shadow-md items-center justify-center text-gray-700 transition-all z-20 active:scale-95 cursor-pointer"
                aria-label="Scroll similar products right"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            ref={scrollRef}
            className="flex flex-nowrap gap-5 overflow-x-auto scroll-smooth py-2 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((item) => (
              <ProductCard
                key={item._id || item.id}
                product={item}
                compactActionButtons
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default SimilarProducts;
