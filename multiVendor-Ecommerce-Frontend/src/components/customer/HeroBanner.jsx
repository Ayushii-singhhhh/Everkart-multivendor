// src/components/customer/HeroBanner.jsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchCustomerBanners } from '../../redux/customer/customerSlice';

// Safe image URL extractor
const extractImageUrl = (img) => {
  if (!img) return '';
  if (typeof img === 'string') return img;
  if (typeof img === 'object') return img.url || img.secure_url || img.path || '';
  return '';
};

export const HeroBanner = () => {
  const dispatch = useAppDispatch();
  const reduxClassicBanners = useAppSelector((state) => state.customer.classicBanners) || [];
  const reduxBanners = useAppSelector((state) => state.customer.banners) || [];
  const adminBanners = useAppSelector((state) => state.admin?.banners) || [];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [bannerAspectRatios, setBannerAspectRatios] = useState({});
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const fetchedRef = useRef(false);

  const handleImageLoad = (id, e) => {
    const { naturalWidth, naturalHeight } = e.target;
    if (naturalWidth && naturalHeight) {
      const ratio = naturalWidth / naturalHeight;
      setBannerAspectRatios((prev) => {
        if (prev[id] === ratio) return prev;
        return { ...prev, [id]: ratio };
      });
    }
  };

  // Always fetch live classic banners from database
  useEffect(() => {
    if (!fetchedRef.current) {
      fetchedRef.current = true;
      dispatch(fetchCustomerBanners({ type: 'classic' }));
    }
  }, [dispatch]);

  // Use only authentic banners with type="classic"
  const activeBanners = useMemo(() => {
    let sourceList = [];
    if (Array.isArray(reduxClassicBanners) && reduxClassicBanners.length > 0) {
      sourceList = reduxClassicBanners;
    } else if (Array.isArray(reduxBanners) && reduxBanners.length > 0) {
      sourceList = reduxBanners.filter((b) => (b.type || 'classic').toLowerCase() === 'classic');
    } else if (Array.isArray(adminBanners) && adminBanners.length > 0) {
      sourceList = adminBanners.filter((b) => (b.type || 'classic').toLowerCase() === 'classic');
    }

    return sourceList
      .filter((b) => b && (b.isActive !== false) && ((b.type || 'classic').toLowerCase() === 'classic'))
      .map((b, idx) => {
        const id = b._id || b.id || `banner-${idx}`;
        const src = extractImageUrl(b.image) || b.imageUrl || b.src || '';
        const alt = b.title || b.alt || `Promotional Banner ${idx + 1}`;
        const link = b.link || b.linkUrl;
        const validLink = link && link !== 'none' && link !== '' ? link : '/customer/categories';
        return {
          id,
          src,
          alt,
          link: validLink,
        };
      })
      .filter((b) => Boolean(b.src));
  }, [reduxClassicBanners, reduxBanners, adminBanners]);

  useEffect(() => {
    if (currentIndex >= activeBanners.length) {
      setCurrentIndex(0);
    }
  }, [activeBanners.length, currentIndex]);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  }, [activeBanners.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  }, [activeBanners.length]);

  // Auto-slide every 5 seconds, pausing on hover
  useEffect(() => {
    if (isHovered || activeBanners.length <= 1) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered, nextSlide, activeBanners.length]);

  // Touch swipe support for mobile
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
  };

  if (activeBanners.length === 0) {
    return null;
  }

  return (
    <section
      className="w-full relative overflow-hidden bg-black  group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full Width Carousel Track with Natural / Fixed Aspect Ratio */}
      <div
        className="flex w-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {activeBanners.map((banner, idx) => (
          <div
            key={banner.id}
            className="w-full flex-shrink-0 relative overflow-hidden bg-black flex items-center justify-center"
          >
            <Link to={banner.link} className="block w-full cursor-pointer" draggable={false}>
              <img
                src={banner.src}
                alt={banner.alt}
                onLoad={(e) => handleImageLoad(banner.id, e)}
                className="w-full h-auto max-h-[640px] object-contain mx-auto block"
                loading={idx === 0 ? 'eager' : 'lazy'}
                draggable={false}
              />
            </Link>
          </div>
        ))}
      </div>

      {/* Left Navigation Arrow */}
      {activeBanners.length > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            prevSlide();
          }}
          className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/40 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 cursor-pointer shadow-xl hover:scale-105 active:scale-95"
          aria-label="Previous Slide"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}

      {/* Right Navigation Arrow */}
      {activeBanners.length > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            nextSlide();
          }}
          className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/40 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 cursor-pointer shadow-xl hover:scale-105 active:scale-95"
          aria-label="Next Slide"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}

      {/* Bottom Indicator Dots / Pills */}
      {activeBanners.length > 1 && (
        <div className="absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
          {activeBanners.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setCurrentIndex(idx);
              }}
              className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 cursor-pointer ${
                currentIndex === idx
                  ? 'w-7 sm:w-10 bg-white shadow-lg'
                  : 'w-2 sm:w-2.5 bg-white/40 hover:bg-white/70'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default HeroBanner;
