// src/components/global/GlobalLoader.jsx
import React from 'react';
import { LoaderGooeyBlobs } from '../ui/loaders-gooey-blobs';
import { cn } from '@/lib/utils';

/**
 * Universal Global Loader Component
 * Can be used as a Fullscreen Loader, Page Loader, or Inline Loader
 */
export const GlobalLoader = ({
  fullScreen = false,
  text = 'Loading...',
  color = '#5B4FF5',
  size = 18,
  className = '',
}) => {
  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm transition-all duration-300">
        <LoaderGooeyBlobs size={size} color={color} />
        {text && (
          <p className="mt-4 text-xs font-bold text-slate-700 tracking-wider font-sans uppercase animate-pulse">
            {text}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center py-10 px-4 min-h-[180px] w-full", className)}>
      <LoaderGooeyBlobs size={size} color={color} />
      {text && (
        <p className="mt-3 text-xs font-semibold text-slate-500 font-sans tracking-wide">
          {text}
        </p>
      )}
    </div>
  );
};

export { LoaderGooeyBlobs };
export default GlobalLoader;

