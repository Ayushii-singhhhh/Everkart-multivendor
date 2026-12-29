import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

// Single source of truth for promo banners — easy to edit or swap images in /public/banners
export const PROMO_BANNERS = [
  {
    id: 'fashion',
    title: 'Fashion',
    offer: 'New Season Arrivals',
    subtitle: 'Curated apparel & everyday wardrobe essentials',
    image: '/banners/fashion.png',
    fallbackImage: '/images/banner1.png',
    colour: '#E6F0FF', // Light Blue
    isDark: false,
    link: '/customer/categories?category=Fashion',
  },
  {
    id: 'electronics',
    title: 'Electronics',
    offer: 'Smart Tech Essentials',
    subtitle: 'Audio, wearables & modern accessories',
    image: '/banners/electronics.png',
    fallbackImage: '/images/products/golden_wrist.jpg',
    colour: '#FFEFE5', // Light Peach
    isDark: false,
    link: '/customer/categories?category=Electronics',
  },
  {
    id: 'beauty',
    title: 'Beauty',
    offer: 'Skincare & Fragrance',
    subtitle: 'Clean formulas & signature scents',
    image: '/banners/beauty.png',
    fallbackImage: '/images/luxury/cat_makeup.jpg',
    colour: '#EFEAFF', // Lavender
    isDark: false,
    link: '/customer/categories?category=Beauty',
  },
  {
    id: 'home',
    title: 'Home',
    offer: 'Modern Living Edit',
    subtitle: 'Thoughtful accents for every space',
    image: '/banners/home.png',
    fallbackImage: '/images/banner2.png',
    colour: '#131A2E', // Navy
    isDark: true,
    link: '/customer/categories?category=Home%20%26%20Living',
  },
  {
    id: 'footwear',
    title: 'Footwear',
    offer: 'Everyday Stride Edit',
    subtitle: 'Sneakers, loafers & artisanal pairs',
    image: '/banners/footwear.png',
    fallbackImage: '/images/shoes/shoe-view-1.jpg',
    colour: '#E6F0FF', // Light Blue
    isDark: false,
    link: '/customer/categories?category=Footwear',
  },
  {
    id: 'watches',
    title: 'Watches',
    offer: 'Precision Timepieces',
    subtitle: 'Classic chronographs & heritage dials',
    image: '/banners/watches.png',
    fallbackImage: '/images/products/golden_wrist.jpg',
    colour: '#FFEFE5', // Light Peach
    isDark: false,
    link: '/customer/categories?category=Luxury%20Watches',
  },
  {
    id: 'bags',
    title: 'Bags & Luggage',
    offer: 'Carry in Style',
    subtitle: 'Structured totes, slings & travel picks',
    image: '/banners/bags.png',
    fallbackImage: '/images/luxury/cat_bags.jpg',
    colour: '#EFEAFF', // Lavender
    isDark: false,
    link: '/customer/categories?category=Bags%20%26%20Luggage',
  },
  {
    id: 'jewellery',
    title: 'Jewellery',
    offer: 'Fine & Demi-Fine',
    subtitle: 'Timeless necklaces, rings & bracelets',
    image: '/banners/jewellery.png',
    fallbackImage: '/images/banner3.png',
    colour: '#131A2E', // Navy
    isDark: true,
    link: '/customer/categories?category=Jewellery',
  },
];

export const PromoBannerCarousel = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef(null);

  const scrollToIndex = useCallback((idx) => {
    const el = trackRef.current;
    if (!el) return;
    const cards = el.querySelectorAll('[data-promo-card]');
    const target = cards[idx];
    if (target) {
      el.scrollTo({
        left: target.offsetLeft - el.offsetLeft,
        behavior: 'smooth',
      });
    }
    setActiveIndex(idx);
  }, []);

  const handleNext = useCallback(() => {
    const el = trackRef.current;
    const atEnd = el && el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    const next = atEnd || activeIndex >= PROMO_BANNERS.length - 1 ? 0 : activeIndex + 1;
    scrollToIndex(next);
  }, [activeIndex, scrollToIndex]);

  const handlePrev = useCallback(() => {
    const el = trackRef.current;
    const atStart = el && el.scrollLeft <= 8;
    const prev = atStart || activeIndex <= 0 ? PROMO_BANNERS.length - 1 : activeIndex - 1;
    scrollToIndex(prev);
  }, [activeIndex, scrollToIndex]);

  // Auto-slide every 4s, pause on hover
  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(handleNext, 4000);
    return () => clearInterval(timer);
  }, [isPaused, handleNext]);

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const cards = el.querySelectorAll('[data-promo-card]');
    let closest = 0;
    let minDiff = Infinity;
    cards.forEach((card, i) => {
      const diff = Math.abs(card.offsetLeft - el.offsetLeft - el.scrollLeft);
      if (diff < minDiff) {
        minDiff = diff;
        closest = i;
      }
    });
    setActiveIndex(closest);
  };

  return (
    <section
      className="w-full bg-[#F5F7FB] pt-4 pb-2 sm:pt-5 sm:pb-3 relative group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Left/Right Hover Arrows */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous banner"
          className="hidden sm:flex opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-6 top-1/2 -translate-y-6 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#131A2E] shadow-md border border-slate-200 items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next banner"
          className="hidden sm:flex opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute right-6 top-1/2 -translate-y-6 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#131A2E] shadow-md border border-slate-200 items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Carousel Track: 1 banner on mobile, 2 visible + 3rd peeking on desktop, gap 24px */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2"
        >
          {PROMO_BANNERS.map((banner) => (
            <Link
              key={banner.id}
              data-promo-card
              to={banner.link}
              style={{ backgroundColor: banner.colour }}
              className="snap-start shrink-0 w-full md:w-[calc((100%-24px)/2.2)] h-[260px] sm:h-[280px] rounded-[16px] p-6 sm:p-8 flex items-center justify-between gap-4 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
            >
              {/* Left Content */}
              <div className="flex flex-col items-start justify-center gap-2 max-w-[58%] z-10">
                <span
                  className={`text-[24px] font-bold leading-tight tracking-tight ${
                    banner.isDark ? 'text-white' : 'text-[#131A2E]'
                  }`}
                >
                  {banner.title}
                </span>
                <h2
                  className={`text-[24px] sm:text-[28px] font-bold leading-tight tracking-tight ${
                    banner.isDark ? 'text-white' : 'text-[#131A2E]'
                  }`}
                >
                  {banner.offer}
                </h2>
                <p
                  className={`text-xs sm:text-sm leading-snug line-clamp-2 ${
                    banner.isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {banner.subtitle}
                </p>
                <span className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors">
                  <span>Shop now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Right Product Image (object-fit: contain) */}
              <div className="w-[40%] h-full flex items-center justify-center shrink-0">
                <img
                  src={banner.image}
                  alt={banner.title}
                  loading="lazy"
                  onError={(e) => {
                    if (banner.fallbackImage && e.currentTarget.src !== window.location.origin + banner.fallbackImage) {
                      e.currentTarget.src = banner.fallbackImage;
                    }
                  }}
                  className="w-full h-full object-contain drop-shadow-sm"
                />
              </div>
            </Link>
          ))}
        </div>

        {/* Dot Indicators */}
        <div className="flex items-center justify-center gap-1.5 mt-3">
          {PROMO_BANNERS.map((banner, idx) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => scrollToIndex(idx)}
              aria-label={`Go to ${banner.title} banner`}
              className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                activeIndex === idx
                  ? 'w-4 bg-[#FF5A00]'
                  : 'w-1.5 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PromoBannerCarousel;
