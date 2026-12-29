// src/components/customer/LuxurySplash.jsx
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';

/**
 * EXACT THEME CONSTANTS
 * Reused directly from the "LUXURY STORE" button in the header (Navbar.jsx line 782):
 * - className: "border border-[#D4AF37] bg-[#131A2E] hover:bg-[#1B243E] text-white font-serif font-bold tracking-wider"
 */
export const LUXURY_THEME = {
  background: '#131A2E', // Header button's dark brown
  gold: '#D4AF37',       // Header button's gold
  cream: '#FAF6F0',      // Header button's cream text
  creamHighlight: '#fff3d6',
  fontFamily: '"Playfair Display", Georgia, serif',
};

/**
 * TIMING & ANIMATION CONSTANTS (tunable)
 */
const WIPE_START = 0.4;       // Seconds when the wipe begins
const WIPE_DURATION = 1.9;    // Duration of the diagonal wipe
const SLANT = 15;             // 15% slant percentage for the diagonal edge ("/")
const FLARE_START = 2.35;     // Seconds when flare appears near "Y"
const SUBTITLE_START = 2.6;   // Seconds when subtitle reveals
const SPLASH_MS = 4500;       // Milliseconds when the splash starts sliding up & fading out
const FADE_OUT_DURATION = 700;// Milliseconds of exit transition

const LETTERS = ['L', 'U', 'X', 'U', 'R', 'Y'];

// Individual solid luxury gold colors for each letter
const LETTER_COLORS = [
  '#D4AF37', // L
  '#D4B26F', // U
  '#E3C68A', // X (center brightest)
  '#D4B26F', // U
  '#D4AF37', // R
  '#B89248', // Y
];

/**
 * LuxurySplash
 * Fullscreen atmospheric intro splash screen before entering /luxury-store.
 * Continuous DIAGONAL wipe across the word "LUXURY" with synchronized sparks,
 * end-of-word flare, and luxury subtitle typography.
 */
