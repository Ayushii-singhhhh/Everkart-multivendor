// src/utils/notificationSystem.js

/**
 * Universal In-App Notification System
 * Handles persistent in-app notifications for:
 * - Vendors (e.g., new sub-order received, stock received at admin warehouse, order dispatched)
 * - Admin (e.g., new parent order placed, vendor sent stock to warehouse)
 * - Customer (e.g., order confirmed, order dispatched from warehouse, delivered)
 */

const STORAGE_KEYS = {
  ADMIN: 'admin_inapp_notifications',
  VENDOR: (vendorId) => `vendor_inapp_notifications_${vendorId || 'default'}`,
  CUSTOMER: 'customer_inapp_notifications',
};

export const addNotification = ({
  role = 'vendor', // 'vendor' | 'admin' | 'customer'
  recipientId = null, // vendorId or userId
  title,
  message,
  orderId,
  subOrderId = null,
  type = 'info', // 'info' | 'success' | 'warning' | 'alert'
  metadata = {},
}) => {
  try {
    const key =
      role === 'admin'
        ? STORAGE_KEYS.ADMIN
        : role === 'customer'
        ? STORAGE_KEYS.CUSTOMER
        : STORAGE_KEYS.VENDOR(recipientId);

    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    const newNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role,
      recipientId,
      title,
      message,
      orderId,
      subOrderId,
      type,
      metadata,
      createdAt: new Date().toISOString(),
      isRead: false,
    };

    existing.unshift(newNotification);
    localStorage.setItem(key, JSON.stringify(existing.slice(0, 100)));

    // Emit browser custom event for live reactive UI updates
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('vendora_notification', {
          detail: newNotification,
        })
      );
    }

    return newNotification;
  } catch (err) {
    console.warn('Failed to add in-app notification:', err);
    return null;
  }
};

export const getNotifications = (role = 'vendor', recipientId = null) => {
  try {
    const key =
      role === 'admin'
        ? STORAGE_KEYS.ADMIN
        : role === 'customer'
        ? STORAGE_KEYS.CUSTOMER
        : STORAGE_KEYS.VENDOR(recipientId);

    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch (_) {
    return [];
  }
};

export const markNotificationRead = (role, recipientId, notificationId) => {
  try {
    const key =
      role === 'admin'
        ? STORAGE_KEYS.ADMIN
        : role === 'customer'
        ? STORAGE_KEYS.CUSTOMER
        : STORAGE_KEYS.VENDOR(recipientId);

    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    const updated = existing.map((n) =>
      n.id === notificationId ? { ...n, isRead: true } : n
    );
    localStorage.setItem(key, JSON.stringify(updated));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vendora_notification_read'));
    }
  } catch (_) {}
};

export const clearNotifications = (role, recipientId) => {
  try {
    const key =
      role === 'admin'
        ? STORAGE_KEYS.ADMIN
        : role === 'customer'
        ? STORAGE_KEYS.CUSTOMER
        : STORAGE_KEYS.VENDOR(recipientId);

    localStorage.removeItem(key);
  } catch (_) {}
};

