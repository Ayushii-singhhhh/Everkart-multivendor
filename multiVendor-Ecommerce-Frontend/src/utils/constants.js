// Canonical Application Routes Single Source of Truth
export const ROUTES = {
  HOME: '/',
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  ADMIN_LOGIN: '/auth/admin/login',
  SUBADMIN_LOGIN: '/auth/subadmin/login',
  VENDOR_LOGIN: '/auth/vendor/login',
  INFLUENCER_LOGIN: '/auth/influencer/login',
  PROMOTER_LOGIN: '/auth/promoter/login',
  UNAUTHORIZED: '/unauthorized',
  CART: '/customer/cart',
  CHECKOUT: '/customer/checkout',
  PAYMENT: '/customer/payment',
  ORDERS: '/customer/orders',
  PROFILE: '/customer/profile',
  WISHLIST: '/customer/wishlist',
};

// User Roles mapping based on SRS & Architecture guide
export const USER_ROLES = {
  CUSTOMER: 'CUSTOMER',
  USER: 'USER',
  VENDOR: 'VENDOR',
  PROMOTER: 'PROMOTER',
  INFLUENCER: 'INFLUENCER',
  ADMIN: 'ADMIN',
  SUB_ADMIN: 'SUB_ADMIN',
};

// Base API URL configuration - Single Source of Truth
export const LIVE_API = 'https://vendor.starchainlabs.in/api/';

const rawApiUrl = import.meta.env.VITE_API_BASE_URL || LIVE_API;
// Normalize trailing slash: always ends with exactly one '/'
export const API_BASE_URL = `${rawApiUrl.replace(/\/+$/, '')}/`;

// FILE_BASE_URL: Base URL with trailing '/api/' stripped for file / image resolution
export const FILE_BASE_URL = `${API_BASE_URL.replace(/\/api\/+$/, '')}/`;

// Storefront Base URL resolved from env/config with runtime origin fallback
const rawStorefrontUrl =
  import.meta.env.VITE_STOREFRONT_URL ||
  import.meta.env.VITE_APP_BASE_URL ||
  (typeof window !== 'undefined' ? window.location.origin : '');
export const STOREFRONT_URL = String(rawStorefrontUrl || '').replace(/\/+$/, '');

// Application Config
export const APP_CONFIG = {
  APP_NAME: import.meta.env.VITE_APP_NAME || 'Everkart - Multi-Vendor Marketplace',
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://vendor.starchainlabs.in/api/',
  STOREFRONT_URL,
  ENABLE_ESCROW: import.meta.env.VITE_ENABLE_ESCROW_FEATURES === 'true',
  ENABLE_AI_BOT: import.meta.env.VITE_ENABLE_AI_BOT === 'true',
};

// Escrow Holding Duration
export const ESCROW_HOLD_DAYS = 15;

export const DEFAULT_COMMISSION_TIERS = {
  TIER_1: 0.10, // 10%
  TIER_2: 0.03, // 3%
  TIER_3: 0.02, // 2%
};

// Creator & Influencer Ecosystem Theme Tokens (vendora_influencer_panel_ui_style_architecture_spec.md)
export const CREATOR_THEME = {
  canvas: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceBorder: '#E6E8F0',
  obsidian: '#0D0E15',
  obsidianCard: '#131524',
  brandIndigo: '#5B3DF5',
  brandGlow: '#7C5CFF',
  acidLime: '#CCFF00',
  emerald: '#10B981',
  emeraldBg: '#ECFDF5',
  emeraldText: '#059669',
  coral: '#F43F5E',
  coralBg: '#FFF1F2',
  coralText: '#E11D48',
  gold: '#F59E0B',
  goldText: '#D97706',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
};

// Creator Tier Benchmarks (Silver -> Gold -> Platinum Gamification)
export const CREATOR_TIERS = {
  SILVER: {
    level: 1,
    name: 'Silver Creator',
    badge: 'Silver Tier',
    commissionRate: 12, // 12%
    salesThreshold: 0,
    bonus: '₹0 Weekly Bonus',
    perks: ['12% baseline commission', 'Unique tracking link & branded coupon', 'Standard product catalog access', 'Bi-weekly payouts'],
    accent: '#94A3B8',
    bg: '#F1F5F9',
  },
  GOLD: {
    level: 2,
    name: 'Gold Creator',
    badge: 'Gold Creator',
    commissionRate: 18, // 18%
    salesThreshold: 50000,
    bonus: '₹5,000 Weekly Target Bonus',
    perks: ['18% boosted commission', 'Free brand PR boxes shipped to door', '₹5,000 weekly sales milestone bonus', 'Priority product sampling'],
    accent: '#F59E0B',
    bg: '#FEF3C7',
  },
  PLATINUM: {
    level: 3,
    name: 'Platinum VIP',
    badge: 'Platinum Elite',
    commissionRate: 25, // 25%
    salesThreshold: 200000,
    bonus: '₹15,000 Weekly Target Bonus',
    perks: ['25% maximum VIP commission', 'Lifetime Customer Locking Priority', '₹15,000 weekly volume bonus', 'Instant 7-Day Escrow UPI payouts', 'Dedicated Brand Campaign Manager'],
    accent: '#8B5CF6',
    bg: '#EDE9FE',
  },
};

// 9 Core Influencer Functional Features (SRS & Vendora Creator Spec)
export const INFLUENCER_FEATURES = [
  {
    id: 1,
    title: 'Registration & Profile (KYC)',
    summary: 'Enter name, mobile number, social links, preferred language, PAN, and Bank/UPI details for verified onboarding.',
    icon: 'UserCheck',
  },
  {
    id: 2,
    title: 'Unique Referral Link & Coupon Code',
    summary: 'Auto-generated personalized tracking link and discount coupon to share with followers.',
    icon: 'Link2',
  },
  {
    id: 3,
    title: 'Lifetime Customer Locking',
    summary: 'Permanent customer-to-creator binding on first purchase, earning commissions on all future lifetime reorders.',
    icon: 'Lock',
  },
  {
    id: 4,
    title: 'Product Catalog & Sponsored Products',
    summary: 'Browse curated D2C catalog with high-commission and sponsored brand drops pinned to the top.',
    icon: 'ShoppingBag',
  },
  {
    id: 5,
    title: 'AI Script & Language Helper',
    summary: 'Instantly generate high-converting video hooks, captions, and scripts in Hindi, Gujarati, or English.',
    icon: 'Bot',
  },
  {
    id: 6,
    title: 'Shoppable Video Upload (Reels)',
    summary: 'Upload product Reels, tag catalog items, and get featured on the "Watch & Buy" storefront section upon admin approval.',
    icon: 'Video',
  },
  {
    id: 7,
    title: 'Customer Unboxing Videos',
    summary: 'Customers who buy limited-edition items upload unboxing reels upon delivery to earn reward coins.',
    icon: 'Gift',
  },
  {
    id: 8,
    title: 'Live Analytics & 7-Day Hold Wallet',
    summary: 'Real-time telemetry on clicks, sales, and commissions with automated escrow release 7 days post-delivery.',
    icon: 'Wallet',
  },
  {
    id: 9,
    title: 'Levels & Bonuses (Gamification)',
    summary: 'Advance from Silver to Gold and Platinum tiers with higher commission rates and weekly target milestone cash bonuses.',
    icon: 'Crown',
  },
];


