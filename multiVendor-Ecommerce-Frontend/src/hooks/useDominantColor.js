import { useState, useEffect } from 'react';

// In-memory module-level cache keyed by imageUrl
const colorCache = new Map();

/**
 * Converts RGB [0-255] to HSL [0-360, 0-100, 0-100]
 */
export function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      case b:
        h = ((r - g) / d + 4) * 60;
        break;
      default:
        break;
    }
  }

  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/**
 * Converts HSL [0-360, 0-100, 0-100] to Hex string (#RRGGBB)
 */
export function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));

  const r = Math.round(255 * f(0));
  const g = Math.round(255 * f(8));
  const b = Math.round(255 * f(4));

  const toHex = (x) => x.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Converts Hex string (#RRGGBB) to HSL
 */
export function hexToHsl(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return rgbToHsl(r, g, b);
}

/**
 * Checks WCAG relative luminance to determine if color is dark (threshold 0.5)
 */
export function isDark(hex) {
  if (!hex || typeof hex !== 'string') return true;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  const R = r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  const G = g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  const B = b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);

  const lum = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  return lum < 0.5;
}

/**
 * Clamps saturation to 35-70% and lightness to 18-28% for a rich dark tone
 */
export function makeAccent(baseRgb) {
  const { h, s, l } = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);
  const clampedS = Math.min(Math.max(s, 35), 70);
  const clampedL = Math.min(Math.max(l, 18), 28);
  const accentHex = hslToHex(h, clampedS, clampedL);
  const darkerHex = hslToHex(h, clampedS, Math.max(8, clampedL - 8));
  return {
    accent: accentHex,
    darker: darkerHex,
    gradient: `linear-gradient(to bottom, ${accentHex}, ${darkerHex})`,
    isDarkColor: isDark(accentHex),
  };
}

/**
 * Default fallback styling
 */
const DEFAULT_FALLBACK = {
  accent: '#1E0D05',
  darker: '#140803',
  gradient: 'linear-gradient(to bottom, #1E0D05, #140803)',
  isDarkColor: true,
};

let loggedCorsWarning = false;

/**
 * Extracts dominant accent color from image URL using canvas
 */
export function extractColorFromImage(imageUrl) {
  if (!imageUrl) return Promise.resolve(null);
  if (colorCache.has(imageUrl)) {
    return Promise.resolve(colorCache.get(imageUrl));
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 40;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const imgData = ctx.getImageData(0, 0, size, size);
        const data = imgData.data;

        // Buckets for quantization (32 levels per channel = 5 bits: r >> 3, g >> 3, b >> 3)
        const buckets = new Map();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          if (a < 128) continue; // Skip mostly transparent

          // 1. Skip near-white (r, g, b all > 235)
          if (r > 235 && g > 235 && b > 235) continue;

          // 2. Skip near-black (r, g, b all < 20)
          if (r < 20 && g < 20 && b < 20) continue;

          // 3. Skip very low-saturation pixels (gray/monochrome background)
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          if (max - min < 15) continue;

          // Quantize each channel to 32 levels (0..31)
          const qr = r >> 3;
          const qg = g >> 3;
          const qb = b >> 3;
          const key = (qr << 10) | (qg << 5) | qb;

          let entry = buckets.get(key);
          if (!entry) {
            entry = { count: 0, rSum: 0, gSum: 0, bSum: 0 };
            buckets.set(key, entry);
          }
          entry.count += 1;
          entry.rSum += r;
          entry.gSum += g;
          entry.bSum += b;
        }

        if (buckets.size === 0) {
          // If all pixels were filtered out, relax saturation check
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            if (a < 128) continue;
            if (r > 240 && g > 240 && b > 240) continue;
            if (r < 15 && g < 15 && b < 15) continue;

            const qr = r >> 3;
            const qg = g >> 3;
            const qb = b >> 3;
            const key = (qr << 10) | (qg << 5) | qb;

            let entry = buckets.get(key);
            if (!entry) {
              entry = { count: 0, rSum: 0, gSum: 0, bSum: 0 };
              buckets.set(key, entry);
            }
            entry.count += 1;
            entry.rSum += r;
            entry.gSum += g;
            entry.bSum += b;
          }
        }

        if (buckets.size === 0) {
          colorCache.set(imageUrl, DEFAULT_FALLBACK);
          resolve(DEFAULT_FALLBACK);
          return;
        }

        let maxCount = -1;
        let bestEntry = null;
        for (const entry of buckets.values()) {
          if (entry.count > maxCount) {
            maxCount = entry.count;
            bestEntry = entry;
          }
        }

        const avgR = Math.round(bestEntry.rSum / bestEntry.count);
        const avgG = Math.round(bestEntry.gSum / bestEntry.count);
        const avgB = Math.round(bestEntry.bSum / bestEntry.count);

        const result = makeAccent({ r: avgR, g: avgG, b: avgB });
        colorCache.set(imageUrl, result);
        resolve(result);
      } catch (err) {
        if (!loggedCorsWarning) {
          console.warn('[useDominantColor] Canvas getImageData failed (possibly CORS restricted). Using fallback color.', err);
          loggedCorsWarning = true;
        }
        colorCache.set(imageUrl, DEFAULT_FALLBACK);
        resolve(DEFAULT_FALLBACK);
      }
    };

    img.onerror = () => {
      resolve(DEFAULT_FALLBACK);
    };

    img.src = imageUrl;
  });
}

/**
 * Preload helper to extract dominant color in advance
 */
export function preloadDominantColor(imageUrl) {
  if (!imageUrl || colorCache.has(imageUrl)) return;
  extractColorFromImage(imageUrl);
}

/**
 * React hook: useDominantColor(imageUrl)
 */
export function useDominantColor(imageUrl) {
  const [colorData, setColorData] = useState(() => {
    if (imageUrl && colorCache.has(imageUrl)) {
      return colorCache.get(imageUrl);
    }
    return DEFAULT_FALLBACK;
  });

  useEffect(() => {
    let isCancelled = false;

    if (!imageUrl) {
      setColorData(DEFAULT_FALLBACK);
      return;
    }

    if (colorCache.has(imageUrl)) {
      setColorData(colorCache.get(imageUrl));
      return;
    }

    extractColorFromImage(imageUrl).then((result) => {
      if (!isCancelled && result) {
        setColorData(result);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [imageUrl]);

  return colorData;
}

export default useDominantColor;

