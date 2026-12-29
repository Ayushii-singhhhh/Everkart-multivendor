// src/components/influencer/SpotlightFrames.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Volume2,
  VolumeX,
  ArrowRight,
  Crown,
  Check,
  Sparkles,
  Maximize2,
  Play
} from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * 12 TOP INFLUENCERS - EDITORIAL HUMAN PORTRAITS & VIDEO REELS
 * Exact match to OriginKit Spotlight Frames preset base (12 items, start index 6).
 * Selected creators feature high-resolution portraits and live reel video clips.
 */
const DEFAULT_CREATORS = [
  {
    id: 'c-1',
    name: 'Ananya Roy',
    handle: '@ananya.roy',
    niche: 'Haute Fashion & Styling',
    followers: '1.9M',
    payout: '₹8.4L/mo',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=800&auto=format&fit=crop',
    video: 'https://v1.pinimg.com/videos/iht/expMp4/ba/bc/38/babc381c3f60ebe8c3088fcf5992567e_720w.mp4',
  },
  {
    id: 'c-2',
    name: 'Kabir Varma',
    handle: '@kabir.v',
    niche: 'Studio Podcasting',
    followers: '3.4M',
    payout: '₹12.2L/mo',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'c-3',
    name: 'Kusha Kapila',
    handle: '@kushakapila',
    niche: 'Entertainment & Beauty',
    followers: '3.5M',
    payout: '₹9.8L/mo',
    image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=800&auto=format&fit=crop',
    video: '/images/luxury/fragrance_craft.mp4',
  },
  {
    id: 'c-4',
    name: 'Komal Pandey',
    handle: '@komalpandeyofficial',
    niche: 'Editorial Fashion',
    followers: '2.1M',
    payout: '₹9.2L/mo',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'c-5',
    name: 'Tara Sutaria',
    handle: '@tarasutaria',
    niche: 'Cinema & Luxury Brands',
    followers: '4.8M',
    payout: '₹15.5L/mo',
    image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop',
    video: 'https://v1.pinimg.com/videos/iht/expMp4/e1/c4/c4/e1c4c4d14008d23a79c69e7fa0386fea_720w.mp4',
  },
  {
    id: 'c-6',
    name: 'Pedro Martinez',
    handle: '@pedro.lights',
    niche: 'Neon Art & Streetwear',
    followers: '2.6M',
    payout: '₹10.4L/mo',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=800&auto=format&fit=crop',
    video: '/images/luxury/bags_video.mp4',
  },
  {
    id: 'c-7',
    name: 'Meera Rajput',
    handle: '@meera.glow',
    niche: 'Clean Beauty & Skincare',
    followers: '1.8M',
    payout: '₹7.9L/mo',
    image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'c-8',
    name: 'Sakshi Sindwani',
    handle: '@stylemeupwithsakshi',
    niche: 'Inclusive Fashion',
    followers: '1.2M',
    payout: '₹6.8L/mo',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=800&auto=format&fit=crop',
    video: '/images/luxury/gift_video.mp4',
  },
  {
    id: 'c-9',
    name: 'Siddharth Batra',
    handle: '@siddharth98batra',
    niche: 'Men Haute Couture',
    followers: '890K',
    payout: '₹5.5L/mo',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'c-10',
    name: 'Diipa Khosla',
    handle: '@diipaksl',
    niche: 'Ayurvedic D2C Brands',
    followers: '1.7M',
    payout: '₹8.9L/mo',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'c-11',
    name: 'Devin Vance',
    handle: '@devinvance',
    niche: 'Cyberpunk & Tech Culture',
    followers: '3.1M',
    payout: '₹11.8L/mo',
    image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=800&auto=format&fit=crop',
    video: 'https://v1.pinimg.com/videos/iht/expMp4/21/72/cb/2172cb1b7d7151ee3bff4b2c4eda191f_720w.mp4',
  },
  {
    id: 'c-12',
    name: 'Rhea Singhania',
    handle: '@rhea.luxe',
    niche: 'Fine Couture & Gems',
    followers: '2.3M',
    payout: '₹11.5L/mo',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop',
  },
];

