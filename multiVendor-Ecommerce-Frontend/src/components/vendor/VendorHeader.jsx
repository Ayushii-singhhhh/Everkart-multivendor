// src/components/vendor/VendorHeader.jsx
import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Package,
  Boxes,
  IndianRupee,
  ShieldCheck,
  ExternalLink,
  LogOut,
  ChevronDown,
  Menu,
  X,
  Store,
  Sparkles,
  MapPin,
  Mail,
  Phone,
  LayoutDashboard,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useAppSelector } from '../../hooks/reduxHooks';

export const VendorHeader = () => {
  const { user, logout } = useAuth();
  const vendorProfile = useAppSelector((state) => state.vendor?.profile);
  const navigate = useNavigate();
  const location = useLocation();

  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Prefer data from vendor profile in Redux or auth user
  const companyName =
    vendorProfile?.companyName || user?.companyName || '-';
  const vendorName =
    vendorProfile?.vendorName || user?.vendorName || user?.name || '-';
  const email = vendorProfile?.email || user?.email || '-';
  const phone = vendorProfile?.phone || user?.phone || '';
  const city = vendorProfile?.city || user?.city || '';
  const state = vendorProfile?.state || user?.state || '';
  const pincode = vendorProfile?.pincode || user?.pincode || '';
  const vendorId = vendorProfile?._id || user?._id || '';

  const initial = (companyName !== '-' ? companyName : vendorName !== '-' ? vendorName : 'V').charAt(0).toUpperCase();

  const handleLogout = () => {
    logout('VENDOR');
    navigate('/vendor/login');
  };

  const navLinks = [
    { label: 'Overview', to: '/vendor/dashboard', icon: LayoutDashboard },
    { label: 'Products & Catalogue', to: '/vendor/inventory', icon: Boxes },
    { label: 'Customer Orders', to: '/vendor/orders', icon: Package },
    { label: 'Settlements & Payouts', to: '/vendor/settlements', icon: IndianRupee },
    { label: 'Maison Profile & KYC', to: '/vendor/profile-compliance', icon: Building2 },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-2xl border-b border-[#EAE5DD]/80 shadow-[0_4px_30px_rgba(0,0,0,0.03)] font-sans transition-all">
      {/* Top micro announcement bar */}
      <div className="bg-[#121926] text-[#FAF8F5] text-[11px] py-1.5 px-4 sm:px-8 flex items-center justify-between font-sans relative overflow-hidden">
        {/* Subtle animated light bar */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-400/5 to-transparent pointer-events-none animate-pulse" />

        <div className="flex items-center gap-2 relative z-10">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-sans font-medium tracking-wide">
            Verified Maison Partner Portal
          </span>
          <span className="hidden sm:inline text-white/30">•</span>
          <span className="hidden sm:inline text-amber-200/95 font-sans font-semibold">
            {companyName}
          </span>
        </div>

        <div className="flex items-center gap-4 text-slate-300 relative z-10">
          <Link
            to="/"
            className="hover:text-amber-200 transition-colors inline-flex items-center gap-1 font-sans font-medium group text-[11px]"
          >
            <span>Live Storefront</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>

      {/* Main Brand & Navigation bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Brand Emblem */}
        <div className="flex items-center gap-3">
          <Link to="/vendor/dashboard" className="flex items-center gap-2.5 group">
            <motion.div
              whileHover={{ scale: 1.06, rotate: [0, -3, 3, 0] }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#131A2E] border border-[#22B8E6]/50 flex items-center justify-center text-[#FF5A00] font-sans font-black text-lg shadow-sm"
            >
              <span>E</span>
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#22B8E6] animate-ping opacity-75" />
            </motion.div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-sans font-bold text-base sm:text-lg tracking-wider text-[#131A2E] leading-none">
                  EVERKART
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-sans font-bold uppercase tracking-wider bg-[#FF5A00]/10 text-[#FF5A00] border border-[#FF5A00]/20">
                  Partner
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-[0.2em] font-sans font-semibold text-[#1F5FD6] mt-0.5">
                Merchant Portal
              </p>
            </div>
          </Link>
        </div>

        {/* Website Style Horizontal Navigation with Animated Sliding Active Pill */}
        <nav className="hidden lg:flex items-center gap-1 p-1 bg-stone-100/70 rounded-2xl border border-stone-200/70 backdrop-blur-xs">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="relative px-3.5 py-2 rounded-xl text-xs font-sans font-semibold flex items-center gap-2 transition-colors cursor-pointer group"
              >
                {/* Framer motion sliding active background pill with drop glow */}
                {isActive && (
                  <motion.div
                    layoutId="activeVendorNavPill"
                    className="absolute inset-0 bg-[#121926] rounded-xl shadow-[0_2px_12px_rgba(18,25,38,0.25)]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}

                <span
                  className={`relative z-10 flex items-center gap-1.5 transition-all duration-200 ${
                    isActive
                      ? 'text-white font-bold'
                      : 'text-slate-600 hover:text-slate-950 group-hover:translate-x-0.5'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 transition-colors ${
                      isActive ? 'text-amber-300' : 'text-slate-400 group-hover:text-slate-700'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
              </NavLink>
            );
          })}
        </nav>

        {/* Right Active Vendor User Details Card Button */}
        <div className="flex items-center gap-3">
          <div className="relative" ref={profileRef}>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2.5 p-1.5 sm:px-3 sm:py-2 rounded-xl border border-stone-200/90 hover:border-amber-400/80 bg-white hover:bg-stone-50 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
            >
              <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-[#2A160E] to-[#121926] border border-amber-400/40 text-amber-200 font-sans font-bold text-xs flex items-center justify-center shadow-xs shrink-0">
                {initial}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
              </div>

              <div className="text-left hidden md:block max-w-[150px]">
                <p className="font-sans text-xs font-bold text-gray-950 truncate leading-tight">
                  {companyName}
                </p>
                <p className="font-sans text-[10.5px] text-[#8A6A2B] truncate leading-tight mt-0.5 font-medium">
                  {vendorName}
                </p>
              </div>

              <motion.div
                animate={{ rotate: profileOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </motion.div>
            </motion.button>

            {/* Complete User Details Popover with Framer Motion Animation */}
            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white border border-[#EAE5DD] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.18)] p-3 z-50 font-sans"
                >
                  {/* Header Card with Vendor Details */}
                  <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#121926] via-[#1a2333] to-[#121926] text-white shadow-sm mb-2">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-sans font-bold uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30 inline-flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                          Active Maison
                        </span>
                        <h4 className="font-sans font-bold text-sm text-white mt-1 leading-snug">
                          {companyName}
                        </h4>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center font-sans font-bold text-amber-300 text-xs shrink-0">
                        {initial}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1.5 border-t border-white/10 text-xs text-slate-300">
                      <p className="font-sans font-medium text-white flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>{vendorName}</span>
                      </p>
                      <p className="font-sans text-[11px] text-slate-300 flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{email}</span>
                      </p>
                      {phone && (
                        <p className="font-sans text-[11px] text-slate-300 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>+91 {phone}</span>
                        </p>
                      )}
                      {city && (
                        <p className="font-sans text-[11px] text-slate-300 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>
                            {city}, {state} {pincode ? `(${pincode})` : ''}
                          </span>
                        </p>
                      )}
                      {vendorId && (
                        <p className="text-[9.5px] font-mono text-slate-400 pt-1 border-t border-white/5 truncate">
                          ID: {vendorId}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quick Navigation Links */}
                  <div className="space-y-0.5 py-1">
                    <Link
                      to="/vendor/dashboard"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:text-slate-950 hover:bg-stone-50 rounded-lg font-sans font-medium transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-slate-400" />
                      <span>Overview Dashboard</span>
                    </Link>
                    <Link
                      to="/vendor/inventory"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:text-slate-950 hover:bg-stone-50 rounded-lg font-sans font-medium transition-colors"
                    >
                      <Boxes className="w-4 h-4 text-slate-400" />
                      <span>Products & Inventory</span>
                    </Link>
                    <Link
                      to="/vendor/orders"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:text-slate-950 hover:bg-stone-50 rounded-lg font-sans font-medium transition-colors"
                    >
                      <Package className="w-4 h-4 text-slate-400" />
                      <span>Customer Orders</span>
                    </Link>
                    <Link
                      to="/vendor/settlements"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:text-slate-950 hover:bg-stone-50 rounded-lg font-sans font-medium transition-colors"
                    >
                      <IndianRupee className="w-4 h-4 text-slate-400" />
                      <span>Settlements & Payouts</span>
                    </Link>
                    <Link
                      to="/vendor/profile-compliance"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:text-slate-950 hover:bg-stone-50 rounded-lg font-sans font-medium transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-slate-400" />
                      <span>Compliance & Documents</span>
                    </Link>
                  </div>

                  {/* Sign Out Button */}
                  <div className="border-t border-stone-200/80 pt-1.5 mt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-sans font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Sign Out of Atelier</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl border border-stone-200 text-slate-700 hover:text-slate-900 hover:bg-stone-50 cursor-pointer active:scale-95 transition-all"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu with Animated Fade/Slide */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="lg:hidden border-t border-[#EAE5DD] bg-white px-4 py-3 space-y-2 font-sans overflow-hidden"
          >
            {/* Vendor Details Banner on Mobile */}
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs mb-3 space-y-1">
              <p className="font-sans font-bold text-gray-950">{companyName}</p>
              <p className="font-sans text-slate-600 text-[11px] flex items-center gap-1.5">
                <Store className="w-3 h-3 text-amber-600 shrink-0" />
                <span>{vendorName}</span>
              </p>
              <p className="font-sans text-slate-500 text-[10px] flex items-center gap-1.5">
                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{email}</span>
              </p>
              {city && (
                <p className="font-sans text-slate-500 text-[10px] flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>
                    {city}, {state}
                  </span>
                </p>
              )}
            </div>

            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-sans font-semibold flex items-center gap-2.5 transition-colors ${
                    isActive
                      ? 'bg-[#121926] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-stone-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            <div className="pt-2 border-t border-stone-200/80">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-sans font-semibold flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default VendorHeader;
