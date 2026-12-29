// src/pages/influencer/InfluencerLanding.jsx
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight, Bot,
  Calculator,
  Check, ChevronDown, ChevronRight, Cpu, Crown, Flame, Gift, Layers,
  Link2,
  Lock, Menu, RotateCcw, ShieldCheck,
  ShoppingBag, Sparkles, UserCheck, Video,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Zap
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  FaCube,
  FaInstagram,
  FaLinkedin,
  FaMeta,
  FaPinterestP,
  FaSnapchat,
  FaTiktok,
  FaXTwitter,
  FaYoutube,
} from 'react-icons/fa6';
import { Link } from 'react-router-dom';
import AnimatedAccordion, {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/AnimatedAccordion';
import { CREATOR_TIERS } from '../../utils/constants';
import AutoTranslate from '../../utils/language/AutoTranslate';
import HoverImageReveal from '../../components/influencer/HoverImageReveal';
import SpotlightFrames from '../../components/influencer/SpotlightFrames';
import VibrantBackgroundBubbles, {
  AuroraOrb,
  FloatingSparkle,
  FloatingColorBadge,
  ColorfulGradientHalo,
} from '../../components/influencer/VibrantBackgroundBubbles';

// SAMSUNG, Sainsbury's, Adobe, McDonald's, Disney+, H&M, Spotify, ASOS, Amazon
const SamsungLogo = () => (
  <span className="font-black text-xl sm:text-2xl tracking-[0.16em] text-black font-sans uppercase shrink-0 opacity-90 hover:opacity-100 transition-opacity">
    SAMSUNG
  </span>
);

const SainsburysLogo = () => (
  <span className="font-sans font-black text-xl sm:text-2xl tracking-tight text-black shrink-0 opacity-90 hover:opacity-100 transition-opacity">
    Sainsbury&apos;s
  </span>
);

const AdobeLogo = () => (
  <div className="flex items-center gap-1.5 font-bold text-xl sm:text-2xl tracking-tight text-black shrink-0 opacity-90 hover:opacity-100 transition-opacity">
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#FA0F00]" aria-hidden="true">
      <path d="M14.58 2H24v20zM9.42 2H0v20zM12 10.94L16.27 22h-3.48l-1.64-4.27h-2.3L12 10.94z" />
    </svg>
    <span className="font-black tracking-tight font-sans">Adobe</span>
  </div>
);

const McDonaldsLogo = () => (
  <div className="flex items-center gap-1.5 font-bold text-xl sm:text-2xl tracking-tight text-black shrink-0 opacity-90 hover:opacity-100 transition-opacity">
    <svg viewBox="0 0 24 24" className="w-6 h-5 fill-[#FFBC0D]" aria-hidden="true">
      <path d="M17.47 5.56c-1.62 0-2.98 1.05-3.47 2.53-.49-1.48-1.85-2.53-3.47-2.53-2.09 0-3.79 1.76-3.79 3.92V19h2.38V9.48c0-.85.66-1.54 1.48-1.54.81 0 1.48.69 1.48 1.54V19h2.38V9.48c0-.85.66-1.54 1.48-1.54.81 0 1.48.69 1.48 1.54V19H21V9.48c0-2.16-1.7-3.92-3.53-3.92z" />
    </svg>
    <span className="font-black font-sans">McDonald&apos;s</span>
  </div>
);

const DisneyPlusLogo = () => (
  <div className="flex items-center font-bold text-xl sm:text-2xl tracking-tight text-black shrink-0 opacity-90 hover:opacity-100 transition-opacity">
    <span className="font-sans italic font-black text-2xl tracking-tighter">Disney</span>
    <span className="text-xl font-black text-sky-600 sm:text-black ml-0.5">+</span>
  </div>
);

const HMLogo = () => (
  <span className="font-black italic text-2xl sm:text-3xl tracking-tighter text-[#E50010] sm:text-black shrink-0 opacity-90 hover:opacity-100 transition-opacity">
    H&amp;M
  </span>
);

const SpotifyLogo = ({ className = 'h-6 w-auto' }) => (
  <span className="font-black text-2xl tracking-tight lowercase text-black font-sans flex items-center gap-1.5 opacity-90 hover:opacity-100 transition-opacity">
    <svg viewBox="0 0 24 24" fill="#1ED760" className="w-6 h-6 shrink-0">
      <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.563.387-.857.207-2.35-1.436-5.308-1.76-8.792-.963-.335.077-.67-.133-.746-.468-.077-.334.132-.67.467-.746 3.808-.87 7.076-.503 9.721 1.113.294.18.387.562.207.857zm1.224-2.72c-.226.368-.71.482-1.078.256-2.69-1.653-6.79-2.132-9.971-1.166-.413.125-.85-.11-.976-.523-.125-.413.11-.85.523-.976 3.633-1.103 8.147-.568 11.246 1.332.368.226.482.71.256 1.077zm.105-2.835C14.692 8.94 9.38 8.766 6.297 9.702c-.494.15-1.018-.13-1.168-.624-.15-.494.13-1.018.624-1.168 3.54-1.074 9.407-.866 13.12 1.34.444.263.589.84.325 1.284-.263.444-.84.59-1.284.325z" />
    </svg>
    <span className="text-black font-extrabold text-xl">spotify</span>
  </span>
);

const AsosLogo = () => (
  <span className="font-black text-2xl tracking-tighter lowercase text-black font-sans opacity-90 hover:opacity-100 transition-opacity">
    asos
  </span>
);

const SharkNinjaLogo = () => (
  <span className="font-extrabold text-xl tracking-tight text-black font-sans flex items-center opacity-90 hover:opacity-100 transition-opacity">
    <span className="italic font-black text-2xl">Shark</span>
    <span className="text-slate-300 font-light mx-1 text-2xl">|</span>
    <span className="tracking-widest font-black text-xl">NINJA</span>
  </span>
);

const MonzoLogo = () => (
  <span className="font-black text-2xl tracking-tight lowercase text-black font-sans flex items-center gap-0.5 opacity-90 hover:opacity-100 transition-opacity">
    monzo
    <span className="w-2 h-2 rounded-full bg-[#FA2D48] inline-block mb-1"></span>
  </span>
);

const ViatorLogo = () => (
  <span className="font-black text-2xl tracking-tight lowercase text-black font-sans opacity-90 hover:opacity-100 transition-opacity">
    viator
  </span>
);

const HelloFreshLogo = () => (
  <span className="font-black text-base tracking-widest uppercase text-black font-sans flex items-center gap-1 opacity-90 hover:opacity-100 transition-opacity">
    <span className="w-5 h-5 rounded-full bg-[#FA2D48] text-white flex items-center justify-center">
      <Sparkles className="w-2.5 h-2.5 fill-white text-white" />
    </span>
    <span>HELLO<span className="text-[#FA2D48]">FRESH</span></span>
  </span>
);

const AmazonLogo = () => (
  <span className="font-black text-2xl tracking-tight lowercase text-black font-sans opacity-90 hover:opacity-100 transition-opacity">
    amazon
  </span>
);

const GoogleLogo = ({ className = 'h-6 w-auto' }) => (
  <svg viewBox="0 0 95 30" fill="none" className={className} aria-label="Google">
    <text x="2" y="22" fontFamily="sans-serif" fontSize="21" fontWeight="700" letterSpacing="-0.5px">
      <tspan fill="#4285F4">G</tspan>
      <tspan fill="#EA4335">o</tspan>
      <tspan fill="#FBBC05">o</tspan>
      <tspan fill="#4285F4">g</tspan>
      <tspan fill="#34A853">l</tspan>
      <tspan fill="#EA4335">e</tspan>
    </text>
  </svg>
);

// Smooth Rolling Animated Number Counter for Calculator
const AnimatedNumber = ({ value }) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 400;
    const startTime = performance.now();

    const update = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4); // easeOutQuart
      const current = Math.round(start + (end - start) * ease);
      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    };

    const animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [value]);

  return <span>{displayValue.toLocaleString('en-IN')}</span>;
};

