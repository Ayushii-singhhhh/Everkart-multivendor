// src/layouts/InfluencerLayout.jsx
import {
  ArrowRight, Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  CreditCard,
  Crown,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu, Shield,
  ShieldCheck, User,
  Users2,
  Video,
  Wallet,
  Ticket,
  X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import InfluencerAICopilot from '../components/influencer/InfluencerAICopilot';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { useAuth } from '../hooks/useAuth';
import { onForegroundMessage } from '../utils/messagePermisson';
import { initNotificationAudioUnlock, playNotificationSound } from '../utils/notificationSound';
import {
  fetchInfluencerKyc,
  fetchInfluencerProfile,
  fetchInfluencerUnreadNotificationCount,
} from '../redux/influencer/influencerApi';
import { getInfluencerKycState } from '../utils/influencerKyc';
import AutoTranslate from '../utils/language/AutoTranslate';

export const InfluencerLayout = () => {
  const { user, logout } = useAuth();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const isLandingPage =
    location.pathname === '/influencer' ||
    location.pathname === '/influencer/' ||
    location.pathname === '/influencer/landing';

  const isOverview = location.pathname === '/influencer/dashboard';

  const influencerProfile = useAppSelector((state) => state.influencer?.profile);
  const influencerKyc = useAppSelector((state) => state.influencer?.kyc);
  const unreadCount = useAppSelector((state) => state.influencer?.unreadNotificationCount);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const prevUnreadRef = useRef(null);

  useEffect(() => {
    if (isLandingPage) return;
    initNotificationAudioUnlock();
    // Attempt fetch from backend if available, gracefully catch if offline
    try {
      dispatch(fetchInfluencerProfile()).unwrap().catch(() => { });
      dispatch(fetchInfluencerUnreadNotificationCount()).unwrap().catch(() => { });
      dispatch(fetchInfluencerKyc()).unwrap().catch(() => { });
    } catch {
      // Offline fallback silent
    }

    const pollTimer = setInterval(() => {
      dispatch(fetchInfluencerUnreadNotificationCount()).unwrap().catch(() => { });
    }, 10000);

    let unsub = null;
    onForegroundMessage(() => {
      playNotificationSound();
      dispatch(fetchInfluencerUnreadNotificationCount()).unwrap().catch(() => { });
    })
      .then((fn) => {
        if (typeof fn === 'function') unsub = fn;
      })
      .catch(() => {});

    return () => {
      clearInterval(pollTimer);
      if (typeof unsub === 'function') unsub();
    };
  }, [dispatch, isLandingPage]);

  useEffect(() => {
    if (typeof unreadCount !== 'number') return;
    if (prevUnreadRef.current !== null && unreadCount > prevUnreadRef.current) {
      playNotificationSound();
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  // while the creator remains logged in (only unlocked when pressing Sign Out).
  useEffect(() => {
    if (isLandingPage) return;
    const isProtectedStudioPath = (p = '') => {
      const lower = p.toLowerCase().replace(/\/+$/, '');
      return (
        lower.startsWith('/influencer/') &&
        lower !== '/influencer/landing' &&
        lower !== '/influencer/login' &&
        lower !== '/influencer/register'
      );
    };

    const currentNormalized = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    if (currentNormalized === '/influencer/dashboard') {
      window.history.pushState({ influencerPortalLocked: true }, '', window.location.href);
    }

    const handlePopState = () => {
      const stillLoggedIn = Boolean(
        localStorage.getItem('influencer_token') && localStorage.getItem('influencer_user')
      );
      if (!stillLoggedIn) return;

      const targetPath = window.location.pathname;
      if (!isProtectedStudioPath(targetPath)) {
        window.history.pushState({ influencerPortalLocked: true }, '', '/influencer/dashboard');
        navigate('/influencer/dashboard', { replace: true });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isLandingPage, navigate]);

  // Close profile dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const creatorName =
    influencerProfile?.name || user?.name || user?.creatorName || 'Creator';
  const email = influencerProfile?.email || user?.email || '';
  const avatarUrl =
    influencerProfile?.avatar ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=240&auto=format&fit=crop';

  const handleLogout = () => {
    localStorage.removeItem('influencer_token');
    localStorage.removeItem('influencer_user');
    logout('INFLUENCER');
    navigate('/influencer/login', { replace: true });
  };

  const getPageHeader = () => {
    switch (location.pathname) {
      case '/influencer/dashboard':
      case '/influencer':
        return {
          title: 'Overview',
          subtitle: 'Live performance and earnings',
        };
      case '/influencer/profile':
        return {
          title: 'My Profile',
          subtitle: 'Creator profile and channels',
        };
      case '/influencer/marketplace':
        return {
          title: 'Explore Products',
          subtitle: 'High-commission product catalog',
        };
      case '/influencer/links':
        return {
          title: 'My Links',
          subtitle: 'Referral URLs and coupons',
        };
      case '/influencer/campaigns':
        return {
          title: 'Collabs',
          subtitle: 'Brand campaigns and tender requests',
        };
      case '/influencer/payouts':
      case '/influencer/earnings':
      case '/influencer/wallet':
        return {
          title: 'Wallet & Earnings',
          subtitle: 'Available balance, instant withdrawals, and payouts',
        };
      case '/influencer/videos':
        return {
          title: 'My Videos',
          subtitle: 'Shoppable reels and showcase',
        };
      case '/influencer/notifications':
        return {
          title: 'Notifications',
          subtitle: 'Live alerts and updates',
        };
      case '/influencer/kyc':
        return {
          title: 'KYC Verification',
          subtitle: 'Statutory compliance details',
        };
      case '/influencer/payment':
        return {
          title: 'Payment Details',
          subtitle: 'Settlement accounts and UPI VPA',
        };
      case '/influencer/security':
        return {
          title: 'Security',
          subtitle: 'Password and active sessions',
        };
      case '/influencer/settings':
        return {
          title: 'Settings',
          subtitle: 'Preferences and configurations',
        };
      case '/influencer/support':
        return {
          title: 'Help & Support',
          subtitle: 'Support desk and FAQs',
        };
      case '/influencer/coupons':
        return {
          title: 'My Coupons',
          subtitle: 'Share your assigned creator discount codes with followers',
        };
      default:
        return {
          title: 'Creator Hub',
          subtitle: 'Creator management portal',
        };
    }
  };

  const creatorNavItems = [
    { label: 'Overview', to: '/influencer/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', to: '/influencer/profile', icon: User },
    { label: 'Explore Products', to: '/influencer/marketplace', icon: Compass },
    { label: 'My Links', to: '/influencer/links', icon: Link2 },
    { label: 'Collabs', to: '/influencer/campaigns', icon: Users2 },
    { label: 'Wallet & Earnings', to: '/influencer/payouts', icon: Wallet },
    { label: 'My Coupons', to: '/influencer/coupons', icon: Ticket },
    { label: 'My Videos', to: '/influencer/videos', icon: Video },
  ];

  const {
    isApproved: isKycVerified,
    isRejected: isKycRejected,
    isPending: isKycPending,
    isProfileApproved,
  } = getInfluencerKycState(influencerKyc, influencerProfile);

  const accountNavItems = [
    {
      label: 'Notifications',
      to: '/influencer/notifications',
      icon: Bell,
      badge: typeof unreadCount === 'number' && unreadCount > 0 ? String(unreadCount) : undefined,
    },
    {
      label: 'KYC Verification',
      to: '/influencer/kyc',
      icon: ShieldCheck,
      badge: isKycRejected
        ? 'Action'
        : isKycPending
        ? 'Pending'
        : !isKycVerified
        ? (isProfileApproved ? 'Upload' : 'Locked')
        : undefined,
    },
    { label: 'Payment', to: '/influencer/payment', icon: CreditCard },
    { label: 'Security', to: '/influencer/security', icon: Shield },
    { label: 'Help & Support', to: '/influencer/support', icon: HelpCircle },
  ];

  const allNavItems = [...creatorNavItems, ...accountNavItems];

  const renderNavItem = (item, isMobile = false) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.label}
        to={item.to}
        title={!isMobile && isCollapsed ? item.label : undefined}
        onClick={isMobile ? () => setMobileMenuOpen(false) : undefined}
        className={({ isActive }) =>
          `group relative flex items-center rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${!isMobile && isCollapsed
            ? 'justify-center py-2.5 px-0'
            : 'justify-between px-3.5 py-2.5'
          } ${isActive
            ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white font-bold shadow-md shadow-rose-500/25 active:scale-[0.99]'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <div className={`flex items-center ${!isMobile && isCollapsed ? 'justify-center' : 'gap-3'}`}>
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-900'
                  }`}
              />
              {(!isCollapsed || isMobile) && <span className="tracking-tight">{item.label}</span>}
            </div>

            {/* Badge */}
            {item.badge && (!isCollapsed || isMobile) && (
              <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold flex items-center justify-center font-mono shadow-xs ${isActive ? 'bg-white text-[#FA2D48]' : 'bg-gradient-to-r from-[#FA2D48] to-[#FF546F] text-white'
                }`}>
                {item.badge}
              </span>
            )}

            {/* Badge dot when collapsed */}
            {item.badge && isCollapsed && !isMobile && (
              <span className={`absolute top-1.5 right-2 w-2 h-2 rounded-full ring-2 ${isActive ? 'bg-white ring-rose-600' : 'bg-[#FA2D48] ring-white'
                }`} />
            )}
          </>
        )}
      </NavLink>
    );
  };

  // If viewing the public creator landing page (/influencer or /influencer/landing), render clean full-width outlet with floating AI Copilot
  if (isLandingPage) {
    return (
      <>
        <Outlet />
        <InfluencerAICopilot />
      </>
    );
  }

  return (
    <div className="influencer-portal translate h-screen w-full overflow-hidden bg-[#F8F9FA] text-slate-900 flex font-sans antialiased selection:bg-[#FA2D48] selection:text-white">
      {/* ==================================================================== */}
      {/* 1. LEFT DESKTOP SIDEBAR (Collapsible & Fixed Independent Column)     */}
      {/* Will NEVER scroll with the right side pages                          */}
      {/* ==================================================================== */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-screen bg-white border-r border-[#ECEEF5] py-4 justify-between overflow-y-auto select-none z-40 scrollbar-none transition-all duration-300 ease-in-out ${isCollapsed ? 'w-[72px] px-2.5' : 'w-[250px] px-4'
          }`}
      >
        <div className="space-y-4">
          {/* Logo / Brand Header with Collapse Arrow */}
          {!isCollapsed ? (
            <div className="flex items-center justify-between px-2 pt-1">
              <Link to="/influencer/dashboard" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#FA2D48] via-[#FF3B56] to-[#FF546F] flex items-center justify-center text-white text-xs font-black shadow-md shadow-rose-500/25 shrink-0">
                  {'//'}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="notranslate font-sans font-black text-xl text-[#0B0F19] tracking-tight">
                    vendora
                  </span>
                  <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full font-sans tracking-tight">
                    Creator
                  </span>
                </div>
              </Link>

              {/* Collapse Arrow Button */}
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="w-7 h-7 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-[#FA2D48] border border-slate-200/60 hover:border-rose-200 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                title="Collapse sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 pt-1">
              <Link
                to="/influencer/dashboard"
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#FA2D48] via-[#FF3B56] to-[#FF546F] flex items-center justify-center text-white text-xs font-black shadow-md shadow-rose-500/25"
                title="Vendora Creator"
              >
                {'//'}
              </Link>

              {/* Expand Arrow Button */}
              <button
                type="button"
                onClick={() => setIsCollapsed(false)}
                className="w-7 h-7 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-[#FA2D48] border border-slate-200/60 hover:border-rose-200 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                title="Expand sidebar"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Navigation Links Grouped */}
          <div className="space-y-1">
            {/* 1. Core Creator Hub (Overview to My Videos) */}
            <nav className="space-y-0.5">
              {creatorNavItems.map((item) => renderNavItem(item, false))}
            </nav>

            {/* 2. Visual Section Separation After My Videos */}
            {!isCollapsed ? (
              <div className="pt-2.5 pb-1">
                <div className="border-t border-slate-100" />
                <div className="px-3 pt-2 pb-0.5 flex items-center justify-between">
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                    Account &amp; Settings
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-2 flex justify-center">
                <div className="w-7 border-t border-slate-200" />
              </div>
            )}

            {/* 3. Account, Payout & Care (Notifications to Help & Support) */}
            <nav className="space-y-0.5">
              {accountNavItems.map((item) => renderNavItem(item, false))}
            </nav>
          </div>
        </div>

        {/* Bottom Section */}
        {!isCollapsed ? (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {/* Level Up Card */}
            <div className="rounded-2xl p-3 bg-slate-50/90 border border-slate-200/90 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs shrink-0">
                    <Crown className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  </div>
                  <span className="text-xs font-bold text-slate-900">Gold Tier</span>
                </div>
                <span className="text-[10px] font-mono font-bold text-[#FA2D48]">18% Comm</span>
              </div>

              <div className="space-y-1">
                <div className="w-full bg-slate-200/80 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-[#FA2D48] to-[#FF546F] h-full rounded-full transition-all"
                    style={{ width: '62%' }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 flex justify-between items-center font-medium">
                  <span className="flex items-center gap-1">
                    <span>Gold</span>
                    <ArrowRight className="w-2.5 h-2.5 text-slate-400" />
                    <span>Platinum</span>
                  </span>
                  <span className="font-bold text-slate-700">62%</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs text-slate-500 hover:text-[#FA2D48] hover:bg-rose-50 transition-colors font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 pt-2 border-t border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 shadow-2xs" title="Gold Creator: 6.2K/10K">
              <Crown className="w-4 h-4 fill-amber-500" />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-[#FA2D48] hover:bg-rose-50 transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>

      {/* ==================================================================== */}
      {/* 2. MAIN VIEWPORT & TOP HEADER (Separate Independent Scroll Container) */}
      {/* Exact same width, height, and alignment as Admin Dashboard           */}
      {/* ==================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Top Header - Exact Admin Navbar Width, Height (h-16), and Border */}
        <header className="h-16 bg-white border-b border-[#ECEEF5] px-4 sm:px-6 lg:px-7 sticky top-0 z-30 font-sans flex items-center shrink-0">
          <div className="w-full max-w-[1480px] mx-auto flex items-center justify-between gap-4">
            {/* Left: Mobile Toggle & Greeting ONLY on Overview */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer border border-[#ECEEF5]"
                aria-label="Toggle Mobile Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <div className="hidden sm:block">
                <h1 className="text-base sm:text-lg font-sans font-bold text-slate-900 tracking-tight leading-snug">
                  {getPageHeader().title}
                </h1>
                <p className="text-[11px] text-slate-500 leading-none mt-0.5">
                  {getPageHeader().subtitle}
                </p>
              </div>
            </div>

            {/* Right: Notifications & User Avatar Profile Dropdown */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              {/* Language Auto-Translate Dropdown (auto_translation_guide.md) */}
              <AutoTranslate />

              {/* Storefront Link (Matching Admin Live Storefront style) */}
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-[#ECEEF5] text-xs font-bold shadow-2xs transition-all"
              >
                <span>Live Storefront</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </Link>

              {/* Notification Bell with red badge (Matching Admin Bell style) */}
              <Link
                to="/influencer/notifications"
                className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-[#ECEEF5] flex items-center justify-center text-slate-700 shadow-2xs transition-colors relative cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FA4D56] ring-2 ring-white absolute top-1.5 right-1.5" />
              </Link>

              {/* Avatar Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center gap-2 cursor-pointer p-1 rounded-xl hover:bg-slate-50 border border-transparent hover:border-[#ECEEF5] transition-all"
                >
                  <img
                    src={avatarUrl}
                    alt={creatorName}
                    className="w-8 h-8 rounded-full object-cover border border-[#ECEEF5] shadow-xs"
                  />
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-xs font-bold text-slate-800 leading-tight">{creatorName}</span>
                    <span className="text-[10px] text-amber-600 font-semibold flex items-center gap-0.5">
                      <Crown className="w-2.5 h-2.5 fill-amber-500" /> Gold Creator
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#ECEEF5] shadow-xl p-2 space-y-1 z-50 animate-fade-in font-sans">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">{creatorName}</p>
                      <p className="text-[10px] text-slate-500 truncate font-mono mt-0.5">{email}</p>
                    </div>
                    <Link
                      to="/influencer/profile"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      <User className="w-4 h-4 text-slate-400" />
                      <span>My Profile & Rate Card</span>
                    </Link>
                    <Link
                      to="/influencer/payouts"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      <Wallet className="w-4 h-4 text-[#FA2D48]" />
                      <span>My Wallet & Payouts</span>
                    </Link>
                    <div className="border-t border-slate-100 my-1" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-600 hover:bg-rose-50 transition-colors font-medium cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-72 bg-white border-r border-[#ECEEF5] p-5 flex flex-col justify-between z-10 animate-slide-right">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF5]">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-[#FA2D48] flex items-center justify-center text-white text-xs font-black">
                      {'//'}
                    </div>
                    <span className="notranslate font-sans font-black text-lg text-[#0B0F19]">vendora</span>
                    <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                      Creator
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-900"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1">
                  {/* Creator Tools */}
                  <div className="space-y-0.5">
                    {creatorNavItems.map((item) => renderNavItem(item, true))}
                  </div>

                  {/* Section Divider */}
                  <div className="pt-2 pb-1">
                    <div className="border-t border-slate-100" />
                    <div className="px-3 pt-2 pb-0.5">
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                        Account &amp; Settings
                      </span>
                    </div>
                  </div>

                  {/* Account Items */}
                  <div className="space-y-0.5">
                    {accountNavItems.map((item) => renderNavItem(item, true))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-600 hover:text-[#FA2D48] hover:bg-rose-50 font-medium cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Content Body - Compact top padding (pt-2.5 sm:pt-3) for minimal gap below header */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-7 pt-2.5 sm:pt-3 pb-12">
          <div className="max-w-[1480px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Floating AI Copilot Drawer & Circle Trigger (Accessible anywhere across influencer pages) */}
      <InfluencerAICopilot />
    </div>
  );
};

export default InfluencerLayout;
