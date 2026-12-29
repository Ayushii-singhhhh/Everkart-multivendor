// src/layouts/VendorLayout.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useLocation, useNavigate, Link, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Boxes,
  IndianRupee,
  CreditCard,
  Building2,
  FileCheck,
  Shield,
  ExternalLink,
  Search,
  Bell,
  Clock,
  Menu,
  X,
  LogOut,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Users,
  FileText,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAppSelector } from '../hooks/reduxHooks';
import { useRoleNotifications } from '../hooks/useRoleNotifications';
import AutoTranslate from '../utils/language/AutoTranslate';

export const VendorLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Auth Protection: If not logged in as Vendor, redirect to /vendor/login
  const vendorToken = localStorage.getItem('vendor_token');
  const isVendorAuth = Boolean(vendorToken);

  if (!isVendorAuth) {
    return <Navigate to="/vendor/login" replace state={{ from: location }} />;
  }

  const vendorProfile = useAppSelector((state) => state.vendor?.profile);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);
  const notificationRef = useRef(null);

  const vendorKyc = useAppSelector((state) => state.vendor?.kyc);

  const {
    notifications: apiNotifications,
    unreadCount: apiUnreadCount,
    markAsRead,
    markAllAsRead: markAllApiRead,
    refresh: refreshNotifications,
  } = useRoleNotifications({ enabled: true, limit: 20 });

  const notifications = React.useMemo(() => {
    const kycAlerts = [];
    if (vendorKyc?.bank?.status === 'rejected') {
      const reason = vendorKyc.bank.rejectionReason || 'Account no is wrong';
      kycAlerts.push({
        id: 'notif-kyc-bank-rejected',
        title: 'KYC Bank Details Rejected',
        message: `Reason: "${reason}". Please update and re-submit your settlement bank details.`,
        time: 'Action Required',
        type: 'compliance',
        severity: 'critical',
        unread: true,
        link: '/vendor/kyc?action=fix-bank',
        isLocalAlert: true,
      });
    }
    if (vendorKyc?.pan?.status === 'rejected') {
      const reason = vendorKyc.pan.rejectionReason || 'Document illegible';
      kycAlerts.push({
        id: 'notif-kyc-pan-rejected',
        title: 'KYC PAN Document Rejected',
        message: `Reason: "${reason}". Please upload clear PAN proof.`,
        time: 'Action Required',
        type: 'compliance',
        severity: 'critical',
        unread: true,
        link: '/vendor/kyc?action=resubmit',
        isLocalAlert: true,
      });
    }

    const mappedApi = apiNotifications.map((n) => ({
      ...n,
      time: n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'Recent',
      link: n.actionLink || '/vendor/notifications',
    }));

    return [...kycAlerts, ...mappedApi];
  }, [vendorKyc, apiNotifications]);

  const unreadCount = apiUnreadCount + notifications.filter((n) => n.isLocalAlert && n.unread).length;

  const markAllAsRead = () => {
    markAllApiRead();
  };

  const handleNotificationClick = (item) => {
    if (!item.isLocalAlert) {
      markAsRead(item.id);
    }
    setNotificationsOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  // Live real-time clock (updates every 30s)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer and popovers on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname]);

  const companyName = vendorProfile?.companyName || user?.companyName || '-';
  const vendorName = vendorProfile?.vendorName || user?.vendorName || user?.name || '-';
  const email = vendorProfile?.email || user?.email || '-';
  const initial = (vendorName !== '-' ? vendorName : companyName !== '-' ? companyName : 'V').charAt(0).toUpperCase();

  // Dynamic vendor first name for header greeting
  const getFirstName = () => {
    const rawName =
      user?.firstName ||
      vendorProfile?.firstName ||
      vendorProfile?.vendorName ||
      user?.vendorName ||
      user?.name ||
      '';
    if (rawName && rawName !== '-') {
      const first = rawName.trim().split(' ')[0];
      if (first && !['Super', 'Admin', 'Administrator', 'Vendor'].includes(first)) {
        return first;
      }
    }
    return '';
  };
  const firstName = getFirstName();

  const handleLogout = () => {
    localStorage.removeItem('vendor_token');
    localStorage.removeItem('vendor_user');
    logout('VENDOR');
    navigate('/vendor/login', { replace: true });
  };

  const navItems = [
    {
      label: 'Dashboard',
      desc: 'Overview & Live KPIs',
      to: '/vendor/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Orders',
      desc: 'Customer Orders & Stock',
      to: '/vendor/orders',
      icon: Package,
    },
    {
      label: 'Products',
      desc: 'Products & Stock Audit',
      to: '/vendor/inventory',
      icon: Boxes,
    },
    {
      label: 'Payment',
      desc: 'Payouts, Returns & Tax',
      to: '/vendor/payment',
      icon: IndianRupee,
    },
    {
      label: 'Influencers',
      desc: 'Discover & Collaborate',
      to: '/vendor/influencers',
      icon: Users,
    },
    {
      label: 'Tenders',
      desc: 'Campaign Offers & Review',
      to: '/vendor/tenders',
      icon: FileText,
    },
    {
      label: 'Subscription',
      desc: 'Hero Banner & Boost Ads',
      to: '/vendor/subscription',
      icon: CreditCard,
    },
    {
      label: 'Profile',
      desc: 'Business Coordinates & Info',
      to: '/vendor/profile',
      icon: Building2,
    },
    {
      label: 'KYC',
      desc: 'GSTIN, PAN & Bank Clearance',
      to: '/vendor/kyc',
      icon: FileCheck,
    },
    {
      label: 'Notifications',
      desc: 'Compliance & Audit Alerts',
      to: '/vendor/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
    {
      label: 'Coupons',
      desc: 'Store Coupons & Shares',
      to: '/vendor/coupons',
      icon: Ticket,
    },
    {
      label: 'Security',
      desc: 'Password & 2FA Control',
      to: '/vendor/security',
      icon: Shield,
    },
  ];

  // Derive current page title & context-aware subtitle
  const getPageTitle = () => {
    if (location.pathname.includes('/orders')) return 'Customer Orders';
    if (location.pathname.includes('/inventory')) return 'Products & Catalog';
    if (location.pathname.includes('/payment') || location.pathname.includes('/settlements')) return 'Settlements & Payouts';
    if (location.pathname.includes('/influencers')) return 'Influencers';
    if (location.pathname.includes('/coupons')) return 'My Vendor Coupons';
    if (location.pathname.includes('/subscription')) return 'Subscription & Seller Plans';
    if (location.pathname.includes('/profile')) return 'Business Profile';
    if (location.pathname.includes('/kyc') || location.pathname.includes('/profile-compliance')) return 'KYC & Statutory Compliance';
    if (location.pathname.includes('/security')) return 'Account Security & 2FA';
    return 'Vendor Dashboard';
  };

  const getPageSubtitle = () => {
    if (location.pathname.includes('/orders')) return 'Track customer orders, packing slips and AWB dispatch.';
    if (location.pathname.includes('/inventory')) return 'Manage product listings, SKU variants and stock audits.';
    if (location.pathname.includes('/payment') || location.pathname.includes('/settlements')) return 'Track sales settlements, returns deduction and wire payouts.';
    if (location.pathname.includes('/influencers')) return 'Discover top creators and collaborate on high-impact campaigns.';
    if (location.pathname.includes('/coupons')) return 'View assigned store coupons and share them with buyers.';
    if (location.pathname.includes('/subscription')) return 'Manage premium tier, featured placements and boost ads.';
    if (location.pathname.includes('/profile')) return 'Manage registered business coordinates and legal entity details.';
    if (location.pathname.includes('/kyc') || location.pathname.includes('/profile-compliance')) return 'Verify GSTIN, PAN, bank accounts and regulatory compliance.';
    if (location.pathname.includes('/security')) return 'Manage login credentials, two-factor authentication and active sessions.';
    return "Here's what's happening with your store today.";
  };

  return (
    <div className="vendor-portal min-h-screen bg-[#F4F6FA] text-[#0F172A] font-sans flex antialiased">
      {/* ==================================================================== */}
      {/* 1. LEFT SIDEBAR (Light White #FFFFFF, width: 230px, clear modules)   */}
      {/* ==================================================================== */}
      <aside className="hidden lg:flex flex-col w-[230px] shrink-0 bg-white border-r border-[#E5E9F0] p-3 sticky top-0 h-screen overflow-y-auto justify-between">
        <div className="space-y-4">
          {/* Logo at top ("Vendora" in #0F172A with a small teal "Vendor" chip bg #E6F7F6, text #0F766E) */}
          <div className="pt-1.5 px-2.5">
            <Link to="/vendor/dashboard" className="block group">
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-[#0F172A] font-sans">
                  Vendora
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#E6F7F6] text-[#0F766E] text-[10px] font-semibold tracking-wide border border-[#0EA5A4]/30">
                  Vendor
                </span>
              </div>
              <span className="text-[9.5px] font-mono tracking-widest uppercase text-[#94A3B8] block mt-0.5">
                VENDOR PANEL
              </span>
            </Link>
          </div>

          {/* Menu items: Clear 2-line layout showing exact module functionality */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`group flex items-start gap-2.5 px-3 py-2 rounded-xl transition-all duration-150 ${
                    isActive
                      ? 'bg-[#E6F7F6] text-[#0F766E] border-l-[3px] border-[#0EA5A4] shadow-2xs font-semibold'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F4F6FA]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 transition-colors ${
                      isActive ? 'text-[#0EA5A4]' : 'text-[#64748B] group-hover:text-[#0F172A]'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`text-xs font-semibold leading-tight truncate ${
                        isActive ? 'text-[#0F766E]' : 'text-[#0F172A]'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="text-[10px] text-[#94A3B8] font-medium leading-tight truncate mt-0.5">
                      {item.desc}
                    </span>
                  </div>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar: Separated by #E5E9F0 divider */}
        <div className="space-y-1 pt-3.5 border-t border-[#E5E9F0]">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between h-[38px] px-3 rounded-xl text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F4F6FA] transition-all group"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#0EA5A4] transition-colors" />
              <span>Visit site</span>
            </span>
            <span className="text-[10px] text-[#94A3B8] font-mono">↗</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 h-[38px] px-3 rounded-xl text-xs font-medium text-[#475569] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer text-left"
          >
            <LogOut className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#B91C1C]" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* 2. MAIN CONTENT AREA (Header: 60px white + Page Content)            */}
      {/* ==================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header (white, bottom border #E5E9F0, reduced padding) */}
        <header className="h-[60px] sticky top-0 z-30 bg-white border-b border-[#E5E9F0] px-3 sm:px-4 flex items-center justify-between gap-3 transition-all">
          {/* Mobile Menu Toggle & Header Greeting (Matching Creator Dashboard style) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#D8DEE9] text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              aria-label="Open mobile menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-sans font-bold text-[#0F172A] tracking-tight flex items-center gap-1.5 leading-snug">
                <span>Hey, {firstName}!</span>
                <span className="text-base">👋</span>
              </h1>
              <p className="text-[10.5px] sm:text-[11px] text-[#64748B] leading-none mt-0.5 hidden sm:block">
                {getPageSubtitle()}
              </p>
            </div>
          </div>

          {/* Center Search Bar (bg #F4F6FA, rounded-xl) */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, orders, settlements..."
                className="w-full pl-10 pr-4 py-2 text-xs bg-[#F4F6FA] border border-[#D8DEE9] rounded-xl text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] transition-all"
              />
            </div>
          </div>

          {/* Right Utilities: Language switcher, live clock, notification bell, avatar dropdown */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Platform Language Switcher (14 Indian Languages) */}
            <AutoTranslate />

            {/* Live Clock */}
            {currentTime && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4F6FA] border border-[#E5E9F0] text-xs font-mono tabular-nums text-[#475569]">
                <Clock className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span>{currentTime}</span>
              </div>
            )}

            {/* Notification Bell with real count & interactive dropdown */}
            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setProfileDropdownOpen(false);
                }}
                className="w-9 h-9 rounded-xl border border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer relative"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-[#EF4444] text-white text-[9.5px] font-bold rounded-full flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Panel */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-88 rounded-2xl bg-white border border-[#E5E9F0] shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150 font-sans text-xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#E5E9F0] px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#0F172A] text-sm">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-[11px] font-semibold text-[#0EA5A4] hover:text-[#0F766E] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-[#F1F5F9] max-h-72 overflow-y-auto mt-1">
                    {notifications.length === 0 ? (
                      <div className="py-6 text-center text-[#94A3B8]">
                        <p className="text-xs">No notifications</p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => handleNotificationClick(n)}
                          className={`p-2.5 rounded-xl transition-colors cursor-pointer my-0.5 flex items-start gap-2.5 ${
                            n.severity === 'critical'
                              ? 'bg-rose-50 hover:bg-rose-100/70 border border-rose-200'
                              : n.unread
                              ? 'bg-[#F0FDFA] hover:bg-[#CCFBF1]/50'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <div
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              n.severity === 'critical' ? 'bg-rose-600' : 'bg-[#0EA5A4]'
                            }`}
                            style={{ opacity: n.unread ? 1 : 0 }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p
                                className={`text-xs ${
                                  n.severity === 'critical'
                                    ? 'font-bold text-rose-950'
                                    : n.unread
                                    ? 'font-bold text-[#0F172A]'
                                    : 'font-medium text-[#475569]'
                                }`}
                              >
                                {n.title}
                              </p>
                              <span className="text-[10px] text-[#94A3B8] shrink-0">{n.time}</span>
                            </div>
                            <p
                              className={`text-[11px] mt-0.5 leading-snug ${
                                n.severity === 'critical' ? 'text-rose-900 font-medium' : 'text-[#64748B]'
                              }`}
                            >
                              {n.message}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Dropdown Footer: View all notifications */}
                  <div className="pt-2 border-t border-[#E5E9F0] mt-1 text-center">
                    <Link
                      to="/vendor/notifications"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs font-bold text-[#0EA5A4] hover:text-[#0F766E] inline-flex items-center gap-1 py-1 cursor-pointer"
                    >
                      <span>View all notifications</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Avatar + Name Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 p-1.5 pl-2 pr-3 rounded-xl border border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] transition-all cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[#E6F7F6] text-[#0F766E] border border-[#0EA5A4]/20 text-xs font-bold font-sans flex items-center justify-center shadow-2xs">
                  {initial}
                </div>
                <div className="hidden md:block text-left text-xs leading-tight">
                  <span className="font-semibold text-[#0F172A] block truncate max-w-[120px]">
                    {vendorName}
                  </span>
                  <span className="text-[11px] text-[#94A3B8] block truncate max-w-[120px]">
                    {companyName}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
              </button>

              {/* Profile Dropdown Menu */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-[#E5E9F0] shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150 font-sans">
                  <div className="px-3 py-2 border-b border-[#E5E9F0] mb-1">
                    <p className="text-xs font-bold text-[#0F172A] truncate">{vendorName}</p>
                    <p className="text-[11px] text-[#475569] truncate">{email}</p>
                    <span className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#ECFDF5] text-[#047857] border border-[#10B981]/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                      Verified Vendor Partner
                    </span>
                  </div>

                  <Link
                    to="/vendor/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <Building2 className="w-4 h-4 text-[#94A3B8]" />
                    <span>Business Profile</span>
                  </Link>

                  <Link
                    to="/vendor/kyc"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <FileCheck className="w-4 h-4 text-[#94A3B8]" />
                    <span>KYC & Verification</span>
                  </Link>

                  <Link
                    to="/vendor/security"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <Shield className="w-4 h-4 text-[#94A3B8]" />
                    <span>Security & 2FA</span>
                  </Link>

                  <Link
                    to="/vendor/payment"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <IndianRupee className="w-4 h-4 text-[#94A3B8]" />
                    <span>Payment & Payouts</span>
                  </Link>

                  <Link
                    to="/vendor/subscription"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <CreditCard className="w-4 h-4 text-[#94A3B8]" />
                    <span>Subscription Plans</span>
                  </Link>

                  <Link
                    to="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 text-[#94A3B8]" />
                    <span>View Storefront</span>
                  </Link>

                  <div className="pt-1 mt-1 border-t border-[#E5E9F0]">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Page Outlet with compact padding */}
        <main className="flex-1 px-2.5 sm:px-4 pt-2.5 pb-6 w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* ==================================================================== */}
      {/* 3. MOBILE SLIDE-OUT DRAWER (Light White #FFFFFF)                     */}
      {/* ==================================================================== */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="relative w-72 h-full bg-white border-r border-[#E5E9F0] shadow-2xl flex flex-col justify-between p-5 z-10">
            <div className="space-y-6">
              <div className="flex items-center justify-between pt-1 px-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold tracking-tight text-[#0F172A] font-sans">
                    Vendora
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E6F7F6] text-[#0F766E] text-[10px] font-semibold border border-[#0EA5A4]/30">
                    Vendor
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-[#F4F6FA] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.to;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-start gap-3 px-3 py-2 rounded-xl text-xs transition-all ${
                        isActive
                          ? 'bg-[#E6F7F6] text-[#0F766E] border-l-[3px] border-[#0EA5A4] font-semibold'
                          : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F4F6FA]'
                      }`}
                    >
                      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                      <div className="flex flex-col min-w-0">
                        <span className={`font-semibold ${isActive ? 'text-[#0F766E]' : 'text-[#0F172A]'}`}>
                          {item.label}
                        </span>
                        <span className="text-[10px] text-[#94A3B8] font-medium leading-tight">
                          {item.desc}
                        </span>
                      </div>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-1.5 pt-4 border-t border-[#E5E9F0]">
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 h-[40px] px-3.5 rounded-xl text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F4F6FA]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Visit Storefront</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 h-[40px] px-3.5 rounded-xl text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorLayout;