// INFLUENCER LANDING COMPONENT
export const InfluencerLanding = () => {
  // NAVBAR SCROLL SQUEEZE & FROSTED GLASS STATE ("squeez and grass bg")
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navDropdown, setNavDropdown] = useState(null);
  const dropdownTimerRef = useRef(null);
  const landingRootRef = useRef(null);
  const progressBarRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Scroll-Driven Animation Fallbacks (for browsers without CSS scroll()/view() support)
  useEffect(() => {
    const root = landingRootRef.current;
    if (!root) return undefined;

    const prefersMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (!prefersMotion) return undefined;

    const cleanups = [];

    // 1. Scroll progress bar fallback when CSS animation-timeline: scroll() is unsupported
    if (!CSS.supports('animation-timeline', 'scroll()') && progressBarRef.current) {
      const updateProgress = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${ratio})`;
        }
      };
      window.addEventListener('scroll', updateProgress, { passive: true });
      updateProgress();
      cleanups.push(() => window.removeEventListener('scroll', updateProgress));
    }

    // 2. IntersectionObserver reveal & parallax fallback when CSS view() + animation-range is unsupported
    if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) {
      const revealEls = root.querySelectorAll(
        '.scroll-reveal-up, .scroll-reveal-left, .scroll-reveal-right, .scroll-reveal-scale'
      );

      revealEls.forEach((el) => el.classList.add('scroll-fallback-init'));

      const isMobileViewport = window.innerWidth < 768;
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('scroll-fallback-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        {
          threshold: isMobileViewport ? 0.04 : 0.1,
          rootMargin: isMobileViewport ? '0px 0px -12px 0px' : '0px 0px -32px 0px',
        }
      );

      revealEls.forEach((el) => revealObserver.observe(el));
      cleanups.push(() => revealObserver.disconnect());

      // Lightweight IntersectionObserver-gated parallax fallback
      const parallaxSections = root.querySelectorAll('.parallax-section');
      const activeSections = new Set();
      let rafId = null;

      const updateParallax = () => {
        rafId = null;
        const vh = window.innerHeight;
        const mobileFactor = window.innerWidth < 768 ? 0.4 : 1;
        activeSections.forEach((sec) => {
          const rect = sec.getBoundingClientRect();
          const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
          const offset = (progress - 0.5) * -70 * mobileFactor;
          sec.querySelectorAll('.scroll-parallax-slow').forEach((el) => {
            el.style.transform = `translate3d(0, ${offset}px, 0)`;
          });
          sec.querySelectorAll('.scroll-parallax-reverse').forEach((el) => {
            el.style.transform = `translate3d(0, ${-offset}px, 0)`;
          });
          sec.querySelectorAll('.scroll-parallax-hero-media').forEach((el) => {
            const heroExit = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
            el.style.transform = `translate3d(0, ${heroExit * -42 * mobileFactor}px, 0)`;
          });
        });
      };

      const onParallaxScroll = () => {
        if (!rafId && activeSections.size > 0) {
          rafId = requestAnimationFrame(updateParallax);
        }
      };

      const secObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              activeSections.add(entry.target);
            } else {
              activeSections.delete(entry.target);
            }
          });
          onParallaxScroll();
        },
        { threshold: 0 }
      );

      parallaxSections.forEach((sec) => secObserver.observe(sec));
      window.addEventListener('scroll', onParallaxScroll, { passive: true });
      updateParallax();

      cleanups.push(() => {
        secObserver.disconnect();
        window.removeEventListener('scroll', onParallaxScroll);
        if (rafId) cancelAnimationFrame(rafId);
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  const handleMouseEnter = (menuName) => {
    if (dropdownTimerRef.current) clearTimeout(dropdownTimerRef.current);
    setNavDropdown(menuName);
  };

  const handleMouseLeave = () => {
    dropdownTimerRef.current = setTimeout(() => {
      setNavDropdown(null);
    }, 180);
  };

  // ==========================================================================
  // HERO STAGGERED AUTO-SCROLLING VIDEO COLUMNS (Exact Match to Image 1 & 2)
  // Clean, bright creator reels matching Influencer.com style without dark clutter
  // ==========================================================================
  const [heroMuted, setHeroMuted] = useState(true);

  const heroCol1 = [
    {
      id: 'hc-man-sweater',
      creator: '@pedro.style',
      title: 'Editorial Portrait',
      videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/21/72/cb/2172cb1b7d7151ee3bff4b2c4eda191f_720w.mp4',
      poster: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 'hc-perfume-spray',
      creator: '@glow.beauty',
      title: 'Luxury Fragrance Routine',
      videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/e1/c4/c4/e1c4c4d14008d23a79c69e7fa0386fea_720w.mp4',
      poster: 'https://images.unsplash.com/photo-1546554137-f86b9593a222?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 'hc-fine-jewellery',
      creator: '@diamade',
      title: 'Solitaire Diamond Close-up',
      videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/f2/54/6c/f2546c9264ce6fffd02303754b0994fc_720w.mp4',
      poster: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 'hc-haute-runway',
      creator: '@vogue.runway',
      title: 'Couture Fashion Movement',
      videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/ba/bc/38/babc381c3f60ebe8c3088fcf5992567e_720w.mp4',
      poster: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const heroCol2 = [
    {
      id: 'hc-prada-bag',
      creator: '@prada.atelier',
      title: 'Handcrafted Leather Bag',
      videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/b5/52/19/b552197c1d6aaec1dc6924b6149e24ab_720w.mp4',
      poster: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 'hc-rhode-lip',
      creator: '@rhodeskin',
      title: 'Peptide Lip Tint Swatch',
      videoUrl: 'https://v1.pinimg.com/videos/mc/expMp4/95/9e/f5/959ef5b9474c67cb8a803132ce37a728_t1.mp4',
      poster: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 'hc-sports-athlete',
      creator: '@nike.athlete',
      title: 'High Performance Action',
      videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/92/76/76/927676d1edd3626a838d0e672cbf1505_360w.mp4',
      poster: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 'hc-street-style',
      creator: '@urban.look',
      title: 'London Streetwear Walk',
      videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/76/6a/f2/766af2efd9457fcd0659450a9b68fc50_720w.mp4',
      poster: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const [activeCategoryTab, setActiveCategoryTab] = useState('bags');

  const categoryCardsData = [
    {
      id: 'bags',
      tabLabel: 'Bags',
      brand: 'Bags',
      title: 'Luxury Leather Bags',
      categorySubtitle: 'Couture Handcrafted Bags',
      bg: '#9AD9FA',
      textAccent: '#0369A1',
      tagColor: '#0369A1',
      isDark: false,
      logoPillText: 'Bags',
      videos: [
        {
          id: 'v-b1',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/b5/52/19/b552197c1d6aaec1dc6924b6149e24ab_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
          creator: '@prada',
          brand: 'PRADA ATELIER',
          title: 'Couture Handcrafted Leather Bag',
          price: 145000,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-b2',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/ba/bc/38/babc381c3f60ebe8c3088fcf5992567e_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80',
          creator: '@chanelofficial',
          brand: 'CHANEL PARIS',
          title: 'Quilted Classic Flap Luxury Bag',
          price: 320000,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-b3',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/76/6a/f2/766af2efd9457fcd0659450a9b68fc50_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
          creator: '@bottegaveneta',
          brand: 'BOTTEGA VENETA',
          title: 'Intrecciato Woven Calfskin Tote',
          price: 265000,
          overlayBtn: 'Shop Now',
          overlayBtnColor: 'green',
        },
      ],
      metrics: [
        '56% Conversion',
        '202% Creator ROI',
        '68M+ Views',
      ],
    },
    {
      id: 'makeup',
      tabLabel: 'Makeup',
      brand: 'Makeup',
      title: 'Makeup & Cosmetics',
      categorySubtitle: 'Glow, Hydration & Beauty',
      bg: '#D4F652',
      textAccent: '#3F6212',
      tagColor: '#3F6212',
      isDark: false,
      logoPillText: 'Makeup',
      videos: [
        {
          id: 'v-m1',
          videoUrl: 'https://v1.pinimg.com/videos/mc/expMp4/95/9e/f5/959ef5b9474c67cb8a803132ce37a728_t1.mp4',
          poster: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80',
          creator: '@rhode',
          brand: 'RHODE BEAUTY',
          title: 'Peptide Glazing High-Shine Gloss',
          price: 3200,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-m2',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/21/72/cb/2172cb1b7d7151ee3bff4b2c4eda191f_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
          creator: '@glowstudio',
          brand: 'BOTANICA LUXE',
          title: 'Pure Hydration Glow Serum',
          price: 4800,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-m3',
          videoUrl: 'https://v1.pinimg.com/videos/mc/expMp4/95/9e/f5/959ef5b9474c67cb8a803132ce37a728_t1.mp4',
          poster: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
          creator: '@kylie',
          brand: 'KYLIE COSMETICS',
          title: 'Velvet Lip Tint Matte',
          price: 2900,
          overlayBtn: 'Shop Now',
          overlayBtnColor: 'green',
        },
      ],
      metrics: [
        '33+ Creators',
        '836+ Reels Posted',
        '34.5M+ Views',
      ],
    },
    {
      id: 'jewellery',
      tabLabel: 'Jewellery',
      brand: 'Jewellery',
      title: 'High Fashion Jewellery',
      categorySubtitle: 'Red Carpet Diamonds & Gold',
      bg: '#FA2D48',
      textAccent: '#FFFFFF',
      tagColor: '#FFFFFF',
      isDark: true,
      logoPillText: 'Jewellery',
      videos: [
        {
          id: 'v-j1',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/f2/54/6c/f2546c9264ce6fffd02303754b0994fc_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
          creator: '@silverman',
          brand: 'NORMAN SILVERMAN',
          title: 'Red Carpet Diamond Cascade',
          price: 685000,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-j2',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/88/5e/03/885e038b01c79bd0d6e46d8bde27a8c1_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80',
          creator: '@diamade',
          brand: 'DIAMADE DIAMONDS',
          title: 'Solitaire Cushion Diamond Ring',
          price: 495000,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-j3',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/f2/54/6c/f2546c9264ce6fffd02303754b0994fc_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80',
          creator: '@cartier',
          brand: 'CARTIER ATELIER',
          title: 'Brilliant Pavé Solitaire Bangle',
          price: 520000,
          overlayBtn: 'Shop Now',
          overlayBtnColor: 'green',
        },
      ],
      metrics: [
        '₹6.85L Top Item',
        'Up to ₹68.5K / Order',
        '100% Insured Vault',
      ],
    },
    {
      id: 'perfumes',
      tabLabel: 'Perfumes',
      brand: 'Perfumes',
      title: 'Perfumes & Fragrances',
      categorySubtitle: 'Scent & Haute Atmosphere',
      bg: '#FFA8D5',
      textAccent: '#BE185D',
      tagColor: '#BE185D',
      isDark: false,
      logoPillText: 'Perfumes',
      videos: [
        {
          id: 'v-p1',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/e1/c4/c4/e1c4c4d14008d23a79c69e7fa0386fea_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
          creator: '@haileybieber',
          brand: 'DIOR BEAUTY',
          title: 'Miss Dior Eau De Parfum',
          price: 18500,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-p2',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/92/76/76/927676d1edd3626a838d0e672cbf1505_360w.mp4',
          poster: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80',
          creator: '@franciskurkdjian',
          brand: 'MAISON FRANCIS KURKDJIAN',
          title: 'Baccarat Rouge 540 Extrait',
          price: 38000,
          overlayBtn: 'Buy Now',
          overlayBtnColor: 'white',
        },
        {
          id: 'v-p3',
          videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/e1/c4/c4/e1c4c4d14008d23a79c69e7fa0386fea_720w.mp4',
          poster: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80',
          creator: '@chanel',
          brand: 'CHANEL PARIS',
          title: "Chanel N°5 L'Eau Parfum",
          price: 29500,
          overlayBtn: 'Shop Now',
          overlayBtnColor: 'green',
        },
      ],
      metrics: [
        '₹18.5K Avg Order',
        '18% Commission',
        '37M+ Views',
      ],
    },
  ];

  // Tab grouping for left/right split around the active card
  const activeIndex = categoryCardsData.findIndex((c) => c.id === activeCategoryTab);
  const [tabDirection, setTabDirection] = useState(1); // 1 = slide forward, -1 = slide back
  const leftTabs = categoryCardsData.slice(0, activeIndex);
  const activeCard = categoryCardsData[activeIndex] || categoryCardsData[0];
  const rightTabs = categoryCardsData.slice(activeIndex + 1);

  const switchCategoryTab = (targetId) => {
    const targetIdx = categoryCardsData.findIndex((c) => c.id === targetId);
    if (targetIdx !== -1 && targetIdx !== activeIndex) {
      setTabDirection(targetIdx > activeIndex ? 1 : -1);
      setActiveCategoryTab(targetId);
    }
  };

  const goToNextCategory = () => {
    const nextIdx = (activeIndex + 1) % categoryCardsData.length;
    setTabDirection(1);
    setActiveCategoryTab(categoryCardsData[nextIdx].id);
  };

  const goToPrevCategory = () => {
    const prevIdx = (activeIndex - 1 + categoryCardsData.length) % categoryCardsData.length;
    setTabDirection(-1);
    setActiveCategoryTab(categoryCardsData[prevIdx].id);
  };

  // Touch & Pointer Swipe state for buttery smooth swipe gesture
  const [swipeStartX, setSwipeStartX] = useState(null);
  const [swipeStartY, setSwipeStartY] = useState(null);

  const onSwipeStart = (clientX, clientY) => {
    setSwipeStartX(clientX);
    setSwipeStartY(clientY);
  };

  const onSwipeEnd = (clientX, clientY) => {
    if (swipeStartX === null) return;
    const deltaX = swipeStartX - clientX;
    const deltaY = swipeStartY - clientY;
    // Check horizontal swipe threshold
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 40) {
      if (deltaX > 0) {
        goToNextCategory();
      } else {
        goToPrevCategory();
      }
    }
    setSwipeStartX(null);
    setSwipeStartY(null);
  };

  // ==========================================================================
  // COMMISSION CALCULATOR STATE (Silver -> Gold -> Platinum)
  // ==========================================================================
  const [monthlyViews, setMonthlyViews] = useState(250000);
  const [avgOrderValue, setAvgOrderValue] = useState(3500);

  const estimatedOrders = Math.max(1, Math.round(monthlyViews * 0.02 * 0.035));
  const estimatedSalesVolume = estimatedOrders * avgOrderValue;

  const currentTier =
    estimatedSalesVolume >= 200000
      ? CREATOR_TIERS.PLATINUM
      : estimatedSalesVolume >= 50000
        ? CREATOR_TIERS.GOLD
        : CREATOR_TIERS.SILVER;

  const estimatedEarnings = Math.round((estimatedSalesVolume * currentTier.commissionRate) / 100);
  const weeklyBonus =
    currentTier.level === 3 ? 15000 : currentTier.level === 2 ? 5000 : 0;
  const totalMonthlyPayout = estimatedEarnings + weeklyBonus * 4;


  const coreFeaturesList = [
    {
      step: '01',
      title: 'Registration & Profile (KYC)',
      subtitle: 'KYC & Profile Setup',
      desc: 'Influencers can register by entering their name, mobile number, social media links, preferred language, PAN, and bank/UPI details.',
      icon: UserCheck,
      badge: 'KYC Verified',
      accent: '#FA2D48',
      bg: '#FFF1F2',
      highlightText: 'Instant PAN & Bank/UPI verification · 256-Bit Encrypted',
      metrics: 'Zero Onboarding Fee · Ready in 2 Mins',
    },
    {
      step: '02',
      title: 'Unique Referral Link & Coupon Code',
      subtitle: 'Tracking Link & Discount Coupon',
      desc: 'Every influencer automatically gets a unique referral link and discount coupon to share with customers.',
      icon: Link2,
      badge: 'Auto Generated',
      accent: '#00C269',
      bg: '#ECFDF5',
      highlightText: 'Automated slug tracking · Instant 20% discount coupon generation',
      metrics: 'Direct WhatsApp & IG Bio Sharing',
    },
    {
      step: '03',
      title: 'Lifetime Customer Locking',
      subtitle: 'Permanent Customer Attribution',
      desc: "When a customer purchases through an influencer's link for the first time, that customer gets permanently linked to that influencer. The influencer earns commission on all future purchases by that customer.",
      icon: Lock,
      badge: 'Lifetime Commission',
      accent: '#F59E0B',
      bg: '#FEF3C7',
      highlightText: 'Permanent database binding · 18% repeat order royalties forever',
      metrics: '64% Repeat Purchase Rate · 4x Higher LTV',
    },
    {
      step: '04',
      title: 'Product Catalog & Sponsored Products',
      subtitle: 'High Commission Catalog',
      desc: 'Influencers can view all products. Sponsored and high-commission products appear at the top.',
      icon: ShoppingBag,
      badge: 'Sponsored Top',
      accent: '#8B5CF6',
      bg: '#F5F3FF',
      highlightText: 'High-commission products prioritized at top (up to 25% commission)',
      metrics: 'Sponsored Brands · Earn up to ₹36,250/sale',
    },
    {
      step: '05',
      title: 'AI Script & Language Helper',
      subtitle: '14 Indian Regional Languages',
      desc: 'Influencers can generate product video scripts and captions in their preferred language, such as Hindi, Gujarati, Bengali, Marathi, Telugu, Tamil, or English.',
      icon: Bot,
      badge: '14 Indian Languages',
      accent: '#3B82F6',
      bg: '#EFF6FF',
      highlightText: 'Generates viral video scripts & captions in 14 Indian languages instantly',
      metrics: 'Hindi, Gujarati, Marathi, Bengali, Tamil + more',
    },
    {
      step: '06',
      title: 'Shoppable Video Upload',
      subtitle: 'Watch & Buy Storefront',
      desc: 'Influencers can upload product videos (Reels) and tag products. After admin approval, videos appear on the website in the "Watch & Buy" section.',
      icon: Video,
      badge: 'Watch & Buy',
      accent: '#06B6D4',
      bg: '#F0FDFA',
      highlightText: 'Upload 9:16 vertical reels · Fast 2-hour admin approval for "Watch & Buy"',
      metrics: 'Shoppable Video Storefront · Direct In-Reel Checkout',
    },
    {
      step: '07',
      title: 'Customer Unboxing Videos',
      subtitle: 'Post-Delivery UGC & Points',
      desc: 'Customers who purchase limited-edition products can upload unboxing videos after delivery and earn reward points.',
      icon: Gift,
      badge: 'Reward Points',
      accent: '#EC4899',
      bg: '#FDF2F8',
      highlightText: 'Verified buyers upload unboxings after delivery & earn reward points',
      metrics: 'Real UGC Social Proof · Shareable to Instagram Stories',
    },
    {
      step: '08',
      title: 'Live Analytics & 7-Day Hold Wallet',
      subtitle: 'Real-time Tracking & Escrow',
      desc: 'Influencers can track link clicks, registered customers, sales, and earnings. Commission becomes available for withdrawal 7 days after delivery.',
      icon: Wallet,
      badge: '7-Day Withdrawal',
      accent: '#6366F1',
      bg: '#EEF2FF',
      highlightText: 'Real-time clicks & sales tracking · Escrow release 7 days post-delivery',
      metrics: 'Zero Chargeback Risk · Direct Friday UPI Payout',
    },
    {
      step: '09',
      title: 'Levels & Bonuses (Gamification)',
      subtitle: 'Silver → Gold → Platinum',
      desc: 'Influencers can move from Silver to Gold or Platinum levels by generating more sales. Higher levels offer better commission rates and weekly target bonuses.',
      icon: Crown,
      badge: 'Weekly Bonuses',
      accent: '#EAB308',
      bg: '#FEF9C3',
      highlightText: 'Silver (12%) → Gold (18%) → Platinum (25%) · Unlock weekly milestone bonuses',
      metrics: 'Up to ₹15,000/week Cash Milestone Bonuses',
    },
  ];

  return (
    <div
      ref={landingRootRef}
      className="influencer-landing translate min-h-screen w-full max-w-full overflow-x-clip relative selection:bg-[#FA2D48] selection:text-white font-sans antialiased bg-[#FFFFFF] text-[#0B0F19]"
    >
      {/* Top Scroll Progress Indicator (CSS scroll() timeline + JS fallback) */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="scroll-progress-bar fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FA2D48] via-[#A855F7] to-[#06B6D4] z-[60] pointer-events-none"
      />

      {/* Global Vibrant Multi-color Ambient Mesh & 3D Glass Bubbles across Top, Right, Bottom & Left */}
      <VibrantBackgroundBubbles />

      {/* 1. SQUEEZING & GLASS NAVBAR ON SCROLL (Fixed to viewport so it never scrolls away) */}
      <div className="fixed top-0 inset-x-0 z-50 w-full pt-1.5 sm:pt-2 pb-1.5 px-3 sm:px-6 transition-all duration-300 pointer-events-none">
        <header
          className={`mx-auto rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex items-center justify-between pointer-events-auto ${scrolled
              ? 'w-full max-w-4xl lg:max-w-[1100px] bg-white/75 backdrop-blur-2xl border border-white/70 shadow-[0_16px_40px_rgba(15,23,42,0.1)] px-3 sm:px-6 py-1.5 sm:py-2'
              : 'w-full max-w-[1400px] bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_4px_24px_rgba(0,0,0,0.03)] px-3.5 sm:px-8 py-2.5 sm:py-3.5'
            }`}
        >
          <Link to="/influencer" className="flex items-center gap-2 group shrink-0">
            <div className="w-7 h-7 rounded-full bg-[#FA2D48] flex items-center justify-center text-white shadow-sm shadow-rose-900/20 group-hover:scale-105 transition-transform">
              <span className="font-mono font-black text-xs tracking-tighter">{'//'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="notranslate font-black text-lg sm:text-xl tracking-tight text-[#0B0F19]">
                vendora
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#FA2D48]" />
            </div>
          </Link>

          {/* Center Navigation Links - gap dynamically adjusts when squeezed */}
          <nav
            className={`hidden lg:flex items-center text-[13.5px] font-semibold text-slate-800 transition-all duration-500 ${scrolled ? 'gap-5 xl:gap-6' : 'gap-7 xl:gap-8'
              }`}
          >
            <a href="#pillars" className="hover:text-[#FA2D48] transition-colors py-1">
              About
            </a>
            <a href="#category-cards" className="hover:text-[#FA2D48] transition-colors py-1">
              Services
            </a>

            {/* Technology Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('tech')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                className={`flex items-center gap-1 transition-colors cursor-pointer py-1 ${navDropdown === 'tech' ? 'text-[#FA2D48]' : 'hover:text-[#FA2D48]'
                  }`}
              >
                <span>Technology</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${navDropdown === 'tech' ? 'rotate-180 text-[#FA2D48]' : ''}`} />
              </button>

              {navDropdown === 'tech' && (
                <div className="absolute top-full -left-6 mt-3 w-80 rounded-2xl bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-[0_20px_50px_rgba(0,0,0,0.12)] p-2.5 space-y-1 z-50 animate-fade-in text-slate-800">
                  <a
                    href="#pillars"
                    onClick={() => setNavDropdown(null)}
                    className="p-3 rounded-xl hover:bg-slate-50 flex items-start gap-3 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#FA2D48] flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-[#0B0F19] group-hover:text-[#FA2D48]">
                        Creative, Media &amp; Commerce
                      </div>
                      <div className="text-[11px] text-slate-500 leading-tight">Full-funnel creator engine</div>
                    </div>
                  </a>

                  <a
                    href="#features"
                    onClick={() => setNavDropdown(null)}
                    className="p-3 rounded-xl hover:bg-slate-50 flex items-start gap-3 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-[#0B0F19] group-hover:text-blue-600">
                        Feature Explanation
                      </div>
                      <div className="text-[11px] text-slate-500 leading-tight">9 simple creator platform features</div>
                    </div>
                  </a>

                  <a
                    href="#category-cards"
                    onClick={() => setNavDropdown(null)}
                    className="p-3 rounded-xl hover:bg-slate-50 flex items-start gap-3 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-lime-50 text-lime-700 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-[#0B0F19] group-hover:text-lime-700">
                        Category Card Showcase
                      </div>
                      <div className="text-[11px] text-slate-500 leading-tight">Perfumes, Makeup, Bags, Jewellery</div>
                    </div>
                  </a>

                  <a
                    href="#locking"
                    onClick={() => setNavDropdown(null)}
                    className="p-3 rounded-xl hover:bg-slate-50 flex items-start gap-3 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-[#0B0F19] group-hover:text-amber-600">
                        Lifetime Customer Locking
                      </div>
                      <div className="text-[11px] text-slate-500 leading-tight">Permanent attribution &amp; repeat sales</div>
                    </div>
                  </a>
                </div>
              )}
            </div>

            <a href="#category-cards" className="hover:text-[#FA2D48] transition-colors py-1">
              Work
            </a>
            <a href="#features" className="hover:text-[#FA2D48] transition-colors py-1">
              Features
            </a>
            <a href="#calculator" className="hover:text-[#FA2D48] transition-colors py-1">
              Earnings
            </a>
          </nav>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-3.5 shrink-0">
            <div className="hidden xs:block">
              <AutoTranslate variant="light" />
            </div>

            {/* Clean Sign In link (visible sm+) */}
            <Link
              to="/influencer/login"
              className="hidden sm:inline-block text-[13.5px] font-semibold text-slate-800 hover:text-black px-2 py-1 transition-colors"
            >
              Sign In
            </Link>

            <Link
              to="/influencer/login?tab=register"
              className={`group rounded-full font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-md shadow-rose-500/25 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer shrink-0 ${scrolled
                  ? 'pl-1.5 pr-2.5 sm:pr-3.5 py-1 text-[11px] sm:text-[12.5px]'
                  : 'pl-2 sm:pl-2.5 pr-3 sm:pr-5 py-1.5 sm:py-2 text-[11.5px] sm:text-[13.5px]'
                }`}
            >
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 text-white flex items-center justify-center text-[10px] sm:text-xs font-black shadow-xs transition-transform duration-200 group-hover:scale-105">
                <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.75] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
              <span className="hidden xs:inline">Get in touch</span>
              <span className="xs:hidden">Join</span>
            </Link>

            {/* Mobile Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`lg:hidden w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FA2D48]/40 ${
                mobileMenuOpen
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/80'
              }`}
              aria-label="Toggle Navigation"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Backdrop + Animated Mobile Dropdown Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              {/* Tap-outside dimmed backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden fixed inset-0 bg-slate-950/25 backdrop-blur-[2px] -z-10 pointer-events-auto"
                aria-hidden="true"
              />

              <motion.nav
                aria-label="Mobile Navigation"
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                className="lg:hidden mt-2.5 p-3.5 rounded-[24px] bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18)] space-y-3 w-full max-w-[1400px] mx-auto pointer-events-auto"
              >
                {/* Language Header Strip (Single, clean row) */}
                <div className="px-2.5 py-2 rounded-2xl bg-slate-50/90 border border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                    Language
                  </span>
                  <AutoTranslate variant="light" />
                </div>

                {/* Styled Navigation Links with Colored Icons */}
                <div className="space-y-1">
                  {[
                    {
                      href: '#pillars',
                      label: 'About Vendora',
                      desc: 'Creative, Media & Commerce',
                      icon: Sparkles,
                      iconBg: 'bg-rose-50 text-[#FA2D48]',
                    },
                    {
                      href: '#category-cards',
                      label: 'Category Showcase',
                      desc: 'Bags, Makeup & Perfume reels',
                      icon: ShoppingBag,
                      iconBg: 'bg-amber-50 text-amber-600',
                    },
                    {
                      href: '#features',
                      label: 'Creator Features',
                      desc: 'Customer locking & payouts',
                      icon: Layers,
                      iconBg: 'bg-purple-50 text-purple-600',
                    },
                    {
                      href: '#top-reels',
                      label: 'Top Reel Profiles',
                      desc: 'Spotlight creator storefronts',
                      icon: Video,
                      iconBg: 'bg-cyan-50 text-cyan-600',
                    },
                    {
                      href: '#calculator',
                      label: 'Earnings Calculator',
                      desc: 'Estimate commission & bonuses',
                      icon: Calculator,
                      iconBg: 'bg-emerald-50 text-emerald-600',
                    },
                  ].map((item) => {
                    const NavIcon = item.icon;
                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="group p-2.5 rounded-2xl hover:bg-slate-50 active:bg-slate-100/80 flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-xl ${item.iconBg} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}>
                            <NavIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[#0B0F19] group-hover:text-[#FA2D48] transition-colors leading-tight truncate">
                              {item.label}
                            </div>
                            <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                              {item.desc}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#FA2D48] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </a>
                    );
                  })}
                </div>

                {/* Action Footer Buttons (Clean 2-button layout, no duplicates) */}
                <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <Link
                    to="/influencer/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-3 rounded-xl font-bold text-xs text-[#0B0F19] bg-slate-100 hover:bg-slate-200/80 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-slate-600" />
                    <span>Sign In</span>
                  </Link>
                  <Link
                    to="/influencer/login?tab=register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-3 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] shadow-md shadow-rose-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Get Started</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Trust Strip */}
                <div className="pt-0.5 flex items-center justify-center gap-3 text-[10px] font-semibold text-slate-400">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#FA2D48]" />
                    Instant KYC
                  </span>
                  <span>&bull;</span>
                  <span>7-Day Escrow</span>
                  <span>&bull;</span>
                  <span>UPI Payouts</span>
                </div>
              </motion.nav>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Spacer so document flow is preserved under the fixed squeezed navbar */}
      <div className="h-12 sm:h-14 w-full shrink-0" aria-hidden="true" />

      {/* ==================================================================== */}
      {/* 2. HERO SECTION (EXACT MATCH TO IMAGE 1 & 2: PADDING, TEXT, VIDEOS)   */}
      {/* ==================================================================== */}
      <section className="parallax-section relative overflow-visible pt-3 pb-8 sm:pt-5 sm:pb-10 lg:pt-8 lg:pb-12 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-10">
        {/* Soft Radial Ambient Spotlight Glow & Floating Color Highlights */}
        <div className="scroll-parallax-slow absolute -top-24 inset-x-0 flex justify-center pointer-events-none -z-10">
          <div className="w-[1100px] h-[550px] bg-[radial-gradient(ellipse_at_top,rgba(250,45,72,0.16),rgba(168,85,247,0.10),transparent_70%)] blur-[70px]" />
        </div>
        <FloatingSparkle size={26} top="10%" left="1%" animationClass="animate-float-slow" delay="0.5s" />
        <FloatingSparkle size={22} bottom="12%" left="2%" animationClass="animate-float-reverse" delay="2s" />
        <FloatingSparkle size={28} top="8%" right="2%" animationClass="animate-float-slow" delay="1.2s" />
        <FloatingSparkle size={20} bottom="16%" right="3%" animationClass="animate-float-reverse" delay="3.5s" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          {/* Left Column: 7 cols (58% width) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-5 sm:space-y-7 text-left pl-0 sm:pl-3"
          >
            {/* Bold Modern Sans-Serif Heading (Responsive typography) */}
            <h1 className="text-4xl xs:text-5xl sm:text-7xl lg:text-[84px] font-black text-[#0B0F19] tracking-[-0.03em] leading-[1.04] sm:leading-[0.96] break-words">
              We humanize <br />
              <span className="text-[#0B0F19]">brands</span>
            </h1>

            <p className="text-sm sm:text-base lg:text-[18px] text-slate-700 max-w-[430px] leading-[1.5] font-normal">
              Founded by creators, we are a global marketing agency with creators at its core — built for creative, media &amp; commerce
            </p>

            <div className="pt-1 sm:pt-2">
              <Link
                to="/influencer/login?tab=register"
                className="group relative inline-flex items-center gap-2 pl-2 pr-5 sm:pr-6 py-2 rounded-full text-sm sm:text-base font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF264D] to-[#FA2D48] bg-[length:200%_auto] hover:bg-[position:right_center] shadow-[0_12px_28px_-6px_rgba(250,45,72,0.48)] hover:shadow-[0_16px_34px_-4px_rgba(250,45,72,0.62)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 ease-out cursor-pointer"
              >
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFE5EC] text-[#FA2D48] flex items-center justify-center shadow-xs transition-transform duration-300 group-hover:scale-110">
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.75] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
                <span className="tracking-tight">Get in touch</span>
              </Link>
            </div>

            {/* Global partners of: Circular badges with high-fidelity brand colors & responsive wrap */}
            <div className="pt-3.5 sm:pt-4 space-y-3">
              <p className="text-[12px] sm:text-[12.5px] font-semibold tracking-wide text-slate-500 uppercase">
                Global partners of
              </p>
              <div className="flex items-center gap-2 sm:gap-3 lg:gap-3.5 flex-wrap">
                {/* Pinterest */}
                <a
                  href="#hero"
                  className="group w-10 h-10 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] rounded-full bg-[#F3F4F6] border border-slate-200/80 text-[#E60023] flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:scale-110 hover:bg-[#E60023] hover:text-white hover:border-[#E60023] hover:shadow-[0_10px_24px_-4px_rgba(230,0,35,0.45)] active:scale-95 cursor-pointer shrink-0"
                  title="Pinterest"
                  aria-label="Pinterest"
                >
                  <FaPinterestP className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 lg:w-6 lg:h-6 transition-transform duration-300 group-hover:scale-110" />
                </a>

                {/* YouTube */}
                <a
                  href="#hero"
                  className="group w-10 h-10 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] rounded-full bg-[#F3F4F6] border border-slate-200/80 text-[#FF0000] flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:scale-110 hover:bg-[#FF0000] hover:text-white hover:border-[#FF0000] hover:shadow-[0_10px_24px_-4px_rgba(255,0,0,0.45)] active:scale-95 cursor-pointer shrink-0"
                  title="YouTube"
                  aria-label="YouTube"
                >
                  <FaYoutube className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 lg:w-6 lg:h-6 transition-transform duration-300 group-hover:scale-110" />
                </a>

                <a
                  href="#hero"
                  className="group w-10 h-10 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] rounded-full bg-[#F3F4F6] border border-slate-200/80 text-black flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:scale-110 hover:bg-[#FFFC00] hover:text-black hover:border-[#FFFC00] hover:shadow-[0_10px_24px_-4px_rgba(255,220,0,0.55)] active:scale-95 cursor-pointer shrink-0"
                  title="Snapchat"
                  aria-label="Snapchat"
                >
                  <FaSnapchat className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 lg:w-6 lg:h-6 text-black transition-transform duration-300 group-hover:scale-110" />
                </a>

                <a
                  href="#hero"
                  className="group w-10 h-10 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] rounded-full bg-[#F3F4F6] border border-slate-200/80 text-[#E1306C] flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:scale-110 hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] hover:text-white hover:border-transparent hover:shadow-[0_10px_24px_-4px_rgba(221,42,123,0.45)] active:scale-95 cursor-pointer shrink-0"
                  title="Instagram"
                  aria-label="Instagram"
                >
                  <FaInstagram className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 lg:w-6 lg:h-6 transition-transform duration-300 group-hover:scale-110" />
                </a>

                <a
                  href="#hero"
                  className="group w-10 h-10 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] rounded-full bg-[#F3F4F6] border border-slate-200/80 text-[#0081FB] flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:scale-110 hover:bg-[#0081FB] hover:text-white hover:border-[#0081FB] hover:shadow-[0_10px_24px_-4px_rgba(0,129,251,0.45)] active:scale-95 cursor-pointer shrink-0"
                  title="Meta"
                  aria-label="Meta"
                >
                  <FaMeta className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 lg:w-6 lg:h-6 transition-transform duration-300 group-hover:scale-110" />
                </a>

                <a
                  href="#hero"
                  className="group w-10 h-10 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] rounded-full bg-[#F3F4F6] border border-slate-200/80 text-black flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:scale-110 hover:bg-black hover:text-white hover:border-black hover:shadow-[0_10px_24px_-4px_rgba(0,0,0,0.45)] active:scale-95 cursor-pointer shrink-0"
                  title="TikTok"
                  aria-label="TikTok"
                >
                  <FaTiktok className="w-4 h-4 sm:w-5 sm:h-5 lg:w-5.5 lg:h-5.5 transition-transform duration-300 group-hover:scale-110" />
                </a>

                <a
                  href="#hero"
                  className="group w-10 h-10 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] rounded-full bg-[#F3F4F6] border border-slate-200/80 text-[#FA2D48] flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:scale-110 hover:bg-[#FA2D48] hover:text-white hover:border-[#FA2D48] hover:shadow-[0_10px_24px_-4px_rgba(250,45,72,0.45)] active:scale-95 cursor-pointer shrink-0"
                  title="Partner"
                  aria-label="Partner"
                >
                  <FaCube className="w-4 h-4 sm:w-5 sm:h-5 lg:w-5.5 lg:h-5.5 transition-transform duration-300 group-hover:scale-110" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* Right Column: 5 cols (42% width) - Centered on mobile, aligned right on desktop */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative pr-0 sm:pr-3 w-full"
          >
            <div className="scroll-parallax-hero-media w-full max-w-[430px] lg:max-w-[460px] mx-auto lg:ml-auto relative">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4 h-[340px] xs:h-[400px] sm:h-[520px] lg:h-[600px] overflow-hidden relative [mask-image:linear-gradient(to_bottom,transparent_0%,black_2.5%,black_97.5%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,black_2.5%,black_97.5%,transparent_100%)]">
                <div className="absolute top-0 inset-x-0 h-7 sm:h-8 bg-gradient-to-b from-white via-white/50 to-transparent z-10 pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 h-7 sm:h-8 bg-gradient-to-t from-white via-white/50 to-transparent z-10 pointer-events-none" />

                {/* Column 1 - Clean & Aesthetic (Image 1 & 2 items) */}
                <div className="space-y-3 sm:space-y-4 animate-marquee-vertical">
                  {heroCol1.concat(heroCol1).map((vid, idx) => (
                    <div
                      key={`c1-${vid.id}-${idx}`}
                      className="relative aspect-[9/13.5] rounded-[18px] sm:rounded-[24px] overflow-hidden bg-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.06)] group shrink-0"
                    >
                      <video
                        src={vid.videoUrl}
                        poster={vid.poster}
                        autoPlay
                        loop
                        muted={heroMuted}
                        playsInline
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-104"
                      />

                      {/* Subtle TikTok Watermark at bottom-right (Exact influencer.com detail from Image 1 & 2) */}
                      <div className="absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 flex items-center gap-1 bg-black/35 backdrop-blur-xs px-2 py-0.5 rounded-full text-white/95 text-[9px] font-semibold drop-shadow-sm">
                        <FaTiktok className="w-2.5 h-2.5 text-white" />
                        <span>reel</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Column 2 - Vertically Offset Stagger (Image 1 & 2 style) */}
                <div className="space-y-3 sm:space-y-4 pt-6 sm:pt-14 animate-marquee-vertical-reverse">
                  {heroCol2.concat(heroCol2).map((vid, idx) => (
                    <div
                      key={`c2-${vid.id}-${idx}`}
                      className="relative aspect-[9/13.5] rounded-[18px] sm:rounded-[24px] overflow-hidden bg-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.06)] group shrink-0"
                    >
                      <video
                        src={vid.videoUrl}
                        poster={vid.poster}
                        autoPlay
                        loop
                        muted={heroMuted}
                        playsInline
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-104"
                      />

                      {/* Subtle Reels Watermark at bottom-right (Exact influencer.com detail from Image 1 & 2) */}
                      <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 bg-black/35 backdrop-blur-xs px-2 py-0.5 rounded-full text-white/95 text-[9px] font-semibold drop-shadow-sm">
                        <FaTiktok className="w-2.5 h-2.5 text-white" />
                        <span>reel</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audio Toggle Floating Pill (Discreet & Compact) */}
              <div className="absolute bottom-2.5 right-2.5 z-20">
                <button
                  type="button"
                  onClick={() => setHeroMuted(!heroMuted)}
                  className="px-3 py-1.5 rounded-full bg-black/80 backdrop-blur-md text-white text-[10.5px] font-bold border border-white/20 flex items-center gap-1.5 shadow-lg hover:bg-black transition-colors cursor-pointer"
                >
                  {heroMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3 text-[#FA2D48]" />}
                  <span>{heroMuted ? 'Unmute Reels' : 'Mute'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>


      {/* ==================================================================== */}
      {/* 3. BRAND MARQUEE & PILLARS (Creative, Media, Commerce)              */}
      {/* ==================================================================== */}
      <section id="pillars" className="parallax-section relative bg-gradient-to-b from-white via-rose-50/25 to-white py-10 sm:py-14 overflow-hidden">
        {/* Colorful Ambient Gradient Halos & Floating Highlights */}
        <div className="scroll-parallax-slow absolute top-1/4 -right-16 w-80 h-80 rounded-full bg-gradient-to-bl from-rose-400/20 via-pink-300/15 to-transparent blur-[110px] pointer-events-none" />
        <div className="scroll-parallax-reverse absolute bottom-10 -left-16 w-96 h-96 rounded-full bg-gradient-to-tr from-cyan-400/20 via-indigo-300/15 to-transparent blur-[120px] pointer-events-none" />
        <FloatingSparkle size={24} top="15%" left="3%" animationClass="animate-float-slow" delay="1s" />
        <FloatingSparkle size={20} top="40%" right="4%" animationClass="animate-float-reverse" delay="2.5s" />
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="scroll-reveal-up flex flex-col md:flex-row items-center gap-4 sm:gap-8 pb-8 w-full min-w-0">
            <span className="text-sm font-bold text-slate-800 shrink-0 whitespace-nowrap">
              We&apos;ve worked with:
            </span>
            <div className="w-full flex-1 min-w-0 overflow-hidden select-none">
              <div className="animate-ticker-marquee flex items-center gap-12 sm:gap-16 whitespace-nowrap">
                <SamsungLogo />
                <SainsburysLogo />
                <AdobeLogo />
                <McDonaldsLogo />
                <DisneyPlusLogo />
                <HMLogo />
                <SpotifyLogo />
                <AsosLogo />
                <AmazonLogo />

                {/* Duplicated for seamless loop */}
                <SamsungLogo />
                <SainsburysLogo />
                <AdobeLogo />
                <McDonaldsLogo />
                <DisneyPlusLogo />
                <HMLogo />
                <SpotifyLogo />
                <AsosLogo />
                <AmazonLogo />
              </div>
            </div>
          </div>

          {/* Main Headline (Clean Bold Sans-Serif - Exact Match to Screenshot) */}
          <div className="scroll-reveal-up max-w-4xl mx-auto text-center pt-8 sm:pt-14 pb-8 sm:pb-12 space-y-4">
            <h2 className="text-2xl xs:text-3xl sm:text-4xl lg:text-[44px] font-black text-[#0B0F19] tracking-[-0.03em] leading-[1.22] font-sans">
              From concept to content, we put creators at the heart of creativity, media, and commerce to drive performance across the funnel
            </h2>
          </div>

          {/* 3 Full-Funnel Cards (Creative, Media, Commerce - Clean Flat Rounded Style) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
            {/* 1. Creative */}
            <div className="scroll-reveal-up scroll-stagger-1 rounded-[28px] p-6 sm:p-8 bg-[#F8F9FA] hover:bg-[#F2F4F7] transition-all duration-300 space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FFE5EC] text-[#FA2D48] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-5 h-5">
                    <path d="M4 8c2.5-2 5.5-2 8 0s5.5 2 8 0M4 12c2.5-2 5.5-2 8 0s5.5 2 8 0M4 16c2.5-2 5.5-2 8 0s5.5 2 8 0" />
                  </svg>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0B0F19]">Creative</h3>
              </div>
              <p className="text-[13.5px] sm:text-[14.5px] text-slate-600 leading-relaxed font-normal">
                We craft ideas that move culture. Creator campaigns deliver a <strong className="text-[#0B0F19] font-bold">91% higher 6-second view-through rate vs. standard ads.</strong>
              </p>
            </div>

            {/* 2. Media */}
            <div className="scroll-reveal-up scroll-stagger-2 rounded-[28px] p-6 sm:p-8 bg-[#F8F9FA] hover:bg-[#F2F4F7] transition-all duration-300 space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#E5F9EB] text-[#16A34A] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M12 12h.01M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5M19.1 4.9c3.9 3.9 3.9 10.3 0 14.2" />
                  </svg>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0B0F19]">Media</h3>
              </div>
              <p className="text-[13.5px] sm:text-[14.5px] text-slate-600 leading-relaxed font-normal">
                We orchestrate precision amplification across social platforms and beyond. Creator content drives <strong className="text-[#0B0F19] font-bold">70% higher click-through rate than non-creator ads.</strong>
              </p>
            </div>

            {/* 3. Commerce */}
            <div className="scroll-reveal-up scroll-stagger-3 rounded-[28px] p-6 sm:p-8 bg-[#F8F9FA] hover:bg-[#F2F4F7] transition-all duration-300 space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#E3F2FD] text-[#0284C7] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <path d="M3 6h18" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0B0F19]">Commerce</h3>
              </div>
              <p className="text-[13.5px] sm:text-[14.5px] text-slate-600 leading-relaxed font-normal">
                We turn creator trust into measurable conversion. Creator-led content drives <strong className="text-[#0B0F19] font-bold">3.3x higher ROI compared to digital ads.</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 4. CATEGORY CARDS / SHOWROOM (Where scale meets substance)           */}
      {/* ==================================================================== */}
      <section id="category-cards" className="parallax-section relative pt-8 sm:pt-12 pb-2 sm:pb-4 bg-gradient-to-b from-white via-slate-50/60 to-white overflow-hidden">
        <div className="scroll-parallax-slow absolute top-1/3 -left-20 w-[500px] h-[500px] bg-gradient-to-r from-[#D4FF00]/20 via-emerald-300/15 to-transparent rounded-full blur-[130px] pointer-events-none" />
        <div className="scroll-parallax-reverse absolute bottom-1/4 -right-20 w-[520px] h-[520px] bg-gradient-to-l from-[#FFA8D5]/25 via-rose-400/18 to-transparent rounded-full blur-[130px] pointer-events-none" />
        <FloatingSparkle size={24} top="18%" right="3%" animationClass="animate-float-slow" delay="0.5s" />
        <FloatingSparkle size={22} bottom="12%" left="4%" animationClass="animate-float-reverse" delay="3s" />
        <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="scroll-reveal-up max-w-2xl mx-auto text-center space-y-1.5 mb-6 sm:mb-8">
            <h2 className="text-2xl xs:text-3xl sm:text-4xl lg:text-[42px] font-black text-[#0B0F19] tracking-tight font-sans">
              Where scale meets substance
            </h2>
            <p className="text-xs sm:text-base text-slate-500 max-w-xl mx-auto font-normal">
              6,000+ campaigns delivered. 90,000+ creators contracted. 92% client retention.
            </p>
          </div>

          <div className="scroll-reveal-scale flex flex-col lg:flex-row items-stretch gap-2.5 sm:gap-4 select-none max-w-[1260px] mx-auto min-h-0 lg:min-h-[570px]">
            {leftTabs.map((card) => (
              <motion.button
                layout
                key={card.id}
                type="button"
                onClick={() => switchCategoryTab(card.id)}
                className="rounded-[20px] sm:rounded-[26px] lg:rounded-[32px] w-full lg:w-16 xl:w-20 h-11 sm:h-14 lg:h-auto px-4 py-2 sm:p-4 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex lg:flex-col items-center justify-between cursor-pointer hover:opacity-95 hover:scale-[1.02] shadow-sm group shrink-0"
                style={{ backgroundColor: card.bg }}
                title={`Open ${card.tabLabel} · ${card.title}`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: card.isDark ? '#FFFFFF' : card.tagColor }}
                />

                <span
                  className="font-black text-xs sm:text-[13.5px] tracking-widest group-hover:scale-105 transition-transform lg:[writing-mode:vertical-rl] lg:rotate-180"
                  style={{
                    color: card.isDark ? '#FFFFFF' : '#0B0F19',
                  }}
                >
                  {card.tabLabel}
                </span>

                <span
                  className="text-sm font-black"
                  style={{ color: card.isDark ? '#FFFFFF' : '#0B0F19' }}
                >
                  ↗
                </span>
              </motion.button>
            ))}

            <motion.div
              layout
              className="flex-1 rounded-[26px] sm:rounded-[38px] p-2.5 xs:p-3.5 sm:p-6 lg:p-7 shadow-xl flex flex-col justify-between transition-colors duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] relative overflow-hidden"
              style={{ backgroundColor: activeCard.bg }}
              onTouchStart={(e) => onSwipeStart(e.touches[0].clientX, e.touches[0].clientY)}
              onTouchEnd={(e) => onSwipeEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
              onMouseDown={(e) => onSwipeStart(e.clientX, e.clientY)}
              onMouseUp={(e) => onSwipeEnd(e.clientX, e.clientY)}
            >
              <AnimatePresence mode="wait" custom={tabDirection}>
                <motion.div
                  key={activeCard.id}
                  custom={tabDirection}
                  initial={{ opacity: 0, x: tabDirection * 36 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: tabDirection * -36 }}
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full flex flex-col justify-between h-full"
                >
                  {/* Inner Dark Showcase Container holding the 3 Mobile Screens */}
                  <div className="rounded-[20px] sm:rounded-[28px] p-2.5 xs:p-3 sm:p-5 bg-[#141721] shadow-2xl relative">
                    <div className="flex flex-wrap items-center justify-between mb-2.5 sm:mb-3.5 gap-1.5 sm:gap-2">
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <span
                          className="w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full inline-block shrink-0"
                          style={{ backgroundColor: activeCard.tagColor }}
                        />
                        <span className="text-[10.5px] xs:text-[11px] sm:text-sm font-bold text-slate-300 truncate">
                          {activeCard.categorySubtitle}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            goToPrevCategory();
                          }}
                          className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs sm:text-sm font-black transition-all hover:scale-110 active:scale-95 cursor-pointer"
                          title="Previous category (or swipe right)"
                          aria-label="Previous category"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            goToNextCategory();
                          }}
                          className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs sm:text-sm font-black transition-all hover:scale-110 active:scale-95 cursor-pointer"
                          title="Next category (or swipe left)"
                          aria-label="Next category"
                        >
                          ›
                        </button>

                        <Link
                          to="/influencer/login?tab=register"
                          className="px-2 sm:px-4 py-1 sm:py-2 rounded-full bg-white text-slate-900 font-bold text-[10.5px] sm:text-sm flex items-center gap-1 sm:gap-2 shadow-sm hover:scale-105 transition-transform"
                        >
                          <span className="notranslate tracking-tight font-black">{activeCard.tabLabel}</span>
                          <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#00C269] text-white flex items-center justify-center">
                            <ArrowRight className="w-2.5 h-2.5 text-white" />
                          </span>
                        </Link>
                      </div>
                    </div>

                    {/* 3 Phone Screens with Staggered Slide-Up Entrance - Side by Side on Mobile & Desktop */}
                    <div className="grid grid-cols-3 gap-1.5 xs:gap-2 sm:gap-4">
                      {activeCard.videos.map((vid, vidIdx) => (
                        <motion.div
                          key={`${activeCard.id}-${vid.id}-${vidIdx}`}
                          initial={{ opacity: 0, y: 18, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{
                            duration: 0.45,
                            delay: vidIdx * 0.08,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="relative aspect-[9/14] rounded-xl sm:rounded-2xl overflow-hidden bg-black border border-white/10 group shadow-lg"
                        >
                          <video
                            src={vid.videoUrl}
                            poster={vid.poster}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30 pointer-events-none" />

                          <div className="absolute top-1.5 sm:top-2.5 inset-x-0 flex justify-center pointer-events-none px-1">
                            <span className="text-[6.5px] xs:text-[8px] sm:text-[10px] uppercase font-black tracking-wider text-white/95 drop-shadow-md truncate">
                              {vid.brand || activeCard.tabLabel}
                            </span>
                          </div>

                          {vid.overlayBtn && (
                            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center pointer-events-none px-1">
                              {vid.overlayBtnColor === 'green' ? (
                                <span className="px-2 xs:px-3 sm:px-3.5 py-0.5 xs:py-1 sm:py-1.5 rounded-full bg-[#00C269] text-white text-[7px] xs:text-[8.5px] sm:text-[10.5px] font-black shadow-lg">
                                  {vid.overlayBtn}
                                </span>
                              ) : (
                                <span className="px-2 xs:px-3 sm:px-4 py-0.5 xs:py-1 sm:py-1.5 rounded-full bg-white/95 text-slate-950 text-[7px] xs:text-[8.5px] sm:text-[10.5px] font-black shadow-lg border border-white">
                                  {vid.overlayBtn}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="absolute top-1.5 sm:top-2.5 left-1.5 sm:left-2.5 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-full text-white text-[6.5px] xs:text-[8px] sm:text-[9.5px] font-bold border border-white/20 truncate max-w-[75%]">
                            {vid.creator}
                          </div>

                          {/* Bottom Info */}
                          <div className="absolute bottom-1.5 sm:bottom-2.5 inset-x-1.5 sm:inset-x-2.5 text-white">
                            <div className="text-[6px] xs:text-[7.5px] sm:text-[8.5px] uppercase tracking-wider text-slate-300 font-bold truncate">{vid.brand}</div>
                            <div className="text-[7px] xs:text-[8.5px] sm:text-xs font-bold truncate leading-snug">{vid.title}</div>
                            <div className="text-[7.5px] xs:text-[9.5px] sm:text-[13px] font-black text-[#FA2D48]">₹{vid.price?.toLocaleString()}</div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Stat Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 mt-3 sm:mt-5">
                    {activeCard.metrics.map((metric, mIdx) => (
                      <div
                        key={mIdx}
                        className="px-2.5 sm:px-4 py-1 sm:py-2 rounded-full text-[10px] sm:text-[13px] font-bold text-slate-900 bg-white/80 backdrop-blur-md border border-slate-900/10 shadow-2xs leading-tight"
                      >
                        {metric}
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {rightTabs.map((card) => (
              <motion.button
                layout
                key={card.id}
                type="button"
                onClick={() => switchCategoryTab(card.id)}
                className="rounded-[20px] sm:rounded-[26px] lg:rounded-[32px] w-full lg:w-16 xl:w-20 h-11 sm:h-14 lg:h-auto px-4 py-2 sm:p-4 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex lg:flex-col items-center justify-between cursor-pointer hover:opacity-95 hover:scale-[1.02] shadow-sm group shrink-0"
                style={{ backgroundColor: card.bg }}
                title={`Open ${card.tabLabel} · ${card.title}`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: card.isDark ? '#FFFFFF' : card.tagColor }}
                />

                <span
                  className="font-black text-xs sm:text-[13.5px] tracking-widest group-hover:scale-105 transition-transform lg:[writing-mode:vertical-rl] lg:rotate-180"
                  style={{
                    color: card.isDark ? '#FFFFFF' : '#0B0F19',
                  }}
                >
                  {card.tabLabel}
                </span>

                <span
                  className="text-sm font-black"
                  style={{ color: card.isDark ? '#FFFFFF' : '#0B0F19' }}
                >
                  ↗
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* ORGANIC WAVE TRANSITION (Section 4 White -> Section 5 #F9FAFC)       */}
      {/* ==================================================================== */}
      <div className="w-full bg-[#FFFFFF] overflow-hidden leading-none -mb-px select-none pointer-events-none relative z-10">
        <svg
          viewBox="0 0 1440 60"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-6 sm:h-8 lg:h-12 block"
          preserveAspectRatio="none"
        >
          <path
            d="M0,20 C320,50 580,5 860,30 C1140,55 1300,10 1440,20 L1440,60 L0,60 Z"
            fill="#F9FAFC"
          />
        </svg>
      </div>

      {/* ==================================================================== */}
      {/* 5. INFLUENCER DASHBOARD – SIMPLE FEATURE EXPLANATION                  */}
      {/* ==================================================================== */}
      <section id="features" className="parallax-section pt-2 sm:pt-4 pb-12 sm:pb-16 bg-gradient-to-b from-[#F9FAFC] via-rose-50/20 to-white relative overflow-hidden">
        {/* Colorful Ambient Gradient Halos & Floating Highlights */}
        <div className="scroll-parallax-slow absolute top-1/4 -left-20 w-[550px] h-[550px] bg-gradient-to-tr from-amber-400/20 via-orange-300/15 to-transparent rounded-full blur-[130px] pointer-events-none" />
        <div className="scroll-parallax-reverse absolute bottom-1/4 -right-20 w-[550px] h-[550px] bg-gradient-to-bl from-purple-400/20 via-pink-300/15 to-transparent rounded-full blur-[130px] pointer-events-none" />
        <FloatingSparkle size={24} top="10%" left="3%" animationClass="animate-float-slow" delay="1.5s" />
        <FloatingSparkle size={22} top="35%" right="4%" animationClass="animate-float-reverse" delay="3s" />
        <FloatingSparkle size={20} bottom="15%" left="6%" animationClass="animate-float-slow" delay="2s" />
        <div className="max-w-[1400px] mx-auto px-3 sm:px-5 lg:px-7">
          <div className="scroll-reveal-up max-w-3xl mx-auto text-center space-y-3.5 mb-10 sm:mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 text-[#FA2D48] border border-rose-200/80 text-[11px] font-black uppercase tracking-wider">
              <span>Feature Overview</span>
            </div>

            <h2 className="text-3xl xs:text-4xl sm:text-5xl lg:text-[54px] font-black text-[#0B0F19] tracking-tight font-sans leading-[1.08]">
              Influencer Dashboard – Simple Feature Explanation
            </h2>

            <p className="text-sm sm:text-lg text-slate-600 leading-relaxed font-normal">
              In simple words: This dashboard helps influencers promote products, bring customers, earn commissions, track performance, and unlock higher rewards as their sales grow.
            </p>
          </div>

          {/* Two-Row / Two-Column Modern Animated Spine Accordion Layout */}
          <div className="max-w-6xl xl:max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
            <div className="scroll-reveal-left space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/90 gap-2">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FA2D48] ring-4 ring-rose-100 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-mono font-bold uppercase tracking-wider text-slate-800 truncate">
                    Track 01 · Creator Setup & Locking
                  </span>
                </div>
                <span className="px-2 sm:px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200 shrink-0">
                  5 Features
                </span>
              </div>

              <AnimatedAccordion type="single" defaultValue="03" accentColor="#FA2D48" theme="light">
                {coreFeaturesList.slice(0, 5).map((item) => {
                  const IconComp = item.icon;
                  return (
                    <AccordionItem
                      key={item.step}
                      value={item.step}
                      accentColor={item.accent || '#FA2D48'}
                    >
                      <AccordionTrigger>
                        <div className="flex items-center justify-between gap-2.5 sm:gap-3 w-full">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div
                              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs"
                              style={{ backgroundColor: item.bg || `${item.accent}15`, color: item.accent }}
                            >
                              <IconComp className="w-4 h-4" />
                            </div>

                            <div className="text-left min-w-0">
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <span className="font-mono text-[11px] sm:text-xs font-bold text-slate-400 shrink-0">
                                  {item.step}
                                </span>
                                <span className="text-[13px] sm:text-[15px] font-bold text-slate-900 tracking-tight font-sans line-clamp-2 sm:truncate group-hover:text-[#FA2D48] transition-colors block leading-snug">
                                  {item.title}
                                </span>
                              </div>
                              <p className="text-[11.5px] font-medium text-slate-500 font-sans hidden sm:block truncate mt-0.5">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>

                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 hidden sm:inline-flex"
                            style={{
                              borderColor: `${item.accent}40`,
                              backgroundColor: `${item.accent}12`,
                              color: item.accent,
                            }}
                          >
                            {item.badge}
                          </span>
                        </div>
                      </AccordionTrigger>

                      <AccordionContent>
                        <div className="space-y-2.5 sm:space-y-3 pt-1">
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-sans font-normal">
                            {item.desc}
                          </p>

                          <div className="p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-sans">
                            <div className="flex items-start sm:items-center gap-2 text-slate-700">
                              <span className="w-2 h-2 rounded-full shrink-0 mt-1 sm:mt-0" style={{ backgroundColor: item.accent }} />
                              <span className="font-semibold text-slate-800 text-[11px] sm:text-[11.5px] font-sans leading-snug">{item.highlightText}</span>
                            </div>

                            <div className="inline-flex items-center self-start sm:self-auto gap-1.5 font-mono text-[10.5px] sm:text-[11px] font-bold text-[#FA2D48] bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100 shrink-0">
                              <span>{item.metrics}</span>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </AnimatedAccordion>
            </div>

            {/* Track 2: Content, Videos & Earnings (Features 06 to 09) */}
            <div className="scroll-reveal-right space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/90 gap-2">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FA2D48] ring-4 ring-rose-100 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-mono font-bold uppercase tracking-wider text-slate-800 truncate">
                    Track 02 · Shoppable Video & Payouts
                  </span>
                </div>
                <span className="px-2 sm:px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200 shrink-0">
                  4 Features
                </span>
              </div>

              <AnimatedAccordion type="single" defaultValue="08" accentColor="#FA2D48" theme="light">
                {coreFeaturesList.slice(5).map((item) => {
                  const IconComp = item.icon;
                  return (
                    <AccordionItem
                      key={item.step}
                      value={item.step}
                      accentColor={item.accent || '#FA2D48'}
                    >
                      <AccordionTrigger>
                        <div className="flex items-center justify-between gap-2.5 sm:gap-3 w-full">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div
                              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs"
                              style={{ backgroundColor: item.bg || `${item.accent}15`, color: item.accent }}
                            >
                              <IconComp className="w-4 h-4" />
                            </div>

                            <div className="text-left min-w-0">
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <span className="font-mono text-[11px] sm:text-xs font-bold text-slate-400 shrink-0">
                                  {item.step}
                                </span>
                                <span className="text-[13px] sm:text-[15px] font-bold text-slate-900 tracking-tight font-sans line-clamp-2 sm:truncate group-hover:text-[#FA2D48] transition-colors block leading-snug">
                                  {item.title}
                                </span>
                              </div>
                              <p className="text-[11.5px] font-medium text-slate-500 font-sans hidden sm:block truncate mt-0.5">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>

                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 hidden sm:inline-flex"
                            style={{
                              borderColor: `${item.accent}40`,
                              backgroundColor: `${item.accent}12`,
                              color: item.accent,
                            }}
                          >
                            {item.badge}
                          </span>
                        </div>
                      </AccordionTrigger>

                      <AccordionContent>
                        <div className="space-y-2.5 sm:space-y-3 pt-1">
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-sans font-normal">
                            {item.desc}
                          </p>

                          <div className="p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-sans">
                            <div className="flex items-start sm:items-center gap-2 text-slate-700">
                              <span className="w-2 h-2 rounded-full shrink-0 mt-1 sm:mt-0" style={{ backgroundColor: item.accent }} />
                              <span className="font-semibold text-slate-800 text-[11px] sm:text-[11.5px] font-sans leading-snug">{item.highlightText}</span>
                            </div>

                            <div className="inline-flex items-center self-start sm:self-auto gap-1.5 font-mono text-[10.5px] sm:text-[11px] font-bold text-[#FA2D48] bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100 shrink-0">
                              <span>{item.metrics}</span>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </AnimatedAccordion>
            </div>
          </div>

          {/* Simple Words Summary Banner - High End Elevated Card */}
          {/* <div className="max-w-6xl xl:max-w-7xl mx-auto mt-10 sm:mt-14 p-6 sm:p-8 rounded-[28px] sm:rounded-[32px] bg-white border border-slate-200/90 shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative overflow-hidden">
            <div className="space-y-2.5 text-left max-w-3xl">
              <div className="text-xs font-black uppercase tracking-wider text-[#FA2D48] flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>In Simple Words</span>
              </div>
              <p className="text-base sm:text-xl font-black text-[#0B0F19] tracking-tight leading-snug">
                This dashboard helps influencers promote products, bring customers, earn commissions, track performance, and unlock higher rewards as their sales grow.
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-1 text-xs text-slate-600 font-semibold">
                <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-[#FA2D48]" /> Instant KYC &amp; Bank Setup</span>
                <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-[#FA2D48]" /> Permanent Lifetime Locking</span>
                <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-[#FA2D48]" /> 14 Indian Languages AI</span>
                <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-[#FA2D48]" /> Friday Escrow UPI Payouts</span>
              </div>
            </div>
            <Link
              to="/influencer/login?tab=register"
              className="w-full sm:w-auto pl-4 pr-7 py-3.5 rounded-full text-xs font-black text-[#0B0F19] bg-[#D4F652] hover:bg-[#C2E93B] transition-all flex items-center justify-center gap-2.5 shrink-0 shadow-sm hover:shadow-md cursor-pointer hover:scale-105"
            >
              <span className="w-6 h-6 rounded-full bg-[#00522B] text-white flex items-center justify-center text-xs font-black">
                ↗
              </span>
              <span>Join as Influencer</span>
            </Link>
          </div> */}
        </div>
      </section>


      {/* ==================================================================== */}
      {/* 6. TOP INFLUENCER REEL PROFILES (SPOTLIGHT FRAMES ANIMATION)        */}
      {/* ==================================================================== */}
      <section
        id="top-reels"
        className="parallax-section relative z-10 bg-white pt-8 sm:pt-12 pb-10 sm:pb-14 overflow-hidden border-t border-slate-200/70"
      >
        {/* Vibrant Aurora Stage Glow & Floating Sparkles */}
        <div className="scroll-parallax-slow absolute inset-0 flex items-center justify-center pointer-events-none -z-10">
          <div className="w-[950px] h-[550px] bg-[radial-gradient(ellipse,rgba(250,45,72,0.18),rgba(147,51,234,0.14),rgba(6,182,212,0.08),transparent_70%)] blur-[95px]" />
        </div>
        <FloatingSparkle size={24} top="15%" left="4%" animationClass="animate-float-slow" delay="1s" />
        <FloatingSparkle size={20} bottom="18%" right="4%" animationClass="animate-float-reverse" delay="2.4s" />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="scroll-reveal-up max-w-3xl mx-auto text-center space-y-3.5 mb-10 sm:mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 text-[#FA2D48] border border-rose-200/80 text-[11px] font-bold uppercase tracking-wider shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#FA2D48]" />
              <span>Feature 03: Spotlight Frames</span>
            </div>

            <h2 className="text-3xl xs:text-4xl sm:text-5xl lg:text-[52px] font-black text-[#0B0F19] tracking-tight font-sans leading-[1.08]">
              Top Influencer{' '}
              <span className="text-[#FA2D48]">Reel Profiles</span>
            </h2>

            <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed font-normal max-w-2xl mx-auto">
              Hover or tap any creator frame to expand their live verified storefront, performance metrics, and top-converting video reels.
            </p>
          </div>

          {/* Originkit Spotlight Frames Interactive Slat Strip */}
          <div className="scroll-reveal-scale max-w-6xl xl:max-w-7xl mx-auto">
            <SpotlightFrames />
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 7. COMMISSION CALCULATOR & GAMIFICATION TIERS (Feature 9)            */}
      {/* ==================================================================== */}
      <section
        id="calculator"
        className="parallax-section relative z-20 bg-[#FAFBFD] pt-6 sm:pt-8 pb-12 sm:pb-16 overflow-hidden border-t border-slate-200/80"
      >
        {/* Soft Ambient Gold & Coral Backing Glows & Floating Sparkles */}
        <div className="scroll-parallax-slow absolute top-1/3 -left-20 w-[500px] h-[500px] bg-gradient-to-tr from-amber-400/20 via-yellow-300/15 to-transparent rounded-full blur-[130px] pointer-events-none -z-10" />
        <div className="scroll-parallax-reverse absolute top-1/2 -right-20 w-[550px] h-[550px] bg-gradient-to-bl from-rose-400/20 via-pink-300/15 to-transparent rounded-full blur-[135px] pointer-events-none -z-10" />
        <FloatingSparkle size={24} top="18%" right="5%" animationClass="animate-float-slow" delay="0.8s" />
        <FloatingSparkle size={20} bottom="15%" left="4%" animationClass="animate-float-reverse" delay="3.2s" />
        <FloatingColorBadge
          icon={<Wallet className="w-4 h-4 text-amber-500" />}
          label="7-Day Escrow Payouts"
          sublabel="RBI & TDS Compliant"
          top="72px"
          left="4%"
          className="scale-90 origin-top-left"
          gradientBorder="from-amber-400 via-yellow-400 to-rose-400"
          animationClass="animate-float-slow"
          delay="0.5s"
        />
        <FloatingColorBadge
          icon={<Zap className="w-4 h-4 text-rose-500" />}
          label="15,000+ Creators"
          sublabel="Active & Verified"
          bottom="18px"
          right="115px"
          className="scale-90 origin-bottom-right"
          gradientBorder="from-purple-500 via-[#FA2D48] to-rose-400"
          animationClass="animate-float-slow"
          delay="1.2s"
        />

        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="scroll-reveal-up max-w-3xl mx-auto text-center space-y-2 mb-6 sm:mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10.5px] font-black uppercase tracking-wider">
              <Crown className="w-3 h-3" />
              <span>Feature 09: Gamification &amp; Weekly Bonuses</span>
            </div>

            <h2 className="text-2xl xs:text-3xl sm:text-4xl lg:text-[40px] font-black text-[#0B0F19] tracking-tight font-sans leading-[1.12]">
              Calculate Your Monthly Creator Earnings
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
              Move from Silver (12%) to Gold (18%) and Platinum (25%) levels as your sales scale. Unlock weekly target milestone cash bonuses up to ₹15,000.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-7 items-stretch max-w-6xl xl:max-w-7xl mx-auto">
            {/* Sliders & Tier Progression (7 cols) */}
            <div className="scroll-reveal-left lg:col-span-7 rounded-[28px] p-5 sm:p-6 lg:p-7 bg-white border border-slate-200/90 shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col justify-between space-y-4 sm:space-y-5">
              {/* Quick Preset Buttons */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Quick Reel View Presets</div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {[50000, 150000, 250000, 500000, 1000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMonthlyViews(preset)}
                      className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${monthlyViews === preset
                          ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                    >
                      {preset >= 1000000 ? `${preset / 1000000}M Views` : `${preset / 1000}K Views`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Monthly Views Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[11px] sm:text-xs font-bold gap-2">
                  <span className="text-slate-500 uppercase tracking-wider">Estimated Monthly Reel Views</span>
                  <span className="text-slate-900 font-mono text-sm sm:text-base font-black shrink-0">{monthlyViews.toLocaleString()} views</span>
                </div>
                <input
                  type="range"
                  min="20000"
                  max="1000000"
                  step="10000"
                  value={monthlyViews}
                  onChange={(e) => setMonthlyViews(Number(e.target.value))}
                  className="w-full accent-[#FA2D48] h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
              </div>

              {/* AOV Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[11px] sm:text-xs font-bold gap-2">
                  <span className="text-slate-500 uppercase tracking-wider">Average Order Value (D2C)</span>
                  <span className="text-slate-900 font-mono text-sm sm:text-base font-black shrink-0">₹{avgOrderValue.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="15000"
                  step="500"
                  value={avgOrderValue}
                  onChange={(e) => setAvgOrderValue(Number(e.target.value))}
                  className="w-full accent-[#FA2D48] h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
              </div>

              {/* Dynamic Tier Progression Ladder */}
              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-slate-500">
                  <span className="uppercase tracking-wider">Level Progression</span>
                  <span className="text-slate-900 font-black">{currentTier.name} Status</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-xs">
                  <div
                    className={`p-2 rounded-xl border transition-all duration-300 ${
                      currentTier.level === 1
                        ? 'bg-slate-100 border-slate-400 font-bold text-slate-900 ring-2 ring-slate-400/30 shadow-xs scale-[1.01]'
                        : currentTier.level > 1
                        ? 'bg-slate-50 border-slate-200 text-slate-700'
                        : 'bg-slate-50/50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="font-mono text-[10.5px] font-bold">SILVER</div>
                    <div className="text-[9.5px] text-slate-500">12% Comm</div>
                  </div>
                  <div
                    className={`p-2 rounded-xl border transition-all duration-300 ${
                      currentTier.level === 2
                        ? 'bg-amber-50 border-amber-400 font-bold text-amber-900 ring-2 ring-amber-400/40 shadow-xs scale-[1.01]'
                        : currentTier.level > 2
                        ? 'bg-amber-50/60 border-amber-200 text-amber-800'
                        : 'bg-slate-50/50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="font-mono text-[10.5px] font-bold">GOLD</div>
                    <div className="text-[9.5px] text-amber-700">18% + ₹5K Bonus</div>
                  </div>
                  <div
                    className={`p-2 rounded-xl border transition-all duration-300 ${
                      currentTier.level === 3
                        ? 'bg-rose-50 border-rose-400 font-bold text-rose-900 ring-2 ring-rose-400/40 shadow-xs scale-[1.01]'
                        : 'bg-slate-50/50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="font-mono text-[10.5px] font-bold">PLATINUM</div>
                    <div className="text-[9.5px] text-rose-700">25% + ₹15K Bonus</div>
                  </div>
                </div>
              </div>

              {/* Stats Footer */}
              <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500 font-medium text-[11px]">Estimated Monthly Orders</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 font-mono mt-0.5">
                    <AnimatedNumber value={estimatedOrders} /> orders
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium text-[11px]">Gross Sales Volume</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 font-mono mt-0.5">
                    ₹<AnimatedNumber value={estimatedSalesVolume} />
                  </div>
                </div>
              </div>
            </div>

            {/* Live Calculating Terminal (5 cols) - Animated Gen Z Payout Studio */}
            <div className="scroll-reveal-right lg:col-span-5 h-full">
              <div className="relative h-full rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 bg-gradient-to-b from-white via-rose-50/20 to-white border border-rose-200/80 shadow-[0_20px_50px_rgba(250,45,72,0.08),0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col justify-between space-y-3 sm:space-y-3.5">
                {/* Ambient Breathing Background Glows */}
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.55, 0.3] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -top-16 -right-16 w-52 h-52 bg-gradient-to-br from-rose-300/40 via-pink-200/30 to-amber-200/30 rounded-full blur-[60px] pointer-events-none"
                />
                <motion.div
                  animate={{ scale: [1, 1.25, 1], opacity: [0.25, 0.5, 0.25] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                  className="absolute -bottom-16 -left-16 w-52 h-52 bg-gradient-to-tr from-amber-200/40 via-rose-200/30 to-purple-200/20 rounded-full blur-[60px] pointer-events-none"
                />

                {/* Top Header: Live Calculation Engine Status */}
                <div className="relative z-10 flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-rose-200/80 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FA2D48] animate-ping" />
                    <span className="text-[10.5px] font-bold text-slate-800 tracking-tight">Live Payout Engine</span>
                    <div className="flex items-center gap-0.5 ml-1">
                      <motion.span
                        animate={{ height: ['4px', '12px', '6px', '10px', '4px'] }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                        className="w-0.5 bg-[#FA2D48] rounded-full inline-block"
                      />
                      <motion.span
                        animate={{ height: ['10px', '5px', '12px', '7px', '10px'] }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                        className="w-0.5 bg-[#FA2D48] rounded-full inline-block"
                      />
                      <motion.span
                        animate={{ height: ['5px', '11px', '4px', '9px', '5px'] }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                        className="w-0.5 bg-[#FA2D48] rounded-full inline-block"
                      />
                    </div>
                  </div>

                  <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/70 flex items-center gap-1 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    AUTO-SYNC
                  </span>
                </div>

                {/* Tier Badge & Live Order Formula Pill */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-white/80 backdrop-blur-sm border border-slate-200/80 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold shadow-2xs ${
                        currentTier.level === 3
                          ? 'bg-gradient-to-tr from-[#FA2D48] to-[#FF546F] text-white'
                          : currentTier.level === 2
                          ? 'bg-gradient-to-tr from-amber-400 to-amber-500 text-white'
                          : 'bg-gradient-to-tr from-slate-400 to-slate-500 text-white'
                      }`}
                    >
                      <Crown className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-black text-slate-900 leading-none">{currentTier.name}</div>
                      <div className="text-[9.5px] text-slate-500 font-medium mt-0.5">
                        {currentTier.commissionRate}% Commission Rate
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100/90 px-2 py-0.5 rounded-lg truncate">
                    {estimatedOrders} orders × ₹{avgOrderValue.toLocaleString()}
                  </div>
                </div>

                {/* Big Centerpiece Payout with Animated Counter */}
                <div className="relative z-10 text-center py-1 space-y-0.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Total Potential Monthly Payout
                  </div>

                  <motion.div
                    key={totalMonthlyPayout}
                    initial={{ scale: 0.96 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                    className="text-2xl xs:text-3xl sm:text-4xl font-black font-mono tracking-tight text-[#0B0F19] flex items-center justify-center"
                  >
                    <span className="text-[#FA2D48] font-sans mr-0.5">₹</span>
                    <span className="bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] bg-clip-text text-transparent">
                      <AnimatedNumber value={totalMonthlyPayout} />
                    </span>
                  </motion.div>

                  <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 font-medium bg-white px-2.5 py-0.5 rounded-full border border-slate-200/70 shadow-2xs">
                    <span>
                      ₹<AnimatedNumber value={estimatedEarnings} /> commission
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-emerald-600 font-bold">
                      +₹<AnimatedNumber value={weeklyBonus * 4} /> weekly bonus
                    </span>
                  </div>
                </div>

                {/* Tier Milestone Animated Progress Bar */}
                <div className="relative z-10 space-y-1 p-2.5 rounded-xl bg-white/90 backdrop-blur-sm border border-slate-200/80 shadow-2xs">
                  <div className="flex items-center justify-between text-[10.5px] font-bold">
                    <span className="text-slate-600 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      {currentTier.level === 3
                        ? 'Max VIP Tier Rate Unlocked'
                        : `Progress to ${currentTier.level === 1 ? 'Gold (18%)' : 'Platinum (25%)'}`}
                    </span>
                    <span className="font-mono text-[#FA2D48]">
                      {currentTier.level === 3
                        ? '100% Unlocked'
                        : `${Math.min(
                            100,
                            Math.round(
                              (estimatedSalesVolume / (currentTier.level === 1 ? 50000 : 200000)) * 100
                            )
                          )}%`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden p-0.5">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-amber-400 rounded-full"
                      initial={false}
                      animate={{
                        width:
                          currentTier.level === 3
                            ? '100%'
                            : `${Math.min(
                                100,
                                Math.round(
                                  (estimatedSalesVolume / (currentTier.level === 1 ? 50000 : 200000)) * 100
                                )
                              )}%`,
                      }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                    />
                  </div>
                </div>

                {/* Tactile Quick Simulation Buttons with Framer Motion */}
                <div className="relative z-10 grid grid-cols-2 xs:grid-cols-4 gap-2 xs:gap-1.5">
                  <motion.button
                    whileHover={{ y: -1, scale: 1.02 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => setMonthlyViews((prev) => Math.min(1000000, prev + 50000))}
                    className="py-1.5 px-1 rounded-xl bg-rose-50/80 hover:bg-rose-100/90 border border-rose-200 text-slate-800 flex flex-col items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    title="Add 50K Views"
                  >
                    <span className="text-[11px] font-black text-[#FA2D48]">+50K</span>
                    <span className="text-[9.5px] text-slate-500 font-medium">Views</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -1, scale: 1.02 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => setMonthlyViews((prev) => Math.min(1000000, prev + 150000))}
                    className="py-1.5 px-1 rounded-xl bg-pink-50/80 hover:bg-pink-100/90 border border-pink-200 text-slate-800 flex flex-col items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    title="Add 150K Views"
                  >
                    <span className="text-[11px] font-black text-pink-600 flex items-center gap-0.5">
                      <Flame className="w-2.5 h-2.5 text-pink-500" />
                      +150K
                    </span>
                    <span className="text-[9.5px] text-slate-500 font-medium">Viral</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -1, scale: 1.02 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => setAvgOrderValue((prev) => Math.min(15000, prev + 1000))}
                    className="py-1.5 px-1 rounded-xl bg-amber-50/80 hover:bg-amber-100/90 border border-amber-200 text-slate-800 flex flex-col items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    title="Add ₹1000 AOV"
                  >
                    <span className="text-[11px] font-black text-amber-700">+₹1K</span>
                    <span className="text-[9.5px] text-slate-500 font-medium">AOV</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -1, scale: 1.02 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => {
                      setMonthlyViews(250000);
                      setAvgOrderValue(3500);
                    }}
                    className="py-1.5 px-1 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 flex flex-col items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    title="Reset Calculator"
                  >
                    <RotateCcw className="w-3 h-3 text-slate-500 mb-0.5" />
                    <span className="text-[9.5px] text-slate-500 font-medium">Reset</span>
                  </motion.button>
                </div>

                {/* Weekly Friday Milestone Auto-Drop Banner */}
                <div className="relative z-10 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-50 via-rose-50/60 to-amber-50 border border-amber-200/80 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                      <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                    </div>
                    <div>
                      <div className="text-[11px] font-black text-slate-900 leading-none">Weekly Friday UPI Drop</div>
                      <div className="text-[9.5px] text-slate-500 mt-0.5">Credited directly • 0% Hold Fee</div>
                    </div>
                  </div>

                  <div className="font-mono font-black text-[#FA2D48] text-xs sm:text-sm shrink-0">
                    ₹<AnimatedNumber value={weeklyBonus} />{' '}
                    <span className="text-[9.5px] text-slate-500 font-normal">/wk</span>
                  </div>
                </div>

                {/* Action CTA Button */}
                <Link
                  to="/influencer/login?tab=register"
                  className="relative z-10 w-full py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-xs font-black text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-rose-500/25 hover:scale-[1.01] active:scale-[0.99]"
                >
                  <span>Unlock {currentTier.name} Tier Rates</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 8. CLOSING EDITORIAL CTA & TOP INFLUENCERS HOVER IMAGE REVEAL       */}
      {/* ==================================================================== */}
      <section
        id="closing-cta"
        className="parallax-section relative z-30 bg-white pt-8 sm:pt-12 pb-0 overflow-hidden border-t border-rose-100"
      >
        {/* Soft Ambient Background Glows & Floating Sparkles */}
        <div className="scroll-parallax-slow absolute inset-y-0 left-10 flex items-center pointer-events-none -z-10">
          <div className="w-[600px] h-[600px] bg-gradient-to-tr from-rose-400/25 via-pink-300/18 to-purple-300/20 rounded-full blur-[140px]" />
        </div>
        <div className="scroll-parallax-reverse absolute top-1/3 right-10 w-[550px] h-[550px] bg-gradient-to-bl from-purple-400/20 via-indigo-300/15 to-transparent rounded-full blur-[130px] pointer-events-none -z-10" />
        <FloatingSparkle size={26} top="20%" right="4%" animationClass="animate-float-slow" delay="1s" />
        <FloatingSparkle size={22} bottom="25%" left="4%" animationClass="animate-float-reverse" delay="2.7s" />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12 xl:gap-16">
            {/* LEFT COLUMN: ~30% width (Clean, soft light aesthetic) */}
            <div className="scroll-reveal-left w-full lg:w-[32%] xl:w-[30%] shrink-0 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 text-[#FA2D48] text-[10.5px] font-bold uppercase tracking-wider border border-rose-200/80 shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#FA2D48]" />
                <span>Ready To Scale?</span>
              </div>

              <h2 className="text-2xl xs:text-3xl sm:text-4xl lg:text-[34px] xl:text-[38px] font-black tracking-tight font-sans leading-[1.08] text-[#0B0F19]">
                We turn creator influence into{' '}
                <span className="text-[#FA2D48]">
                  lifetime commerce.
                </span>
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                Join 15,000+ Indian creators earning weekly UPI payouts from top D2C brands. Onboarding takes less than 2 minutes.
              </p>

              {/* 4 Trust Highlights - Soft, Light Clean Pills */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[10.5px] sm:text-[11px] font-semibold text-slate-700">
                <div className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center gap-1.5 sm:gap-2 shadow-2xs">
                  <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">Instant KYC</span>
                </div>
                <div className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center gap-1.5 sm:gap-2 shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-[#FA2D48] shrink-0" />
                  <span className="truncate">Customer Lock</span>
                </div>
                <div className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center gap-1.5 sm:gap-2 shadow-2xs">
                  <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">7-Day Escrow</span>
                </div>
                <div className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center gap-1.5 sm:gap-2 shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">14 Languages</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 space-y-2.5">
                <Link
                  to="/influencer/login?tab=register"
                  className="w-full pl-5 pr-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FA2D48] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-md shadow-rose-500/25 hover:shadow-lg hover:shadow-rose-500/35 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span className="w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center">
                    <ArrowUpRight className="w-3 h-3 text-white" />
                  </span>
                  <span>Join as Influencer / Get Started</span>
                </Link>

                <Link
                  to="/influencer/login"
                  className="w-full py-3 px-6 rounded-2xl text-xs sm:text-sm font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-200/80 shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Sign In to Dashboard</span>
                </Link>
              </div>
            </div>

            {/* RIGHT COLUMN: ~70% width - Hover Image Reveal Component */}
            <div className="scroll-reveal-right w-full lg:w-[68%] xl:w-[70%] flex-1">
              <HoverImageReveal />
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* 9. FOOTER - ORGANIC WAVE TRANSITION INTO DARK LUXURY FOOTER          */}
      {/* ==================================================================== */}
      {/* Seamless Organic Wave Transition (Pure White Section -> Dark Footer) */}
      <div className="w-full bg-white overflow-hidden leading-none -mb-px select-none pointer-events-none relative z-30">
        <svg
          viewBox="0 0 1440 70"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-10 sm:h-14 lg:h-18 block"
          preserveAspectRatio="none"
        >
          {/* Main Pure Organic Wave - Seamless into #090D16 Footer */}
          <path
            d="M0,35 C240,70 480,0 720,35 C960,70 1200,0 1440,35 L1440,70 L0,70 Z"
            fill="#090D16"
          />
          {/* Subtle Glowing Brand Crest Stroke */}
          <path
            d="M0,35 C240,70 480,0 720,35 C960,70 1200,0 1440,35"
            stroke="url(#footer-wave-glow)"
            strokeWidth="2"
            strokeOpacity="0.75"
          />
          <defs>
            <linearGradient id="footer-wave-glow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FA2D48" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#A855F7" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.8" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <footer className="w-full bg-[#090D16] text-slate-400 overflow-hidden relative z-40 m-0 p-0">

        <div className="scroll-reveal-up relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-20 sm:pb-10">
          {/* Main Top Row: Brand & Key Trust Highlights & Quick CTA */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-5 border-b border-white/10">
            {/* Brand + Tagline */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FA2D48] to-[#FF5E79] flex items-center justify-center text-white text-xs font-black shadow-md shadow-rose-900/30">
                {'//'}
              </div>
              <div className="flex items-center gap-2">
                <span className="notranslate font-black text-xl tracking-tight text-white">vendora</span>
                <span className="text-[10px] font-mono font-bold bg-[#FA2D48]/15 text-[#FF5E79] border border-[#FA2D48]/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Creator Studio
                </span>
              </div>
              <span className="hidden lg:inline text-slate-700">|</span>
              <p className="hidden lg:inline text-xs text-slate-400">
                Permanent customer lock &amp; 7-day escrow for India&apos;s top creators.
              </p>
            </div>

            {/* Trust Badges & Join CTA */}
            <div className="flex flex-wrap items-center justify-center gap-4 shrink-0 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FA2D48]" />
                <span>256-Bit Encryption</span>
              </span>
              <span className="text-slate-700">·</span>
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#FA2D48]" />
                <span>7-Day Escrow</span>
              </span>
              <span className="text-slate-700">·</span>
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>RBI &amp; TDS Compliant</span>
              </span>

              <Link
                to="/influencer/login?tab=register"
                className="ml-1 sm:ml-2 px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:opacity-90 shadow-md shadow-rose-900/30 transition-all flex items-center gap-1.5"
              >
                <span>Join Free</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Clean Links & Social Strip */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            {/* Quick Navigation Links */}
            <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 font-medium text-slate-300">
              <a href="#pillars" className="hover:text-white transition-colors">Creative &amp; Media</a>
              <a href="#category-cards" className="hover:text-white transition-colors">Categories &amp; Bags</a>
              <a href="#features" className="hover:text-white transition-colors">Feature Explanation</a>
              <a href="#top-reels" className="hover:text-white transition-colors">Top Reels</a>
              <a href="#calculator" className="hover:text-white transition-colors">Tier Bonuses</a>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-2">
              {[
                { icon: FaInstagram, href: 'https://instagram.com', label: 'Instagram' },
                { icon: FaYoutube, href: 'https://youtube.com', label: 'YouTube' },
                { icon: FaXTwitter, href: 'https://twitter.com', label: 'X' },
                { icon: FaLinkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
                { icon: FaTiktok, href: 'https://tiktok.com', label: 'Reels' },
              ].map((s, idx) => (
                <a
                  key={idx}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="w-7 h-7 rounded-lg bg-white/5 hover:bg-[#FA2D48] text-slate-400 hover:text-white transition-all flex items-center justify-center"
                >
                  <s.icon className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>

          {/* Bottom Copyright & Status */}
          <div className="pt-3 mt-3 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
            <span>&copy; {new Date().getFullYear()} Vendora Technologies India Pvt. Ltd. All rights reserved.</span>
            <div className="flex items-center gap-2 text-slate-300 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>UPI Payouts &amp; Escrow: 100% Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default InfluencerLanding;
