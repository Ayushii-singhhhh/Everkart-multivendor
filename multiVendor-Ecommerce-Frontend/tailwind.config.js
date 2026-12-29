import defaultTheme from 'tailwindcss/defaultTheme';
import { THEME_COLORS } from './src/utils/themeColors.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    screens: {
      xs: '390px',
      ...defaultTheme.screens,
    },
    extend: {
      colors: {
        'prime-blue': THEME_COLORS.primeBlue,
        'prime-red': THEME_COLORS.primeRed,
        'prime-gold': THEME_COLORS.primeGold,
        'background': THEME_COLORS.background,
        'surface': THEME_COLORS.surface,
        'surface-dark': THEME_COLORS.surfaceDark,
        'text-primary': THEME_COLORS.textPrimary,
        'text-secondary': THEME_COLORS.textSecondary,
        'status-success': THEME_COLORS.success,
        'status-warning': THEME_COLORS.warning,
        'status-error': THEME_COLORS.error,

        // Everkart Unified Brand Tokens
        'everkart-navy': 'var(--color-navy)',
        'everkart-orange': 'var(--color-orange)',
        'everkart-blue': 'var(--color-blue)',
        'everkart-cyan': 'var(--color-cyan)',
        'everkart-bg': 'var(--color-bg)',
        'everkart-card': 'var(--color-card)',

        // Vendor Dashboard Theme
        'sidebar': '#131A2E',
        'sidebar-hover': '#1B243E',
        'sidebar-border': '#2A3556',
        'page': '#F5F7FB',
        'card-border': '#E2E8F0',
        'ink': '#131A2E',
        'ink-soft': '#475569',
        'ink-muted': '#94A3B8',
        'brand': '#FF5A00',
        'brand-hover': '#E04F00',
        'accent': '#22B8E6',
        'accent-soft': '#E0F7FE',

        // Luxury Best Sellers Design Tokens (backed by CSS variables)
        'luxury-section-bg': 'var(--luxury-section-bg)',
        'luxury-card-bg': 'var(--luxury-card-bg)',
        'luxury-card-border': 'var(--luxury-card-border)',
        'luxury-image-bg': 'var(--luxury-image-bg)',
        'luxury-ink': 'var(--luxury-ink)',
        'luxury-ink-hover': 'var(--luxury-ink-hover)',
        'luxury-muted': 'var(--luxury-muted)',
        'luxury-category': 'var(--luxury-category)',
        'luxury-star': 'var(--luxury-star)',
        'luxury-discount': 'var(--luxury-discount)',
        'luxury-mrp': 'var(--luxury-mrp)',
      },
      boxShadow: {
        'anti-gravity': '0 25px 50px -12px rgba(0, 0, 0, 0.05)',
        'floating-card': '0 10px 30px rgba(0, 0, 0, 0.03)',
        'gold-glow': '0 0 20px rgba(212, 175, 55, 0.25)',
        'luxury-card-hover': '0 18px 40px rgba(31, 14, 6, 0.12)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        poppins: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        alexandria: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Inter', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
