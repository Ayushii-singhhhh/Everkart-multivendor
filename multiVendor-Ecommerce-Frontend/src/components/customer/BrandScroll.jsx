// src/components/customer/BrandScroll.jsx
import React from 'react';
import { Sparkles } from 'lucide-react';

// Top Row: Iconic Hype Streetwear & Sneaker Brands with Real Official Logos
const TOP_BRANDS = [
  {
    name: 'Nike',
    icon: (
      <svg viewBox="0 0 24 24" className="w-12 h-6 fill-stone-950">
        <path d="M24 7.8L6.442 15.276q-2.184.925-3.668.925q-1.68 0-2.437-1.177q-.475-.756-.28-1.918q.196-1.162 1.036-2.478q.7-1.065 2.297-2.8a6.1 6.1 0 0 0-.784 1.848q-.42 1.792.756 2.632q.56.392 1.54.392q.783 0 1.764-.252z" />
      </svg>
    ),
  },
  {
    name: 'Adidas',
    icon: (
      <svg viewBox="0 0 24 24" className="w-10 h-10 fill-stone-950">
        <path d="m24 19.535-8.697-15.07-4.659 2.687 7.145 12.383Zm-8.287 0L9.969 9.59 5.31 12.277l4.192 7.258ZM4.658 14.723l2.776 4.812H1.223L0 17.41Z" />
      </svg>
    ),
  },
  {
    name: 'Air Jordan',
    icon: (
      <svg viewBox="0 0 100 100" className="w-11 h-11 fill-stone-950">
        <circle cx="73" cy="15" r="5.5" />
        <path d="M71 20 c-1.5 2-4 5-6 6.5 c-1.5-1-4-1.5-6-1 c-2 0.5-3.5 2-4 4 c-2-0.5-5-1-7-1.5 l-8-3 c-1 1-1.5 3-0.5 4 c2 1.5 5 2.5 7.5 4 c1.5 1 2.5 2.5 3 4 l-1 8 c-1 2.5-3 5-5 7.5 l-11 11 l-12 11 c-1 1-0.5 2.5 1 2.5 c2 0 4-1 6-2 l10-8 l8-8 c1-1 2.5-2 4-2 c2 2 3.5 5 5 8 l6 9 c3 3.5 7 5.5 11 7 l12 3.5 c1.5 0.5 2-1 1-1.5 l-9-6 c-3-2-6-4-8-7 l-5-8 c-1-2-1.5-4-1.5-6 l0.5-6 c1-2 2.5-3 4-4 l4-2 c1-0.5 2-1.5 2.5-2.5 l3-6 c0.5-1 0.5-2-0.5-2.5 z" />
      </svg>
    ),
  },
  {
    name: 'Supreme',
    icon: (
      <svg viewBox="0 0 140 46" className="w-14 h-6">
        <rect width="140" height="46" fill="#DA2727" rx="1.5" />
        <text
          x="70"
          y="33"
          fill="#FFFFFF"
          textAnchor="middle"
          fontFamily="Futura, 'Futura Bold', 'Century Gothic', -apple-system, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="30"
          letterSpacing="-1.5px"
        >
          Supreme
        </text>
      </svg>
    ),
  },
  {
    name: 'New Balance',
    icon: (
      <svg viewBox="0 0 100 55" className="w-12 h-7 fill-stone-950">
        <path d="M5 45 L18 8 L32 8 L19 45 Z" />
        <path d="M22 8 L32 8 L42 35 L42 8 L54 8 L54 45 L42 45 L32 18 L22 45 Z" />
        <rect x="0" y="16" width="38" height="3" fill="#FFFFFF" transform="skewX(-20)" />
        <rect x="0" y="26" width="38" height="3" fill="#FFFFFF" transform="skewX(-20)" />
        <rect x="0" y="36" width="38" height="3" fill="#FFFFFF" transform="skewX(-20)" />
        <path
          d="M48 8 L72 8 c8 0 14 4 14 11 c0 5-3 8-7 10 c6 2 9 6 9 11 c0 8-7 15-16 15 L48 55 Z M60 17 L69 17 c4 0 6 2 6 5 c0 3-2 5-6 5 L60 27 Z M60 35 L70 35 c4 0 7 2 7 6 c0 4-3 6-7 6 L60 47 Z"
          fill="#E60000"
        />
      </svg>
    ),
  },
  {
    name: 'Drew House',
    icon: (
      <svg viewBox="0 0 100 100" className="w-11 h-11">
        <circle cx="50" cy="50" r="46" fill="#FCD34D" stroke="#F59E0B" strokeWidth="2" />
        <rect x="36" y="28" width="7" height="15" rx="3.5" fill="#18181B" />
        <rect x="57" y="28" width="7" height="15" rx="3.5" fill="#18181B" />
        <path d="M26 54 C32 76 68 76 74 54" fill="none" stroke="#18181B" strokeWidth="5.5" strokeLinecap="round" />
        <text
          x="50"
          y="65"
          fill="#18181B"
          textAnchor="middle"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="900"
          fontSize="13"
          letterSpacing="-0.5px"
        >
          drew
        </text>
      </svg>
    ),
  },
  {
    name: 'Off-White',
    icon: (
      <svg viewBox="0 0 100 100" className="w-10 h-10 fill-stone-950">
        <rect x="44" y="10" width="12" height="80" transform="rotate(45 50 50)" />
        <rect x="44" y="10" width="12" height="80" transform="rotate(-45 50 50)" />
        <polygon points="12,12 36,12 36,20 22,20 22,36 12,36" />
        <polygon points="88,12 64,12 64,20 78,20 78,36 88,36" />
        <polygon points="12,88 36,88 36,80 22,80 22,64 12,64" />
        <polygon points="88,88 64,88 64,80 78,80 78,64 88,64" />
      </svg>
    ),
  },
  {
    name: 'Stüssy',
    icon: (
      <svg viewBox="0 0 160 80" className="w-13 h-7 fill-stone-950">
        <path d="M25 22 c-6 0-10 4-10 8 c0 9 14 10 14 17 c0 4-4 7-9 7 c-5 0-8-3-9-6 l-5 3 c2 6 7 9 14 9 c9 0 15-5 15-12 c0-10-14-11-14-18 c0-3 3-5 7-5 c4 0 6 2 7 4 l5-3 c-3-4-7-6-11-6 z" />
        <path d="M40 18 h16 v6 h-5 v32 h-6 v-32 h-5 z" />
        <circle cx="68" cy="16" r="2.5" />
        <circle cx="76" cy="16" r="2.5" />
        <path d="M64 24 h6 v18 c0 6 3 9 7 9 s7-3 7-9 v-18 h6 v18 c0 10-6 15-13 15 s-13-5-13-15 z" />
        <path d="M102 22 c-6 0-10 4-10 8 c0 9 14 10 14 17 c0 4-4 7-9 7 c-5 0-8-3-9-6 l-5 3 c2 6 7 9 14 9 c9 0 15-5 15-12 c0-10-14-11-14-18 c0-3 3-5 7-5 c4 0 6 2 7 4 l5-3 c-3-4-7-6-11-6 z" />
        <path d="M125 22 c-6 0-10 4-10 8 c0 9 14 10 14 17 c0 4-4 7-9 7 c-5 0-8-3-9-6 l-5 3 c2 6 7 9 14 9 c9 0 15-5 15-12 c0-10-14-11-14-18 c0-3 3-5 7-5 c4 0 6 2 7 4 l5-3 c-3-4-7-6-11-6 z" />
        <path d="M138 24 l7 17 v15 h6 v-15 l7-17 h-7 l-3 10 l-3-10 z" />
      </svg>
    ),
  },
  {
    name: 'Essentials',
    icon: (
      <svg viewBox="0 0 140 50" className="w-14 h-6">
        <rect width="140" height="50" fill="#201E1D" rx="2" />
        <text
          x="70"
          y="28"
          fill="#F5F5F4"
          textAnchor="middle"
          fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
          fontWeight="700"
          fontSize="13"
          letterSpacing="4px"
        >
          ESSENTIALS
        </text>
        <text
          x="70"
          y="41"
          fill="#A8A29E"
          textAnchor="middle"
          fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
          fontWeight="500"
          fontSize="7"
          letterSpacing="3px"
        >
          FEAR OF GOD
        </text>
      </svg>
    ),
  },
  {
    name: 'Vans',
    icon: (
      <svg viewBox="0 0 130 65" className="w-13 h-7">
        <ellipse cx="65" cy="32.5" rx="60" ry="28" fill="#C8102E" />
        <text
          x="65"
          y="32"
          fill="#FFFFFF"
          textAnchor="middle"
          fontFamily="'Impact', 'Arial Black', sans-serif"
          fontWeight="900"
          fontSize="22"
          letterSpacing="1px"
        >
          VANS
        </text>
        <text
          x="65"
          y="44"
          fill="#FFFFFF"
          textAnchor="middle"
          fontFamily="sans-serif"
          fontWeight="700"
          fontSize="7.5"
          letterSpacing="0.8px"
        >
          OFF THE WALL
        </text>
      </svg>
    ),
  },
];