/**
 * SpotlightFrames Component
 * 
 * True 1:1 implementation of OriginKit Spotlight Frames:
 * https://www.originkit.dev/components/spotlight-frames?preset=base
 * 
 * - Full #0F0F0F luxury canvas
 * - 12 flush vertical slats (Track: 70px-80px closed, 400px open, 2px gap)
 * - 400px height, 0 corner radius (Panel: 400 • 0 • 0)
 * - Single continuous hairline selector box + top and bottom vertical guide lines
 * - Every portrait is drawn at 400px open width and center-cropped
 * - Closed slats darkened with 600ms ease brightness filter
 * - Clean, unobstructed portrait stage + dedicated creator info telemetry below
 */
export default function SpotlightFrames({
  creators = DEFAULT_CREATORS,
  startIndex = 5,
  background = '#0F0F0F',
}) {
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [isFinePointer, setIsFinePointer] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const containerRef = useRef(null);

  // Auto-detect pointer capability (hover on desktop, tap on touch)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(pointer: fine)');
      setIsFinePointer(mediaQuery.matches);
      const listener = (e) => setIsFinePointer(e.matches);
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, []);

  // Arrow key navigation with roving focus
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + creators.length) % creators.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % creators.length);
      }
    },
    [creators.length]
  );

  const activeCreator = creators[activeIndex] || creators[0];

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="OriginKit Spotlight Frames"
      className="relative w-full select-none outline-none overflow-hidden rounded-[24px] sm:rounded-[32px] border border-white/5 shadow-2xl"
      style={{ backgroundColor: background }}
    >
      {/* Top Controls Bar (Matching OriginKit UI) */}
      <div className="absolute top-4 left-4 sm:top-5 sm:left-6 z-20 pointer-events-none">
        <div className="w-8 h-8 rounded-lg bg-white/10 backdrop-blur-md flex items-center justify-center text-white/70 border border-white/10">
          <Maximize2 className="w-4 h-4" />
        </div>
      </div>

      {/* Main Spotlight Canvas: Headroom and Footroom for the Active Box Guide Lines */}
      <div className="relative w-full py-10 xs:py-12 sm:py-20 px-2 sm:px-6 flex items-center justify-center overflow-x-auto overflow-y-hidden scrollbar-none">
        
        {/* Accordion Slat Track: Exact OriginKit 2px gap, responsive height, 0 radius */}
        <div className="relative flex items-stretch gap-[2px] h-[280px] xs:h-[320px] sm:h-[400px] max-w-full">
          {creators.map((creator, index) => {
            const isActive = index === activeIndex;

            return (
              <div
                key={creator.id}
                role="button"
                tabIndex={0}
                aria-selected={isActive}
                onClick={() => setActiveIndex(index)}
                onMouseEnter={() => {
                  if (isFinePointer) setActiveIndex(index);
                }}
                className={`relative h-full overflow-visible cursor-pointer transition-[width] duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                  isActive
                    ? 'w-[220px] xs:w-[270px] sm:w-[400px] z-20'
                    : 'w-[28px] xs:w-[36px] sm:w-[65px] lg:w-[75px] z-10'
                }`}
              >
                {/* Slat Media Container (0 radius, center-cropped) */}
                <div
                  className="relative w-full h-full overflow-hidden bg-[#0A0D14]"
                  style={{
                    filter: isActive ? 'brightness(1)' : 'brightness(0.38) saturate(0.85)',
                    transition: 'filter 600ms cubic-bezier(0.25, 1, 0.5, 1)',
                  }}
                >
                  {/* Fixed-Width Poster/Image: Center-anchored */}
                  <img
                    src={creator.image}
                    alt={creator.name}
                    className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 h-full w-[270px] sm:w-[400px] max-w-none object-cover pointer-events-none select-none"
                    loading="lazy"
                  />

                  {/* Video Reel for creators with video (plays smoothly when flipped open) */}
                  {creator.video && isActive && (
                    <video
                      src={creator.video}
                      poster={creator.image}
                      autoPlay
                      loop
                      muted={isMuted}
                      playsInline
                      className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 h-full w-[270px] sm:w-[400px] max-w-none object-cover pointer-events-none select-none z-10"
                    />
                  )}

                  {/* Video Reel Controls (Top Bar on Active Reel) */}
                  {isActive && creator.video && (
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between z-20 pointer-events-auto">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 shadow-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FA2D48] animate-ping" />
                        <span className="text-[10px] font-mono font-bold text-white tracking-widest uppercase">
                          Live Reel
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMuted((prev) => !prev);
                        }}
                        className="w-7 h-7 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-white flex items-center justify-center hover:bg-black/80 hover:scale-105 active:scale-95 transition-all shadow-md"
                        title={isMuted ? 'Unmute video audio' : 'Mute video audio'}
                      >
                        {isMuted ? (
                          <VolumeX className="w-3.5 h-3.5 text-white/80" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </button>
                    </div>
                  )}

                  {/* Active Box Overlay: Influencer Name, ID & Follower Count (Clean, No Payout) */}
                  {isActive && (
                    <div className="absolute inset-x-0 bottom-0 pt-16 pb-4 px-4 bg-gradient-to-t from-black/95 via-black/55 to-transparent flex items-end justify-between gap-3 z-20 pointer-events-none">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-white font-black text-sm sm:text-base tracking-tight truncate drop-shadow-sm">
                            {creator.name}
                          </span>
                          <span className="w-3.5 h-3.5 rounded-full bg-[#FA2D48] text-white flex items-center justify-center text-[8px] shrink-0">
                            <Check className="w-2 h-2 stroke-[3]" />
                          </span>
                        </div>
                        <p className="text-white/80 font-mono text-xs tracking-tight truncate">
                          {creator.handle}
                        </p>
                      </div>

                      {/* Follower Pill Badge */}
                      <div className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center gap-1.5 shrink-0 shadow-lg">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FA2D48]" />
                        <span className="text-white font-mono font-bold text-xs">
                          {creator.followers}
                        </span>
                        <span className="text-white/70 text-[10px] font-medium hidden xs:inline">
                          Followers
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Inactive Slat: Follower Count & Influencer ID in sleek vertical stack */}
                  {!isActive && (
                    <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-1.5 pointer-events-none z-10 transition-opacity duration-300">
                      {creator.video && (
                        <div className="w-1.5 h-1.5 rounded-full bg-[#FA2D48] shadow-sm mb-0.5" title="Live Reel Video" />
                      )}
                      <span className="text-[11px] font-mono font-bold text-white/95 [writing-mode:vertical-rl] rotate-180 tracking-tight drop-shadow-sm">
                        {creator.followers}
                      </span>
                      <span className="text-[10px] font-mono text-white/60 [writing-mode:vertical-rl] rotate-180 tracking-wider">
                        {creator.handle}
                      </span>
                    </div>
                  )}
                </div>

                {/* ORIGINKIT SIGNATURE SELECTOR: Hairline White Box + Centered Top & Bottom Guide Lines on the Flipped Box */}
                {isActive && (
                  <motion.div
                    layoutId="originkit-selector-box"
                    className="absolute inset-0 border border-white pointer-events-none z-30"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  >
                    {/* Top Guide Line: Center of this flipped box, shooting up into top headroom */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-[1px] h-10 xs:h-12 sm:h-20 bg-white pointer-events-none shadow-[0_0_8px_rgba(255,255,255,0.8)]" />

                    {/* Bottom Guide Line: Center of this flipped box, shooting down into bottom footroom */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 w-[1px] h-10 xs:h-12 sm:h-20 bg-white pointer-events-none shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Creator Info & Action Telemetry Bar (Cleanly placed below the stage without blocking any picture) */}
      <div className="relative z-10 px-3.5 sm:px-6 py-3 sm:py-4 bg-black/60 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4">
        {/* Creator Info */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FA2D48] animate-pulse shrink-0" />
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
            <span className="text-white font-black text-xs sm:text-sm tracking-tight flex items-center gap-1.5">
              <span>{activeCreator.name}</span>
              <span className="w-3.5 h-3.5 rounded-full bg-[#FA2D48] text-white flex items-center justify-center text-[8px]">
                <Check className="w-2 h-2 stroke-[3]" />
              </span>
            </span>
            <span className="text-slate-400 font-mono text-[11px] sm:text-xs">
              {activeCreator.handle}
            </span>
            <span className="text-slate-600 hidden sm:inline">•</span>
            <span className="text-slate-300 text-xs hidden sm:inline">
              {activeCreator.niche}
            </span>
          </div>
        </div>

        {/* Payout & Collaboration Link */}
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 sm:gap-3 shrink-0">
          <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono font-bold text-[11px] sm:text-xs">
            {activeCreator.payout}
          </span>
          <span className="text-slate-400 font-mono text-[11px] sm:text-xs">
            {activeCreator.followers} Followers
          </span>

          <Link
            to="/influencer/login?tab=register"
            className="px-3.5 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-black text-white bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:opacity-90 transition-all flex items-center gap-1.5 shadow-md shadow-rose-900/40"
          >
            <span>Collaborate</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
