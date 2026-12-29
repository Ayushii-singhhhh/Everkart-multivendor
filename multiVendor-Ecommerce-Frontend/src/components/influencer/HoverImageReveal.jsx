// src/components/influencer/HoverImageReveal.jsx
import React, { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight, Sparkles, CheckCircle2, TrendingUp, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Top Verified Indian Influencers Dataset
 */
const DEFAULT_INFLUENCERS = [
  {
    id: 1,
    rank: '01',
    name: 'Komal Pandey',
    handle: '@komalpandeyofficial',
    niche: 'Fashion & Haute Couture',
    followers: '1.9M',
    reactions: '❤️ 96%',
    payout: '₹8.4L/mo Payout',
    badge: 'Elite Icon',
    rankGradient: 'from-[#FA2D48] to-[#FF007A]',
    nicheBadge: 'bg-rose-50 text-[#FA2D48] border-rose-200',
    hoverBorder: 'border-rose-300',
    hoverBg: 'from-rose-50/90 via-pink-50/70 to-amber-50/50',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop',
    link: '/influencer/login?tab=register',
  },
  {
    id: 2,
    rank: '02',
    name: 'Ranveer Allahbadia',
    handle: '@beerbiceps',
    niche: 'Podcasts & Lifestyle',
    followers: '7.2M',
    reactions: '🔥 98%',
    payout: '₹14.2L/mo Payout',
    badge: 'Titan Creator',
    rankGradient: 'from-[#FF6B00] to-[#FFA800]',
    nicheBadge: 'bg-orange-50 text-orange-700 border-orange-200',
    hoverBorder: 'border-orange-300',
    hoverBg: 'from-orange-50/90 via-amber-50/70 to-rose-50/50',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=800&auto=format&fit=crop',
    link: '/influencer/login?tab=register',
  },
  {
    id: 3,
    rank: '03',
    name: 'Kusha Kapila',
    handle: '@kushakapila',
    niche: 'Entertainment & Beauty',
    followers: '3.5M',
    reactions: '❤️ 95%',
    payout: '₹9.8L/mo Payout',
    badge: 'Verified Pro',
    rankGradient: 'from-[#8B5CF6] to-[#D946EF]',
    nicheBadge: 'bg-purple-50 text-purple-700 border-purple-200',
    hoverBorder: 'border-purple-300',
    hoverBg: 'from-purple-50/90 via-fuchsia-50/70 to-pink-50/50',
    image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=800&auto=format&fit=crop',
    link: '/influencer/login?tab=register',
  },
  {
    id: 4,
    rank: '04',
    name: 'Ankush Bahuguna',
    handle: '@ankushbahuguna',
    niche: 'Beauty & Men Grooming',
    followers: '1.1M',
    reactions: '✨ 94%',
    payout: '₹6.5L/mo Payout',
    badge: 'Top Beauty',
    rankGradient: 'from-[#06B6D4] to-[#3B82F6]',
    nicheBadge: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    hoverBorder: 'border-cyan-300',
    hoverBg: 'from-cyan-50/90 via-sky-50/70 to-indigo-50/50',
    image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=800&auto=format&fit=crop',
    link: '/influencer/login?tab=register',
  },
  {
    id: 5,
    rank: '05',
    name: 'Dolly Singh',
    handle: '@dollysingh',
    niche: 'Luxury Fashion & Humor',
    followers: '1.6M',
    reactions: '❤️ 93%',
    payout: '₹7.1L/mo Payout',
    badge: 'Maison Partner',
    rankGradient: 'from-[#10B981] to-[#06B6D4]',
    nicheBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    hoverBorder: 'border-emerald-300',
    hoverBg: 'from-emerald-50/90 via-teal-50/70 to-cyan-50/50',
    image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop',
    link: '/influencer/login?tab=register',
  },
  {
    id: 6,
    rank: '06',
    name: 'Siddharth Batra',
    handle: '@siddharth98batra',
    niche: 'Men High Fashion',
    followers: '850K',
    reactions: '🔥 92%',
    payout: '₹5.2L/mo Payout',
    badge: 'Rising Star',
    rankGradient: 'from-[#EC4899] to-[#F43F5E]',
    nicheBadge: 'bg-pink-50 text-pink-800 border-pink-200',
    hoverBorder: 'border-pink-300',
    hoverBg: 'from-pink-50/90 via-rose-50/70 to-amber-50/50',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=800&auto=format&fit=crop',
    link: '/influencer/login?tab=register',
  },
];

/**
 * HoverImageReveal Component
 * Clean, soft light aesthetic with selective Gen Z vibrant accents on hover
 */
export const HoverImageReveal = ({
  items = DEFAULT_INFLUENCERS,
  imageWidth = 145,
  imageHeight = 190,
  rounded = 18,
  offsetX = 95,
  offsetY = 0,
}) => {
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  // Motion values for smooth cursor tracking
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);

  // Spring physics for buttery-smooth follow motion (Originkit spring profile)
  const springConfig = { damping: 25, stiffness: 280, mass: 0.5 };
  const smoothX = useSpring(rawMouseX, springConfig);
  const smoothY = useSpring(rawMouseY, springConfig);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    }
  }, []);

  const updatePosition = (clientX, clientY) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Use horizontal offset: if cursor on left half, place image right; if on right half, place left
    const effectiveOffsetX = x < rect.width * 0.5 ? offsetX : -offsetX;
    const targetX = x + effectiveOffsetX;
    const targetY = y + offsetY;

    const halfW = imageWidth / 2;
    const halfH = imageHeight / 2;
    const clampedX = Math.max(halfW + 10, Math.min(targetX, rect.width - halfW - 10));
    const clampedY = Math.max(halfH + 10, Math.min(targetY, rect.height - halfH - 10));

    rawMouseX.set(clampedX);
    rawMouseY.set(clampedY);
  };

  const handleMouseMove = (e) => {
    updatePosition(e.clientX, e.clientY);
  };

  const handleContainerLeave = () => {
    setActiveIndex(null);
  };

  return (
    // Clean, refined light card container with soft pastel aura
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleContainerLeave}
      className="relative w-full h-full rounded-[24px] sm:rounded-[36px] lg:rounded-[40px] p-4 sm:p-7 lg:p-8 bg-gradient-to-br from-white/95 via-slate-50/50 to-rose-50/30 text-slate-900 flex flex-col justify-between overflow-hidden backdrop-blur-xl border border-slate-200/80 shadow-[0_20px_50px_-15px_rgba(250,45,72,0.06),0_10px_25px_-5px_rgba(15,23,42,0.03)] select-none"
    >
      {/* Delicate, soft ambient background glows */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-rose-100/35 rounded-full blur-[90px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-100/30 rounded-full blur-[90px] pointer-events-none" />

      {/* Component Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pb-3.5 sm:pb-4 border-b border-slate-200/70">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-rose-50 text-[#FA2D48] text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider mb-1.5 sm:mb-2 border border-rose-200/80 shadow-2xs">
            <Sparkles className="w-3 h-3 text-[#FA2D48]" />
            <span>Top Tier Creators</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-black font-sans tracking-tight text-[#0B0F19]">
            India&apos;s <span className="text-[#FA2D48]">Highest-Earning</span> Influencers
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 font-normal">
            Tap or hover any creator to reveal live storefront &amp; payouts
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-[10.5px] text-slate-600 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Live Creator Feed</span>
        </div>
      </div>

      {/* Hoverable Name List (Up to 6 rows) */}
      <div className="relative z-10 py-2 sm:py-3 space-y-1">
        {items.map((item, index) => {
          const isHovered = activeIndex === index;
          const isAnyHovered = activeIndex !== null;

          return (
            <Link
              key={item.id}
              to={item.link}
              onMouseEnter={(e) => {
                setActiveIndex(index);
                updatePosition(e.clientX, e.clientY);
              }}
              onFocus={() => setActiveIndex(index)}
              className={`group relative flex items-center justify-between py-2 sm:py-2.5 px-2 sm:px-3.5 rounded-2xl transition-all duration-200 cursor-pointer outline-none focus:outline-none select-none border gap-2 ${
                isHovered
                  ? `bg-gradient-to-r ${item.hoverBg} ${item.hoverBorder} shadow-[0_8px_20px_-4px_rgba(250,45,72,0.15)] scale-[1.01]`
                  : isAnyHovered
                  ? 'border-transparent opacity-45'
                  : 'border-transparent hover:bg-slate-50/80'
              }`}
            >
              {/* Left: Rank & Influencer Identity */}
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 notranslate" translate="no">
                {/* Rank Pill: Soft gray by default, bursts into signature gradient on hover! */}
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono text-[10.5px] sm:text-[11px] font-bold shrink-0 transition-all duration-200 ${
                    isHovered
                      ? `text-white bg-gradient-to-r ${item.rankGradient} shadow-xs scale-105`
                      : 'text-slate-400 bg-slate-100/90 border border-slate-200/60'
                  }`}
                >
                  {item.rank}
                </span>

                <div className="min-w-0">
                  <div
                    className={`font-sans text-[13px] sm:text-base lg:text-[17px] font-bold tracking-tight transition-all duration-150 truncate flex items-center gap-1.5 sm:gap-2 ${
                      isHovered ? 'text-[#0B0F19] font-extrabold' : 'text-slate-800'
                    }`}
                    style={{
                      transform: isHovered ? 'translateX(4px)' : 'translateX(0px)',
                    }}
                  >
                    <span className="notranslate truncate" translate="no">{item.name}</span>
                    {isHovered && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FA2D48] shrink-0" />
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 text-xs min-w-0">
                    <span className="font-mono text-[10px] sm:text-[11px] text-slate-400 notranslate truncate" translate="no">
                      {item.handle}
                    </span>
                    <span
                      className={`hidden xs:inline-block text-[9.5px] sm:text-[10px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-full border transition-colors duration-150 truncate max-w-[120px] sm:max-w-none ${
                        isHovered ? item.nicheBadge : 'bg-slate-100/80 text-slate-500 border-slate-200/60'
                      }`}
                    >
                      {item.niche}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Followers & Payout & Hover Arrow */}
              <div className="flex items-center gap-2 sm:gap-4 shrink-0 pl-1">
                <div className="flex flex-col items-end text-right">
                  <span
                    className={`text-[10px] sm:text-xs transition-colors duration-150 px-1.5 sm:px-2 py-0.5 rounded-md whitespace-nowrap ${
                      isHovered
                        ? 'font-black text-emerald-800 bg-emerald-100 border border-emerald-300'
                        : 'font-semibold text-slate-700 bg-slate-100/60 border border-slate-200/50'
                    }`}
                  >
                    {item.payout.replace(' Payout', '')}
                  </span>
                  <span className="text-[9.5px] sm:text-[10px] text-slate-400 mt-0.5 font-medium whitespace-nowrap">
                    {item.followers}
                  </span>
                </div>

                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200 ${
                    isHovered
                      ? 'bg-gradient-to-r from-[#FA2D48] to-[#FF546F] text-white rotate-45 scale-110 shadow-sm shadow-rose-500/30'
                      : 'bg-slate-100 text-slate-400 group-hover:text-slate-700'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Component Footer Stats Banner */}
      <div className="relative z-10 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
        <div className="flex items-center gap-1.5 font-medium">
          <TrendingUp className="w-3.5 h-3.5 text-[#FA2D48]" />
          <span>Average creator payout uplift: <strong className="text-slate-900 font-bold">+202%</strong></span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <Users className="w-3.5 h-3.5 text-indigo-600" />
          <span>15,000+ Indian Creators Active</span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* FLOATING CURSOR-FOLLOWING IMAGE WINDOW WITH VERTICAL SLIDING REEL   */}
      {/* ==================================================================== */}
      {!isTouchDevice && (
        <motion.div
          className="pointer-events-none absolute z-30 overflow-hidden shadow-[0_20px_45px_rgba(250,45,72,0.25),0_10px_20px_rgba(0,0,0,0.1)] border-2 border-white backdrop-blur-md rounded-2xl"
          style={{
            width: imageWidth,
            height: imageHeight,
            borderRadius: rounded,
            top: 0,
            left: 0,
            x: smoothX,
            y: smoothY,
            translateX: '-50%',
            translateY: '-50%',
          }}
          initial={{ opacity: 0, scale: 0.75 }}
          animate={{
            opacity: activeIndex !== null ? 1 : 0,
            scale: activeIndex !== null ? 1 : 0.75,
          }}
          transition={{
            opacity: { duration: 0.18 },
            scale: { type: 'spring', stiffness: 320, damping: 25 },
          }}
        >
          {/* Vertical Image Reel (slides smoothly between rows) */}
          <motion.div
            className="w-full flex flex-col"
            animate={{
              y: activeIndex !== null ? -activeIndex * imageHeight : 0,
            }}
            transition={{
              type: 'spring',
              stiffness: 280,
              damping: 28,
              mass: 0.5,
            }}
          >
            {items.map((item, idx) => (
              <div
                key={idx}
                className="relative shrink-0 overflow-hidden"
                style={{ width: imageWidth, height: imageHeight }}
              >
                {/* Full picture of influencer */}
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover object-center"
                />

                {/* Subtle soft gradient at bottom for pill readability */}
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none" />

                {/* Minimalist Frosted Bottom Bar: Followers & React Only (No payout, no clutter) */}
                <div className="absolute inset-x-2.5 bottom-2.5 z-10">
                  <div className="px-3 py-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/20 flex items-center justify-between text-white text-[11px] font-bold shadow-lg">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-300" />
                      <span>{item.followers} Followers</span>
                    </div>
                    <div className="w-[1px] h-3 bg-white/20" />
                    <div className="flex items-center gap-1 font-extrabold text-rose-300">
                      <span>{item.reactions}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default HoverImageReveal;
