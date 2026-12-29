// src/components/influencer/VibrantBackgroundBubbles.jsx
import React from 'react';

/**
 * Premium Ambient Aurora Light Pool (AuroraOrb)
 * Produces ultra-soft, diffused, vibrant ambient glow pools
 * reminiscent of Stripe, Apple, and Linear web experiences.
 */
export const AuroraOrb = ({
  size = 550,
  top,
  left,
  right,
  bottom,
  gradient = 'from-[#FA2D48]/20 via-purple-500/15 to-transparent',
  animationClass = 'animate-ambient-1',
  blur = 'blur-[140px]',
  opacity = 'opacity-80',
}) => {
  const style = {
    width: `${size}px`,
    height: `${size}px`,
    ...(top !== undefined && { top }),
    ...(left !== undefined && { left }),
    ...(right !== undefined && { right }),
    ...(bottom !== undefined && { bottom }),
  };

  return (
    <div
      style={style}
      className={`absolute pointer-events-none select-none rounded-full bg-gradient-to-tr ${gradient} ${blur} ${opacity} ${animationClass} will-change-transform`}
    />
  );
};

/**
 * Animated Floating Sparkle Star (✨)
 * A delicate 4-point SVG starburst that gently rotates, pulses, and sparkles with rich gradients
 */
