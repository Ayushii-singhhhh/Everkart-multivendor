// src/pages/vendor/Subscription.jsx
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Rocket, Search, X, Sparkles, Megaphone } from 'lucide-react';
import { useAppSelector } from '../../hooks/reduxHooks';

/* -------------------------------------------------------------------------- */
/*  IMAGES (apni product photos se replace kar sakte ho)                      */
/* -------------------------------------------------------------------------- */

const IMG = {
  sneakers: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=400&auto=format&fit=crop',
  skincare: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=400&auto=format&fit=crop',
  bag: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=400&auto=format&fit=crop',
  headphones: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=400&auto=format&fit=crop',
  fashion1: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=400&auto=format&fit=crop',
  fashion2: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=400&auto=format&fit=crop',
};

/* -------------------------------------------------------------------------- */
/*  DATA: prices / features yahan se badlo (baad mein admin API se aa sakta h) */
/* -------------------------------------------------------------------------- */

const DURATIONS = [
  { months: 1, label: '1 Month', discount: 0, badge: null },
  { months: 3, label: '3 Months', discount: 0.1, badge: 'Save 10%' },
  { months: 6, label: '6 Months', discount: 0.2, badge: 'Save 20%' },
];

const PLANS = [
  {
    id: 'banner',
    name: 'Banner Boost',
    hook: 'Be the first thing shoppers see 👀',
    tagline: 'Your product on the landing page hero banner, right where everyone lands.',
    monthly: 4999,
    maxProducts: 1,
    features: [
      'Hero banner slot on the landing page',
      'Your product photo, title & Shop Now button',
      'Max 5 vendors in rotation, so you stand out',
      'Clicks & views report',
      'Design approved within 24 hours',
    ],
  },
  {
    id: 'featured',
    name: 'Spotlight Pick',
    hook: 'Make your bestsellers shine ✨',
    tagline: 'Get featured in the Best Selling and Most Purchased sections.',
    monthly: 1999,
    maxProducts: 3,
    features: [
      'Shown in Best Selling & Most Purchased',
      'Pick a weekly or monthly spotlight',
      '"Featured" badge on your product',
      'Up to 3 products per plan',
      'Weekly performance report',
    ],
  },
  {
    id: 'search',
    name: 'Search Star',
    hook: 'Pop up first when they search 🔍',
    tagline: 'Your products rank at the top of the store search results.',
    monthly: 2999,
    maxProducts: 10,
    features: [
      'Top spot in search results',
      '"Sponsored" tag on boosted listings',
      'Keyword & category boost',
      'Up to 10 products per plan',
      'Weekly ranking & views report',
    ],
  },
  /* 4th card (Glow-Up Bundle) commented out for now:
  {
    id: 'bundle',
    name: 'Glow-Up Bundle',
    hook: 'All three. One price. Zero stress 💖',
    tagline: 'Banner + Spotlight + Search in one super-saver pack.',
    monthly: 7499,
    maxProducts: 3,
    highlight: true,
    features: [
      'Banner + Spotlight + Search Priority',
      'One payment instead of three',
      'Priority design approval',
      'Dedicated promo support',
      'Save about 25% vs buying separately',
    ],
  },
  */
];

// Har card ka apna colour mood
const THEMES = {
  banner: {
    top: 'linear-gradient(135deg,#A78BFA 0%,#F472B6 100%)',
    base: '#F6EFFF',
    soft: '#EDE9FE',
    accent: '#6D28D9',
    dot: '#8B5CF6',
    btn: 'linear-gradient(90deg,#7C3AED,#EC4899)',
    shadow: 'rgba(139,92,246,0.28)',
  },
  featured: {
    top: 'linear-gradient(135deg,#FCD34D 0%,#FB923C 100%)',
    base: '#FFF6DE',
    soft: '#FFEDD5',
    accent: '#C2410C',
    dot: '#F97316',
    btn: 'linear-gradient(90deg,#F97316,#EA580C)',
    shadow: 'rgba(249,115,22,0.28)',
  },
  search: {
    top: 'linear-gradient(135deg,#5EEAD4 0%,#38BDF8 100%)',
    base: '#E7FBF6',
    soft: '#CCFBF1',
    accent: '#0F766E',
    dot: '#14B8A6',
    btn: 'linear-gradient(90deg,#0D9488,#0891B2)',
    shadow: 'rgba(20,184,166,0.28)',
  },
  bundle: {
    top: 'linear-gradient(135deg,#FB7185 0%,#FDBA74 100%)',
    base: '#FFEAF0',
    soft: '#FFE4E6',
    accent: '#BE123C',
    dot: '#F43F5E',
    btn: 'linear-gradient(90deg,#F43F5E,#F97316)',
    shadow: 'rgba(244,63,94,0.30)',
  },
};

