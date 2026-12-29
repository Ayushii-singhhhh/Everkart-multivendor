// src/hooks/useRoleNotifications.js
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axiosClient from '../redux/api/axiosClient';
import { onForegroundMessage } from '../utils/messagePermisson';
import {
  initNotificationAudioUnlock,
  playNotificationSound,
  isNotificationSoundMuted,
  setNotificationSoundMuted,
} from '../utils/notificationSound';

const normalizeNotification = (n, idx = 0) => {
  if (!n || typeof n !== 'object') return null;
  const id = n._id || n.id || `notif-${idx}`;
  const isRead = Boolean(n.isRead ?? n.read ?? (n.unread === false));
  return {
    ...n,
    id,
    _id: id,
    title: n.title || n.subject || 'Notification',
    message: n.message || n.body || n.description || '',
    type: String(n.type || n.category || 'system').toLowerCase(),
    isRead,
    unread: !isRead,
    createdAt: n.createdAt || n.timestamp || new Date().toISOString(),
    actionLink: n.actionLink || n.link || n.url || n.data?.link || null,
  };
};

export const useRoleNotifications = ({ enabled = true, limit = 20, pollIntervalMs = 10000 } = {}) => {
  const [notifications, setNotifications] = useState([]);
  const [serverUnreadCount, setServerUnreadCount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [soundMuted, setSoundMuted] = useState(() => isNotificationSoundMuted());

  const hasLoadedOnceRef = useRef(false);
  const seenIdsRef = useRef(new Set());
  const prevUnreadRef = useRef(0);

  const toggleSoundMute = useCallback(() => {
    setSoundMuted((prev) => {
      const next = !prev;
      setNotificationSoundMuted(next);
      if (!next) {
        playNotificationSound({ force: true });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (enabled) {
      initNotificationAudioUnlock();
    }
  }, [enabled]);

  const fetchNotifications = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const [listRes, countRes] = await Promise.all([
        axiosClient.get('/api/notifications', {
          params: { page: 1, limit },
          skipToast: true,
          skipAuthRedirect: true,
        }).catch(() => null),
        axiosClient.get('/api/notifications/unread-count', {
          skipToast: true,
          skipAuthRedirect: true,
        }).catch(() => null),
      ]);

      let newlyArrivedUnread = false;

      if (listRes) {
        const rawList =
          listRes?.data?.items ||
          listRes?.data?.notifications ||
          listRes?.items ||
          listRes?.notifications ||
          (Array.isArray(listRes?.data) ? listRes.data : Array.isArray(listRes) ? listRes : []);
        const normalized = (Array.isArray(rawList) ? rawList : [])
          .map((item, i) => normalizeNotification(item, i))
          .filter(Boolean);

        if (hasLoadedOnceRef.current) {
          for (const item of normalized) {
            if (!seenIdsRef.current.has(item.id) && !item.isRead) {
              newlyArrivedUnread = true;
              break;
            }
          }
        }
        seenIdsRef.current = new Set(normalized.map((item) => item.id));
        setNotifications(normalized);
      }

      if (countRes) {
        const rawCount =
          countRes?.data?.unreadCount ??
          countRes?.data?.count ??
          countRes?.unreadCount ??
          countRes?.count;
        if (typeof rawCount === 'number') {
          if (hasLoadedOnceRef.current && rawCount > prevUnreadRef.current) {
            newlyArrivedUnread = true;
          }
          prevUnreadRef.current = rawCount;
          setServerUnreadCount(rawCount);
        }
      }

      if (hasLoadedOnceRef.current && newlyArrivedUnread) {
        playNotificationSound();
      }
      hasLoadedOnceRef.current = true;
    } finally {
      setLoading(false);
    }
  }, [enabled, limit]);

  useEffect(() => {
    if (!enabled) {
      setNotifications([]);
      setServerUnreadCount(0);
      return;
    }

    fetchNotifications();

    const interval = pollIntervalMs > 0
      ? setInterval(() => {
          fetchNotifications();
        }, pollIntervalMs)
      : null;

    let unsubscribe = null;
    let mounted = true;
    onForegroundMessage((payload) => {
      if (!mounted) return;
      const incoming = normalizeNotification({
        id: payload.messageId || String(Date.now()),
        title: payload.notification?.title || payload.data?.title || 'New Notification',
        message: payload.notification?.body || payload.data?.body || '',
        isRead: false,
        createdAt: new Date().toISOString(),
        data: payload.data || {},
      });
      if (incoming) {
        seenIdsRef.current.add(incoming.id);
        setNotifications((prev) => [incoming, ...prev]);
        setServerUnreadCount((c) => {
          const next = typeof c === 'number' ? c + 1 : 1;
          prevUnreadRef.current = next;
          return next;
        });
        playNotificationSound();
      }
    })
      .then((unsub) => {
        if (typeof unsub === 'function') unsubscribe = unsub;
      })
      .catch(() => {});

    return () => {
      mounted = false;
      if (interval) clearInterval(interval);
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [enabled, pollIntervalMs, fetchNotifications]);

  const markAsRead = useCallback(async (id) => {
    if (!id) return;
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true, unread: false } : n))
    );
    setServerUnreadCount((c) => (typeof c === 'number' && c > 0 ? c - 1 : c));
    try {
      await axiosClient.patch(`/api/notifications/${id}/read`, {}, {
        skipToast: true,
        skipAuthRedirect: true,
      });
    } catch (_) {}
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, unread: false })));
    setServerUnreadCount(0);
    try {
      await axiosClient.patch('/api/notifications/read-all', {}, {
        skipToast: true,
        skipAuthRedirect: true,
      });
    } catch (_) {}
  }, []);

  const deleteNotification = useCallback(async (id) => {
    if (!id) return;
    let wasUnread = false;
    setNotifications((prev) => {
      const target = prev.find((n) => n.id === id);
      wasUnread = Boolean(target && !target.isRead);
      return prev.filter((n) => n.id !== id);
    });
    if (wasUnread) {
      setServerUnreadCount((c) => (typeof c === 'number' && c > 0 ? c - 1 : c));
    }
    try {
      await axiosClient.delete(`/api/notifications/${id}`, {
        skipToast: true,
        skipAuthRedirect: true,
      });
    } catch (_) {}
  }, []);

  const unreadCount = useMemo(() => {
    if (typeof serverUnreadCount === 'number') return serverUnreadCount;
    return notifications.filter((n) => !n.isRead).length;
  }, [serverUnreadCount, notifications]);

  return {
    notifications,
    unreadCount,
    loading,
    soundMuted,
    toggleSoundMute,
    testSound: () => playNotificationSound({ force: true }),
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };
};

export default useRoleNotifications;