export const FloatingSparkle = ({
  size = 24,
  top,
  left,
  right,
  bottom,
  animationClass = 'animate-spin-very-slow',
  delay = '0s',
}) => {
  const style = {
    width: `${size}px`,
    height: `${size}px`,
    ...(top !== undefined && { top }),
    ...(left !== undefined && { left }),
    ...(right !== undefined && { right }),
    ...(bottom !== undefined && { bottom }),
    animationDelay: delay,
  };

  return (
    <div style={style} className={`hidden sm:block absolute pointer-events-none select-none z-10 ${animationClass}`}>
      <svg viewBox="0 0 24 24" fill="none" className="w-full h-full drop-shadow-[0_0_10px_rgba(250,45,72,0.5)]">
        <path
          d="M12 0C12 6.62742 17.3726 12 24 12C17.3726 12 12 17.3726 12 24C12 17.3726 6.62742 12 0 12C6.62742 12 12 6.62742 12 0Z"
          fill="url(#sparkle-grad)"
        />
        <defs>
          <linearGradient id="sparkle-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FA2D48" />
            <stop offset="45%" stopColor="#FF8A00" />
            <stop offset="100%" stopColor="#9333EA" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

/**
 * Animated Floating Glass Metric Badge
 * Floating pill tag with vivid gradient border and icon that gently bobs in background margins
 */
export const FloatingColorBadge = ({
  icon = '✨',
  label = '+202% Avg Uplift',
  sublabel = 'Verified ROI',
  top,
  left,
  right,
  bottom,
  gradientBorder = 'from-[#FA2D48] via-purple-500 to-cyan-400',
  animationClass = 'animate-float-slow',
  delay = '0s',
  className = '',
}) => {
  const style = {
    ...(top !== undefined && { top }),
    ...(left !== undefined && { left }),
    ...(right !== undefined && { right }),
    ...(bottom !== undefined && { bottom }),
    animationDelay: delay,
  };

  return (
    <div
      style={style}
      className={`absolute pointer-events-none select-none z-20 ${animationClass} hidden sm:flex items-center gap-2.5 p-[1.5px] rounded-2xl bg-gradient-to-r ${gradientBorder} shadow-[0_12px_28px_rgba(250,45,72,0.18)] ${className}`}
    >
      <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-[14.5px] bg-white/95 backdrop-blur-md">
        <span className="text-sm select-none">{icon}</span>
        <div className="flex flex-col text-left leading-tight">
          <span className="text-[11px] font-black text-slate-900 tracking-tight">{label}</span>
          {sublabel && <span className="text-[9px] font-bold text-slate-500">{sublabel}</span>}
        </div>
      </div>
    </div>
  );
};

/**
 * Animated Colorful Gradient Halo Ring
 * Subtle glowing ring with dashed border that slowly rotates in background corners
 */
export const ColorfulGradientHalo = ({
  size = 280,
  top,
  left,
  right,
  bottom,
  borderGradient = 'from-rose-400/40 via-purple-400/30 to-amber-300/30',
  animationClass = 'animate-spin-very-slow',
}) => {
  const style = {
    width: `${size}px`,
    height: `${size}px`,
    ...(top !== undefined && { top }),
    ...(left !== undefined && { left }),
    ...(right !== undefined && { right }),
    ...(bottom !== undefined && { bottom }),
  };

  return (
    <div
      style={style}
      className={`absolute pointer-events-none select-none rounded-full p-[2px] bg-gradient-to-tr ${borderGradient} ${animationClass}`}
    >
      <div className="w-full h-full rounded-full border border-dashed border-white/60" />
    </div>
  );
};

// Safe fallbacks to prevent errors if referenced anywhere
export const GlassBubble = () => null;
export const ShimmerParticle = () => null;

/**
 * Full Page Vibrant Animated Background System
 * Injects elegant, colorful aurora light pools and animated sparkle stars
 * on a clean pure-white background across the entire page.
 */
const VibrantBackgroundBubbles = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0 bg-white">

      {/* ================================================================== */}
      {/* ZONE 1: HERO & NAVBAR (Vibrant Rose, Coral & Electric Purple)       */}
      {/* ================================================================== */}
      <AuroraOrb
        size={620}
        top="-80px"
        left="-80px"
        gradient="from-[#FA2D48]/24 via-rose-400/18 to-amber-300/12"
        animationClass="animate-ambient-1"
        blur="blur-[140px]"
        opacity="opacity-80"
      />

      <AuroraOrb
        size={700}
        top="-60px"
        right="-90px"
        gradient="from-purple-600/20 via-[#FA2D48]/16 to-cyan-400/12"
        animationClass="animate-ambient-2"
        blur="blur-[150px]"
        opacity="opacity-80"
      />

      <AuroraOrb
        size={800}
        top="100px"
        left="40%"
        gradient="from-rose-400/12 via-purple-400/10 to-amber-200/8"
        animationClass="animate-ambient-3"
        blur="blur-[160px]"
        opacity="opacity-60"
      />

      {/* Hero Floating Sparkle Stars */}
      <FloatingSparkle size={26} top="130px" left="6%" animationClass="animate-float-slow" delay="0s" />
      <FloatingSparkle size={20} top="240px" left="3%" animationClass="animate-float-reverse" delay="1.5s" />
      <FloatingSparkle size={28} top="90px" right="7%" animationClass="animate-float-slow" delay="2s" />
      <FloatingSparkle size={22} top="310px" right="4%" animationClass="animate-float-reverse" delay="0.8s" />

      {/* ================================================================== */}
      {/* ZONE 2: PILLARS & CATEGORIES (Cyan, Emerald & Electric Violet)     */}
      {/* ================================================================== */}
      {/* Rotating Colorful Gradient Halo moved to Pillars section margin (away from video reels) */}
      <ColorfulGradientHalo size={260} top="1150px" left="-70px" animationClass="animate-spin-very-slow" />

      <AuroraOrb
        size={650}
        top="1200px"
        right="-120px"
        gradient="from-cyan-400/20 via-sky-300/15 to-purple-400/10"
        animationClass="animate-ambient-3"
        blur="blur-[150px]"
        opacity="opacity-75"
      />
      <AuroraOrb
        size={600}
        top="1380px"
        left="-90px"
        gradient="from-emerald-400/16 via-teal-300/12 to-transparent"
        animationClass="animate-ambient-1"
        blur="blur-[140px]"
        opacity="opacity-70"
      />

      <FloatingSparkle size={24} top="1280px" left="5%" animationClass="animate-float-slow" delay="1s" />
      <FloatingSparkle size={22} top="1420px" right="6%" animationClass="animate-float-reverse" delay="2.4s" />

      {/* ================================================================== */}
      {/* ZONE 3: FEATURE OVERVIEW 9 STEPS (Warm Amber & Radiant Sunset)     */}
      {/* ================================================================== */}
      <AuroraOrb
        size={680}
        top="2050px"
        left="-110px"
        gradient="from-amber-400/20 via-orange-400/14 to-[#FA2D48]/10"
        animationClass="animate-ambient-2"
        blur="blur-[150px]"
        opacity="opacity-75"
      />
      <AuroraOrb
        size={620}
        top="2280px"
        right="-90px"
        gradient="from-purple-500/18 via-pink-400/14 to-amber-300/10"
        animationClass="animate-ambient-1"
        blur="blur-[140px]"
        opacity="opacity-75"
      />

      <FloatingSparkle size={26} top="2150px" right="4%" animationClass="animate-float-slow" delay="0.5s" />
      <FloatingSparkle size={20} top="2350px" left="5%" animationClass="animate-float-reverse" delay="2s" />

      {/* ================================================================== */}
      {/* ZONE 4: SPOTLIGHT FRAMES & CALCULATOR (Electric Violet, Pink, Cyan)*/}
      {/* ================================================================== */}
      <AuroraOrb
        size={700}
        top="3000px"
        right="-100px"
        gradient="from-[#FA2D48]/22 via-violet-600/18 to-cyan-400/12"
        animationClass="animate-ambient-3"
        blur="blur-[150px]"
        opacity="opacity-80"
      />
      <AuroraOrb
        size={640}
        top="3200px"
        left="-80px"
        gradient="from-indigo-500/18 via-purple-400/14 to-[#FA2D48]/10"
        animationClass="animate-ambient-2"
        blur="blur-[140px]"
        opacity="opacity-75"
      />

      <FloatingSparkle size={28} top="3080px" left="4%" animationClass="animate-float-slow" delay="1.8s" />
      <FloatingSparkle size={24} top="3300px" right="5%" animationClass="animate-float-reverse" delay="0.4s" />

      {/* Rotating Colorful Gradient Halo near Calculator */}
      <ColorfulGradientHalo size={320} top="3150px" left="-60px" animationClass="animate-spin-very-slow" />

      {/* ================================================================== */}
      {/* ZONE 5: CLOSING SECTION & EDITORIAL CTA (Vibrant Sunset & Magenta) */}
      {/* ================================================================== */}
      <AuroraOrb
        size={680}
        top="4000px"
        left="-90px"
        gradient="from-rose-500/24 via-fuchsia-500/18 to-amber-300/12"
        animationClass="animate-ambient-1"
        blur="blur-[150px]"
        opacity="opacity-85"
      />
      <AuroraOrb
        size={640}
        top="4180px"
        right="-90px"
        gradient="from-purple-600/20 via-rose-500/16 to-cyan-400/10"
        animationClass="animate-ambient-2"
        blur="blur-[140px]"
        opacity="opacity-75"
      />

      <FloatingSparkle size={26} top="4100px" left="6%" animationClass="animate-float-slow" delay="1.4s" />
      <FloatingSparkle size={22} top="4250px" right="5%" animationClass="animate-float-reverse" delay="2.2s" />
    </div>
  );
};

export default VibrantBackgroundBubbles;
