// src/components/layout/Sidebar.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Compass,
  Sparkles,
  Grid,
  ShoppingBag,
  Package,
  ShieldAlert,
  User,
  LayoutDashboard,
  FileCheck,
  Boxes,
  Truck,
  Megaphone,
  Coins,
  Activity,
  Link as LinkIcon,
  Network as NetworkIcon,
  Wallet,
  BarChart3,
  IndianRupee,
  Briefcase,
  Film,
  PieChart,
  Gauge,
  Users,
  CheckSquare,
  Database,
  Sliders,
  Landmark,
  CircleDot,
  Gift,
  HelpCircle,
  Bot,
  FileText,
  Video,
  Radio,
} from 'lucide-react';
import { SIDEBAR_ITEMS } from '../../navigation/sidebarConfig';
import { useAuth } from '../../hooks/useAuth';
import Badge from '../ui/Badge';
import { THEME_COLORS } from '../../utils/themeColors';

const ICON_MAP = {
  Compass,
  Sparkles,
  Sparkle: Sparkles,
  Grid,
  ShoppingBag,
  Package,
  ShieldAlert,
  User,
  LayoutDashboard,
  FileCheck,
  Boxes,
  Truck,
  Megaphone,
  Coins,
  Activity,
  Link: LinkIcon,
  Network: NetworkIcon,
  Wallet,
  BarChart3,
  IndianRupee,
  DollarSign: IndianRupee,
  Briefcase,
  Film,
  PieChart,
  Gauge,
  Users,
  CheckSquare,
  Database,
  Sliders,
  Landmark,
  Gift,
  HelpCircle,
  Bot,
  FileText,
  Video,
  Radio,
};

const ROLE_WORKSPACE_META = {
  CUSTOMER: { title: 'VIP Client Portal', subtitle: 'Curated Storefront', badge: 'Private Member' },
  VENDOR: { title: 'Atelier Workshop', subtitle: 'Direct Luxury Vendor', badge: 'Pillar 2' },
  PROMOTER: { title: 'Affiliate Terminal', subtitle: '3-Tier Network', badge: 'Pillar 1' },
  INFLUENCER: { title: 'Creator Studio', subtitle: '360° Media & Rates', badge: 'Pillar 4' },
  ADMIN: { title: 'Master Command', subtitle: 'Operations & Escrow', badge: 'Pillar 5' },
};

export const Sidebar = ({ roleOverride }) => {
  const { role } = useAuth();
  const currentRole = roleOverride || role;
  const items = SIDEBAR_ITEMS[currentRole] || [];
  const meta = ROLE_WORKSPACE_META[currentRole] || ROLE_WORKSPACE_META.CUSTOMER;

  return (
    <aside className="w-64 flex-shrink-0 bg-white border-r border-[#EAE5DD] sticky top-16 sm:top-20 h-[calc(100vh-4rem)] sm:h-[calc(100vh-5rem)] flex flex-col justify-between p-4 overflow-y-auto select-none font-sans">
      <div>
        <div className="px-3.5 py-3 mb-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE5DD]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
              {meta.badge}
            </span>
          </div>
          <p className="font-serif font-bold text-sm text-[#0A1128] tracking-tight">
            {meta.title}
          </p>
          <p className="text-xs text-text-secondary mt-0.5">
            {meta.subtitle}
          </p>
        </div>

        <nav className="space-y-1.5">
          {items.map((item) => {
            const IconComponent = ICON_MAP[item.icon] || CircleDot;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-[#FF5A00] text-[#D4AF37] shadow-md shadow-slate-900/10 border-l-3 border-[#D4AF37]'
                      : 'text-slate-600 hover:text-[#0A1128] hover:bg-[#FAF8F5]'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <IconComponent className="w-[18px] h-[18px] stroke-[1.8]" />
                  <span className="text-sm font-semibold">{item.title}</span>
                </div>
                {item.badge && (
                  <Badge variant="gold" className="text-[10px] py-0 px-1.5">
                    {item.badge}
                  </Badge>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 bg-[#FAF8F5] rounded-xl border border-[#EAE5DD] text-xs text-text-secondary">
        <p className="font-bold text-[#0A1128] text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>Escrow Security</span>
        </p>
        <p className="text-[11px] leading-relaxed text-slate-500">
          15-Day Anti-Fraud Hold & Automated Smart Settlements active.
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
