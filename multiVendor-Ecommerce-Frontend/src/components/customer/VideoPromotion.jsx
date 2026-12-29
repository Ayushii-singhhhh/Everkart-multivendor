// src/components/customer/VideoPromotion.jsx
import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Info,
  Send,
  X,
  Share2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ShoppingBag,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  LogIn,
} from 'lucide-react';
import { useAppDispatch } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useCartActions } from '../../hooks/useCartActions';
import { addToCart } from '../../redux/cart/cartSlice';
import { formatCurrency } from '../../utils/formatters';
import SquashButton from '../common/SquashButton';

// Clean curved forward share arrow icon (matches user screenshot)
const CurvedShareIcon = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z" />
  </svg>
);

// Curated Celebrity & Influencer Product Promotion Videos (Bright, Luxury, High-Aesthetic Assets)
export const INFLUENCER_VIDEOS = [
  /* madelyncline removed as requested */
  {
    id: 'video-perfume-missdior',
    creator: '@haileybieber',
    creatorName: 'Hailey Bieber',
    category: 'Perfumes',
    tabName: 'Miss Dior',
    title: 'Miss Dior Eau De Parfum',
    brand: 'Dior Beauty',
    price: 18500,
    originalPrice: 22000,
    discountPercent: 16,
    highlight: 'Official Miss Dior campaign — Centifolia rose bouquet with sparkling fresh bergamot',
    videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/e1/c4/c4/e1c4c4d14008d23a79c69e7fa0386fea_720w.mp4',
    poster: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
    link: '/customer/product/prod-11',
  },
  {
    id: 'video-makeup-shimmer',
    creator: '@rhode',
    creatorName: 'Rhode Beauty',
    category: 'Makeup',
    tabName: 'Shimmer Lip Gloss',
    title: 'Peptide Glazing High-Shine Lip Gloss',
    brand: 'Rhode Skin',
    price: 3200,
    originalPrice: 4000,
    discountPercent: 20,
    highlight: 'Hydrating high-shine peptide formula with sparkling golden micro-shimmer',
    videoUrl: 'https://v1.pinimg.com/videos/mc/expMp4/95/9e/f5/959ef5b9474c67cb8a803132ce37a728_t1.mp4',
    poster: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80',
    link: '/customer/product/prod-10',
  },
  {
    id: 'video-perfume-baccarat',
    creator: '@franciskurkdjian',
    creatorName: 'Francis Kurkdjian',
    category: 'Perfumes',
    tabName: 'Baccarat Rouge',
    title: 'Baccarat Rouge 540 Extrait de Parfum',
    brand: 'Maison Francis Kurkdjian',
    price: 38000,
    originalPrice: 44000,
    discountPercent: 14,
    highlight: 'Luminous Grandiflorum Jasmine & Ambergris Sillage in signature crimson flacon',
    videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/92/76/76/927676d1edd3626a838d0e672cbf1505_360w.mp4',
    poster: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80',
    link: '/customer/product/prod-2',
  },
  {
    id: 'video-bags-prada',
    creator: '@prada',
    creatorName: 'Prada Atelier',
    category: 'Bags',
    tabName: 'Luxury Bags',
    title: 'Couture Handcrafted Leather Bag',
    brand: 'Prada Atelier',
    price: 145000,
    originalPrice: 168000,
    discountPercent: 14,
    highlight: 'Handcrafted full-grain Italian calfskin with brushed gold architectural hardware',
    videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/b5/52/19/b552197c1d6aaec1dc6924b6149e24ab_720w.mp4',
    poster: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    link: '/customer/product/prod-m11',
  },
  {
    id: 'video-jewel-norman',
    creator: '@silverman',
    creatorName: 'Norman Silverman',
    category: 'Jewellery',
    tabName: 'Diamond Jewellery',
    title: 'Norman Silverman High Fashion Jewellery',
    brand: 'Norman Silverman',
    price: 685000,
    originalPrice: 750000,
    discountPercent: 9,
    highlight: 'Red carpet high-fashion diamond cascade with pear-cut brilliant stones',
    videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/76/6a/f2/766af2efd9457fcd0659450a9b68fc50_720w.mp4',
    poster: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
    link: '/customer/product/prod-1',
  },
  {
    id: 'video-jewel-diamade',
    creator: '@diamade',
    creatorName: 'Diamade Atelier',
    category: 'Jewellery',
    tabName: 'Solitaire Rings',
    title: 'Diamade Solitaire Diamond Ring',
    brand: 'Diamade Diamonds',
    price: 495000,
    originalPrice: 540000,
    discountPercent: 8,
    highlight: 'Flawless cushion-cut solitaire with double brilliant halo and platinum band',
    videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/88/5e/03/885e038b01c79bd0d6e46d8bde27a8c1_720w.mp4',
    poster: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80',
    link: '/customer/product/prod-6',
  },
  {
    id: 'video-perfume-chanel5',
    creator: '@chanel',
    creatorName: 'Chanel Parfums',
    category: 'Perfumes',
    tabName: 'Chanel N°5',
    title: "Chanel N°5 L'Eau Eau De Parfum",
    brand: 'Chanel Paris',
    price: 29500,
    originalPrice: 34000,
    discountPercent: 13,
    highlight: 'Crystal-clear May rose and Grasse jasmine enveloped in radiant golden aldehydes',
    videoUrl: 'https://v1.pinimg.com/videos/iht/expMp4/e1/c4/c4/e1c4c4d14008d23a79c69e7fa0386fea_720w.mp4',
    poster: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80',
    link: '/customer/product/prod-2',
  },
];