// Featured plan mein vendor kaunsa section chunega
const PLACEMENTS = {
  featured: [
    { id: 'best-selling', label: 'Best Selling Products' },
    { id: 'most-week', label: 'Most Purchased · This Week' },
    { id: 'most-month', label: 'Most Purchased · This Month' },
  ],
};

const STEPS = [
  { emoji: '🎯', title: 'Pick a boost', text: 'Choose the plan and how many months you want.' },
  { emoji: '🛍️', title: 'Choose your products', text: 'Select the products you want to show off.' },
  { emoji: '⚡', title: 'We make it live', text: 'Our team approves it and your promo goes live.' },
];

// Demo data (apne real products / subscriptions se replace karo)
const DEMO_PRODUCTS = [
  { id: 'p1', name: 'Aura Silk Dress', price: 14850 },
  { id: 'p2', name: 'Linen Blazer', price: 9800 },
  { id: 'p3', name: 'Gold Earrings', price: 6450 },
  { id: 'p4', name: 'Cashmere Knit', price: 11200 },
  { id: 'p5', name: 'Structured Bag', price: 8500 },
  { id: 'p6', name: 'Velvet Evening Mule', price: 7200 },
];

const DEMO_ACTIVE = [
  {
    id: 1,
    plan: 'Spotlight Pick',
    detail: 'Most Purchased · This Week · Aura Silk Dress',
    status: 'Active',
    ends: '20 Nov 2026',
  },
  {
    id: 2,
    plan: 'Search Star',
    detail: '3 products boosted',
    status: 'Pending approval',
    ends: '-',
  },
];

/* -------------------------------------------------------------------------- */
/*  HELPERS                                                                   */
/* -------------------------------------------------------------------------- */

const inr = (n) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;

const priceFor = (plan, months) => {
  const d = DURATIONS.find((x) => x.months === months) ?? DURATIONS[0];
  const gross = plan.monthly * d.months;
  const total = Math.round(gross * (1 - d.discount));
  return {
    total,
    perMonth: Math.round(total / d.months),
    saved: gross - total,
  };
};

/* -------------------------------------------------------------------------- */
/*  DECORATIVE BITS                                                           */
/* -------------------------------------------------------------------------- */

// Upar neeche tairne wala wrapper
const Float = ({ children, delay = 0, y = 8, className = '' }) => (
  <motion.div
    className={className}
    animate={{ y: [0, -y, 0] }}
    transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay }}
  >
    {children}
  </motion.div>
);

// Chamakta hua sitara
const Twinkle = ({ className = '', delay = 0, size = 16, color = '#fff' }) => (
  <motion.svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={`absolute pointer-events-none ${className}`}
    animate={{ scale: [0.6, 1.15, 0.6], opacity: [0.4, 1, 0.4], rotate: [0, 20, 0] }}
    transition={{ duration: 2.4, repeat: Infinity, delay }}
  >
    <path
      d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z"
      fill={color}
    />
  </motion.svg>
);

// Sticker jaisa chhota label
const Sticker = ({ children, className = '' }) => (
  <span
    className={`absolute z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide shadow-md whitespace-nowrap ${className}`}
  >
    {children}
  </span>
);

