import React from 'react';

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

export interface ImageAutoSliderProps {
  images?: string[];
  className?: string;
}

export const Component: React.FC<ImageAutoSliderProps> = ({
  images = DEFAULT_IMAGES,
  className = '',
}) => {
  const sourceImages = images.length > 0 ? images : DEFAULT_IMAGES;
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

      <div className={`w-full bg-[#131A2E] relative overflow-hidden py-8 sm:py-12 ${className}`}>
        <div className="everkart-scroll-container w-full max-w-7xl mx-auto px-4">
          <div className="everkart-infinite-scroll flex gap-4 sm:gap-6 w-max">
            {duplicatedImages.map((image, index) => (
              <div
                key={index}
                className="everkart-image-item flex-shrink-0 w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 lg:w-72 lg:h-72 rounded-2xl overflow-hidden shadow-2xl border border-white/10"
              >
                <img
                  src={image}
                  alt={`Featured collection ${(index % sourceImages.length) + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default Component;
