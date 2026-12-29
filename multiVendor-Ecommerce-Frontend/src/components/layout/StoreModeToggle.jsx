import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

const SLIDE_DURATION_MS = 450;
const SLIDE_TIMING = 'cubic-bezier(0.65, 0, 0.35, 1)';
const PILL_TRANSITION = [
  `transform ${SLIDE_DURATION_MS}ms ${SLIDE_TIMING}`,
  `width ${SLIDE_DURATION_MS}ms ${SLIDE_TIMING}`,
  `background-color ${SLIDE_DURATION_MS}ms ${SLIDE_TIMING}`,
  `border-color ${SLIDE_DURATION_MS}ms ${SLIDE_TIMING}`,
].join(', ');

const getPrefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Classic / Luxury storefront mode toggle with a single sliding pill element.
 * Smoothly slides the pill before navigating so the full transition stays visible
 * even when switching into /luxury-store (which mounts a fullscreen intro splash).
 */
export const StoreModeToggle = ({ isLuxuryPage = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const routeMode = isLuxuryPage ? 'luxury' : 'classic';

  const [visualMode, setVisualMode] = useState(routeMode);
  const [enableTransition, setEnableTransition] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(getPrefersReducedMotion);
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

  const trackRef = useRef(null);
  const classicRef = useRef(null);
  const luxuryRef = useRef(null);
  const navTimerRef = useRef(null);
  const isNavigatingRef = useRef(false);

  // Track prefers-reduced-motion changes dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Keep pill aligned with current route (back/forward navigation, external links, etc.)
  useEffect(() => {
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    isNavigatingRef.current = false;
    setVisualMode(routeMode);
  }, [routeMode, location.pathname]);

  // Clean up pending navigation timer on unmount
  useEffect(() => {
    return () => {
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  // Measure the active tab so the single pill matches its exact position & width
  useLayoutEffect(() => {
    const measure = () => {
      const target = visualMode === 'luxury' ? luxuryRef.current : classicRef.current;
      if (!target || target.offsetWidth === 0) return;
      const left = target.offsetLeft;
      const width = target.offsetWidth;
      setPillStyle((prev) =>
        prev.left === left && prev.width === width && prev.ready
          ? prev
          : { left, width, ready: true }
      );
    };

    measure();

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      if (trackRef.current) ro.observe(trackRef.current);
      if (classicRef.current) ro.observe(classicRef.current);
      if (luxuryRef.current) ro.observe(luxuryRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    return () => {
      cancelled = true;
      ro?.disconnect();
    };
  }, [visualMode]);

  // Enable transitions strictly after initial paint; StrictMode-safe (cleanup resets & re-arms cleanly)
  useEffect(() => {
    if (!pillStyle.ready || reducedMotion) {
      setEnableTransition(false);
      return undefined;
    }
    if (enableTransition) return undefined;

    let cancelled = false;
    let raf2 = null;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (!cancelled) {
          setEnableTransition(true);
        }
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
    };
  }, [pillStyle.ready, reducedMotion, enableTransition]);

  const handleModeClick = (e, targetMode, targetPath) => {
    // Allow modifier / non-primary clicks (open in new tab) untouched
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    // Ignore rapid extra clicks while a slide-and-navigate transition is in progress
    if (isNavigatingRef.current) {
      e.preventDefault();
      return;
    }

    // If reduced motion is requested or visual mode isn't changing, let <Link> navigate immediately
    if (reducedMotion || targetMode === visualMode) {
      return;
    }

    e.preventDefault();
    isNavigatingRef.current = true;
    setVisualMode(targetMode);

    navTimerRef.current = setTimeout(() => {
      navTimerRef.current = null;
      isNavigatingRef.current = false;
      navigate(targetPath);
    }, SLIDE_DURATION_MS);
  };

  const isVisualLuxury = visualMode === 'luxury';

  return (
    <div
      ref={trackRef}
      role="group"
      aria-label="Storefront mode toggle"
      className="relative inline-flex items-center h-[44px] p-1 rounded-[10px] border border-black/[0.08] bg-[#F5F7FB] shadow-2xs shrink-0"
    >
      {/* Single sliding active pill behind both mode buttons */}
      <span
        aria-hidden="true"
        style={{
          width: pillStyle.width ? `${pillStyle.width}px` : undefined,
          transform: `translate3d(${pillStyle.left}px, 0, 0)`,
          opacity: pillStyle.ready ? 1 : 0,
          transition: enableTransition && !reducedMotion ? PILL_TRANSITION : 'none',
        }}
        className={`pointer-events-none absolute top-1 bottom-1 left-0 rounded-[7px] shadow-xs border ${
          isVisualLuxury
            ? 'bg-[#FF5A00] border-[#C5A25D]'
            : 'bg-white border-black/[0.06]'
        }`}
      />

      <Link
        ref={classicRef}
        to="/"
        onClick={(e) => handleModeClick(e, 'classic', '/')}
        aria-current={!isLuxuryPage ? 'page' : undefined}
        style={{
          transitionDuration: reducedMotion ? '0ms' : `${SLIDE_DURATION_MS}ms`,
          transitionTimingFunction: SLIDE_TIMING,
        }}
        className={`relative z-10 px-1.5 sm:px-2 lg:px-3 h-7 sm:h-8 rounded-[7px] inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] font-sans font-semibold transition-colors whitespace-nowrap ${
          !isVisualLuxury
            ? 'text-[#131A2E]'
            : 'text-slate-500 hover:text-[#131A2E]'
        }`}
        title="Switch to Classic Store"
      >
        <span>Classic</span>
      </Link>

      <Link
        ref={luxuryRef}
        to="/luxury-store"
        onClick={(e) => handleModeClick(e, 'luxury', '/luxury-store')}
        aria-current={isLuxuryPage ? 'page' : undefined}
        style={{
          transitionDuration: reducedMotion ? '0ms' : `${SLIDE_DURATION_MS}ms`,
          transitionTimingFunction: SLIDE_TIMING,
        }}
        className={`relative z-10 px-1.5 sm:px-2 lg:px-3 h-7 sm:h-8 rounded-[7px] inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] font-sans font-semibold transition-colors whitespace-nowrap ${
          isVisualLuxury
            ? 'text-white'
            : 'text-[#131A2E] hover:text-[#1F5FD6]'
        }`}
        title="Switch to Luxury Store"
      >
        <Sparkles
          style={{
            transitionDuration: reducedMotion ? '0ms' : `${SLIDE_DURATION_MS}ms`,
            transitionTimingFunction: SLIDE_TIMING,
          }}
          className={`w-3 h-3 shrink-0 transition-[color,fill] ${
            isVisualLuxury ? 'text-[#C5A25D] fill-[#C5A25D]' : 'text-[#C5A25D] fill-[#C5A25D]/0'
          }`}
          aria-hidden="true"
        />
        <span>Luxury</span>
      </Link>
    </div>
  );
};

export default StoreModeToggle;