const Polaroid = ({ src }) => (
  <div className="w-[98px] rounded-2xl bg-white p-1.5 shadow-xl">
    <img src={src} alt="" className="w-full h-[96px] rounded-xl object-cover" />
    <div className="mt-1.5 flex items-center justify-between px-0.5">
      <span className="h-1.5 w-10 rounded-full bg-slate-200" />
      <span className="text-[10px] text-rose-500">♥</span>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/*  CARD TOP VISUALS (photos + stickers + animation)                          */
/* -------------------------------------------------------------------------- */

const BannerVisual = () => (
  <div className="relative w-[236px]">
    <Float y={6}>
      <div className="relative w-[236px] h-[122px] -rotate-3 rounded-2xl bg-white shadow-[0_14px_30px_rgba(124,58,237,0.35)] overflow-hidden">
        <div className="absolute left-4 top-4 space-y-2">
          <div className="h-2.5 w-20 rounded-full bg-[#7C3AED]" />
          <div className="h-2 w-28 rounded-full bg-slate-200" />
          <div className="h-2 w-16 rounded-full bg-slate-200" />
          <div
            className="mt-2 inline-flex items-center h-5 px-3 rounded-full text-[8px] font-extrabold text-white"
            style={{ background: 'linear-gradient(90deg,#8B5CF6,#EC4899)' }}
          >
            SHOP NOW
          </div>
        </div>
        <img
          src={IMG.bag}
          alt=""
          className="absolute right-0 top-0 h-full w-[52%] object-cover"
          style={{ clipPath: 'polygon(22% 0,100% 0,100% 100%,0 100%)' }}
        />
      </div>
    </Float>
    <Sticker className="-top-3 -left-3 bg-yellow-300 text-slate-900 -rotate-6">HERO BANNER 🔥</Sticker>
    <Sticker className="-bottom-4 -right-2 bg-white text-pink-600 rotate-6">YOUR PRODUCT HERE 👆</Sticker>
  </div>
);

const FeaturedVisual = () => (
  <div className="relative w-[220px] h-[160px]">
    <Float delay={0.5} className="absolute left-3 top-8">
      <div className="-rotate-[9deg]">
        <Polaroid src={IMG.sneakers} />
      </div>
    </Float>
    <Float delay={0} className="absolute right-3 top-1">
      <div className="rotate-[7deg]">
        <Polaroid src={IMG.skincare} />
      </div>
    </Float>
    <Sticker className="top-0 left-0 bg-white text-orange-600 -rotate-6">⭐ FEATURED</Sticker>
    <Sticker className="bottom-0 right-0 bg-rose-500 text-white rotate-3">🔥 BEST SELLER</Sticker>
  </div>
);

const SearchVisual = () => (
  <div className="w-[232px]">
    <div className="h-10 rounded-full bg-white shadow-lg flex items-center gap-2 px-4">
      <Search className="w-4 h-4 text-teal-600" />
      <span className="text-[12px] font-semibold text-slate-700">red party dress</span>
      <motion.span
        className="w-px h-4 bg-teal-500"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      />
    </div>
    <Float y={4}>
      <div className="mt-2 rounded-2xl bg-white shadow-xl p-2 flex items-center gap-2.5 ring-2 ring-teal-300">
        <img src={IMG.fashion1} alt="" className="w-11 h-11 rounded-xl object-cover" />
        <div className="flex-1 space-y-1.5">
          <div className="h-2 w-20 rounded-full bg-slate-300" />
          <div className="h-2 w-12 rounded-full bg-slate-200" />
        </div>
        <span className="text-[8px] font-extrabold px-2 py-1 rounded-full bg-teal-500 text-white whitespace-nowrap">
          AD · #1 ✨
        </span>
      </div>
    </Float>
    <div className="mt-1.5 mx-3 rounded-2xl bg-white/70 p-2 flex items-center gap-2.5">
      <img src={IMG.bag} alt="" className="w-8 h-8 rounded-lg object-cover" />
      <div className="space-y-1.5">
        <div className="h-1.5 w-16 rounded-full bg-slate-300" />
        <div className="h-1.5 w-10 rounded-full bg-slate-200" />
      </div>
    </div>
  </div>
);

const BundleVisual = () => (
  <div className="relative w-[250px] h-[156px]">
    <div className="absolute left-3 top-10 -rotate-[10deg]">
      <img
        src={IMG.skincare}
        alt=""
        className="w-[72px] h-[88px] rounded-2xl object-cover ring-4 ring-white shadow-xl"
      />
    </div>
    <div className="absolute right-3 top-10 rotate-[10deg]">
      <img
        src={IMG.headphones}
        alt=""
        className="w-[72px] h-[88px] rounded-2xl object-cover ring-4 ring-white shadow-xl"
      />
    </div>
    <div className="absolute inset-x-0 top-3 flex justify-center">
      <Float y={7}>
        <img
          src={IMG.fashion2}
          alt=""
          className="w-[104px] h-[104px] rounded-full object-cover ring-4 ring-white shadow-2xl"
        />
      </Float>
    </div>
    <span className="absolute left-1/2 -translate-x-1/2 -top-3 text-2xl">👑</span>
    <Sticker className="bottom-0 left-0 bg-white text-violet-600 -rotate-6">🖼️ Banner</Sticker>
    <Sticker className="-bottom-3 left-1/2 -translate-x-1/2 bg-yellow-300 text-slate-900">⭐ Spotlight</Sticker>
    <Sticker className="bottom-0 right-0 bg-white text-teal-600 rotate-6">🔍 Search</Sticker>
  </div>
);

const VISUALS = {
  banner: BannerVisual,
  featured: FeaturedVisual,
  search: SearchVisual,
  bundle: BundleVisual,
};

/* -------------------------------------------------------------------------- */
/*  DURATION TOGGLE (sliding pill)                                            */
/* -------------------------------------------------------------------------- */

const DurationToggle = ({ value, onChange }) => (
  <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-white border border-pink-100 shadow-md shadow-pink-200/40">
    {DURATIONS.map((d) => {
      const active = d.months === value;
      return (
        <button
          key={d.months}
          type="button"
          onClick={() => onChange(d.months)}
          className={`relative px-4 sm:px-5 py-2 rounded-full text-sm font-bold transition-colors ${
            active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {active && (
            <motion.span
              layoutId="duration-pill"
              className="absolute inset-0 rounded-full"
              style={{ background: 'linear-gradient(90deg,#8B5CF6,#EC4899)' }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative z-10 flex items-center gap-2">
            {d.label}
            {d.badge && (
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-white/25 text-white' : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {d.badge}
              </span>
            )}
          </span>
        </button>
      );
    })}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  PLAN CARD                                                                 */
/* -------------------------------------------------------------------------- */

const PlanCard = ({ plan, months, index, onSelect }) => {
  const theme = THEMES[plan.id];
  const Visual = VISUALS[plan.id];
  const { total, perMonth, saved } = priceFor(plan, months);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { delay: index * 0.08, type: 'spring', stiffness: 200, damping: 20 },
      }}
      whileHover={{ y: -8, transition: { type: 'spring', stiffness: 300, damping: 20 } }}
      className={`relative flex flex-col h-full rounded-[32px] overflow-hidden border-2 ${
        plan.highlight ? 'border-rose-400' : 'border-white'
      }`}
      style={{ background: theme.base, boxShadow: `0 18px 40px ${theme.shadow}` }}
    >
      {/* ---- top: colourful zone with photos, stickers, wave cut ---- */}
      <div className="relative h-[220px]">
        <div
          className="absolute inset-x-0 top-0 h-[182px] overflow-hidden"
          style={{ background: theme.top }}
        >
          <div className="absolute -top-10 -left-10 w-36 h-36 rounded-full bg-white/20" />
          <div className="absolute top-8 -right-10 w-28 h-28 rounded-full bg-white/20" />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.4) 1.5px, transparent 1.5px)',
              backgroundSize: '16px 16px',
            }}
          />
        </div>
        <svg
          className="absolute inset-x-0 top-[154px] w-full h-7"
          viewBox="0 0 400 28"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 14 C 50 0, 100 28, 150 14 S 250 0, 300 14 S 370 26, 400 12 L400 28 L0 28 Z"
            fill={theme.base}
          />
        </svg>

        <Twinkle className="top-5 left-6" size={16} />
        <Twinkle className="top-12 right-8" size={12} delay={0.8} />
        <Twinkle className="bottom-14 left-5" size={11} delay={1.4} />

        {plan.highlight && (
          <span className="absolute top-4 right-4 z-20 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-rose-600 text-[10px] font-extrabold shadow-md">
            <Sparkles className="w-3 h-3" /> MOST LOVED 💖
          </span>
        )}

        <div className="absolute inset-0 flex items-center justify-center pt-2">
          <Visual />
        </div>
      </div>

      {/* ---- body ---- */}
      <div className="relative z-10 px-6 pb-6 flex flex-col flex-1">
        <div className="text-center">
          <h3 className="text-[22px] font-extrabold tracking-tight text-slate-900">{plan.name}</h3>
          <p className="mt-1 text-[13px] font-bold" style={{ color: theme.accent }}>
            {plan.hook}
          </p>
        </div>
        <p className="mt-2 text-center text-[13px] text-slate-600 leading-relaxed min-h-[40px]">
          {plan.tagline}
        </p>

        {/* price */}
        <div className="mt-4 rounded-2xl bg-white/85 px-4 py-3 shadow-sm">
          <div className="flex items-end justify-between gap-2">
            <div className="flex items-end gap-1.5">
              <span className="text-[34px] leading-none font-extrabold tabular-nums text-slate-900">
                {inr(perMonth)}
              </span>
              <span className="text-xs font-semibold text-slate-500 mb-1">/ month</span>
            </div>
            <span
              className="mb-1 text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap"
              style={{ background: theme.soft, color: theme.accent }}
            >
              {months} {months === 1 ? 'month' : 'months'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Pay {inr(total)} once
            {saved > 0 && (
              <span className="font-bold text-emerald-600"> · 🎉 you save {inr(saved)}</span>
            )}
          </p>
        </div>

        {/* CTA */}
        <button
          type="button"
          onClick={() => onSelect(plan)}
          className="relative overflow-hidden mt-4 w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.97]"
          style={{ background: theme.btn, boxShadow: `0 10px 22px ${theme.shadow}` }}
        >
          <motion.span
            className="absolute inset-y-0 left-0 w-10 -skew-x-12 bg-white/30 pointer-events-none"
            animate={{ x: ['-150%', '600%'] }}
            transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' }}
          />
          <Rocket className="relative w-4 h-4" />
          <span className="relative">Boost my store</span>
        </button>

        {/* features */}
        <p className="mt-6 mb-3 text-[11px] font-extrabold tracking-[0.12em] text-slate-500">
          WHAT YOU GET 🎁
        </p>
        <ul className="space-y-2.5 flex-1">
          {plan.features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-[13px] text-slate-700 leading-snug">
              <span
                className="mt-0.5 w-4 h-4 shrink-0 rounded-full flex items-center justify-center"
                style={{ background: theme.dot }}
              >
                <Check className="w-2.5 h-2.5 text-white" strokeWidth={3.5} />
              </span>
              {f}
            </li>
          ))}
        </ul>

        <p className="mt-5 text-center text-xs font-semibold text-slate-500">
          ⚡ Goes live within 24 hrs of approval
        </p>
      </div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/*  SUBSCRIBE MODAL (placement + product choose karne ke liye)                */
/* -------------------------------------------------------------------------- */

const SubscribeModal = ({ plan, months, products, onClose, onConfirm }) => {
  const theme = THEMES[plan.id];
  const placements = PLACEMENTS[plan.id] ?? null;
  const [placement, setPlacement] = useState(placements ? placements[0].id : null);
  const [selected, setSelected] = useState([]);
  const { total } = priceFor(plan, months);

  const toggleProduct = (id) =>
    setSelected((prev) => {
      if (plan.maxProducts === 1) return [id];
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= plan.maxProducts) return prev;
      return [...prev, id];
    });

  const canSubmit = selected.length > 0 && (!placements || placement);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[28px] bg-white shadow-2xl"
      >
        <div className="relative p-6 pb-5" style={{ background: theme.base }}>
          <Twinkle className="top-4 right-16" size={14} color={theme.dot} />
          <Twinkle className="top-10 right-8" size={10} color={theme.dot} delay={0.7} />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-extrabold" style={{ color: theme.accent }}>
                {months} {months === 1 ? 'month' : 'months'} plan
              </p>
              <h3 className="text-xl font-extrabold text-slate-900">{plan.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{plan.hook}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center shadow-sm"
              aria-label="Close"
            >
              <X className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        <div className="p-6 pt-5">
          {placements && (
            <div>
              <p className="text-[13px] font-bold text-slate-700 mb-2">Where should it be featured?</p>
              <div className="flex flex-wrap gap-2">
                {placements.map((p) => {
                  const on = placement === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlacement(p.id)}
                      className="px-3.5 py-2 rounded-full text-xs font-bold border-2 transition-colors"
                      style={
                        on
                          ? { background: theme.soft, borderColor: theme.dot, color: theme.accent }
                          : { background: '#fff', borderColor: '#E5E9F0', color: '#475569' }
                      }
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className={placements ? 'mt-5' : ''}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[13px] font-bold text-slate-700">
                Select {plan.maxProducts === 1 ? 'a product' : 'your products'}
              </p>
              <span className="text-xs font-semibold text-slate-400">
                {selected.length} / {plan.maxProducts}
              </span>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {products.map((p) => {
                const on = selected.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProduct(p.id)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border-2 text-left transition-colors"
                    style={
                      on
                        ? { background: theme.base, borderColor: theme.dot }
                        : { background: '#fff', borderColor: '#EEF1F6' }
                    }
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{inr(p.price)}</p>
                    </div>
                    <span
                      className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                      style={
                        on
                          ? { background: theme.dot, borderColor: theme.dot }
                          : { borderColor: '#D8DEE9' }
                      }
                    >
                      {on && <Check className="w-3 h-3 text-white" strokeWidth={3.5} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Total payable</p>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{inr(total)}</p>
            </div>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() =>
                onConfirm({ planId: plan.id, months, placement, productIds: selected, total })
              }
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white text-sm font-extrabold disabled:opacity-50 disabled:cursor-not-allowed transition-transform hover:scale-[1.03] active:scale-[0.97]"
              style={{ background: theme.btn }}
            >
              <Rocket className="w-4 h-4" />
              Pay & Request
            </button>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Your promotion goes live after admin approval (usually within 24 hours).
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/*  ACTIVE PROMOTIONS                                                         */
/* -------------------------------------------------------------------------- */

const statusStyle = {
  Active: 'bg-emerald-50 text-emerald-700',
  'Pending approval': 'bg-amber-50 text-amber-700',
  Expired: 'bg-slate-100 text-slate-500',
};

const ActivePromotions = ({ items }) => (
  <div className="rounded-[28px] bg-white border border-pink-100 shadow-[0_8px_24px_rgba(244,114,182,0.12)] p-6">
    <div className="flex items-center gap-2 mb-4">
      <span className="w-9 h-9 rounded-full bg-pink-100 flex items-center justify-center">
        <Megaphone className="w-4 h-4 text-pink-500" />
      </span>
      <h3 className="text-base font-extrabold text-slate-900">Your active promotions</h3>
    </div>

    {items.length === 0 ? (
      <p className="text-sm text-slate-500">
        No promotions yet. Pick a boost above and get your products noticed ✨
      </p>
    ) : (
      <div className="divide-y divide-slate-100">
        {items.map((s) => (
          <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-900">{s.plan}</p>
              <p className="text-xs text-slate-500">{s.detail}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-500">Ends: {s.ends}</span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  statusStyle[s.status] ?? statusStyle.Expired
                }`}
              >
                {s.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  PAGE                                                                      */
/* -------------------------------------------------------------------------- */

export const VendorSubscriptions = ({
  products: propProducts,
  activeSubscriptions = DEMO_ACTIVE,
}) => {
  const [months, setMonths] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [notice, setNotice] = useState('');

  // Fallback to real products from Redux if available, or DEMO_PRODUCTS
  const reduxProducts = useAppSelector((state) => state.vendor?.products);
  const formattedReduxProducts =
    reduxProducts && reduxProducts.length > 0
      ? reduxProducts.map((p) => ({
          id: p._id || p.id,
          name: p.title || p.name || 'Product',
          price: p.price || (p.variants && p.variants[0]?.price) || 999,
        }))
      : null;

  const products = propProducts || formattedReduxProducts || DEMO_PRODUCTS;

  const handleConfirm = (payload) => {
    // API request placeholder
    console.log('Subscription request:', payload);
    setSelectedPlan(null);
    setNotice('Yay! Request sent 🎉 We will review it and make it live within 24 hours.');
  };

  return (
    <div className="vs-root max-w-[1400px] mx-auto space-y-6 antialiased text-slate-900">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        .vs-root, .vs-root * { font-family: 'Inter', ui-sans-serif, system-ui, sans-serif !important; }
      `}</style>

      {/* ---------------- hero (decreased top gap) ---------------- */}
      <div className="relative overflow-hidden rounded-[28px] sm:rounded-[32px] px-6 py-6 sm:py-7 text-center bg-gradient-to-r from-pink-100 via-amber-50 to-teal-100 shadow-sm">
        <div className="absolute -top-16 -left-10 w-56 h-56 rounded-full bg-pink-300/40 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-20 right-10 w-64 h-64 rounded-full bg-teal-300/40 blur-2xl pointer-events-none" />
        <div className="absolute top-6 right-1/4 w-32 h-32 rounded-full bg-yellow-300/40 blur-2xl pointer-events-none" />
        <Twinkle className="top-8 left-[12%]" size={20} color="#F472B6" />
        <Twinkle className="top-16 right-[14%]" size={16} color="#FB923C" delay={0.6} />
        <Twinkle className="bottom-10 left-[22%]" size={14} color="#14B8A6" delay={1.2} />

        <div className="relative space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-pink-600 text-xs font-extrabold shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> Promotions & Boost
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Ready to go <span className="text-pink-500">viral</span>? 🚀
          </h1>
          <p className="text-xs text-slate-600 max-w-xl mx-auto font-medium">
            Put your products in front of every shopper: on the banner, in the spotlight, or at the
            very top of search.
          </p>
          <div className="pt-1">
            <DurationToggle value={months} onChange={setMonths} />
          </div>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold px-4 py-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ---------------- cards (3 cards in one row) ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {PLANS.map((plan, i) => (
          <PlanCard key={plan.id} plan={plan} months={months} index={i} onSelect={setSelectedPlan} />
        ))}
      </div>

      {/* ---------------- how it works ---------------- */}
      <div>
        <h2 className="text-xl font-extrabold text-center mb-5">How it works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STEPS.map((s, i) => (
            <div
              key={s.title}
              className="rounded-[28px] bg-white border border-slate-100 shadow-sm p-5 flex items-start gap-4"
            >
              <span className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-pink-100 to-amber-100 flex items-center justify-center text-2xl">
                {s.emoji}
              </span>
              <div>
                <p className="text-[11px] font-extrabold text-pink-500">STEP {i + 1}</p>
                <p className="text-sm font-extrabold text-slate-900">{s.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ActivePromotions items={activeSubscriptions} />

      <AnimatePresence>
        {selectedPlan && (
          <SubscribeModal
            key={selectedPlan.id}
            plan={selectedPlan}
            months={months}
            products={products}
            onClose={() => setSelectedPlan(null)}
            onConfirm={handleConfirm}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export const Subscription = VendorSubscriptions;
export default VendorSubscriptions;
