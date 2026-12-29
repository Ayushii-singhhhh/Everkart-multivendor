// src/components/customer/LuxuryHeroSlider.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Play, Gem, Sparkles, ShieldCheck } from 'lucide-react';
import { customerApi } from '../../redux/customer/customerApi';

/**
 * Helper to validate and parse the target destination URL from `description`
 * Returns: { type: 'internal' | 'external' | null, path: string }
 */
export const resolveDestination = (raw) => {
  if (!raw || typeof raw !== 'string') return { type: null, path: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { type: null, path: '' };

  // Never allow javascript: or data: or file: schemes
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('file:') || lower.startsWith('vbscript:')) {
    return { type: null, path: '' };
  }

  // 1. Full absolute URL (http / https)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
      // If same domain, treat as internal navigation
      if (url.hostname === currentHost || url.hostname === 'localhost') {
        const fullInternal = url.pathname + url.search + url.hash;
        return { type: 'internal', path: fullInternal || '/' };
      }
      return { type: 'external', path: trimmed };
    } catch {
      return { type: null, path: '' };
    }
  }

  // 2. Relative path starting with '/'
  if (trimmed.startsWith('/')) {
    return { type: 'internal', path: trimmed };
  }

  // 3. Single 24-character hexadecimal MongoDB ObjectId (e.g. 64b8f... product id)
  if (/^[0-9a-fA-F]{24}$/.test(trimmed)) {
    return { type: 'internal', path: `/product/${trimmed}` };
  }

  // 4. Default relative fallback if alphanumeric or slug
  if (/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return { type: 'internal', path: `/product/${trimmed}` };
  }

  return { type: null, path: '' };
};

/**
 * LuxuryHeroSlider
 * Storefront hero carousel for /luxury-store.
 * Strictly API-driven from GET /api/luxury/ads.
 *
 * Requirements:
 * - Reference: Master Perfumery style (Playfair Display serif heading, body text, gold border mono uppercase button with arrow)
 * - title -> big serif heading
 * - subTitle -> description paragraph below heading
 * - description -> Product link target (used by CTA button)
 * - Height: +96px (+1 inch) -> min-h-[556px] lg:min-h-[586px] lg:max-h-[616px]
 * - Stack on mobile
 * - Prevent double fetch
 */
