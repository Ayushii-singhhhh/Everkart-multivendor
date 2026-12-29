// src/utils/firebase.js
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, isSupported } from 'firebase/messaging';

/**
 * VAPID Public Key for Web Push Certificate
 * Default fallback is provided from client configuration.
 */
export const VAPID_KEY =
  import.meta.env.VITE_FIREBASE_VAPID_KEY ||
  'BAoxqyieNyUbrL6JHR0-SbTgE4o7nhNEgs2bdthaLs5m4P7QwZ5JTaKf1psUf6nLPBTEQrSRZLEItNPXRzbuNXk';

/**
 * Firebase Project Configuration
 * Can be overridden via environment variables (.env)
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

// Safe initialization (avoids duplicate app initialization in hot-reload or multi-module environments)
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

/**
 * Returns the Firebase Messaging instance if supported in the current browser environment.
 * Handles SSR and unsupported browsers safely.
 */
export const getMessagingInstance = async () => {
  try {
    const supported = await isSupported();
    if (supported) {
      return getMessaging(app);
    }
    console.warn('[Firebase] Messaging is not supported in this browser environment.');
    return null;
  } catch (error) {
    console.warn('[Firebase] Error checking Messaging support:', error?.message || error);
    return null;
  }
};

export default app;