export const LuxurySplash = ({ onComplete }) => {
  const [stage, setStage] = useState(0); // 0: init, 1: enter/wipe, 2: subtitle, 3: exit
  const [isVisible, setIsVisible] = useState(true);
  const dismissedRef = useRef(false);

  const dismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setStage(3); // Start exit slide up + fade
    setTimeout(() => {
      setIsVisible(false);
      if (onComplete) onComplete();
    }, FADE_OUT_DURATION);
  };

  useEffect(() => {
    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setIsVisible(false);
      if (onComplete) onComplete();
      return;
    }

    // Lock body scroll immediately on mount
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // ESC key listener to skip immediately
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        dismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Timelines
    const tEnter = setTimeout(() => setStage(1), 50);
    const tSubtitle = setTimeout(() => setStage(2), SUBTITLE_START * 1000);
    const tExit = setTimeout(() => {
      setStage(3);
      setTimeout(() => {
        dismissedRef.current = true;
        setIsVisible(false);
        if (onComplete) onComplete();
      }, FADE_OUT_DURATION);
    }, SPLASH_MS);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(tEnter);
      clearTimeout(tSubtitle);
      clearTimeout(tExit);
    };
  }, []);

  if (!isVisible || typeof document === 'undefined') return null;

  const letterCount = LETTERS.length;

  return createPortal(
    <div
      onClick={dismiss}
      role="button"
      tabIndex={0}
      aria-label="Skip luxury introduction"
      className="luxury-splash-root"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100dvh',
        minHeight: '100vh',
        zIndex: 2147483000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: 'max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left))',
        background: `radial-gradient(circle at 50% 50%, #1B243E 0%, ${LUXURY_THEME.background} 45%, #180B06 100%)`,
        margin: 0,
        overflow: 'hidden',
        cursor: 'pointer',
        userSelect: 'none',
        transition: `opacity ${FADE_OUT_DURATION}ms cubic-bezier(0.16, 1, 0.3, 1), transform ${FADE_OUT_DURATION}ms cubic-bezier(0.16, 1, 0.3, 1)`,
        opacity: stage >= 3 ? 0 : 1,
        transform: stage >= 3 ? 'translateY(-24px)' : 'translateY(0)',
        pointerEvents: stage >= 3 ? 'none' : 'auto',
      }}
    >
      {/* ONE Centered Group: Sparkle, Word box, Subtitle */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center w-full max-w-2xl px-4 m-0">

        {/* Center top sparkle icon */}
        <div
          className="transition-all duration-700 ease-out flex items-center justify-center"
          style={{
            opacity: stage >= 1 ? 1 : 0,
            transform: stage >= 1 ? 'scale(1) translateY(0)' : 'scale(0.8) translateY(8px)',
            marginBottom: 'clamp(0.75rem, 2vw, 1.5rem)',
          }}
        >
          <Sparkles
            style={{
              width: 'clamp(22px, 4vw, 32px)',
              height: 'clamp(22px, 4vw, 32px)',
              color: LUXURY_THEME.gold,
              fill: `${LUXURY_THEME.gold}33`,
              filter: `drop-shadow(0 0 10px ${LUXURY_THEME.gold}66)`,
            }}
          />
        </div>

        {/* ============================================================ */}
        {/* WORD ANIMATION CONTAINER                                     */}
        {/* 1. Structure:                                                */}
        {/*    <div class="box" style="position:relative">               */}
        {/*      <div class="wrap" style="display:flex"> ...letters </div>*/}
        {/*      <span class="spark" x6 /> (siblings of .wrap)          */}
        {/*      <span class="flare" />    (sibling of .wrap)           */}
        {/*    </div>                                                    */}
        {/* ============================================================ */}
        <div
          className="luxury-word-box relative flex items-center justify-center"
          style={{
            position: 'relative',
            padding: '0.4rem 1.2rem', // Extra room so clip does not cut letter overhang/glow
          }}
        >
          {/* THE CLIPPED LAYER (.wrap) */}
          <div
            className="luxury-word-wrap flex items-center justify-center select-none"
            style={{
              display: 'flex',
              fontFamily: LUXURY_THEME.fontFamily,
              fontSize: 'clamp(2.25rem, 9vw, 5rem)',
              fontWeight: 700,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              letterSpacing: '0.3em',
              paddingLeft: '0.3em', // Exact offset for trailing letter-spacing to stay perfectly centered
            }}
          >
            {LETTERS.map((char, index) => (
              <span
                key={index}
                style={{
                  color: LETTER_COLORS[index] || LUXURY_THEME.gold,
                  textShadow: '0 0 10px rgba(227, 198, 138, 0.28)',
                  display: 'inline-block',
                }}
              >
                {char}
              </span>
            ))}
          </div>

          {/* SPARKS: One small glowing dot per letter, positioned at bottom: 4px */}
          {/* Sibling of .wrap so clip-path does NOT hide them */}
          {LETTERS.map((_, index) => {
            const f = (index + 0.5) / letterCount;
            const progress = (f + SLANT / 100) / (1 + SLANT / 100);
            const delay = WIPE_START + progress * WIPE_DURATION - 0.1;
            const leftPercent = ((index + 0.5) / letterCount) * 100;

            return (
              <span
                key={`spark-${index}`}
                className="luxury-spark"
                style={{
                  position: 'absolute',
                  bottom: '4px',
                  left: `${leftPercent}%`,
                  width: '3px',
                  height: '3px',
                  borderRadius: '50%',
                  backgroundColor: '#fff3d6',
                  boxShadow: '0 0 10px 4px rgba(227, 198, 138, 0.85)',
                  transform: 'translate(-50%, 0) scale(0.4)',
                  opacity: 0,
                  pointerEvents: 'none',
                  animation: `luxurySparkFlash 0.8s ease-out ${delay.toFixed(3)}s 1 forwards`,
                }}
              />
            );
          })}

          {/* FLARE: Soft light flare near the right end of the word, next to the "Y" */}
          {/* Sibling of .wrap, scales 0.2 -> 1 -> 1.6 while fading in/out over 1.1s */}
          <span
            className="luxury-flare"
            style={{
              position: 'absolute',
              right: '-10px',
              top: '50%',
              transform: 'translateY(-50%) scale(0.2)',
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255, 243, 214, 0.9) 0%, rgba(227, 198, 138, 0.5) 35%, transparent 70%)',
              pointerEvents: 'none',
              opacity: 0,
              animation: `luxuryFlareFlash 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) ${FLARE_START}s 1 forwards`,
            }}
          />
        </div>

        {/* SUBTITLE: "THE ART OF FINE LIVING" */}
        {/* At 2.6s, fades in with letter spacing 0.6em -> 0.45em, "FINE" in cream (#fff3d6), weight 500 with soft glow */}
        <div
          className="luxury-subtitle-box flex items-center justify-center w-full"
          style={{
            marginTop: 'clamp(1rem, 2.5vw, 1.75rem)',
            opacity: stage >= 2 ? 1 : 0,
            transition: 'opacity 0.9s ease-out',
          }}
        >
          <p
            className={`font-sans font-normal uppercase whitespace-nowrap leading-tight text-center ${stage >= 2 ? 'luxury-subtitle-reveal' : ''
              }`}
            style={{
              color: LUXURY_THEME.cream,
              fontSize: 'clamp(0.625rem, 1.6vw, 0.75rem)',
              margin: 0,
            }}
          >
            THE ART OF{' '}
            <span
              style={{
                color: '#fff3d6',
                fontWeight: 500,
                textShadow: '0 0 12px rgba(255, 243, 214, 0.65)',
              }}
            >
              FINE
            </span>{' '}
            LIVING
          </p>
        </div>
      </div>

      {/* Scoped CSS strictly adhering to the prompt requirements */}
      <style>{`
        /* DIAGONAL WIPE ON .luxury-word-wrap */
        /* Linear easing, 1.9s, starts at 0.4s, fill-mode forwards */
        .luxury-word-wrap {
          clip-path: polygon(0 0, 0 0, -${SLANT}% 100%, 0 100%);
          animation: luxuryDiagonalWipe ${WIPE_DURATION}s linear ${WIPE_START}s 1 forwards;
        }

        @keyframes luxuryDiagonalWipe {
          from {
            clip-path: polygon(0 0, 0 0, -${SLANT}% 100%, 0 100%);
          }
          to {
            clip-path: polygon(0 0, calc(100% + ${SLANT}%) 0, 100% 100%, 0 100%);
          }
        }

        /* SPARK FLASH KEYFRAMES (0.8s) */
        @keyframes luxurySparkFlash {
          0% {
            opacity: 0;
            transform: translate(-50%, 0) scale(0.4);
          }
          30% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1.4);
          }
          70% {
            opacity: 0.6;
            transform: translate(-50%, 0) scale(0.9);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, 0) scale(0.6);
          }
        }

        /* FLARE KEYFRAMES (1.1s) */
        @keyframes luxuryFlareFlash {
          0% {
            opacity: 0;
            transform: translateY(-50%) scale(0.2);
          }
          35% {
            opacity: 0.95;
            transform: translateY(-50%) scale(1);
          }
          70% {
            opacity: 0.45;
            transform: translateY(-50%) scale(1.3);
          }
          100% {
            opacity: 0;
            transform: translateY(-50%) scale(1.6);
          }
        }

        /* SUBTITLE LETTER-SPACING TRANSITION (0.6em -> 0.45em) */
        .luxury-subtitle-reveal {
          letter-spacing: 0.45em;
          padding-left: 0.45em; /* offsets trailing letter-spacing to stay centered */
          animation: subtitleLetterSpacing 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes subtitleLetterSpacing {
          from {
            letter-spacing: 0.6em;
            padding-left: 0.6em;
          }
          to {
            letter-spacing: 0.45em;
            padding-left: 0.45em;
          }
        }
      `}</style>
    </div>,
    document.body
  );
};

export default LuxurySplash;