export const LuxuryHeroSlider = () => {
  const navigate = useNavigate();
  const [ads, setAds] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const timerRef = useRef(null);
  const activeVideoRef = useRef(null);

  // Fetch active luxury ads from API (effect cleanup pattern)
  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    customerApi
      .getLuxuryAds()
      .then((res) => {
        if (isCancelled) return;
        const raw = res?.data?.data;
        const rawItems = Array.isArray(raw)
          ? raw
          : raw?.items || res?.data?.items || (Array.isArray(res?.data) ? res.data : []);

        // Filter active ads
        const activeItems = (Array.isArray(rawItems) ? rawItems : []).filter(
          (ad) => ad && ad.isActive !== false
        );
        setAds(activeItems);
      })
      .catch((err) => {
        console.warn('[LuxuryHeroSlider] Could not fetch luxury ads:', err);
        if (!isCancelled) setAds([]);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const nextSlide = useCallback(() => {
    if (ads.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % ads.length);
  }, [ads.length]);

  const prevSlide = useCallback(() => {
    if (ads.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + ads.length) % ads.length);
  }, [ads.length]);

  // Autoplay every 6s when more than 1 slide (pauses on hover)
  useEffect(() => {
    if (ads.length <= 1 || isPaused) return undefined;
    timerRef.current = setInterval(() => {
      nextSlide();
    }, 6000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [ads.length, isPaused, nextSlide]);

  // Manage video playback: autoPlay active slide, pause inactive
  useEffect(() => {
    if (activeVideoRef.current) {
      activeVideoRef.current.play().catch(() => { });
    }
  }, [currentIndex]);

  // Touch swipe support on mobile
  const handleTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd || ads.length <= 1) return;
    const distance = touchStart - touchEnd;
    if (distance > 50) nextSlide();
    else if (distance < -50) prevSlide();
  };

  // CTA navigation handler using destination link
  const handleCtaClick = (destination) => {
    if (!destination || !destination.type) return;
    if (destination.type === 'external') {
      window.open(destination.path, '_blank', 'noopener,noreferrer');
    } else {
      navigate(destination.path);
    }
  };

  /**
   * Splits a title string into standard serif prefix and italic serif last word.
   * If single word: { prefix: '', lastWord: title }
   */
  const splitTitle = (rawTitle) => {
    if (!rawTitle || typeof rawTitle !== 'string') return null;
    const trimmed = rawTitle.trim();
    if (!trimmed) return null;
    const lastSpaceIdx = trimmed.lastIndexOf(' ');
    if (lastSpaceIdx === -1) {
      return { prefix: '', lastWord: trimmed };
    }
    return {
      prefix: trimmed.substring(0, lastSpaceIdx),
      lastWord: trimmed.substring(lastSpaceIdx + 1),
    };
  };

  // Loading Skeleton
  if (isLoading) {
    return (
      <section className="w-full max-w-7xl mx-auto px-0 sm:px-2 lg:px-4 py-6 sm:py-8 select-none">
        <div className="rounded-2xl overflow-hidden shadow-xl grid grid-cols-1 lg:grid-cols-12 min-h-[460px] lg:min-h-[510px] lg:max-h-[530px] animate-pulse bg-stone-200">
          <div className="order-2 lg:order-1 lg:col-span-7 p-8 sm:p-12 space-y-4 bg-stone-900/10 flex flex-col justify-center">
            <div className="h-10 w-3/4 bg-stone-300 rounded" />
            <div className="h-16 w-full bg-stone-300 rounded" />
            <div className="h-9 w-44 bg-stone-300 rounded pt-4" />
          </div>
          <div className="order-1 lg:order-2 lg:col-span-5 bg-stone-300 min-h-[300px]" />
        </div>
      </section>
    );
  }

  // If 0 ads or API failed, hide the whole hero section
  if (ads.length === 0) {
    return null;
  }

  const currentSlide = ads[currentIndex] || ads[0];
  const isVideo =
    currentSlide.media?.type === 'video' ||
    currentSlide.mediaType === 'video' ||
    currentSlide.type === 'video' ||
    Boolean(currentSlide.videoUrl) ||
    /\.(mp4|mov|webm)$/i.test(currentSlide.media?.url || currentSlide.mediaUrl || currentSlide.url || '');
  const mediaUrl =
    currentSlide.media?.url ||
    currentSlide.mediaUrl ||
    currentSlide.videoUrl ||
    currentSlide.imageUrl ||
    currentSlide.url ||
    (typeof currentSlide.media === 'string' ? currentSlide.media : '');

  // Resolve button link destination from description
  const destination = resolveDestination(currentSlide.description);
  const hasValidLink = Boolean(destination.type && destination.path);

  return (
    <section
      className="w-full max-w-7xl mx-auto px-0 sm:px-2 lg:px-4 py-6 sm:py-8 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Container: Height reduced by ~48px (half inch) for compact, balanced luxury hero look */}
      <div className="relative rounded-2xl overflow-hidden shadow-xl grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[460px] lg:min-h-[510px] lg:max-h-[530px]">
        {/* Navigation Arrows for Slider (HIDDEN IF ONLY 1 SLIDE) */}
        {ads.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous Slide"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 min-w-[44px] min-h-[44px] rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-xs transition-all cursor-pointer border border-white/20 shadow-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next Slide"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-30 min-w-[44px] min-h-[44px] rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-xs transition-all cursor-pointer border border-white/20 shadow-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* RIGHT PANEL: MEDIA (VIDEO OR IMAGE) - on mobile stacks on top */}
        <div className="order-1 lg:order-2 lg:col-span-5 relative min-h-[280px] sm:min-h-[340px] lg:min-h-[510px] lg:max-h-[530px] overflow-hidden bg-black">
          {isVideo && mediaUrl ? (
            <div className="w-full h-full relative flex items-center justify-center bg-black">
              <video
                ref={activeVideoRef}
                key={currentSlide._id || currentSlide.id || currentIndex}
                src={mediaUrl}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover object-center transition-opacity duration-700 animate-in fade-in"
              />
              <a
                href={mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white text-[11px] font-mono tracking-wider border border-white/20 transition-all hover:scale-105 shadow-sm"
              >
                <Play className="w-3 h-3 text-[#D4AF37] fill-current" />
                <span>Open video</span>
                <ExternalLink className="w-3 h-3 text-stone-300" />
              </a>
            </div>
          ) : mediaUrl ? (
            <div className="w-full h-full relative overflow-hidden bg-[#131A2E]">
              <img
                src={mediaUrl}
                alt={currentSlide.title || 'Luxury Advertisement'}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=800&q=80';
                }}
                className="w-full h-full object-cover object-center transition-opacity duration-700 animate-in fade-in"
              />
            </div>
          ) : (
            <div className="w-full h-full bg-[#131A2E]" />
          )}
        </div>

        {/* LEFT PANEL: EXACT REFERENCE STYLING (Master Perfumery: #131A2E bg, #F5F7FB text, Eyebrow, 2-line Title with Italic Last Word, Subtitle, Divider, 3-column Features, CTA) */}
        <div className="order-2 lg:order-1 lg:col-span-7 bg-[#131A2E] text-[#F5F7FB] px-6 sm:px-10 lg:px-12 py-8 sm:py-10 lg:py-12 flex flex-col justify-between relative z-10">
          {/* Subtle decorative accent ring */}
          <div className="absolute top-0 right-0 w-56 h-56 border border-white/10 rounded-full translate-x-28 -translate-y-28 pointer-events-none" />

          {/* Slide Text Content & Elements: Up-to-down sequence according to reference */}
          <div className="my-auto space-y-4 sm:space-y-5 animate-in fade-in duration-500" key={currentSlide._id || currentSlide.id || currentIndex}>

            {/* 2. DYNAMIC TITLE (Split into standard serif and italic serif last word on newline) */}
            {(() => {
              const titleData = splitTitle(currentSlide.title);
              if (!titleData) return null;
              return (
                <h2
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: 'clamp(28px, 3.4vw, 38px)',
                    fontWeight: 400,
                    lineHeight: 1.15,
                    letterSpacing: '-0.02em',
                    color: '#F5F7FB',
                  }}
                  className="tracking-tight max-w-[560px]"
                >
                  {titleData.prefix ? (
                    <>
                      <span className="block">{titleData.prefix}</span>
                      <span className="block italic font-normal text-[#F5F7FB]">{titleData.lastWord}</span>
                    </>
                  ) : (
                    <span className="block italic font-normal text-[#F5F7FB]">{titleData.lastWord}</span>
                  )}
                </h2>
              );
            })()}

            {/* 3. DYNAMIC SUBTITLE (Description paragraph) */}
            {currentSlide.subTitle && currentSlide.subTitle.trim() && (
              <p
                style={{
                  fontFamily: "'Inter', 'Poppins', system-ui, -apple-system, sans-serif",
                  fontSize: '15px',
                  fontWeight: 400,
                  lineHeight: '1.6',
                  color: 'rgba(250, 247, 242, 0.85)',
                  maxWidth: '540px',
                }}
              >
                {currentSlide.subTitle}
              </p>
            )}

            {/* 4. STATIC DIVIDER LINE (Full width, subtle gold/beige opacity) */}
            <div className="pt-1 pb-1">
              <div className="w-full h-px bg-[#D4AF37]/25" />
            </div>

            {/* 5. STATIC FEATURES ROW (3 columns: Icon + Mono Label) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 max-w-[540px] pt-1">
              <div className="flex flex-col items-start gap-1.5">
                <Gem className="w-4 h-4 text-[#D4AF37] stroke-[1.5]" />
                <span className="text-[9px] sm:text-[10px] font-mono tracking-wider sm:tracking-widest uppercase text-[#F5F7FB]/90 font-medium">
                  PREMIUM QUALITY
                </span>
              </div>
              <div className="flex flex-col items-start gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D4AF37] stroke-[1.5]" />
                <span className="text-[9px] sm:text-[10px] font-mono tracking-wider sm:tracking-widest uppercase text-[#F5F7FB]/90 font-medium">
                  EXPERTLY TRUSTED
                </span>
              </div>
              <div className="flex flex-col items-start gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] stroke-[1.5]" />
                <span className="text-[9px] sm:text-[10px] font-mono tracking-wider sm:tracking-widest uppercase text-[#F5F7FB]/90 font-medium">
                  100% AUTHENTIC
                </span>
              </div>
            </div>

            {/* 6. DYNAMIC CTA BUTTON (Only rendered if destination link is valid) */}
            {hasValidLink && (
              <div className="pt-2 sm:pt-3">
                <button
                  type="button"
                  onClick={() => handleCtaClick(destination)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-none border border-[#D4AF37] text-[#F5F7FB] bg-white/[0.08] hover:bg-white/[0.16] text-[10.5px] font-mono font-bold tracking-[0.2em] uppercase transition-all hover:scale-[1.02] shadow-sm cursor-pointer"
                >
                  <span>Shop the Collection</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#D4AF37]" />
                </button>
              </div>
            )}
          </div>

          {/* Dot indicators (HIDDEN IF ONLY 1 SLIDE) */}
          {ads.length > 1 && (
            <div className="pt-4 flex items-center justify-between gap-4 mt-auto">
              <div className="flex items-center gap-2">
                {ads.map((ad, idx) => (
                  <button
                    key={ad._id || ad.id || idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-1.5 transition-all duration-300 rounded-full cursor-pointer ${idx === currentIndex ? 'w-8 bg-[#D4AF37]' : 'w-2 bg-white/30 hover:bg-white/60'
                      }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-mono tracking-widest text-[#D4AF37]/80">
                {String(currentIndex + 1).padStart(2, '0')} / {String(ads.length).padStart(2, '0')}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default LuxuryHeroSlider;
