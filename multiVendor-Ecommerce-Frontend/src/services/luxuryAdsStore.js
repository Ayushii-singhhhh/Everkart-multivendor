// src/services/luxuryAdsStore.js

/**
 * Storage key for luxury hero advertisement slides in localStorage
 */
const STORAGE_KEY = 'luxury_ads';

/**
 * Helper to check whether a URL points to a direct video file format
 * (.mp4, .webm, .mov, .m4v, blob: or data:video)
 */
export const isDirectVideo = (url) => {
  if (!url || typeof url !== 'string') return false;
  const cleanUrl = url.trim().toLowerCase().split('?')[0];
  if (cleanUrl.startsWith('blob:') || cleanUrl.startsWith('data:video/')) return true;
  return /\.(mp4|webm|mov|m4v|ogg)(\/.*)?$/.test(cleanUrl);
};

/**
 * Seed only 3 dummy slides in localStorage (Slide 1 is hardcoded default).
 * 1. https://pin.it/1znsRl2YI
 * 2. https://pin.it/3YsMQAVeA
 * 3. https://pin.it/28LoBe9zK
 * (The 4th link https://pin.it/1bxWtK4jr stays as an extra to add from admin).
 */
const INITIAL_SLIDES = [
  {
    id: 'lux-ad-1',
    videoUrl: 'https://pin.it/1znsRl2YI',
    title: 'Emerald Botanicals Atelier',
    subtitle: 'Nourishing botanical elixirs harvested from sovereign estates to restore eternal radiance and vitality.',
    productLink: '/customer/categories?vertical=skincare',
    bgColor: '#0B2019', // Deep Emerald Green
    textColor: '#F5EFEB', // Linen Cream
    accentColor: '#D4AF37', // Pure Gold
    isActive: true,
    createdAt: new Date('2026-11-21T11:00:00Z').toISOString(),
  },
  {
    id: 'lux-ad-2',
    videoUrl: 'https://pin.it/3YsMQAVeA',
    title: 'Celestial Horology & Haute Bijoux',
    subtitle: 'Precision mechanical timepieces and certified diamond solitaires hand-finished with provenance documentation.',
    productLink: '/customer/categories?vertical=watches',
    bgColor: '#0A1329', // Midnight Royal Navy
    textColor: '#FFFFFF', // Crisp White
    accentColor: '#60A5FA', // Sapphire Blue Accent
    isActive: true,
    createdAt: new Date('2026-11-22T12:00:00Z').toISOString(),
  },
  {
    id: 'lux-ad-3',
    videoUrl: 'https://pin.it/28LoBe9zK',
    title: 'Velvet Couture Silk & Leather',
    subtitle: 'Architectural silhouettes sculpted in rare Tuscan calfskin and archival velvet weaves.',
    productLink: '/customer/categories?vertical=bags',
    bgColor: '#2E0814', // Regal Deep Burgundy
    textColor: '#FCE7F3', // Soft Rose Pink
    accentColor: '#F472B6', // Rose Gold Accent
    isActive: true,
    createdAt: new Date('2026-11-23T13:00:00Z').toISOString(),
  },
];

/**
 * Ensures initial seed slides are stored if key is empty
 */
const initStore = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SLIDES));
      return INITIAL_SLIDES;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SLIDES));
      return INITIAL_SLIDES;
    }
    // If the old 4-item initial seed with lux-ad-4 is still in storage, migrate to clean 3 slides
    if (parsed.some((s) => s.id === 'lux-ad-4' && s.videoUrl === 'https://pin.it/28LoBe9zK')) {
      const migrated = INITIAL_SLIDES;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
    return parsed;
  } catch (e) {
    console.warn('[luxuryAdsStore] Could not read localStorage:', e);
    return INITIAL_SLIDES;
  }
};

/**
 * Get all luxury ads (Promise-based for future API drop-in)
 * When backend is ready: replace implementation with:
 * return (await axiosClient.get(API_ENDPOINTS.ADMIN.LUXURY_ADS)).data;
 */
export const getLuxuryAds = async () => {
  // Simulating async network call
  await new Promise((res) => setTimeout(res, 30));
  return initStore();
};

/**
 * Add a new luxury ad
 * When backend is ready: replace with:
 * return (await axiosClient.post(API_ENDPOINTS.ADMIN.LUXURY_ADS, ad)).data;
 */
export const addLuxuryAd = async (adData) => {
  await new Promise((res) => setTimeout(res, 50));
  const slides = initStore();

  const newAd = {
    id: `lux-ad-${Date.now()}`,
    videoUrl: (adData.videoUrl || '').trim(),
    title: (adData.title || '').trim(),
    subtitle: (adData.subtitle || '').trim(),
    productLink: (adData.productLink || '').trim(),
    bgColor: adData.bgColor || '#1E0D05',
    textColor: adData.textColor || '#FAF7F2',
    accentColor: adData.accentColor || '#C5A25D',
    isActive: adData.isActive !== false,
    createdAt: new Date().toISOString(),
  };

  const updated = [newAd, ...slides];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return newAd;
};

/**
 * Update existing luxury ad
 * When backend is ready: replace with:
 * return (await axiosClient.put(API_ENDPOINTS.ADMIN.LUXURY_ADS + `/${id}`, data)).data;
 */
export const updateLuxuryAd = async (id, data) => {
  await new Promise((res) => setTimeout(res, 50));
  const slides = initStore();
  let found = null;

  const updated = slides.map((s) => {
    if (s.id === id) {
      found = { ...s, ...data, id };
      return found;
    }
    return s;
  });

  if (!found) {
    throw new Error(`Luxury ad with id "${id}" not found.`);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return found;
};

/**
 * Delete a luxury ad
 * When backend is ready: replace with:
 * return (await axiosClient.delete(API_ENDPOINTS.ADMIN.LUXURY_ADS + `/${id}`)).data;
 */
export const deleteLuxuryAd = async (id) => {
  await new Promise((res) => setTimeout(res, 50));
  const slides = initStore();
  const updated = slides.filter((s) => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return { success: true, id };
};
