// src/pages/vendor/Notifications.jsx
import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppSelector } from '../../hooks/reduxHooks';
import { useRoleNotifications } from '../../hooks/useRoleNotifications';
import {
  Bell,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Package,
  Boxes,
  Trash2,
  Check,
  Search,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toast } from '../../context/ToastContext';

const classifyNotification = (n) => {
  const text = `${n.type || ''} ${n.title || ''} ${n.message || ''}`.toLowerCase();
  if (text.includes('kyc') || text.includes('compliance') || text.includes('reject') && text.includes('bank')) {
    return { category: 'compliance', defaultLink: '/vendor/kyc', defaultText: 'View KYC' };
  }
  if (text.includes('order') || text.includes('ord-') || text.includes('shipment') || text.includes('dispatch')) {
    return { category: 'order', defaultLink: '/vendor/orders', defaultText: 'View Order' };
  }
  if (text.includes('product') || text.includes('luxury') || text.includes('catalog') || text.includes('approved')) {
    return { category: 'product', defaultLink: '/vendor/inventory', defaultText: 'View Inventory' };
  }
  if (text.includes('payout') || text.includes('wallet') || text.includes('settlement')) {
    return { category: 'finance', defaultLink: '/vendor/settlements', defaultText: 'View Payouts' };
  }
  return { category: 'system', defaultLink: null, defaultText: 'Review' };
};

