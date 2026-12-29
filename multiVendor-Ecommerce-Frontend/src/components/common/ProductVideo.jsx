// src/components/common/ProductVideo.jsx
import React, { useState, useEffect, useRef } from 'react';

/**
 * Extracts a playable video URL from string, object, or nested product/variant structures.
 */
export const extractProductVideoUrl = (item) => {
  if (!item) return '';
  if (typeof item === 'string') {
    const trimmed = item.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:') || trimmed.startsWith('/')) {
      return trimmed;
    }
    return '';
  }
  if (typeof item === 'object') {
    if (typeof item.url === 'string') return item.url;
    if (typeof item.secure_url === 'string') return item.secure_url;
    if (typeof item.path === 'string') return item.path;
    if (typeof item.video === 'string') return item.video;
    if (typeof item.videoUrl === 'string') return item.videoUrl;
    if (item.video && typeof item.video === 'object') {
      return extractProductVideoUrl(item.video);
    }
  }
  return '';
};

/**
 * Resolves the video URL from any product representation
 */
export const getProductVideo = (product) => {
  if (!product || typeof product !== 'object') return '';
  const direct =
    extractProductVideoUrl(product.video) ||
    extractProductVideoUrl(product.videoUrl) ||
    extractProductVideoUrl(product.productVideo) ||
    extractProductVideoUrl(product.media?.video);

  if (direct) return direct;

  // Check variants if product-level video is absent
  if (Array.isArray(product.variants)) {
    for (const v of product.variants) {
      if (v && typeof v === 'object') {
        const vVid = extractProductVideoUrl(v.video) || extractProductVideoUrl(v.videoUrl);
        if (vVid) return vVid;
      }
    }
  }

  return '';
};

/**
 * Reusable ProductVideo component
 * Props:
 *  - src: string or object (video source URL)
 *  - poster: string (optional fallback image poster)
 *  - className: string (CSS styling)
 *  - mode: 'card' | 'detail'
 */
export const ProductVideo = ({
  src,
  poster = '',
  className = '',
  mode = 'card',
  isHovered = false,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const videoRef = useRef(null);

  const videoUrl = typeof src === 'string' ? src : extractProductVideoUrl(src);

  // IntersectionObserver for 'card' mode: auto-play when in viewport on mobile, pause when leaving viewport
  useEffect(() => {
    if (mode !== 'card' || !videoRef.current || !videoUrl) return;

    let observer = null;
    const currentEl = videoRef.current;

    try {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          setIsInViewport(Boolean(entry?.isIntersecting));
        },
        { threshold: 0.5 }
      );
      observer.observe(currentEl);
    } catch (_) {
      // Fallback if IntersectionObserver unsupported
      setIsInViewport(true);
    }

    return () => {
      if (observer && currentEl) {
        observer.unobserve(currentEl);
        observer.disconnect();
      }
    };
  }, [mode, videoUrl]);

  // Video playback management for 'card' mode
  useEffect(() => {
    if (mode !== 'card' || !videoRef.current || hasError) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      videoRef.current.pause();
      return;
    }

    // Play if either hovered (desktop) or in viewport (mobile touch viewport)
    const shouldPlay = isHovered || isInViewport;

    if (shouldPlay) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Auto-play was prevented or interrupted, silence error safely
        });
      }
    } else {
      videoRef.current.pause();
    }
  }, [mode, isHovered, isInViewport, hasError]);

  if (!videoUrl || hasError) {
    return null;
  }

  if (mode === 'card') {
    return (
      <video
        ref={videoRef}
        src={videoUrl}
        poster={poster || undefined}
        muted
        loop
        playsInline
        preload="none"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // mode === 'detail'
  return (
    <video
      ref={videoRef}
      src={videoUrl}
      poster={poster || undefined}
      controls
      playsInline
      preload="metadata"
      onError={() => setHasError(true)}
      className={`w-full h-full object-contain ${className}`}
    />
  );
};

export default ProductVideo;

