import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';

const DEFAULT_IMAGES = [
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1509941943102-10c232535736?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
];

export const ImageAutoSlider = ({ images = DEFAULT_IMAGES, className = '' }) => {
  const sourceImages = Array.isArray(images) && images.length > 0 ? images : DEFAULT_IMAGES;
  const duplicatedImages = [...sourceImages, ...sourceImages];

  return (
    <>
      <style>{`
        @keyframes everkart-scroll-right {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }

        .everkart-infinite-scroll {
          animation: everkart-scroll-right 24s linear infinite;
        }

        .everkart-infinite-scroll:hover {
          animation-play-state: paused;
        }

        .everkart-scroll-container {
          mask: linear-gradient(
            90deg,
            transparent 0%,
            black 8%,
            black 92%,
            transparent 100%
          );
          -webkit-mask: linear-gradient(
            90deg,
            transparent 0%,
            black 8%,
            black 92%,
            transparent 100%
          );
        }

        .everkart-image-item {
          transition: transform 0.3s ease, filter 0.3s ease;
        }

        .everkart-image-item:hover {
          transform: scale(1.04);
          filter: brightness(1.06);
        }
      `}</style>

      <section className={`w-full bg-[#131A2E] relative overflow-hidden py-6 sm:py-8 ${className}`}>
        {/* Subtle brand radial glow */}
        <div className="pointer-events-none absolute -top-24 left-1/4 w-80 h-80 rounded-full bg-[#1F5FD6]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 w-80 h-80 rounded-full bg-[#22B8E6]/10 blur-3xl" />

        {/* Hero Header & Left-aligned CTA under subtitle */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 sm:mb-6">
          <div className="flex flex-col items-start space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#22B8E6]/30 text-[#22B8E6] text-[11px] font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Everkart Curated Drops
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Discover Everyday Essentials &amp; Luxury Finds
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Shop verified multi-vendor collections with secure payments and express delivery.
            </p>
            <div className="pt-1">
              <Link
                to="/customer/categories"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-95"
              >
                <span>Shop Collections</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Infinite Auto-Scrolling Image Strip */}
        <div className="relative z-10 w-full flex items-center justify-center">
          <div className="everkart-scroll-container w-full max-w-7xl mx-auto px-4">
            <div className="everkart-infinite-scroll flex gap-3 sm:gap-5 w-max">
              {duplicatedImages.map((image, index) => (
                <Link
                  key={index}
                  to="/customer/categories"
                  className="everkart-image-item flex-shrink-0 w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-2xl overflow-hidden shadow-xl border border-white/15 block"
                >
                  <img
                    src={image}
                    alt={`Everkart collection ${(index % sourceImages.length) + 1}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export const Component = ImageAutoSlider;
export default ImageAutoSlider;
