// src/components/layout/AdminSidebar.jsx
import React, { useState } from 'react';
import EverkartLogo from '../common/EverkartLogo';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Box,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Grid,
  Layers,
  LayoutDashboard,
  PieChart,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Truck,
  UserCheck,
  Users,
  ShieldCheck,
  Wallet,
  X,
  ArrowUpRight,
  Crown,
  Flame,
  Gift,
  Ticket,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export const AdminSidebar = ({ isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen }) => {
  const location = useLocation();

  // Tracks open/expanded state of submenu groups
  const [openGroups, setOpenGroups] = useState({
    vendors: location.pathname.startsWith('/admin/vendors'),
    promoters: location.pathname.startsWith('/admin/promoters'),
    influencers: location.pathname.startsWith('/admin/influencers'),
    users: location.pathname.startsWith('/admin/users') || location.pathname.startsWith('/admin/subadmin'),
    products: location.pathname.startsWith('/admin/products'),
    income: location.pathname.startsWith('/admin/income'),
    payouts: location.pathname.startsWith('/admin/payouts') || location.pathname.startsWith('/admin/settlements'),
  });

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const closeMobile = () => {
    if (setIsMobileOpen) setIsMobileOpen(false);
  };

  // Modern Luxury Light Active and Inactive Item Styles
  const navItemClass = (isActive) =>
    `group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans transition-all duration-200 cursor-pointer ${
      isActive
        ? 'bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 text-amber-950 font-bold border border-amber-300/70 shadow-xs'
        : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100/70 font-medium'
    }`;

  const subNavItemClass = (isActive) =>
    `block py-1.5 px-3 rounded-lg transition-all font-sans text-xs ${
      isActive
        ? 'text-[#875E0A] font-bold bg-[#FAF3E0] border-l-2 border-[#D4AF37] -ml-[1px] pl-2.5 rounded-r-lg'
        : 'text-stone-500 hover:text-stone-950 hover:bg-stone-100/70 font-medium'
    }`;

  const groupHeaderClass = (isGroupActive) =>
    `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans transition-all cursor-pointer ${
      isGroupActive
        ? 'text-stone-950 bg-stone-100/80 font-bold'
        : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100/70 font-medium'
    }`;

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden backdrop-blur-xs"
          onClick={closeMobile}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-white text-stone-800 flex flex-col justify-between transition-all duration-300 select-none border-r border-[#EAE5DD] shadow-[2px_0_20px_rgba(0,0,0,0.02)] ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Desktop Collapse / Expand Toggle on the vertical divider line */}
        <button
          type="button"
          onClick={() => setIsCollapsed && setIsCollapsed(!isCollapsed)}
          aria-label={isCollapsed ? 'Open sidebar' : 'Close sidebar'}
          title={isCollapsed ? 'Open sidebar' : 'Close sidebar'}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-full bg-white border border-[#EAE5DD] shadow-sm text-slate-600 hover:text-[#131A2E] hover:bg-slate-50 transition-colors cursor-pointer absolute -right-3.5 top-[18px] z-50"
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftClose className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Brand Header */}
        <div>
          <div className={`h-16 flex items-center border-b border-[#EAE5DD] bg-white ${isCollapsed ? 'px-3 justify-center' : 'px-5 justify-between'}`}>
            <div className="flex items-center gap-2.5">
              {isCollapsed ? (
                <img
                  src="/images/everkart-icon.png"
                  alt="Everkart"
                  className="w-7 h-7 object-contain"
                />
              ) : (
                <div className="flex flex-col">
                  <EverkartLogo variant="dark" className="!h-[32px] w-auto" />
                  <span className="text-[9.5px] tracking-widest text-[#1F5FD6] uppercase font-bold mt-0.5 block">
                    Admin Terminal
                  </span>
                </div>
              )}
            </div>

            {/* Mobile close button */}
            <button
              type="button"
              onClick={closeMobile}
              className="lg:hidden p-1.5 text-stone-400 hover:text-stone-900 rounded-lg hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Links List */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-8.5rem)] scrollbar-thin scrollbar-thumb-stone-200">
            {/* 1. Dashboard */}
            <NavLink
              to="/admin/dashboard"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <LayoutDashboard className={`w-[18px] h-[18px] shrink-0 transition-colors ${isActive ? 'text-[#B7950B]' : 'text-stone-400 group-hover:text-stone-700'}`} />
                    {!isCollapsed && <span>Dashboard</span>}
                  </div>
                  {!isCollapsed && isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  )}
                </>
              )}
            </NavLink>

            {/* 2. Vendors (Collapsible) */}
            <div>
              <button
                type="button"
                onClick={() => toggleGroup('vendors')}
                className={groupHeaderClass(location.pathname.startsWith('/admin/vendors'))}
              >
                <div className="flex items-center gap-3">
                  <Store className={`w-[18px] h-[18px] shrink-0 ${location.pathname.startsWith('/admin/vendors') ? 'text-[#B7950B]' : 'text-stone-400'}`} />
                  {!isCollapsed && <span>Vendors</span>}
                </div>
                {!isCollapsed && (
                  openGroups.vendors ? (
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  )
                )}
              </button>

              {!isCollapsed && openGroups.vendors && (
                <div className="pl-6 pr-2 py-1 space-y-1 border-l border-stone-200 ml-4 my-1">
                  <NavLink
                    to="/admin/vendors"
                    end
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    All Vendors
                  </NavLink>
                  <NavLink
                    to="/admin/vendors/kyc"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    Approve KYC
                  </NavLink>
                  <NavLink
                    to="/admin/vendors/products"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    Approve Vendor Products
                  </NavLink>
                </div>
              )}
            </div>

            {/* 3. Promoters (Collapsible) */}
            <div>
              <button
                type="button"
                onClick={() => toggleGroup('promoters')}
                className={groupHeaderClass(location.pathname.startsWith('/admin/promoters'))}
              >
                <div className="flex items-center gap-3">
                  <Users className={`w-[18px] h-[18px] shrink-0 ${location.pathname.startsWith('/admin/promoters') ? 'text-[#B7950B]' : 'text-stone-400'}`} />
                  {!isCollapsed && <span>Promoters</span>}
                </div>
                {!isCollapsed && (
                  openGroups.promoters ? (
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  )
                )}
              </button>

              {!isCollapsed && openGroups.promoters && (
                <div className="pl-6 pr-2 py-1 space-y-1 border-l border-stone-200 ml-4 my-1">
                  <NavLink
                    to="/admin/promoters"
                    end
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    All Promoters
                  </NavLink>
                  <NavLink
                    to="/admin/promoters/pan"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    Approve Promoter PAN
                  </NavLink>
                </div>
              )}
            </div>

            {/* 4. Influencers (Collapsible - matching Vendors pattern) */}
            <div>
              <button
                type="button"
                onClick={() => toggleGroup('influencers')}
                className={groupHeaderClass(location.pathname.startsWith('/admin/influencers'))}
              >
                <div className="flex items-center gap-3">
                  <Star className={`w-[18px] h-[18px] shrink-0 ${location.pathname.startsWith('/admin/influencers') ? 'text-[#B7950B]' : 'text-stone-400'}`} />
                  {!isCollapsed && <span>Influencers</span>}
                </div>
                {!isCollapsed && (
                  openGroups.influencers ? (
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  )
                )}
              </button>

              {!isCollapsed && openGroups.influencers && (
                <div className="pl-6 pr-2 py-1 space-y-1 border-l border-stone-200 ml-4 my-1">
                  <NavLink
                    to="/admin/influencers"
                    end
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    All Influencers
                  </NavLink>
                  <NavLink
                    to="/admin/influencers/kyc"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    KYC Approved Influencer
                  </NavLink>
                  <NavLink
                    to="/admin/influencers/videos"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    Influencer Videos
                  </NavLink>
                </div>
              )}
            </div>

            {/* 5. Users & Access (Collapsible) */}
            <div>
              <button
                type="button"
                onClick={() => toggleGroup('users')}
                className={groupHeaderClass(location.pathname.startsWith('/admin/users') || location.pathname.startsWith('/admin/subadmin'))}
              >
                <div className="flex items-center gap-3">
                  <UserCheck className={`w-[18px] h-[18px] shrink-0 ${(location.pathname.startsWith('/admin/users') || location.pathname.startsWith('/admin/subadmin')) ? 'text-[#B7950B]' : 'text-stone-400'}`} />
                  {!isCollapsed && <span>Users & Staff</span>}
                </div>
                {!isCollapsed && (
                  openGroups.users ? (
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  )
                )}
              </button>

              {!isCollapsed && openGroups.users && (
                <div className="pl-6 pr-2 py-1 space-y-1 border-l border-stone-200 ml-4 my-1">
                  <NavLink
                    to="/admin/users"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    All Users
                  </NavLink>
                  <NavLink
                    to="/admin/subadmins"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    Sub-Admins & Staff
                  </NavLink>
                </div>
              )}
            </div>

            {/* 6. Category */}
            <NavLink
              to="/admin/categories"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Grid className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#B7950B]' : 'text-stone-400 group-hover:text-stone-700'}`} />
                    {!isCollapsed && <span>Category</span>}
                  </div>
                  {!isCollapsed && isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  )}
                </>
              )}
            </NavLink>

            {/* 7. Subcategory */}
            <NavLink
              to="/admin/subcategories"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Layers className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#B7950B]' : 'text-stone-400 group-hover:text-stone-700'}`} />
                    {!isCollapsed && <span>Subcategory</span>}
                  </div>
                  {!isCollapsed && isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  )}
                </>
              )}
            </NavLink>

            {/* 8. Products / Variant (Collapsible) */}
            <div>
              <button
                type="button"
                onClick={() => toggleGroup('products')}
                className={groupHeaderClass(location.pathname.startsWith('/admin/products'))}
              >
                <div className="flex items-center gap-3">
                  <Box className={`w-[18px] h-[18px] shrink-0 ${location.pathname.startsWith('/admin/products') ? 'text-[#B7950B]' : 'text-stone-400'}`} />
                  {!isCollapsed && <span>Products / Variant</span>}
                </div>
                {!isCollapsed && (
                  openGroups.products ? (
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  )
                )}
              </button>

              {!isCollapsed && openGroups.products && (
                <div className="pl-6 pr-2 py-1 space-y-1 border-l border-stone-200 ml-4 my-1">
                  <NavLink
                    to="/admin/products"
                    end
                    onClick={closeMobile}
                    className={({ isActive }) =>
                      subNavItemClass(isActive && !location.search.includes('filter=featured') && !location.search.includes('filter=luxury'))
                    }
                  >
                    All Products
                  </NavLink>
                  <NavLink
                    to="/admin/products?filter=featured"
                    onClick={closeMobile}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition-all font-sans text-xs ${
                        location.search.includes('filter=featured')
                          ? 'text-[#875E0A] font-bold bg-[#FAF3E0] border-l-2 border-[#D4AF37] -ml-[1px] pl-2.5 rounded-r-lg'
                          : 'text-stone-500 hover:text-stone-950 hover:bg-stone-100/70 font-medium'
                      }`
                    }
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#B7950B]" />
                    <span>Featured Spotlight</span>
                  </NavLink>
                  <NavLink
                    to="/admin/products?filter=luxury"
                    onClick={closeMobile}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition-all font-sans text-xs ${
                        location.search.includes('filter=luxury')
                          ? 'text-[#875E0A] font-bold bg-[#FAF3E0] border-l-2 border-[#D4AF37] -ml-[1px] pl-2.5 rounded-r-lg'
                          : 'text-stone-500 hover:text-stone-950 hover:bg-stone-100/70 font-medium'
                      }`
                    }
                  >
                    <Crown className="w-3.5 h-3.5 text-[#B7950B]" />
                    <span>Luxury Store</span>
                  </NavLink>
                  <NavLink
                    to="/admin/products?filter=gift"
                    onClick={closeMobile}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition-all font-sans text-xs ${
                        location.search.includes('filter=gift')
                          ? 'text-pink-700 font-bold bg-pink-50 border-l-2 border-pink-500 -ml-[1px] pl-2.5 rounded-r-lg'
                          : 'text-stone-500 hover:text-stone-950 hover:bg-stone-100/70 font-medium'
                      }`
                    }
                  >
                    <Gift className="w-3.5 h-3.5 text-pink-600" />
                    <span>Gift Guide Items</span>
                  </NavLink>
                  <NavLink
                    to="/admin/products/variants"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    Product Variants
                  </NavLink>
                  <NavLink
                    to="/admin/products/best-sellers"
                    onClick={closeMobile}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition-all font-sans text-xs ${
                        isActive
                          ? 'text-[#875E0A] font-bold bg-[#FAF3E0] border-l-2 border-[#D4AF37] -ml-[1px] pl-2.5 rounded-r-lg'
                          : 'text-stone-500 hover:text-stone-950 hover:bg-stone-100/70 font-medium'
                      }`
                    }
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-500" />
                    <span>Best Sellers</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* 9. Income Distribution (Collapsible) */}
            <div>
              <button
                type="button"
                onClick={() => toggleGroup('income')}
                className={groupHeaderClass(location.pathname.startsWith('/admin/income'))}
              >
                <div className="flex items-center gap-3">
                  <PieChart className={`w-[18px] h-[18px] shrink-0 ${location.pathname.startsWith('/admin/income') ? 'text-[#B7950B]' : 'text-stone-400'}`} />
                  {!isCollapsed && <span>Income Distribution</span>}
                </div>
                {!isCollapsed && (
                  openGroups.income ? (
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  )
                )}
              </button>

              {!isCollapsed && openGroups.income && (
                <div className="pl-6 pr-2 py-1 space-y-1 border-l border-stone-200 ml-4 my-1">
                  <NavLink
                    to="/admin/income-distribution"
                    onClick={closeMobile}
                    className={({ isActive }) => subNavItemClass(isActive)}
                  >
                    Three-Level Income
                  </NavLink>
                </div>
              )}
            </div>

            {/* 10. Payout / Settlement */}
            <NavLink
              to="/admin/payouts"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive || location.pathname === '/admin/settlements')}
            >
              {({ isActive }) => {
                const active = isActive || location.pathname === '/admin/settlements';
                return (
                  <>
                    <div className="flex items-center gap-3">
                      <Wallet className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#B7950B]' : 'text-stone-400 group-hover:text-stone-700'}`} />
                      {!isCollapsed && <span>Payout / Settlement</span>}
                    </div>
                    {!isCollapsed && active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                    )}
                  </>
                );
              }}
            </NavLink>

            {/* 11. Orders (Live API) */}
            <NavLink
              to="/admin/orders"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <ShoppingBag className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#B7950B]' : 'text-stone-400 group-hover:text-stone-700'}`} />
                    {!isCollapsed && <span>Orders</span>}
                  </div>
                  {!isCollapsed && isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  )}
                </>
              )}
            </NavLink>

            {/* 12. Shipments & Tracking */}
            <NavLink
              to="/admin/shipments"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Truck className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#B7950B]' : 'text-stone-400 group-hover:text-stone-700'}`} />
                    {!isCollapsed && <span>Shipments & Tracking</span>}
                  </div>
                  {!isCollapsed && isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  )}
                </>
              )}
            </NavLink>

            {/* 13. Customer Reviews Moderation */}
            <NavLink
              to="/admin/reviews"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Star className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#B7950B] fill-[#B7950B]/20' : 'text-stone-400 group-hover:text-stone-700'}`} />
                    {!isCollapsed && <span>Customer Reviews</span>}
                  </div>
                  {!isCollapsed && isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  )}
                </>
              )}
            </NavLink>

            {/* 14. Coupon Management */}
            <NavLink
              to="/admin/coupons"
              onClick={closeMobile}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Ticket className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#B7950B]' : 'text-stone-400 group-hover:text-stone-700'}`} />
                    {!isCollapsed && <span>Coupons</span>}
                  </div>
                  {!isCollapsed && isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  )}
                </>
              )}
            </NavLink>
          </nav>
        </div>

        {/* Bottom Storefront Shortcut */}
        <div className="p-3 border-t border-[#EAE5DD] bg-[#FAF8F5]/60">
          <NavLink
            to="/"
            target="_blank"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-sans font-bold text-stone-800 bg-white border border-[#EAE5DD] hover:border-[#D4AF37]/50 hover:bg-[#FAF8F5] transition-all shadow-xs"
          >
            <Sparkles className="w-4 h-4 text-[#B7950B] shrink-0" />
            {!isCollapsed && (
              <span className="flex items-center justify-between w-full">
                <span>Live Storefront</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-stone-400" />
              </span>
            )}
          </NavLink>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
