// src/utils/messagePermisson.js
import { getToken, onMessage } from 'firebase/messaging';
import { getMessagingInstance, VAPID_KEY } from './firebase';

/**
 * Key used to store the FCM device token in localStorage
 * Matches the application token storage conventions (auth_token, vendor_token, admin_token, etc.)
 */
export const FCM_TOKEN_KEY = 'fcm_token';

/**
 * Get stored FCM token from localStorage
 * @returns {string|null}
 */
export const getStoredFcmToken = () => {
  try {
    return localStorage.getItem(FCM_TOKEN_KEY);
  } catch (err) {
    console.error('Error reading FCM token from localStorage:', err);
    return null;
  }
};

/**
 * Store FCM token in localStorage
 * @param {string} token
 */
export const setStoredFcmToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(FCM_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(FCM_TOKEN_KEY);
    }
  } catch (err) {
    console.error('Error saving FCM token to localStorage:', err);
  }
};

/**
 * Remove stored FCM token from localStorage
 */
export const removeStoredFcmToken = () => {
  try {
    localStorage.removeItem(FCM_TOKEN_KEY);
  } catch (err) {
    console.error('Error removing FCM token from localStorage:', err);
  }
};

/**
 * Request notification permission from the user, get FCM token from Firebase,
 * and store it locally in localStorage under 'fcm_token'.
 *
 * @returns {Promise<string|null>} The generated/retrieved FCM token, or null on failure
 */
export const requestNotificationPermission = async () => {
  try {
    // 1. Verify browser supports Notifications
    if (typeof window === 'undefined' || !('Notification' in window)) {
      console.warn('[FCM] Desktop notifications are not supported in this browser.');
      return null;
    }

    // 2. Request permission if not already granted
    let permission = Notification.permission;
    if (permission !== 'granted') {
      permission = await Notification.requestPermission();
    }

    if (permission !== 'granted') {
      console.warn('[FCM] Notification permission was denied or dismissed:', permission);
      return null;
    }

    // 3. Obtain Firebase Messaging instance
    const messaging = await getMessagingInstance();
    if (!messaging) {
      console.warn('[FCM] Firebase Messaging instance could not be initialized.');
      return null;
    }

    // 4. Register or obtain Service Worker Registration for background push
    let swRegistration = undefined;
    if ('serviceWorker' in navigator) {
      try {
        swRegistration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      } catch (swErr) {
        console.warn('[FCM] ServiceWorker registration warning:', swErr?.message || swErr);
      }
    }

    // 5. Get device FCM registration token
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: swRegistration,
    });

    if (token) {
      // 6. Store locally like our auth tokens
      setStoredFcmToken(token);
      console.log('[FCM] Token obtained and saved to localStorage:', token);
      return token;
    } else {
      console.warn('[FCM] No registration token available.');
      return null;
    }
  } catch (error) {
    console.error('[FCM] Error while requesting permission or fetching token:', error);
    return null;
  }
};

/**
 * Listen for foreground notifications (when app tab is active)
 *
 * @param {Function} callback Handler receiving the message payload
 * @returns {Promise<Function|null>} Cleanup/unsubscribe function
 */
export const onForegroundMessage = async (callback) => {
  try {
    const messaging = await getMessagingInstance();
    if (!messaging) return null;

    return onMessage(messaging, (payload) => {
      console.log('[FCM] Foreground notification received:', payload);
      if (typeof callback === 'function') {
        callback(payload);
      }
    });
  } catch (error) {
    console.error('[FCM] Error setting up foreground message listener:', error);
    return null;
  }
};

export default requestNotificationPermission;

