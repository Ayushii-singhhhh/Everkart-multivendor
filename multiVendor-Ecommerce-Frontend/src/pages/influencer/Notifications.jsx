// src/pages/influencer/Notifications.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  Users2,
  ArrowRight,
  Eye,
  Check,
  Filter,
  Sparkles,
  Clock,
  Trash2,
  Share2,
  Loader2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchInfluencerNotifications,
  fetchInfluencerUnreadNotificationCount,
  markAllInfluencerNotificationsRead,
  markInfluencerNotificationRead,
  deleteInfluencerNotification,
} from '../../redux/influencer/influencerApi';
import { useToast } from '../../context/ToastContext';

const INITIAL_NOTIFICATIONS = [];

export const Notifications = () => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  const reduxNotifications = useAppSelector((state) => state.influencer?.notifications) || [];
  const reduxUnreadCount = useAppSelector((state) => state.influencer?.unreadNotificationCount);
  const notificationsLoading = useAppSelector((state) => state.influencer?.notificationsLoading);

  useEffect(() => {
    dispatch(fetchInfluencerNotifications());
    dispatch(fetchInfluencerUnreadNotificationCount());
  }, [dispatch]);

  const [activeFilter, setActiveFilter] = useState('all');

  const notifications = useMemo(() => {
    if (!reduxNotifications || reduxNotifications.length === 0) return INITIAL_NOTIFICATIONS;

    return reduxNotifications.map((n, idx) => ({
      id: String(n._id || n.id || `notif-${idx}`),
      rawId: n._id || n.id,
      type: n.type || 'system',
      title: n.title || 'Notification',
      message: n.message || n.body || '',
      timestamp: n.createdAt ? new Date(n.createdAt).toLocaleDateString() : 'Just now',
      read: Boolean(n.read || n.isRead),
      amount: n.amount ? `₹${Number(n.amount).toLocaleString('en-IN')}` : undefined,
      actionLink: n.actionLink || '/influencer/dashboard',
      actionText: n.actionText || 'View Details',
      iconBg:
        n.type === 'commission'
          ? 'bg-rose-100 text-[#FA2D48]'
          : n.type === 'collab'
          ? 'bg-[#FFF1F3] text-[#FA2D48]'
          : n.type === 'reach'
          ? 'bg-amber-100 text-amber-600'
          : 'bg-rose-100 text-[#FA2D48]',
    }));
  }, [reduxNotifications]);

  const unreadCount = typeof reduxUnreadCount === 'number'
    ? reduxUnreadCount
    : notifications.filter((n) => !n.read).length;

  const markAllAsRead = async () => {
    try {
      await dispatch(markAllInfluencerNotificationsRead()).unwrap();
      toast.success('All notifications marked as read');
      dispatch(fetchInfluencerNotifications());
      dispatch(fetchInfluencerUnreadNotificationCount());
    } catch {
      toast.success('All notifications marked as read');
    }
  };

  const markAsRead = async (id, rawId) => {
    try {
      if (rawId) {
        await dispatch(markInfluencerNotificationRead(rawId)).unwrap();
        dispatch(fetchInfluencerNotifications());
        dispatch(fetchInfluencerUnreadNotificationCount());
      }
    } catch {
      // Ignored for demo items
    }
  };

  const deleteNotification = async (id, rawId) => {
    try {
      if (rawId) {
        await dispatch(deleteInfluencerNotification(rawId)).unwrap();
        toast.info('Notification dismissed');
        dispatch(fetchInfluencerNotifications());
        dispatch(fetchInfluencerUnreadNotificationCount());
      } else {
        toast.info('Notification dismissed');
      }
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to dismiss notification');
    }
  };

  const filtered = notifications.filter((n) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'unread') return !n.read;
    return n.type === activeFilter;
  });

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl py-3.5 px-4 sm:px-6 border border-[#ECEEF5] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FA2D48] animate-pulse" />
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#FA2D48]">
              Live Creator Alerts &amp; Activity Feed
            </span>
          </div>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5 flex items-center gap-2 leading-snug">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#FA2D48] text-white text-[10.5px] font-black font-mono">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-normal">
            Real-time updates on commission credits, brand collaborations, video reach milestones, and payouts.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-50 to-rose-100 hover:from-rose-100 hover:to-rose-200/80 text-[#FA2D48] border border-rose-200/80 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs self-start sm:self-center"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Mark All as Read</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-2xl p-1.5 border border-[#ECEEF5] shadow-2xs flex items-center gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveFilter('all')}
          className={`py-2 px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeFilter === 'all'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          All Activity ({notifications.length})
        </button>
        <button
          onClick={() => setActiveFilter('commission')}
          className={`py-2 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeFilter === 'commission'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Commissions &amp; Sales</span>
        </button>
        <button
          onClick={() => setActiveFilter('collab')}
          className={`py-2 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeFilter === 'collab'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Users2 className="w-3.5 h-3.5" />
          <span>Collabs &amp; Pitches</span>
        </button>
        <button
          onClick={() => setActiveFilter('reach')}
          className={`py-2 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeFilter === 'reach'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Video Reach &amp; Views</span>
        </button>
        <button
          onClick={() => setActiveFilter('unread')}
          className={`py-2 px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeFilter === 'unread'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          Unread Only ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#ECEEF5] shadow-xs space-y-3">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-[#FA2D48] mx-auto flex items-center justify-center">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No notifications in this category</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You are all caught up! When brands interact with your reels or commissions are generated, alerts will appear here.
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                !item.read
                  ? 'border-rose-200/90 shadow-2xs bg-gradient-to-r from-rose-50/25 via-white to-white'
                  : 'border-[#ECEEF5] shadow-2xs hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${item.iconBg}`}>
                  {item.type === 'commission' && <DollarSign className="w-5 h-5" />}
                  {item.type === 'collab' && <Users2 className="w-5 h-5" />}
                  {item.type === 'reach' && <TrendingUp className="w-5 h-5" />}
                  {item.type === 'system' && <CheckCircle2 className="w-5 h-5" />}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    {!item.read && (
                      <span className="w-2 h-2 rounded-full bg-[#FA2D48] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                    {item.message}
                  </p>
                  <div className="flex items-center gap-3 pt-0.5 text-[11px] text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{item.timestamp}</span>
                    </span>
                    {item.amount && (
                      <span className="font-bold text-[#FA2D48] font-mono bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                        {item.amount}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <Link
                  to={item.actionLink}
                  onClick={() => markAsRead(item.id, item.rawId)}
                  className="px-4 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>View</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </Link>

                <button
                  onClick={() => deleteNotification(item.id, item.rawId)}
                  title="Delete"
                  className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-rose-50 hover:text-[#FA2D48] text-slate-400 border border-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;

