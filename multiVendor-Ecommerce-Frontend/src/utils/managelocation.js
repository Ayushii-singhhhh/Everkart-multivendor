// src/utils/managelocation.js

/**
 * Storage keys for location data in localStorage (stored locally like auth tokens)
 */
export const USER_LOCATION_KEY = 'user_location';
export const DELIVERY_LOCATION_KEY = 'saved_delivery_location';

/**
 * Check if browser supports Geolocation API
 * @returns {boolean}
 */
export const isGeolocationSupported = () => {
  return typeof window !== 'undefined' && 'geolocation' in navigator;
};

/**
 * Retrieve saved location object from localStorage
 * @returns {object|null}
 */
export const getStoredLocation = () => {
  try {
    const raw = localStorage.getItem(USER_LOCATION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn('[Location] Failed to read location from localStorage:', err);
    return null;
  }
};

/**
 * Save location object into localStorage and sync with saved_delivery_location
 * @param {object} locationData
 */
export const setStoredLocation = (locationData) => {
  try {
    if (!locationData) {
      localStorage.removeItem(USER_LOCATION_KEY);
      return;
    }
    localStorage.setItem(USER_LOCATION_KEY, JSON.stringify(locationData));

    // Also update saved_delivery_location for Navbar & checkout display
    const readable =
      locationData.formattedAddress ||
      (locationData.city
        ? `${locationData.city}${locationData.pincode ? `, ${locationData.pincode}` : ''}`
        : `${locationData.latitude?.toFixed(4)}, ${locationData.longitude?.toFixed(4)}`);

    if (readable) {
      localStorage.setItem(DELIVERY_LOCATION_KEY, readable);
    }
  } catch (err) {
    console.warn('[Location] Failed to save location to localStorage:', err);
  }
};

/**
 * Clear stored user location
 */
export const clearStoredLocation = () => {
  try {
    localStorage.removeItem(USER_LOCATION_KEY);
  } catch (err) {
    console.warn('[Location] Failed to clear location from localStorage:', err);
  }
};

/**
 * Reverse geocode latitude and longitude to human-readable address
 * Uses free client-side reverse geocoding with graceful fallback
 * @param {number} latitude
 * @param {number} longitude
 * @returns {Promise<object>}
 */
export const reverseGeocodeCoords = async (latitude, longitude) => {
  try {
    // 1. Try BigDataCloud reverse geocode client API (fast, free, client-side friendly)
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    );
    if (res.ok) {
      const data = await res.json();
      const city = data.city || data.locality || data.principalSubdivision || '';
      const state = data.principalSubdivision || '';
      const country = data.countryName || 'India';
      const pincode = data.postcode || '';
      const formattedAddress = [city, state, pincode].filter(Boolean).join(', ');

      return {
        city,
        state,
        country,
        pincode,
        formattedAddress: formattedAddress || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      };
    }
  } catch (e) {
    // Fallback if network blocked or offline
    console.warn('[Location] Reverse geocoding primary endpoint failed, trying fallback...', e?.message);
  }

  try {
    // 2. Fallback to OpenStreetMap Nominatim
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.village || addr.suburb || '';
      const state = addr.state || '';
      const country = addr.country || 'India';
      const pincode = addr.postcode || '';
      const formattedAddress = data.display_name || [city, state, pincode].filter(Boolean).join(', ');

      return {
        city,
        state,
        country,
        pincode,
        formattedAddress,
      };
    }
  } catch (err) {
    console.warn('[Location] Reverse geocoding fallback failed:', err?.message);
  }

  return {
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    formattedAddress: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
  };
};

/**
 * Request browser location permission, extract latitude & longitude,
 * reverse geocode to address, and store in localStorage for delivery tracking.
 *
 * @param {object} [options] Geolocation position options
 * @returns {Promise<{success: boolean, location?: object, error?: string}>}
 */
export const requestUserLocation = (options = {}) => {
  return new Promise((resolve) => {
    if (!isGeolocationSupported()) {
      const errMsg = 'Geolocation is not supported by your browser.';
      console.warn(`[Location] ${errMsg}`);
      return resolve({ success: false, error: errMsg });
    }

    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
      ...options,
    };

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;

        // Reverse geocode to get city, pincode and formatted address
        const geoInfo = await reverseGeocodeCoords(latitude, longitude);

        const locationData = {
          latitude,
          longitude,
          accuracy: accuracy || null,
          timestamp: position.timestamp || Date.now(),
          city: geoInfo.city || '',
          state: geoInfo.state || '',
          country: geoInfo.country || 'India',
          pincode: geoInfo.pincode || '',
          formattedAddress: geoInfo.formattedAddress || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
          updatedAt: new Date().toISOString(),
        };

        // Store locally (like auth tokens)
        setStoredLocation(locationData);
        console.log('[Location] User coordinates captured & stored for delivery:', locationData);

        resolve({ success: true, location: locationData });
      },
      (error) => {
        let errorMsg = 'Failed to retrieve location.';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMsg = 'Location permission was denied by user.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMsg = 'Location information is unavailable.';
            break;
          case error.TIMEOUT:
            errorMsg = 'The request to get user location timed out.';
            break;
          default:
            errorMsg = error.message || errorMsg;
        }
        console.warn('[Location] Geolocation error:', errorMsg);
        resolve({ success: false, error: errorMsg });
      },
      defaultOptions
    );
  });
};

/**
 * Helper to ensure location is requested on user login
 */
export const requestLocationOnLogin = async () => {
  try {
    return await requestUserLocation();
  } catch (err) {
    console.warn('[Location] Auto-location on login failed:', err);
    return { success: false, error: err?.message };
  }
};

export default requestUserLocation;

