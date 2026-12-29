// src/components/layout/AdminHeader.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useRoleNotifications } from '../../hooks/useRoleNotifications';
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  LogOut,
  User,
  Shield,
  ExternalLink,
  Sparkles,
  ArrowUpRight,
  Trash2,
  RefreshCw,
} from 'lucide-react';

export const AdminHeader = ({ onToggleSidebar, onMobileToggle, globalSearch, setGlobalSearch }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const {
    notifications: adminNotifications,
    unreadCount,
    loading: loadingNotifications,
    refresh: refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useRoleNotifications({ enabled: true, limit: 20 });

  const handleLogout = () => {
    logout('ADMIN');
    navigate('/auth/admin/login');
  };

  return (
    <header className="h-16 bg-white border-b border-[#EAE5DD] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 font-sans">
      {/* Left: Hamburger and Search */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 max-w-xl">
        <button
          type="button"
          onClick={() => {
            if (window.innerWidth < 1024) {
              if (onMobileToggle) onMobileToggle();
            } else {
              if (onToggleSidebar) onToggleSidebar();
            }
          }}
          className="w-9 h-9 rounded-xl hover:bg-[#FAF8F5] flex items-center justify-center text-[#0A1128] transition-colors cursor-pointer border border-[#EAE5DD]"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Search input */}
        <div className="relative w-full max-w-md hidden sm:block">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={globalSearch || ''}
            onChange={(e) => setGlobalSearch && setGlobalSearch(e.target.value)}
            placeholder="Search orders, vendors, users, products..."
            className="w-full pl-9 pr-4 py-2 text-xs font-sans rounded-xl bg-[#FAF8F5] border border-[#EAE5DD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 focus:border-[#D4AF37] transition-all text-[#0A1128] placeholder-slate-400 font-medium"
          />
        </div>
      </div>

      {/* Right Controls: Storefront, Notifications, Admin Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick link to public luxury store */}
        <Link
          to="/"
          target="_blank"
          className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-sans font-bold text-[#0A1128] bg-white border border-[#D4AF37]/40 hover:border-[#D4AF37] hover:bg-[#FAF8F5] transition-all shadow-xs cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] fill-[#D4AF37]/20" />
          <span>Live Storefront</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
        </Link>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
            }}
            className="w-9 h-9 rounded-xl hover:bg-[#FAF8F5] border border-[#EAE5DD] flex items-center justify-center text-slate-700 transition-colors relative cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#8B0000] text-white text-[9.5px] font-bold flex items-center justify-center absolute -top-1 -right-1 shadow-xs">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-[#EAE5DD] p-3 z-50 animate-fade-in font-sans">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100 px-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#0A1128]">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={refreshNotifications}
                    className="p-1 text-slate-400 hover:text-[#0A1128] cursor-pointer"
                    title="Refresh notifications"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingNotifications ? 'animate-spin' : ''}`} />
                  </button>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="text-[10px] text-[#D4AF37] font-bold cursor-pointer hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
              </div>
              <div className="divide-y divide-stone-100 text-xs mt-1 max-h-72 overflow-y-auto">
                {adminNotifications.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    No notifications yet.
                  </div>
                ) : (
                  adminNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => markAsRead(n.id)}
                      className={`py-2.5 px-2 rounded-xl transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        n.unread ? 'bg-[#FAF8F5] hover:bg-stone-100' : 'hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className={`font-semibold truncate ${n.unread ? 'text-slate-900' : 'text-slate-500'}`}>
                          {n.title}
                        </p>
                        {n.message && (
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{n.message}</p>
                        )}
                        <span className="text-[10px] text-slate-400 mt-0.5 block">
                          {n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'Recent'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(n.id);
                        }}
                        className="p-1 text-slate-300 hover:text-rose-600 transition-colors shrink-0 cursor-pointer"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Admin Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-[#FAF8F5] transition-colors cursor-pointer border border-[#EAE5DD]"
          >
            <div className="w-7 h-7 rounded-lg bg-[#FF5A00] text-[#D4AF37] flex items-center justify-center font-sans font-bold text-xs shadow-xs">
              A
            </div>
            <div className="hidden sm:block text-left text-xs font-sans pr-1">
              <span className="font-bold text-[#0A1128] block leading-tight">Admin</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#EAE5DD] p-2 z-50 animate-fade-in font-sans text-xs">
              <div className="p-2.5 border-b border-stone-100 mb-1 bg-[#FAF8F5] rounded-xl">
                <p className="font-bold text-[#0A1128]">Super Administrator</p>
                <p className="text-[11px] text-slate-500 font-mono truncate">admin@vendora.com</p>
              </div>

              <Link
                to="/admin/dashboard"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 p-2 hover:bg-[#FAF8F5] rounded-xl text-slate-700 transition-colors font-medium"
              >
                <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Control Dashboard</span>
              </Link>

              <Link
                to="/"
                target="_blank"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 p-2 hover:bg-[#FAF8F5] rounded-xl text-slate-700 transition-colors font-medium"
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                <span>View Customer Store</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 p-2 hover:bg-rose-50 text-[#8B0000] rounded-xl transition-colors font-bold mt-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out of Terminal</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