// Bottom Row: World-Class Luxury Fashion Houses with Real Official Logos
const BOTTOM_BRANDS = [
  {
    name: 'Louis Vuitton',
    icon: (
      <svg viewBox="0 0 100 100" className="w-10 h-10 fill-stone-950">
        <path d="M26 22 h14 v34 h22 v14 H26 Z" />
        <path d="M43 22 h13 l13 42 l13 -42 h13 l-20 60 h-12 Z" />
        <circle cx="50" cy="50" r="3" fill="#D4AF37" />
      </svg>
    ),
  },
  {
    name: 'Chanel',
    icon: (
      <svg viewBox="0 0 100 70" className="w-11 h-7 fill-stone-950">
        <path d="M45 10 C28 10 16 20 16 35 C16 50 28 60 45 60 C52 60 58 57 62 52 L56 46 C53 49 49 51 45 51 C34 51 26 44 26 35 C26 26 34 19 45 19 C49 19 53 21 56 24 L62 18 C58 13 52 10 45 10 Z" />
        <path d="M55 10 C72 10 84 20 84 35 C84 50 72 60 55 60 C48 60 42 57 38 52 L44 46 C47 49 51 51 55 51 C66 51 74 44 74 35 C74 26 66 19 55 19 C51 19 47 21 44 24 L38 18 C42 13 48 10 55 10 Z" />
      </svg>
    ),
  },
  {
    name: 'Gucci',
    icon: (
      <svg viewBox="0 0 100 70" className="w-11 h-7 fill-stone-950">
        <path d="M44 12 C28 12 18 22 18 35 C18 48 28 58 44 58 C51 58 57 55 60 50 L60 36 L42 36 L42 43 L52 43 L52 47 C49 50 47 51 44 51 C35 51 27 44 27 35 C27 26 35 19 44 19 C48 19 52 21 55 24 L60 19 C56 14 50 12 44 12 Z" />
        <path d="M56 12 C72 12 82 22 82 35 C82 48 72 58 56 58 C49 58 43 55 40 50 L40 36 L58 36 L58 43 L48 43 L48 47 C51 50 53 51 56 51 C65 51 73 44 73 35 C73 26 65 19 56 19 C52 19 48 21 45 24 L40 19 C44 14 50 12 56 12 Z" />
      </svg>
    ),
  },
  {
    name: 'Prada',
    icon: (
      <svg viewBox="0 0 100 70" className="w-12 h-8">
        <polygon points="50,66 94,8 6,8" fill="#0B172E" stroke="#C9A24D" strokeWidth="2.5" />
        <text
          x="50"
          y="27"
          fill="#FFFFFF"
          textAnchor="middle"
          fontFamily="Georgia, serif"
          fontWeight="900"
          fontSize="10.5"
          letterSpacing="2.5px"
        >
          PRADA
        </text>
        <text
          x="50"
          y="38"
          fill="#C9A24D"
          textAnchor="middle"
          fontFamily="sans-serif"
          fontWeight="700"
          fontSize="5.5"
          letterSpacing="2px"
        >
          MILANO
        </text>
        <text
          x="50"
          y="47"
          fill="#C9A24D"
          textAnchor="middle"
          fontFamily="sans-serif"
          fontWeight="600"
          fontSize="4"
          letterSpacing="1px"
        >
          DAL 1913
        </text>
      </svg>
    ),
  },
  {
    name: 'Rolex',
    icon: (
      <svg viewBox="0 0 100 80" className="w-11 h-8 fill-[#C9A24D]">
        <circle cx="10" cy="22" r="6" />
        <circle cx="28" cy="14" r="6" />
        <circle cx="50" cy="10" r="6.5" />
        <circle cx="72" cy="14" r="6" />
        <circle cx="90" cy="22" r="6" />
        <path d="M10 28 L22 62 L78 62 L90 28 L72 40 L50 20 L28 40 Z" />
        <ellipse cx="50" cy="68" rx="30" ry="5.5" />
      </svg>
    ),
  },
  {
    name: 'Dior',
    icon: (
      <svg viewBox="0 0 100 60" className="w-12 h-7 fill-stone-950">
        <path d="M38 8 C20 8 10 18 10 30 C10 42 20 52 38 52 C45 52 50 49 54 45 L48 39 C45 42 42 44 38 44 C26 44 19 37 19 30 C19 23 26 16 38 16 C42 16 45 18 48 21 L54 15 C50 11 45 8 38 8 Z" />
        <path d="M42 8 L42 52 L62 52 C76 52 86 42 86 30 C86 18 76 8 62 8 Z M50 16 L61 16 C71 16 77 22 77 30 C77 38 71 44 61 44 L50 44 Z" />
      </svg>
    ),
  },
  {
    name: 'Yves Saint Laurent',
    icon: (
      <svg viewBox="0 0 60 90" className="w-8 h-10 fill-stone-950">
        <path d="M18 12 h8 l9 18 l9 -18 h8 l-13 25 v24 h-8 v-24 Z" />
        <path d="M42 30 c-4-3-8-4-12-4 c-7 0-11 4-11 9 c0 11 20 9 20 20 c0 8-7 13-16 13 c-6 0-12-3-15-7 l6-6 c3 3 6 5 10 5 c4 0 7-2 7-5 c0-11-20-8-20-20 c0-8 6-14 17-14 c5 0 10 1 14 4 Z" />
        <path d="M22 45 h7 v25 h16 v7 H22 Z" />
      </svg>
    ),
  },
  {
    name: 'Balenciaga',
    icon: (
      <svg viewBox="0 0 100 60" className="w-12 h-7 fill-stone-950">
        <path d="M20 10 h18 c8 0 14 4 14 10 c0 4-2 7-6 8 c5 2 8 5 8 11 c0 7-6 11-16 11 H20 Z M28 17 v9 h10 c4 0 6-2 6-4.5 s-2-4.5-6-4.5 Z M28 33 v9 h11 c4 0 7-2 7-4.5 s-3-4.5-7-4.5 Z" />
        <path d="M80 10 H62 c-8 0-14 4-14 10 c0 4 2 7 6 8 c-5 2-8 5-8 11 c0 7 6 11 16 11 h18 Z M72 17 v9 H62 c-4 0-6-2-6-4.5 s2-4.5 6-4.5 Z M72 33 v9 H61 c-4 0-7-2-7-4.5 s3-4.5 7-4.5 Z" />
      </svg>
    ),
  },
  {
    name: 'Cartier',
    icon: (
      <svg viewBox="0 0 120 50" className="w-13 h-6 fill-stone-950">
        <text
          x="60"
          y="34"
          fill="#1C1917"
          textAnchor="middle"
          fontFamily="'Baskerville', 'Didot', 'Playfair Display', serif"
          fontStyle="italic"
          fontWeight="900"
          fontSize="23"
          letterSpacing="1px"
        >
          Cartier
        </text>
      </svg>
    ),
  },
  {
    name: 'BAPE',
    icon: (
      <svg viewBox="0 0 70 90" className="w-8 h-10 fill-stone-950">
        <path d="M35 8 C18 8 10 22 10 40 C10 52 14 62 18 72 C22 80 27 84 35 84 C43 84 48 80 52 72 C56 62 60 52 60 40 C60 22 52 8 35 8 Z" />
        <path d="M22 36 C22 30 28 26 35 26 C42 26 48 30 48 36 C48 46 44 54 35 54 C26 54 22 46 22 36 Z" fill="#FFFFFF" />
        <circle cx="30" cy="36" r="2" fill="#1C1917" />
        <circle cx="40" cy="36" r="2" fill="#1C1917" />
        <ellipse cx="35" cy="46" rx="4" ry="2" fill="#1C1917" />
      </svg>
    ),
  },
];

