// src/navigation/sidebarConfig.js
import { USER_ROLES } from '../utils/constants';

export const SIDEBAR_ITEMS = {
  // A. The Customer Flow (Pillar 3)
  [USER_ROLES.CUSTOMER]: [
    { title: 'Storefront', path: '/', icon: 'Compass' },
    { title: 'VIP Drops / Waitlists', path: '/customer/founders-drop', icon: 'Sparkles', badge: 'VIP' },
    { title: 'My Orders & Tracking', path: '/customer/orders', icon: 'Package' },
    { title: 'Disputes & Returns (360°)', path: '/customer/returns', icon: 'ShieldAlert' },
    { title: 'Luxury Gifting', path: '/customer/categories', icon: 'Gift' },
    { title: 'My Profile', path: '/customer/profile', icon: 'User' },
  ],

  // B. The Vendor Flow (Pillar 2)
  [USER_ROLES.VENDOR]: [
    { title: 'Vendor Console', path: '/vendor/dashboard', icon: 'LayoutDashboard' },
    { title: 'Compliance & Profile', path: '/vendor/profile-compliance', icon: 'FileCheck' },
    { title: 'Inventory & Drops', path: '/vendor/inventory', icon: 'Boxes' },
    { title: 'Dispatch Pipeline', path: '/vendor/orders', icon: 'Truck' },
    { title: 'Social & Ads Suite', path: '/vendor/marketing', icon: 'Megaphone' },
    { title: 'Escrow & Settlements', path: '/vendor/settlements', icon: 'Coins' },
    { title: 'Influencers', path: '/vendor/influencers', icon: 'Users' },
    { title: 'Tenders', path: '/vendor/tenders', icon: 'FileText' },
    { title: 'Brand Studio', path: '/vendor/marketing', icon: 'Sparkles', badge: '3D' },
  ],

  // C. The Promoter / Affiliate Flow (Pillar 1)
  [USER_ROLES.PROMOTER]: [
    { title: 'Performance Feed', path: '/promoter/dashboard', icon: 'Activity' },
    { title: 'Link Generator', path: '/promoter/referral-links', icon: 'Link' },
    { title: 'My Network (Blind Privacy)', path: '/promoter/network', icon: 'Network' },
    { title: 'Earnings & Escrow (3-Tier)', path: '/promoter/reports', icon: 'BarChart3' },
    { title: 'Dual Wallets', path: '/promoter/wallets', icon: 'Wallet' },
    { title: 'Helpdesk', path: '/promoter/reports', icon: 'HelpCircle' },
  ],

  // D. The Influencer / Creator Flow (Pillar 4)
  [USER_ROLES.INFLUENCER]: [
    { title: 'Creator Profile', path: '/influencer/profile', icon: 'Sparkles' },
    { title: 'Rate Card Management', path: '/influencer/rate-card', icon: 'IndianRupee' },
    { title: 'Campaigns Hub', path: '/influencer/campaigns', icon: 'Briefcase' },
    { title: 'Media Vault (360°)', path: '/influencer/media-gallery', icon: 'Film' },
    { title: 'Affiliate Engine', path: '/influencer/affiliate-dashboard', icon: 'PieChart' },
    { title: 'AI Smart Assistant', path: '/influencer/profile', icon: 'Bot', badge: 'AI' },
  ],

  // E. The Super Admin Flow (Pillar 5)
  [USER_ROLES.ADMIN]: [
    { title: 'Global Command Center', path: '/admin/dashboard', icon: 'Gauge' },
    { title: 'Master Kill-Switches', path: '/admin/master-control', icon: 'ShieldAlert', badge: 'KILL' },
    { title: 'User & Role Management', path: '/admin/users', icon: 'Users' },
    { title: 'Unified Tax Engine (TDS/GST)', path: '/admin/vendor-approvals', icon: 'FileText' },
    { title: 'Dynamic Margin Calculator', path: '/admin/commission-engine', icon: 'Sliders' },
    { title: '360° Dispute Console', path: '/admin/financial-operations', icon: 'Video' },
    { title: 'Omnichannel Broadcasts', path: '/admin/products', icon: 'Radio' },
  ],
};
