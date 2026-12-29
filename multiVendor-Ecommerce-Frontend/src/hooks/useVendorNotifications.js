// src/hooks/useVendorNotifications.js
import { useState, useMemo, useEffect } from 'react';
import { onForegroundMessage } from '../utils/messagePermisson';

/**
 * useVendorNotifications
 *
 * Hook to manage vendor notifications state and unread count via Firebase.
 */
export const useVendorNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading] = useState(false);
  const [error] = useState(null);

  useEffect(() => {
    let unsubscribe = null;
    let isMounted = true;

    onForegroundMessage((payload) => {
      if (!isMounted) return;
      const newNotif = {
        id: payload.messageId || String(Date.now()),
        title: payload.notification?.title || payload.data?.title || 'New Notification',
        body: payload.notification?.body || payload.data?.body || '',
        createdAt: new Date().toISOString(),
        isRead: false,
        data: payload.data || {},
      };
      setNotifications((prev) => [newNotif, ...prev]);
    })
      .then((unsub) => {
        if (typeof unsub === 'function') {
          unsubscribe = unsub;
        }
      })
      .catch((err) => {
        console.warn('Firebase notification listener error:', err);
      });

    return () => {
      isMounted = false;
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.isRead).length;
  }, [notifications]);

  return {
    items: notifications,
    unreadCount,
    loading,
    error,
  };
};

export default useVendorNotifications;