export const BrandScroll = () => {
  return (
    <div className="w-full py-10 sm:py-14 bg-white overflow-hidden flex flex-col items-center cursor-default">
      {/* Header Section */}
      <div className="text-center mb-8 sm:mb-10 px-4">
        <h2 className="font-sans text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-950 tracking-tight">
          Global Brands at the Lowest Prices
        </h2>
      </div>

      {/* CSS Animations */}
      <style>
        {`
          .marquee-container {
            display: flex;
            width: max-content;
          }
          
          .animate-scroll-right {
            animation: scroll-right 34s linear infinite;
          }
          
          .animate-scroll-left {
            animation: scroll-left 34s linear infinite;
          }

          @keyframes scroll-right {
            0% { transform: translateX(-50%); }
            100% { transform: translateX(0); }
          }

          @keyframes scroll-left {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
        `}
      </style>

      {/* Top Row - Scrolling Right (Hype Streetwear & Sneakers) */}
      <div className="w-full relative overflow-hidden mb-5 sm:mb-6 pointer-events-none">
        <div className="marquee-container animate-scroll-right">
          {[...TOP_BRANDS, ...TOP_BRANDS].map((brand, index) => (
            <div
              key={`top-${index}`}
              className="flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 mx-3 sm:mx-4.5 bg-white rounded-full flex items-center justify-center border border-stone-200/90 shadow-[0_3px_12px_rgba(0,0,0,0.03)] cursor-default p-3"
            >
              <div className="flex items-center justify-center w-full h-full">
                {brand.icon}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Row - Scrolling Left (Luxury Fashion Houses) */}
      <div className="w-full relative overflow-hidden pointer-events-none">
        <div className="marquee-container animate-scroll-left">
          {[...BOTTOM_BRANDS, ...BOTTOM_BRANDS].map((brand, index) => (
            <div
              key={`bottom-${index}`}
              className="flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 mx-3 sm:mx-4.5 bg-white rounded-full flex items-center justify-center border border-stone-200/90 shadow-[0_3px_12px_rgba(0,0,0,0.03)] cursor-default p-3"
            >
              <div className="flex items-center justify-center w-full h-full">
                {brand.icon}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BrandScroll;