export const VendorNotifications = () => {
  const navigate = useNavigate();
  const kyc = useAppSelector((state) => state.vendor?.kyc);

  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'UNREAD' | 'ORDERS' | 'PRODUCTS' | 'COMPLIANCE'
  const [searchTerm, setSearchTerm] = useState('');

  const {
    notifications: apiNotifications,
    unreadCount: apiUnreadCount,
    loading,
    soundMuted,
    toggleSoundMute,
    refresh,
    markAsRead,
    markAllAsRead: markAllApiRead,
    deleteNotification: deleteApiNotification,
  } = useRoleNotifications({ enabled: true, limit: 50 });

  const notifications = useMemo(() => {
    const kycAlerts = [];
    if (kyc?.bank?.status === 'rejected') {
      const reason = kyc.bank.rejectionReason || 'Account no is wrong';
      kycAlerts.push({
        id: 'notif-kyc-bank-rejected',
        category: 'compliance',
        severity: 'critical',
        title: 'KYC Bank Details Rejected',
        message: `Your settlement bank details were rejected by the compliance auditor: "${reason}". Please update and re-submit your bank account details to unlock payouts.`,
        section: 'Settlement Bank Account',
        reason,
        time: 'Action Required',
        unread: true,
        actionLink: '/vendor/kyc?action=fix-bank',
        actionText: 'Fix Bank Details',
        isLocalAlert: true,
      });
    }
    if (kyc?.pan?.status === 'rejected') {
      const reason = kyc.pan.rejectionReason || 'Document illegible';
      kycAlerts.push({
        id: 'notif-kyc-pan-rejected',
        category: 'compliance',
        severity: 'critical',
        title: 'KYC PAN Document Rejected',
        message: `Your PAN proof was rejected: "${reason}". Please upload a clear photo/scan.`,
        section: 'PAN Identification',
        reason,
        time: 'Action Required',
        unread: true,
        actionLink: '/vendor/kyc?action=resubmit',
        actionText: 'Re-upload PAN',
        isLocalAlert: true,
      });
    }

    const mappedApi = apiNotifications.map((n) => {
      const info = classifyNotification(n);
      return {
        ...n,
        category: info.category,
        time: n.createdAt
          ? new Date(n.createdAt).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Recent',
        actionLink: n.actionLink || info.defaultLink,
        actionText: n.actionLink ? 'View Details' : info.defaultText,
      };
    });

    return [...kycAlerts, ...mappedApi];
  }, [kyc, apiNotifications]);

  const markAllAsRead = () => {
    markAllApiRead();
    toast.success('All notifications marked as read.');
  };

  const handleNotificationClick = (item) => {
    if (!item.isLocalAlert && item.unread) {
      markAsRead(item.id);
    }
    if (item.actionLink) {
      navigate(item.actionLink);
    }
  };

  const handleDelete = (e, item) => {
    e.stopPropagation();
    if (item.isLocalAlert) return;
    deleteApiNotification(item.id);
    toast.success('Notification removed');
  };

  const unreadCount = apiUnreadCount + notifications.filter((n) => n.isLocalAlert && n.unread).length;
  const criticalCount = notifications.filter((n) => n.severity === 'critical').length;
  const ordersCount = notifications.filter((n) => n.category === 'order').length;
  const productsCount = notifications.filter((n) => n.category === 'product').length;
  const complianceCount = notifications.filter((n) => n.category === 'compliance').length;

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'UNREAD' && !n.unread) return false;
    if (filter === 'COMPLIANCE' && n.category !== 'compliance') return false;
    if (filter === 'ORDERS' && n.category !== 'order') return false;
    if (filter === 'PRODUCTS' && n.category !== 'product') return false;

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        String(n.title || '').toLowerCase().includes(q) ||
        String(n.message || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const renderCategoryIcon = (item) => {
    if (item.severity === 'critical') return <AlertTriangle className="w-5 h-5 text-white" />;
    if (item.category === 'order') return <Package className="w-5 h-5 text-blue-600" />;
    if (item.category === 'product') return <Boxes className="w-5 h-5 text-emerald-600" />;
    if (item.category === 'finance') return <CreditCard className="w-5 h-5 text-amber-600" />;
    if (item.category === 'compliance') return <ShieldCheck className="w-5 h-5 text-[#0F766E]" />;
    return <Bell className="w-5 h-5 text-slate-600" />;
  };

  const getIconBoxStyle = (item) => {
    if (item.severity === 'critical') return 'bg-rose-600 text-white';
    if (item.category === 'order') return 'bg-blue-50 text-blue-600 border border-blue-200/70';
    if (item.category === 'product') return 'bg-emerald-50 text-emerald-600 border border-emerald-200/70';
    if (item.category === 'finance') return 'bg-amber-50 text-amber-600 border border-amber-200/70';
    if (item.category === 'compliance') return 'bg-[#E6F7F6] text-[#0F766E] border border-[#0EA5A4]/20';
    return 'bg-stone-100 text-slate-600 border border-stone-200';
  };

  return (
    <div className="space-y-4 font-sans text-[#0F172A] antialiased pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
        <div>
          <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block mb-0.5">
            Merchant Communication Ledger
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2.5 flex-wrap">
            <span>Vendor Notifications</span>
            {unreadCount > 0 && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                {unreadCount} Unread
              </span>
            )}
            {criticalCount > 0 && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Action Required</span>
              </span>
            )}
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Real-time order alerts, product approvals, compliance clearance updates, and settlement notifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSoundMute}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer ${
              soundMuted
                ? 'bg-stone-100 text-slate-500 border-stone-200'
                : 'bg-white text-[#0F766E] border-[#E5E9F0] hover:bg-[#F0FDFA]'
            }`}
            title={soundMuted ? 'Unmute notification sound' : 'Sound enabled (click to mute)'}
          >
            {soundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{soundMuted ? 'Muted' : 'Sound On'}</span>
          </button>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-[#E5E9F0] hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0F766E]' : 'text-slate-500'}`} />
            <span>Refresh</span>
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-[#E5E9F0] hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Mark all as read</span>
            </button>
          )}
          <Link
            to="/vendor/kyc"
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>KYC Portal</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
          {[
            { id: 'ALL', label: `All (${notifications.length})` },
            { id: 'UNREAD', label: `Unread (${unreadCount})` },
            { id: 'ORDERS', label: `Orders (${ordersCount})`, icon: Package },
            { id: 'PRODUCTS', label: `Products (${productsCount})`, icon: Boxes },
            { id: 'COMPLIANCE', label: `Compliance & KYC (${complianceCount})`, icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl font-bold cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                  active
                    ? 'bg-[#FF5A00] text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-[#E5E9F0] hover:bg-stone-50'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search notifications..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-[#E5E9F0] rounded-xl focus:outline-none focus:border-[#0F766E] transition-colors shadow-2xs"
          />
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-[#E5E9F0] space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
              <Bell className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">No notifications in this view</p>
            <p className="text-xs text-slate-400">
              {searchTerm
                ? `No notifications match "${searchTerm}".`
                : 'All alerts, order updates, and compliance notices will appear here.'}
            </p>
          </div>
        ) : (
          filteredNotifications.map((item) => {
            const isCritical = item.severity === 'critical';
            return (
              <div
                key={item.id}
                onClick={() => handleNotificationClick(item)}
                className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative font-sans ${
                  isCritical
                    ? 'bg-rose-50/70 border-2 border-rose-400 hover:bg-rose-50 shadow-sm'
                    : item.unread
                    ? 'bg-white border-[#0EA5A4]/40 hover:border-[#0EA5A4] shadow-xs'
                    : 'bg-white border-[#E5E9F0] hover:bg-stone-50/70'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${getIconBoxStyle(
                        item
                      )}`}
                    >
                      {renderCategoryIcon(item)}
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <h3
                          className={`text-sm font-bold leading-tight ${
                            isCritical ? 'text-rose-950' : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </h3>
                        {isCritical && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white shadow-2xs">
                            Rejected • Action Required
                          </span>
                        )}
                        {item.unread && (
                          <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            New
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xs leading-relaxed ${
                          isCritical ? 'text-rose-900 font-medium' : 'text-slate-600'
                        }`}
                      >
                        {item.message}
                      </p>

                      {item.reason && (
                        <div className="p-3 rounded-xl bg-white/80 border border-rose-300 text-xs text-rose-950 space-y-1 mt-2">
                          <div className="flex items-center gap-1.5 font-bold text-rose-700 uppercase tracking-wide text-[10.5px]">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            <span>Official Auditor Rejection Feedback</span>
                          </div>
                          <p className="font-semibold text-rose-900">&ldquo;{item.reason}&rdquo;</p>
                          <p className="text-[11px] text-rose-700">
                            Affected Section: <span className="font-semibold">{item.section}</span>
                          </p>
                        </div>
                      )}

                      <div className="flex items-center gap-3 pt-0.5 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{item.time}</span>
                        </span>
                        {item.section && <span>• {item.section}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {item.unread && !item.isLocalAlert && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(item.id);
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#0F766E] bg-[#E6F7F6] hover:bg-[#d4f2f0] transition-colors cursor-pointer"
                        title="Mark as read"
                      >
                        Mark read
                      </button>
                    )}

                    {item.actionLink && (
                      <Link
                        to={item.actionLink}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!item.isLocalAlert && item.unread) markAsRead(item.id);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-xs ${
                          isCritical
                            ? 'bg-rose-600 hover:bg-rose-700 text-white active:scale-95'
                            : 'bg-[#FF5A00] hover:bg-[#E04F00] text-white'
                        }`}
                      >
                        <span>{item.actionText || 'Review'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}

                    {!item.isLocalAlert && (
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, item)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                        title="Delete notification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default VendorNotifications;