const REEL_METRICS = {
  'video-makeup-madelyn': { likes: '18.4k', comments: 142 },
  'video-perfume-missdior': { likes: '26.8k', comments: 289 },
  'video-makeup-shimmer': { likes: '31.2k', comments: 395 },
  'video-perfume-baccarat': { likes: '22.5k', comments: 178 },
  'video-bags-prada': { likes: '15.9k', comments: 94 },
  'video-jewel-norman': { likes: '41.0k', comments: 512 },
  'video-jewel-diamade': { likes: '19.7k', comments: 163 },
  'video-perfume-chanel5': { likes: '28.3k', comments: 341 },
};

const INITIAL_REEL_COMMENTS = {
  'video-makeup-madelyn': [
    { id: 'c1', user: 'alishaa.m', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80', text: 'The velvet lip shade looks unbelievable on olive undertones! ✨', time: '2h' },
    { id: 'c2', user: 'priya_k', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80', text: '100% authentic, arrived with tamper-proof seal in 2 days ❤️', time: '4h' },
    { id: 'c3', user: 'rohit_lifestyle', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80', text: 'Packaging is pure luxury. Worth every penny.', time: '1d' },
  ],
  default: [
    { id: 'c1', user: 'ananya_beauty', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80', text: 'Stunning luxury aesthetic! Just placed my order ✨', time: '1h' },
    { id: 'c2', user: 'meera.styles', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80', text: 'The sillage and finish on this is unreal 🔥', time: '3h' },
  ]
};

const CATEGORIES = ['ALL REELS', 'MAKEUP', 'PERFUMES', 'JEWELLERY', 'BAGS'];

export const VideoPromotion = ({ onAddToCart }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, openLoginModal } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { handleCardCartClick, isProductInCart } = useCartActions();

  const handleBackToLanding = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    navigate('/');
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
  };
  const [activeCategory, setActiveCategory] = useState('ALL REELS');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [shareToast, setShareToast] = useState(false);
  // Instagram Reel Interactions
  const [likedReels, setLikedReels] = useState({});
  const [savedReels, setSavedReels] = useState({});
  const [commentModalVideo, setCommentModalVideo] = useState(null);
  const [commentsMap, setCommentsMap] = useState(INITIAL_REEL_COMMENTS);
  const [commentInput, setCommentInput] = useState('');
  const [reelToast, setReelToast] = useState('');

  const showReelToast = (msg) => {
    setReelToast(msg);
    setTimeout(() => setReelToast(''), 2400);
  };

  const handleToggleLike = (vidId) => {
    setLikedReels((prev) => {
      const next = !prev[vidId];
      if (next) showReelToast('Added to Liked Reels ❤️');
      return { ...prev, [vidId]: next };
    });
  };

  const handleToggleSave = (vidId) => {
    setSavedReels((prev) => {
      const next = !prev[vidId];
      if (next) showReelToast('Saved to Your Collection ✨');
      else showReelToast('Removed from Collection');
      return { ...prev, [vidId]: next };
    });
  };

  const handleShareReelItem = async (vid) => {
    const shareUrl = `${window.location.origin}${vid.link || '/customer/product/prod-4'}`;
    const shareData = {
      title: vid.title,
      text: `Watch ${vid.creator}'s luxury spotlight for ${vid.title} on Everkart!`,
      url: shareUrl,
    };
    if (navigator.share && typeof navigator.canShare === 'function' && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showReelToast('Reel link copied to clipboard! 📋');
    } catch {
      showReelToast('Link ready to share!');
    }
  };

  const handleOpenComments = (vid) => {
    setCommentModalVideo(vid);
    setCommentInput('');
  };

  const handleAddComment = () => {
    if (!commentInput.trim() || !commentModalVideo) return;
    const vidId = commentModalVideo.id;
    const newComment = {
      id: 'c_' + Date.now(),
      user: 'You',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
      text: commentInput.trim(),
      time: 'Just now',
    };
    setCommentsMap((prev) => ({
      ...prev,
      [vidId]: [newComment, ...(prev[vidId] || prev['default'] || [])],
    }));
    setCommentInput('');
  };


  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${activeVideo.link || '/customer/product/prod-4'}`;
    const shareData = {
      title: activeVideo.title,
      text: `Check out ${activeVideo.title} by ${activeVideo.brand} on Everkart!`,
      url: shareUrl,
    };

    if (navigator.share && typeof navigator.canShare === 'function' && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2800);
    } catch {
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2800);
    }
  };

  // Mobile reel tracking
  const [mobileReelIndex, setMobileReelIndex] = useState(0);
  const [mobilePaused, setMobilePaused] = useState(false);
  const [isMobileStageVisible, setIsMobileStageVisible] = useState(true);
  const mobileContainerRef = useRef(null);
  const mobileHorizontalScrollRef = useRef(null);
  const mobileVideoRefs = useRef({});

  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const carouselRef = useRef(null);
  const controlsTimeoutRef = useRef(null);

  const filteredVideos = activeCategory === 'ALL REELS'
    ? INFLUENCER_VIDEOS
    : INFLUENCER_VIDEOS.filter((v) => v.category.toUpperCase() === activeCategory);

  const activeVideo = INFLUENCER_VIDEOS[activeIndex] || INFLUENCER_VIDEOS[0];

  const getFallbackVideoUrl = (category) => {
    const cat = String(category || '').toLowerCase();
    if (cat === 'bags') return '/images/luxury/bags_video.mp4';
    if (cat === 'perfumes') return '/images/luxury/fragrance_craft.mp4';
    return '/images/luxury/gift_video.mp4';
  };

  const handleVideoError = (e, category) => {
    const el = e.currentTarget;
    if (el.dataset.fallbackApplied) return;
    el.dataset.fallbackApplied = 'true';
    el.src = getFallbackVideoUrl(category);
    el.load();
    el.play().catch(() => { });
  };

  // Observe whether the mobile reel viewport is visible so active reel autoplays reliably
  useEffect(() => {
    const container = mobileContainerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsMobileStageVisible(entry.isIntersecting);
      },
      { threshold: 0.25 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Imperatively play the active mobile reel and pause all others whenever index/category/visibility changes
  useEffect(() => {
    const activeVid = filteredVideos[mobileReelIndex];
    if (!activeVid) return;

    Object.entries(mobileVideoRefs.current).forEach(([vidId, el]) => {
      if (!el) return;
      el.muted = isMuted;
      if (vidId === activeVid.id && isMobileStageVisible && !mobilePaused) {
        if (el.readyState === 0) {
          el.load();
        }
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Browser autoplay policy blocks unmuted playback; retry muted
            if (!el.muted) {
              el.muted = true;
              setIsMuted(true);
              el.play().catch(() => { });
            }
          });
        }
      } else {
        el.pause();
      }
    });
  }, [mobileReelIndex, filteredVideos, isMobileStageVisible, mobilePaused, isMuted]);

  // Reset paused state when switching reels
  useEffect(() => {
    setMobilePaused(false);
  }, [mobileReelIndex, activeCategory]);

  // Auto-play when video selection changes (desktop)
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.load();
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [activeIndex]);

  const toggleMobilePlay = (vidId) => {
    const el = mobileVideoRefs.current[vidId];
    if (!el) return;
    if (el.paused) {
      el.muted = isMuted;
      el.play().catch(() => {
        el.muted = true;
        setIsMuted(true);
        el.play().catch(() => { });
      });
      setMobilePaused(false);
    } else {
      el.pause();
      setMobilePaused(true);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration || 0);
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
    Object.values(mobileVideoRefs.current).forEach((el) => {
      if (el) el.muted = nextMuted;
    });
    setIsMuted(nextMuted);
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    if (videoRef.current && duration > 0) {
      videoRef.current.currentTime = pos * duration;
      setCurrentTime(pos * duration);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => { });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => { });
      setIsFullscreen(false);
    }
  };

  const handleMouseMove = () => {
    setControlsVisible(true);
    clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setControlsVisible(false);
    }, 2800);
  };

  const formatSeconds = (sec) => {
    if (!sec || isNaN(sec)) return '0:00';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Add to cart helper
  const handleProductAddToCart = (videoItem) => {
    const target = videoItem || activeVideo;
    handleCardCartClick({
      id: target.id,
      productId: target.id,
      name: target.title,
      price: target.price,
      image: target.poster,
      brand: target.brand,
    });
  };

  // Mobile snap reel scroll detection
  const handleMobileScroll = (e) => {
    const container = e.target;
    const itemHeight = container.clientHeight;
    if (itemHeight > 0) {
      const newIndex = Math.round(container.scrollTop / itemHeight);
      if (newIndex >= 0 && newIndex < filteredVideos.length && newIndex !== mobileReelIndex) {
        setMobileReelIndex(newIndex);
        // Sync bottom horizontal strip scroll position
        if (mobileHorizontalScrollRef.current) {
          const cardWidth = 145;
          mobileHorizontalScrollRef.current.scrollTo({
            left: newIndex * cardWidth - 40,
            behavior: 'smooth',
          });
        }
      }
    }
  };

  // Mobile scroll to reel index
  const scrollToMobileReel = (index) => {
    if (mobileContainerRef.current) {
      const itemHeight = mobileContainerRef.current.clientHeight;
      mobileContainerRef.current.scrollTo({
        top: index * itemHeight,
        behavior: 'smooth',
      });
      setMobileReelIndex(index);
    }
  };

  const scrollCarousel = (direction) => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: direction * 280,
        behavior: 'smooth',
      });
    }
  };

  const isAdded = isProductInCart(activeVideo.id);

  return (
    <section className="w-full max-w-7xl mx-auto px-2.5 sm:px-4 lg:px-6 py-6">
      {/* ================= Header ================= */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div className="space-y-1 text-left flex-shrink-0">
          <h2 className="font-sans text-2xl sm:text-3xl font-semibold text-gray-950 tracking-tight whitespace-nowrap">
            Shop from Reels
          </h2>
        </div>

        {/* Category Pills Filter */}
        <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-full border border-stone-200/80 overflow-x-auto no-scrollbar max-w-full">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                setMobileReelIndex(0);
                setMobilePaused(false);
                if (mobileContainerRef.current) {
                  mobileContainerRef.current.scrollTop = 0;
                }
                const nextList = cat === 'ALL REELS'
                  ? INFLUENCER_VIDEOS
                  : INFLUENCER_VIDEOS.filter((v) => v.category.toUpperCase() === cat);
                if (nextList.length > 0) {
                  const firstIdx = INFLUENCER_VIDEOS.findIndex((v) => v.id === nextList[0].id);
                  if (firstIdx !== -1) setActiveIndex(firstIdx);
                }
              }}
              className={`px-3 sm:px-3.5 py-1 rounded-full text-xs font-mono font-bold tracking-wider transition-all whitespace-nowrap cursor-pointer ${activeCategory === cat
                ? 'bg-black text-white shadow-xs'
                : 'text-stone-600 hover:text-black'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE REEL SCROLL INTERFACE (Instagram/TikTok Snap Vertical Feed)        */}
      {/* ========================================================================= */}
      <div className="block lg:hidden w-full max-w-[390px] mx-auto space-y-4">
        {/* Creator Story Bubbles Bar (Tap to jump to Reel) */}
        <div className="flex items-center gap-3 overflow-x-auto py-1.5 px-1 no-scrollbar">
          {filteredVideos.map((vid, idx) => {
            const isSelected = mobileReelIndex === idx;
            return (
              <button
                key={vid.id}
                type="button"
                onClick={() => scrollToMobileReel(idx)}
                className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
              >
                <div
                  className={`w-14 h-14 rounded-full p-[2px] transition-transform active:scale-95 ${isSelected
                    ? 'bg-gradient-to-tr from-[#D4AF37] via-[#8A6A2B] to-[#2A160E] shadow-sm scale-105'
                    : 'bg-stone-200 hover:bg-stone-300'
                    }`}
                >
                  <img
                    src={vid.poster}
                    alt={vid.creatorName}
                    className="w-full h-full rounded-full object-cover border-2 border-white"
                  />
                </div>
                <span
                  className={`text-[10px] font-mono tracking-tight truncate max-w-[58px] ${isSelected ? 'font-bold text-[#2A160E]' : 'text-stone-500'
                    }`}
                >
                  {vid.creator.replace('@', '')}
                </span>
              </button>
            );
          })}
        </div>

        {/* 9:16 Vertical Snap Reel Container */}
        <div className="relative w-full aspect-[9/16] max-h-[640px] rounded-3xl overflow-hidden bg-black shadow-[0_20px_50px_rgba(0,0,0,0.35)] border border-stone-800">
          {/* Scrollable Snap Reel Track */}
          <div
            ref={mobileContainerRef}
            onScroll={handleMobileScroll}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar relative"
            style={{ scrollSnapType: 'y mandatory', WebkitOverflowScrolling: 'touch' }}
          >
            {filteredVideos.map((vid, idx) => {
              const isCurrent = mobileReelIndex === idx;
              const isCurrentAdded = isProductInCart(vid.id);
              const isLiked = !!likedReels[vid.id];
              const isSaved = !!savedReels[vid.id];
              const metrics = REEL_METRICS[vid.id] || { likes: '14.2k', comments: 128 };
              const likesCount = isLiked ? (parseFloat(metrics.likes) + 0.1).toFixed(1) + 'k' : metrics.likes;
              const currentComments = commentsMap[vid.id] || commentsMap['default'] || [];

              return (
                <div
                  key={vid.id}
                  className="w-full h-full snap-start shrink-0 relative flex items-center justify-center bg-black overflow-hidden"
                >
                  {/* Vertical Video Element */}
                  <video
                    ref={(el) => {
                      if (el) mobileVideoRefs.current[vid.id] = el;
                      else delete mobileVideoRefs.current[vid.id];
                    }}
                    src={vid.videoUrl}
                    poster={vid.poster}
                    autoPlay={isCurrent}
                    preload={isCurrent ? 'auto' : 'metadata'}
                    loop
                    muted
                    playsInline
                    onClick={() => toggleMobilePlay(vid.id)}
                    onError={(e) => handleVideoError(e, vid.category)}
                    className="w-full h-full object-cover cursor-pointer"
                  />

                  {/* Subtle Center Play Button when Paused */}
                  {isCurrent && mobilePaused && (
                    <button
                      type="button"
                      onClick={() => toggleMobilePlay(vid.id)}
                      className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/45 backdrop-blur-md border border-white/40 flex items-center justify-center text-white z-20 shadow-xl cursor-pointer active:scale-90 transition-transform"
                      aria-label="Play reel"
                    >
                      <Play className="w-6 h-6 fill-current ml-0.5" />
                    </button>
                  )}

                  {/* Top Subtle Gradient */}
                  <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/20 to-transparent pointer-events-none z-10" />

                  {/* Top Bar: Back Button, Creator Info & Sound Control */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between gap-2 pointer-events-auto">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      {/* Chotu sa Back Button - 1 Tap to Landing Page */}
                      <button
                        type="button"
                        onClick={handleBackToLanding}
                        aria-label="Back to landing page"
                        className="min-w-[44px] min-h-[44px] rounded-full bg-black/75 backdrop-blur-md border border-white/30 text-white flex items-center justify-center hover:bg-black active:scale-90 transition-all cursor-pointer shadow-lg shrink-0"
                        title="Back to Landing Page"
                      >
                        <ChevronLeft className="w-4 h-4 text-white" />
                      </button>

                      {/* Creator Pill */}
                      <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/20 text-white shadow-sm min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                        <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-wider text-[#D4AF37] uppercase truncate max-w-[95px] sm:max-w-none">
                          {vid.creator}
                        </span>
                        <BadgeCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span className="text-white/40 hidden xs:inline">|</span>
                        <span className="text-[10px] font-mono uppercase text-white/90 shrink-0 hidden xs:inline">
                          {vid.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-1 rounded-full bg-black/50 backdrop-blur-md text-[10px] font-mono text-white/80 border border-white/10">
                        {idx + 1}/{filteredVideos.length}
                      </span>
                      <button
                        type="button"
                        onClick={toggleMute}
                        className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-white flex items-center justify-center hover:bg-black transition-colors cursor-pointer"
                        title={isMuted ? 'Unmute' : 'Mute'}
                      >
                        {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" />}
                      </button>
                    </div>
                  </div>

                  {/* Right-Side Instagram Reel Action Buttons: Like, Comment, Share, Save */}
                  <div className="absolute right-2.5 sm:right-3.5 bottom-[96px] z-30 flex flex-col items-center gap-1.5 pointer-events-auto">
                    {/* 1. LIKE BUTTON */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleLike(vid.id);
                      }}
                      className="group flex flex-col items-center gap-0.5 active:scale-90 transition-transform cursor-pointer"
                      title={isLiked ? 'Unlike' : 'Like'}
                    >
                      <div
                        className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center shadow-md transition-all ${isLiked
                          ? 'bg-rose-500/25 border-rose-400/80 shadow-rose-500/20'
                          : 'bg-black/45 border-white/20 group-hover:bg-black/60'
                          }`}
                      >
                        <Heart
                          className={`w-4 h-4 transition-transform duration-200 ${isLiked ? 'fill-rose-500 text-rose-500 scale-110' : 'text-white'
                            }`}
                        />
                      </div>
                      <span className="text-[9px] font-mono font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                        {likesCount}
                      </span>
                    </button>

                    {/* 2. COMMENT BUTTON */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenComments(vid);
                      }}
                      className="group flex flex-col items-center gap-0.5 active:scale-90 transition-transform cursor-pointer"
                      title="View Comments"
                    >
                      <div className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-md group-hover:bg-black/60 transition-all text-white">
                        <MessageCircle className="w-4 h-4 text-white" />
                      </div>
                      <span className="text-[9px] font-mono font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                        {currentComments.length > 0 ? currentComments.length : metrics.comments}
                      </span>
                    </button>

                    {/* 3. SHARE BUTTON */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShareReelItem(vid);
                      }}
                      className="group flex flex-col items-center gap-0.5 active:scale-90 transition-transform cursor-pointer"
                      title="Share Reel"
                    >
                      <div className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-md group-hover:bg-black/60 transition-all text-white">
                        <Send className="w-3.5 h-3.5 text-white -rotate-12 translate-x-[-1px] translate-y-[-1px]" />
                      </div>
                      <span className="text-[9px] font-mono font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                        Share
                      </span>
                    </button>

                    {/* 4. SAVE BUTTON */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSave(vid.id);
                      }}
                      className="group flex flex-col items-center gap-0.5 active:scale-90 transition-transform cursor-pointer"
                      title={isSaved ? 'Remove from Saved' : 'Save Reel'}
                    >
                      <div
                        className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center shadow-md transition-all ${isSaved
                          ? 'bg-amber-400/25 border-amber-300/80 shadow-amber-400/20'
                          : 'bg-black/45 border-white/20 group-hover:bg-black/60'
                          }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 transition-transform duration-200 ${isSaved ? 'fill-[#D4AF37] text-[#D4AF37] scale-110' : 'text-white'
                            }`}
                        />
                      </div>
                      <span className="text-[9px] font-mono font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                        Save
                      </span>
                    </button>
                  </div>

                  {/* Bottom Frosted Glass Product Card (Clean 2-line layout) */}
                  <div className="absolute bottom-3 left-3 right-3 z-20 p-2 sm:p-2.5 rounded-2xl bg-black/55 backdrop-blur-[18px] border border-white/25 shadow-2xl text-white pointer-events-auto">
                    <div className="flex items-center gap-2.5">
                      {/* Product Thumbnail */}
                      <Link to={vid.link} className="relative w-10 h-11 sm:w-11 sm:h-12 rounded-xl overflow-hidden bg-stone-900/60 shrink-0 border border-white/20 shadow-xs">
                        <img
                          src={vid.poster}
                          alt={vid.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <Play className="w-3 h-3 fill-white text-white opacity-90" />
                        </div>
                      </Link>

                      {/* Product Info (Clean 2 lines: Title + Price) */}
                      <div className="flex-1 min-w-0">
                        <Link to={vid.link}>
                          <h4 className="text-[11.5px] sm:text-xs font-semibold text-white truncate hover:underline leading-snug">
                            {vid.title}
                          </h4>
                        </Link>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-nowrap">
                          <span className="font-sans text-xs font-bold text-white whitespace-nowrap">
                            {formatCurrency(vid.price)}
                          </span>
                          {vid.discountPercent && (
                            <span className="text-[9px] font-mono font-bold text-emerald-300 bg-emerald-950/75 border border-emerald-500/30 px-1.5 py-0.5 rounded whitespace-nowrap shrink-0">
                              {vid.discountPercent}% OFF
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 1-Tap Add to Cart / Sign In Button */}
                      {!isAuthenticated ? (
                        <button
                          type="button"
                          onClick={() => {
                            openLoginModal?.({ type: 'ADD_TO_CART', payload: vid });
                          }}
                          className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer shrink-0 shadow-sm bg-white hover:bg-stone-100 text-[#2A160E] whitespace-nowrap"
                          title="Sign In to purchase"
                        >
                          <LogIn className="w-3.5 h-3.5 text-[#8C6226]" />
                          <span>Sign In</span>
                        </button>
                      ) : (
                        <SquashButton
                          onClick={() => handleProductAddToCart(vid)}
                          className="rounded-xl shrink-0"
                          surfaceClassName={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors shrink-0 shadow-sm whitespace-nowrap cursor-pointer ${isCurrentAdded
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white hover:bg-stone-100 text-[#2A160E]'
                            }`}
                        >
                          {isCurrentAdded ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Go to Cart</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-[#2A160E]" />
                              <span>Add</span>
                            </>
                          )}
                        </SquashButton>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {/* Floating Action Feedback Toast */}
            {reelToast && (
              <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-black/85 backdrop-blur-md text-white text-xs font-medium border border-white/20 shadow-2xl flex items-center gap-1.5 animate-in fade-in duration-200 pointer-events-none">
                <span>{reelToast}</span>
              </div>
            )}

            {/* Instagram-Style Comments Bottom Sheet */}
            {commentModalVideo && (
              <div
                className="absolute inset-0 z-40 bg-black/60 backdrop-blur-xs flex flex-col justify-end animate-in fade-in duration-200"
                onClick={() => setCommentModalVideo(null)}
              >
                <div
                  className="bg-[#18181B] text-white rounded-t-3xl border-t border-white/15 max-h-[75%] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-300"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                    <div className="w-8" />
                    <div className="text-center">
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#D4AF37]">
                        Comments ({(commentsMap[commentModalVideo.id] || commentsMap['default'] || []).length})
                      </span>
                      <p className="text-[10px] text-white/50 truncate max-w-[200px]">
                        {commentModalVideo.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCommentModalVideo(null)}
                      aria-label="Close comments"
                      className="min-w-[44px] min-h-[44px] rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Comments List */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3.5 no-scrollbar max-h-[260px]">
                    {(commentsMap[commentModalVideo.id] || commentsMap['default'] || []).map((c) => (
                      <div key={c.id} className="flex items-start gap-2.5 text-xs">
                        <img
                          src={c.avatar}
                          alt={c.user}
                          className="w-7 h-7 rounded-full object-cover shrink-0 border border-white/20"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="font-bold text-white text-[11px] truncate">@{c.user}</span>
                            <span className="text-[10px] text-white/40">{c.time}</span>
                          </div>
                          <p className="text-white/85 text-[11px] mt-0.5 leading-relaxed">{c.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Comment Input */}
                  <div className="p-3 border-t border-white/10 bg-black/40 flex items-center gap-2">
                    <input
                      type="text"
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder={`Add a comment for ${commentModalVideo.creator}...`}
                      className="flex-1 bg-white/10 border border-white/15 rounded-full px-3.5 py-2 text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#D4AF37]"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddComment();
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddComment}
                      className="px-3.5 py-2 rounded-full bg-[#D4AF37] text-black font-bold text-xs hover:bg-[#E5C158] transition-colors cursor-pointer"
                    >
                      Post
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Horizontal Reel Selector Strip */}
        <div className="pt-1">
          <div className="flex items-center justify-between mb-2 px-1 gap-2">
            <span className="text-xs font-bold tracking-tight text-stone-900 whitespace-nowrap">
              More Reels
            </span>
            <span className="text-[10.5px] font-mono font-semibold text-stone-600 bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
              {filteredVideos.length} reels
            </span>
          </div>

          {/* Horizontal scroll cards */}
          <div
            ref={mobileHorizontalScrollRef}
            className="flex gap-2.5 overflow-x-auto pb-2 pt-1 px-1 no-scrollbar scroll-smooth snap-x snap-mandatory"
          >
            {filteredVideos.map((vid, idx) => {
              const isSelected = mobileReelIndex === idx;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => scrollToMobileReel(idx)}
                  className={`shrink-0 w-[132px] rounded-2xl bg-white p-1.5 text-left transition-all duration-300 cursor-pointer overflow-hidden snap-start border group shadow-2xs ${isSelected
                    ? 'border-[#2A160E] ring-2 ring-[#2A160E]/20 shadow-md scale-[1.02]'
                    : 'border-stone-200/90 hover:border-stone-400'
                    }`}
                >
                  {/* Live Looping Video Preview Card */}
                  <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-stone-100">
                    <video
                      src={vid.videoUrl}
                      poster={vid.poster}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />

                    {/* Play Badge */}
                    <div
                      className={`absolute inset-0 m-auto w-7 h-7 rounded-full backdrop-blur-xs flex items-center justify-center shadow-sm transition-transform pointer-events-none ${isSelected
                        ? 'bg-[#D4AF37] text-stone-950 shadow-md scale-110'
                        : 'bg-white/90 text-stone-900'
                        }`}
                    >
                      <Play className="w-3 h-3 fill-current ml-0.5" />
                    </div>

                    {/* Creator tag */}
                    <span className="absolute bottom-1.5 right-1.5 text-[9px] font-mono font-semibold bg-white/90 backdrop-blur-xs text-stone-900 px-1.5 py-0.5 rounded-full border border-stone-200/80 shadow-xs truncate max-w-[92px] pointer-events-none">
                      {vid.creator}
                    </span>
                  </div>

                  {/* Card Content Details (Clean 2 lines) */}
                  <div className="mt-1.5 px-0.5 space-y-0.5">
                    <h4 className="text-[11.5px] font-semibold text-stone-950 truncate">
                      {vid.title}
                    </h4>
                    <p className="text-xs font-bold text-stone-900 font-sans">
                      {formatCurrency(vid.price)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP 2-COLUMN STUDIO PLAYER (lg+)                                      */}
      {/* ========================================================================= */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Vertical 9:16 Video Player */}
        <div className="lg:col-span-5 flex flex-col items-start w-full space-y-3">
          <div
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => isPlaying && setControlsVisible(false)}
            className="relative w-full max-w-[370px] xl:max-w-[390px] aspect-[9/16] rounded-[32px] overflow-hidden bg-stone-900 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.25)] border-[3px] border-stone-200 ring-1 ring-black/10 group transition-all duration-300"
          >
            {/* HTML5 Vertical Video Element */}
            <video
              ref={videoRef}
              src={activeVideo.videoUrl}
              poster={activeVideo.poster}
              preload="auto"
              playsInline
              loop
              muted={isMuted}
              autoPlay
              onTimeUpdate={handleTimeUpdate}
              onError={(e) => handleVideoError(e, activeVideo.category)}
              className="w-full h-full object-cover"
            />

            {/* Top Minimal Brand & Creator Pill */}
            <div
              className={`absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between gap-2 pointer-events-none transition-opacity duration-300 ${controlsVisible || !isPlaying ? 'opacity-100' : 'opacity-0'
                }`}
            >
              <div className="flex items-center gap-2 bg-black/65 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20 text-white pointer-events-auto shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-mono font-bold tracking-wider text-prime-gold uppercase">
                  {activeVideo.creator}
                </span>
                <span className="text-white/40">|</span>
                <span className="text-[10.5px] font-mono font-semibold text-white/95">
                  {activeVideo.brand}
                </span>
              </div>

              <div className="flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  onClick={handleShare}
                  className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-white flex items-center justify-center hover:bg-black hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-sm"
                  title="Share Reel"
                >
                  <CurvedShareIcon className="w-3.5 h-3.5 text-white" />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-white flex items-center justify-center hover:bg-black transition-colors cursor-pointer shadow-sm"
                  title={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-prime-gold" />}
                </button>
              </div>
            </div>

            {/* Center Play/Pause Ambient Button */}
            {(!isPlaying || controlsVisible) && (
              <button
                type="button"
                onClick={togglePlay}
                className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md border border-white/40 flex items-center justify-center text-white transition-all duration-200 active:scale-90 z-20 cursor-pointer shadow-xl"
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                )}
              </button>
            )}

            {/* Bottom Scrubber & Time Bar */}
            <div
              className={`absolute bottom-0 inset-x-0 z-20 px-3.5 pb-3.5 pt-8 bg-gradient-to-t from-black/75 via-transparent to-transparent transition-opacity duration-300 ${controlsVisible || !isPlaying ? 'opacity-100' : 'opacity-0'
                }`}
            >
              <div
                onClick={handleSeek}
                className="w-full h-1 bg-white/30 hover:bg-white/50 rounded-full mb-2 cursor-pointer relative overflow-hidden transition-all"
              >
                <div
                  className="h-full bg-prime-gold rounded-full relative transition-all"
                  style={{
                    width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-white text-[11px] font-mono">
                <span className="text-white/85">{formatSeconds(currentTime)} / {formatSeconds(duration)}</span>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="hover:text-prime-gold transition-colors cursor-pointer"
                  title="Fullscreen"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Featured Spotlight Card + Scrollable Video Reels */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6 w-full">
          {/* Active Featured Product Spotlight Card */}
          <div className="bg-gradient-to-br from-[#FAF8F5] via-white to-[#F6F3EC] rounded-3xl p-6 border border-stone-200 shadow-sm flex flex-row items-center gap-6 transition-all duration-300 hover:shadow-md">
            <div className="relative w-40 h-52 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 shadow-md shrink-0 group">
              <video
                src={activeVideo.videoUrl}
                poster={activeVideo.poster}
                preload="metadata"
                muted
                playsInline
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 m-auto w-9 h-9 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white pointer-events-none group-hover:scale-110 transition-transform shadow-md">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </div>
              <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 bg-white/90 backdrop-blur-xs text-stone-900 text-[9px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-stone-200 shadow-xs">
                <Sparkles className="w-3 h-3 text-prime-gold" />
                <span>PRODUCT REEL</span>
              </div>
              <span className="absolute bottom-2 left-2 right-2 text-center text-[9px] font-mono font-bold bg-white/90 backdrop-blur-xs text-stone-900 py-0.5 px-1.5 rounded-md border border-stone-200 shadow-xs truncate">
                {activeVideo.category}
              </span>
            </div>

            <div className="flex-1 min-w-0 text-left space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider text-[#8C6226] bg-[#FAF2E4] border border-[#E8D4B0]">
                <Sparkles className="w-3 h-3 text-[#8C6226]" />
                <span>FEATURED IN REEL</span>
              </div>

              <h3 className="font-sans text-lg font-semibold text-stone-950 line-clamp-1 tracking-tight">
                {activeVideo.title}
              </h3>
              <p className="text-sm font-normal text-stone-500 font-sans line-clamp-2 leading-relaxed">
                {activeVideo.highlight}
              </p>

              <div className="flex items-center gap-2.5 pt-1">
                <span className="font-sans text-xl font-bold text-stone-950">
                  {formatCurrency(activeVideo.price)}
                </span>
                {activeVideo.originalPrice && (
                  <span className="text-xs text-stone-400 line-through">
                    {formatCurrency(activeVideo.originalPrice)}
                  </span>
                )}
                <span className="text-[10.5px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded">
                  {activeVideo.discountPercent}% OFF
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2 flex-wrap">
                <SquashButton
                  onClick={() => handleProductAddToCart(activeVideo)}
                  className="rounded-full"
                  surfaceClassName={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm ${isAdded
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#FF5A00] hover:bg-[#E04F00] text-white'
                    }`}
                >
                  {isAdded ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Go to Cart</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </SquashButton>

                <button
                  type="button"
                  onClick={() => handleToggleSave(activeVideo.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 ${savedReels[activeVideo.id]
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-stone-300 hover:border-stone-500 text-stone-900 hover:bg-stone-50'
                    }`}
                  title={savedReels[activeVideo.id] ? 'Saved in Collection' : 'Save to Collection'}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 transition-colors ${savedReels[activeVideo.id] ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-stone-700'
                      }`}
                  />
                  <span>{savedReels[activeVideo.id] ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="px-3 py-2 rounded-full text-xs font-semibold bg-white border border-stone-300 hover:border-stone-500 text-stone-900 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 group hover:bg-stone-50"
                  title="Share product"
                >
                  <CurvedShareIcon className="w-3.5 h-3.5 text-stone-700 group-hover:text-black transition-colors" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>

          {/* Horizontally Scrollable Live Video Reels */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-stone-900">
                  MORE INFLUENCER STORIES
                </span>
                <span className="text-[10px] font-mono font-bold text-stone-600 bg-stone-100 border border-stone-200 px-2.5 py-0.5 rounded-full">
                  {filteredVideos.length} Videos
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCarousel(-1)}
                  className="min-w-[44px] min-h-[44px] rounded-full border border-stone-200 bg-white hover:bg-stone-950 hover:text-white flex items-center justify-center text-stone-700 transition-colors shadow-xs cursor-pointer active:scale-95"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel(1)}
                  className="min-w-[44px] min-h-[44px] rounded-full border border-stone-200 bg-white hover:bg-stone-950 hover:text-white flex items-center justify-center text-stone-700 transition-colors shadow-xs cursor-pointer active:scale-95"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={carouselRef}
              className="flex gap-3.5 overflow-x-auto pb-3 pt-1 px-1 no-scrollbar scroll-smooth snap-x snap-mandatory"
            >
              {filteredVideos.map((vid) => {
                const globalIdx = INFLUENCER_VIDEOS.findIndex((v) => v.id === vid.id);
                const isActive = activeIndex === globalIdx;
                return (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => setActiveIndex(globalIdx)}
                    className={`shrink-0 w-[165px] rounded-2xl bg-white p-2.5 text-left transition-all duration-300 cursor-pointer overflow-hidden snap-start group relative border ${isActive
                      ? 'border-stone-950 ring-2 ring-stone-950/10 shadow-lg scale-[1.02]'
                      : 'border-stone-200/80 hover:border-stone-400 hover:shadow-md'
                      }`}
                  >
                    <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-stone-100">
                      <video
                        src={vid.videoUrl}
                        poster={vid.poster}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                      <div
                        className={`absolute inset-0 m-auto w-7 h-7 rounded-full backdrop-blur-xs flex items-center justify-center shadow-sm transition-transform group-hover:scale-110 pointer-events-none ${isActive
                          ? 'bg-prime-gold text-black shadow-md'
                          : 'bg-white/90 text-stone-900'
                          }`}
                      >
                        <Play className="w-3 h-3 fill-current ml-0.5" />
                      </div>
                      <span className="absolute bottom-2 right-2 text-[9px] font-mono font-semibold bg-white/90 backdrop-blur-xs text-stone-900 px-2 py-0.5 rounded-full border border-stone-200/80 shadow-xs truncate max-w-[100px] pointer-events-none">
                        {vid.creator}
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-0.5">
                      <p className="text-[11px] font-mono font-semibold text-stone-500 uppercase tracking-wider truncate">
                        {vid.brand}
                      </p>
                      <h4 className="text-xs font-semibold text-stone-950 truncate">
                        {vid.title}
                      </h4>
                      <p className="text-xs font-bold text-stone-900 font-sans pt-0.5">
                        {formatCurrency(vid.price)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {/* Share Toast Feedback */}
      {shareToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#FF5A00] text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 border border-[#C5A25D]/40 animate-fade-in text-xs font-sans font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Product link copied to clipboard!</span>
        </div>
      )}
    </section>
  );
};

export default VideoPromotion;
