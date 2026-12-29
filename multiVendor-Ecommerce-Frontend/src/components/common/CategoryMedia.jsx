// src/components/common/CategoryMedia.jsx
import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { FILE_BASE_URL } from '../../utils/constants';

/**
 * Resolves raw media URL safely (supports absolute, Cloudinary, blob, data, and relative paths).
 */
export const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  const clean = trimmed.replace(/^\/+/, '');
  return `${FILE_BASE_URL}${clean}`;
};

/**
 * Extract clean string URL from primitive string, object ({url, secure_url, path}), etc.
 */
export const extractMediaUrl = (media) => {
  if (!media) return '';
  if (typeof media === 'string') return resolveMediaUrl(media);
  if (typeof media === 'object') {
    const raw = media.url || media.secure_url || media.path || media.file || '';
    return typeof raw === 'string' ? resolveMediaUrl(raw) : '';
  }
  return '';
};

/**
 * Reusable Category Media component
 * Renders video (with image poster) if provided, otherwise image, or a neutral fallback placeholder.
 */
export const CategoryMedia = ({ image, video, alt = 'Category Media', className = '', mediaClassName = '' }) => {
  const [videoError, setVideoError] = useState(false);
  const [imgError, setImgError] = useState(false);

  const cleanVideo = extractMediaUrl(video);
  const cleanImage = extractMediaUrl(image);

  // If video is provided and hasn't failed to load
  if (cleanVideo && !videoError) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-stone-100 ${className}`}>
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={cleanImage || undefined}
          onError={() => setVideoError(true)}
          className={`w-full h-full object-cover object-center ${mediaClassName}`}
        >
          <source src={cleanVideo} />
        </video>
      </div>
    );
  }

  // If image is provided and hasn't failed to load
  if (cleanImage && !imgError) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-stone-100 ${className}`}>
        <img
          src={cleanImage}
          alt={typeof alt === 'string' ? alt : 'Category'}
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover object-center ${mediaClassName}`}
          loading="lazy"
        />
      </div>
    );
  }

  // Neutral solid placeholder
  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-stone-100 via-stone-200 to-stone-100 text-stone-400 select-none ${className}`}
    >
      <Layers className="w-5 h-5 stroke-1 opacity-50" />
      <span className="text-[9.5px] font-semibold tracking-wider uppercase mt-1 opacity-50 font-sans">
        No Media
      </span>
    </div>
  );
};

export default CategoryMedia;

