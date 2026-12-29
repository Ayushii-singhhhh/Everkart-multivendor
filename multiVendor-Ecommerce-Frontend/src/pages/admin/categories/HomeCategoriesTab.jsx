// src/pages/admin/categories/HomeCategoriesTab.jsx
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import axiosClient from '../../../redux/api/axiosClient';
import { useAppDispatch } from '../../../hooks/reduxHooks';
import { fetchAdminCategories } from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';
import CategoryMedia, { extractMediaUrl } from '../../../components/common/CategoryMedia';
import {
  Sparkles,
  Plus,
  Trash2,
  Search,
  RefreshCw,
  AlertTriangle,
  Layers,
  CheckCircle2,
  Loader2,
  X,
  ExternalLink,
  Info,
  Image as ImageIcon,
  Video as VideoIcon,
  Check,
  Edit2,
  Play,
} from 'lucide-react';

const MEDIA_OVERRIDE_STORAGE_KEY = 'home_categories_media_overrides';

/**
 * Reads local media overrides dictionary: { [categoryId]: { url, type, field } }
 */
export const getStoredMediaOverrides = () => {
  try {
    const raw = localStorage.getItem(MEDIA_OVERRIDE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    console.warn('[HomeCategoriesTab] Error reading media overrides:', err);
    return {};
  }
};

/**
 * Saves a media override for a specific category ID.
 */
export const saveMediaOverride = (categoryId, mediaChoice) => {
  if (!categoryId) return;
  try {
    const current = getStoredMediaOverrides();
    current[String(categoryId).trim()] = mediaChoice;
    localStorage.setItem(MEDIA_OVERRIDE_STORAGE_KEY, JSON.stringify(current));
  } catch (err) {
    console.warn('[HomeCategoriesTab] Error saving media override:', err);
  }
};

/**
 * Removes a media override when a category is deleted from home.
 */
export const removeMediaOverride = (categoryId) => {
  if (!categoryId) return;
  try {
    const current = getStoredMediaOverrides();
    delete current[String(categoryId).trim()];
    localStorage.setItem(MEDIA_OVERRIDE_STORAGE_KEY, JSON.stringify(current));
  } catch (err) {
    console.warn('[HomeCategoriesTab] Error removing media override:', err);
  }
};

/**
 * Scans all potential media fields on a category object and returns a clean array of options.
 */
export const extractAllCategoryMedia = (cat) => {
  if (!cat || typeof cat !== 'object') return [];

  const nestedCat =
    typeof cat.category === 'object' && cat.category !== null
      ? cat.category
      : typeof cat.categoryId === 'object' && cat.categoryId !== null
      ? cat.categoryId
      : cat;

  const rawItem = cat.rawItem || cat;
  const list = [];
  const seenUrls = new Set();

  const addMediaItem = (url, type, fieldLabel) => {
    const cleanUrl = extractMediaUrl(url);
    if (!cleanUrl || seenUrls.has(cleanUrl)) return;
    seenUrls.add(cleanUrl);
    list.push({
      id: `${type}-${list.length + 1}`,
      url: cleanUrl,
      type, // 'image' | 'video'
      fieldLabel,
    });
  };

  // 1. Check video fields
  [
    { val: nestedCat?.video, label: 'Category Video' },
    { val: nestedCat?.videoUrl, label: 'Video URL' },
    { val: rawItem?.video, label: 'Category Video' },
    { val: rawItem?.videoUrl, label: 'Video URL' },
  ].forEach((item) => {
    if (item.val) addMediaItem(item.val, 'video', item.label);
  });

  // Multiple videos if array
  if (Array.isArray(nestedCat?.videos)) {
    nestedCat.videos.forEach((v, i) => addMediaItem(v, 'video', `Video ${i + 1}`));
  }
  if (Array.isArray(rawItem?.videos)) {
    rawItem.videos.forEach((v, i) => addMediaItem(v, 'video', `Video ${i + 1}`));
  }

  // 2. Check image fields
  [
    { val: nestedCat?.image, label: 'Primary Image' },
    { val: nestedCat?.imageUrl, label: 'Image URL' },
    { val: nestedCat?.thumbnail, label: 'Thumbnail' },
    { val: nestedCat?.banner, label: 'Banner Image' },
    { val: nestedCat?.cover, label: 'Cover Image' },
    { val: rawItem?.image, label: 'Primary Image' },
    { val: rawItem?.imageUrl, label: 'Image URL' },
    { val: rawItem?.thumbnail, label: 'Thumbnail' },
    { val: rawItem?.banner, label: 'Banner Image' },
    { val: rawItem?.cover, label: 'Cover Image' },
  ].forEach((item) => {
    if (item.val) addMediaItem(item.val, 'image', item.label);
  });

  // Multiple images if array
  if (Array.isArray(nestedCat?.images)) {
    nestedCat.images.forEach((img, i) => addMediaItem(img, 'image', `Gallery Image ${i + 1}`));
  }
  if (Array.isArray(rawItem?.images)) {
    rawItem.images.forEach((img, i) => addMediaItem(img, 'image', `Gallery Image ${i + 1}`));
  }

  return list;
};

/**
 * Accurately extracts the real category ID from a home category record.
 */
export const extractRealCategoryId = (item) => {
  if (!item || typeof item !== 'object') return '';

  if (item.category && typeof item.category === 'object') {
    const cid = item.category._id || item.category.id;
    if (cid) return String(cid).trim();
  }
  if (typeof item.category === 'string' && item.category.trim()) {
    return String(item.category).trim();
  }

  if (item.categoryId && typeof item.categoryId === 'object') {
    const cid = item.categoryId._id || item.categoryId.id;
    if (cid) return String(cid).trim();
  }
  if (typeof item.categoryId === 'string' && item.categoryId.trim()) {
    return String(item.categoryId).trim();
  }

  const directId = item._id || item.id;
  if (directId) return String(directId).trim();

  return '';
};

/**
 * Extracts the home entry ID (the wrapper document ID if home categories are stored in a join collection).
 */
export const extractHomeEntryId = (item) => {
  if (!item || typeof item !== 'object') return '';
  const eid = item._id || item.id;
  return eid ? String(eid).trim() : '';
};

/**
 * Normalizes a category record from the home-categories API or categories list.
 */
const normalizeHomeCategory = (item, index = 0, overrides = {}) => {
  if (!item || typeof item !== 'object') return null;

  const categoryId = extractRealCategoryId(item);
  const homeEntryId = extractHomeEntryId(item);
  const deleteId = homeEntryId || categoryId;

  const nestedCat =
    typeof item.category === 'object' && item.category !== null
      ? item.category
      : typeof item.categoryId === 'object' && item.categoryId !== null
      ? item.categoryId
      : item;

  const rawName = nestedCat?.name || nestedCat?.title || item.name || item.title || 'Unnamed Category';
  const name = typeof rawName === 'string' ? rawName : 'Unnamed Category';

  const defaultImage =
    extractMediaUrl(nestedCat?.image) ||
    extractMediaUrl(nestedCat?.imageUrl) ||
    extractMediaUrl(nestedCat?.thumbnail) ||
    extractMediaUrl(item.image) ||
    extractMediaUrl(item.imageUrl) ||
    '';

  const defaultVideo =
    extractMediaUrl(nestedCat?.video) ||
    extractMediaUrl(nestedCat?.videoUrl) ||
    extractMediaUrl(item.video) ||
    extractMediaUrl(item.videoUrl) ||
    '';

  // Check backend explicit chosen media, then check localStorage overrides
  const explicitMediaType = item.mediaType || nestedCat?.mediaType;
  const explicitMediaUrl = extractMediaUrl(item.mediaUrl || nestedCat?.mediaUrl);

  const override = overrides[categoryId] || (homeEntryId ? overrides[homeEntryId] : null);

  let chosenType = '';
  let chosenUrl = '';

  if (override?.type && override?.url) {
    chosenType = override.type;
    chosenUrl = override.url;
  } else if (explicitMediaType && explicitMediaUrl) {
    chosenType = explicitMediaType;
    chosenUrl = explicitMediaUrl;
  }

  let finalImage = defaultImage;
  let finalVideo = defaultVideo;

  if (chosenType === 'image') {
    finalImage = chosenUrl;
    finalVideo = ''; // Suppress video when image is chosen!
  } else if (chosenType === 'video') {
    finalVideo = chosenUrl;
  }

  return {
    rawItem: item,
    homeEntryId,
    categoryId,
    deleteId,
    name,
    image: finalImage,
    video: finalVideo,
    defaultImage,
    defaultVideo,
    chosenType: chosenType || (finalVideo ? 'video' : 'image'),
    chosenUrl: chosenUrl || (finalVideo || finalImage),
    order: Number(item.order ?? item.position ?? index + 1) || index + 1,
  };
};

export const HomeCategoriesTab = ({ allCategories = [] }) => {
  const dispatch = useAppDispatch();
  const [homeCategories, setHomeCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [removeConfirmItem, setRemoveConfirmItem] = useState(null);

  // Media Picker Modal State
  const [pickerModalCategory, setPickerModalCategory] = useState(null);
  const [pickerMode, setPickerMode] = useState('ADD'); // 'ADD' | 'CHANGE'
  const [pickerSelectedMedia, setPickerSelectedMedia] = useState(null); // { id, url, type, fieldLabel }
  const [isSubmittingMedia, setIsSubmittingMedia] = useState(false);

  const abortRef = useRef(null);
  const MAX_SLOTS = 14;

  // Fetch Home Categories
  const fetchHomeCategories = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get('/api/admin/categories/home', { signal });
      const data = res?.data;
      let rawList = [];

      if (Array.isArray(data)) {
        rawList = data;
      } else if (data && typeof data === 'object') {
        if (Array.isArray(data.categories)) rawList = data.categories;
        else if (Array.isArray(data.items)) rawList = data.items;
        else if (Array.isArray(data.data)) rawList = data.data;
        else if (Array.isArray(data.homeCategories)) rawList = data.homeCategories;
        else {
          for (const key of Object.keys(data)) {
            if (Array.isArray(data[key])) {
              rawList = data[key];
              break;
            }
          }
        }
      }

      const overrides = getStoredMediaOverrides();
      const normalized = rawList
        .map((item, idx) => normalizeHomeCategory(item, idx, overrides))
        .filter(Boolean);

      normalized.sort((a, b) => a.order - b.order);
      setHomeCategories(normalized);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      console.error('[HomeCategoriesTab] Fetch failed:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to fetch home categories from server.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Mount only
  useEffect(() => {
    abortRef.current = new AbortController();
    fetchHomeCategories(abortRef.current.signal);

    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [fetchHomeCategories]);

  // Slots calculation
  const usedSlots = homeCategories.length;
  const isFull = usedSlots >= MAX_SLOTS;
  const progressPercent = Math.min(100, Math.round((usedSlots / MAX_SLOTS) * 100));

  // Set of Category IDs currently active on Home
  const activeHomeCategoryIds = useMemo(() => {
    const ids = new Set();
    homeCategories.forEach((hc) => {
      if (hc.categoryId) ids.add(String(hc.categoryId).trim());
      if (hc.homeEntryId) ids.add(String(hc.homeEntryId).trim());
    });
    return ids;
  }, [homeCategories]);

  // Available categories
  const availableCategories = useMemo(() => {
    const list = Array.isArray(allCategories) ? allCategories : [];
    return list.filter((cat) => {
      if (!cat || typeof cat !== 'object') return false;
      const cid = String(cat._id || cat.id || '').trim();
      return cid && !activeHomeCategoryIds.has(cid);
    });
  }, [allCategories, activeHomeCategoryIds]);

  // Search filtered available categories
  const filteredAvailable = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return availableCategories;
    return availableCategories.filter((cat) => {
      const name = typeof cat.name === 'string' ? cat.name.toLowerCase() : '';
      const slug = typeof cat.slug === 'string' ? cat.slug.toLowerCase() : '';
      return name.includes(q) || slug.includes(q);
    });
  }, [availableCategories, search]);

  // Open Media Picker for an available category (ADD mode)
  const handleOpenAddPicker = (category) => {
    if (isFull) {
      toast.error('Maximum 14 categories reached on home storefront.');
      return;
    }

    const availableMedia = extractAllCategoryMedia(category);
    // Pre-select sensible default: video if present, otherwise image
    const defaultMedia =
      availableMedia.find((m) => m.type === 'video') ||
      availableMedia.find((m) => m.type === 'image') ||
      null;

    setPickerModalCategory(category);
    setPickerMode('ADD');
    setPickerSelectedMedia(defaultMedia);
  };

  // Open Media Picker for a live category (CHANGE mode)
  const handleOpenChangePicker = (liveItem) => {
    // Find the full category record from allCategories for richest media options
    const fullCat =
      allCategories.find((c) => String(c._id || c.id) === String(liveItem.categoryId)) ||
      liveItem.rawItem ||
      liveItem;

    const availableMedia = extractAllCategoryMedia(fullCat);

    // Current selection match
    const currentMedia =
      availableMedia.find((m) => m.url === liveItem.chosenUrl) ||
      (liveItem.chosenType === 'video'
        ? availableMedia.find((m) => m.type === 'video')
        : availableMedia.find((m) => m.type === 'image')) ||
      availableMedia[0] ||
      null;

    setPickerModalCategory(fullCat);
    setPickerMode('CHANGE');
    setPickerSelectedMedia(currentMedia);
  };

  // Confirm Media Selection (Handles both ADD and CHANGE)
  const handleConfirmMediaSelection = async () => {
    if (!pickerModalCategory || !pickerSelectedMedia) return;

    const catId = pickerModalCategory._id || pickerModalCategory.id;
    if (!catId) {
      toast.error('Invalid category selection.');
      return;
    }

    setIsSubmittingMedia(true);

    try {
      // 1. Save local override immediately
      saveMediaOverride(catId, {
        url: pickerSelectedMedia.url,
        type: pickerSelectedMedia.type,
        fieldLabel: pickerSelectedMedia.fieldLabel,
      });

      if (pickerMode === 'ADD') {
        // Send to backend with extended media fields
        const payload = {
          categoryId: catId,
          mediaUrl: pickerSelectedMedia.url,
          mediaType: pickerSelectedMedia.type,
        };

        const res = await axiosClient.post('/api/admin/categories/home/add', payload);
        toast.success(
          res?.data?.message || `"${pickerModalCategory.name || 'Category'}" added to storefront home!`
        );

        // Close modal and refresh lists
        setPickerModalCategory(null);
        setPickerSelectedMedia(null);
        await Promise.allSettled([fetchHomeCategories(), dispatch(fetchAdminCategories())]);
      } else {
        // CHANGE Mode:
        // Update local homeCategories array immediately without full reload
        setHomeCategories((prev) =>
          prev.map((hc) => {
            if (String(hc.categoryId) === String(catId) || String(hc.homeEntryId) === String(catId)) {
              return {
                ...hc,
                chosenType: pickerSelectedMedia.type,
                chosenUrl: pickerSelectedMedia.url,
                image: pickerSelectedMedia.type === 'image' ? pickerSelectedMedia.url : hc.defaultImage,
                video: pickerSelectedMedia.type === 'video' ? pickerSelectedMedia.url : '',
              };
            }
            return hc;
          })
        );

        // Optionally send patch if backend supports it
        try {
          await axiosClient.patch(`/api/admin/categories/home/${catId}`, {
            mediaUrl: pickerSelectedMedia.url,
            mediaType: pickerSelectedMedia.type,
          });
        } catch (silentErr) {
          // Non-blocking if route is not implemented yet
          console.log('[Media Update Route Notice]:', silentErr?.message);
        }

        toast.success(`Updated storefront media for "${pickerModalCategory.name || 'Category'}"!`);
        setPickerModalCategory(null);
        setPickerSelectedMedia(null);
      }
    } catch (err) {
      console.error('[Media Selection Error]:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Could not update storefront category media.';
      toast.error(errMsg);
    } finally {
      setIsSubmittingMedia(false);
    }
  };

  // Remove Category from Home
  const handleConfirmRemove = async () => {
    if (!removeConfirmItem) return;

    const item = removeConfirmItem;
    const catIdToRemove = String(item.categoryId || '');
    const entryIdToRemove = String(item.homeEntryId || '');
    const primaryDeleteId = item.deleteId || entryIdToRemove || catIdToRemove;

    setActionLoadingId(`remove-${catIdToRemove || primaryDeleteId}`);
    setRemoveConfirmItem(null);

    const previousHomeCategories = [...homeCategories];

    // Optimistically update
    setHomeCategories((prev) =>
      prev.filter((hc) => {
        const hcCatId = String(hc.categoryId || '');
        const hcEntryId = String(hc.homeEntryId || '');
        if (catIdToRemove && hcCatId === catIdToRemove) return false;
        if (entryIdToRemove && hcEntryId === entryIdToRemove) return false;
        if (primaryDeleteId && (hc.deleteId === primaryDeleteId || hcEntryId === primaryDeleteId)) return false;
        return true;
      })
    );

    // Clean up local media override
    if (catIdToRemove) removeMediaOverride(catIdToRemove);
    if (entryIdToRemove) removeMediaOverride(entryIdToRemove);

    try {
      try {
        const res = await axiosClient.delete(`/api/admin/categories/home/${primaryDeleteId}`);
        toast.success(res?.data?.message || `"${item.name}" removed from storefront home.`);
      } catch (firstErr) {
        if (
          firstErr?.response?.status === 404 &&
          catIdToRemove &&
          catIdToRemove !== primaryDeleteId
        ) {
          const res2 = await axiosClient.delete(`/api/admin/categories/home/${catIdToRemove}`);
          toast.success(res2?.data?.message || `"${item.name}" removed from storefront home.`);
        } else {
          throw firstErr;
        }
      }

      await Promise.allSettled([fetchHomeCategories(), dispatch(fetchAdminCategories())]);
    } catch (err) {
      console.error('[Remove Category Error]:', err);
      setHomeCategories(previousHomeCategories);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Could not remove category from storefront home.';
      toast.error(errMsg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const modalMediaList = useMemo(() => {
    return pickerModalCategory ? extractAllCategoryMedia(pickerModalCategory) : [];
  }, [pickerModalCategory]);

  return (
    <div className="space-y-6 font-sans">
      {/* ========================================================================= */}
      {/* 1. PROGRESS BAR & SLOTS SUMMARY                                           */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF5A00] text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  Storefront Home Bento Slots
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                    isFull
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : usedSlots >= 10
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {isFull ? '14 / 14 FULL' : `${usedSlots} / ${MAX_SLOTS} Used`}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Feature up to 14 top-performing categories on the customer storefront home page.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => {
                fetchHomeCategories();
                dispatch(fetchAdminCategories());
              }}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between items-center text-[11px] font-semibold">
            <span className="text-slate-500 font-mono">Capacity Allocation</span>
            <span className={isFull ? 'text-rose-600 font-bold' : 'text-[#0A1128] font-bold'}>
              {usedSlots} of {MAX_SLOTS} slots occupied ({progressPercent}%)
            </span>
          </div>
          <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden border border-stone-200/60 relative">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isFull
                  ? 'bg-rose-500'
                  : usedSlots >= 10
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-r from-[#D4AF37] to-[#0A1128]'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SECTION: LIVE ON STOREFRONT                                            */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-4 rounded-full bg-[#D4AF37]" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              Live on Storefront ({homeCategories.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            Directly rendered in storefront bento grid
          </span>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-3.5">
            {Array.from({ length: 7 }).map((_, idx) => (
              <div
                key={`skeleton-${idx}`}
                className="aspect-[4/5] rounded-xl bg-stone-100 animate-pulse border border-stone-200/60 p-2 flex flex-col justify-between"
              >
                <div className="w-6 h-4 bg-stone-200 rounded" />
                <div className="w-3/4 h-3 bg-stone-200 rounded mt-auto" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
            <AlertTriangle className="w-7 h-7 text-rose-500 mx-auto" />
            <p className="text-xs text-rose-700 font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => fetchHomeCategories()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF5A00] text-white hover:bg-black transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Fetch</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && homeCategories.length === 0 && (
          <div className="py-12 px-4 rounded-2xl bg-[#FAF8F5] border border-dashed border-stone-300 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-white border border-stone-200 text-stone-400 flex items-center justify-center mx-auto shadow-2xs">
              <Layers className="w-6 h-6 stroke-1" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">No categories on home page yet</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Select and add categories from the "Available Categories" list below to showcase them on the storefront home bento grid.
            </p>
          </div>
        )}

        {/* Active Cards Grid */}
        {!loading && !error && homeCategories.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-3.5">
            {homeCategories.map((item, idx) => {
              const isItemBusy = actionLoadingId === `remove-${item.categoryId}`;
              const isVideoMode = item.chosenType === 'video' && item.video;

              return (
                <div
                  key={item.categoryId || item.homeEntryId || `hc-${idx}`}
                  className="aspect-[4/5] relative rounded-xl overflow-hidden border border-stone-200/80 shadow-2xs group bg-stone-100 flex flex-col justify-between"
                >
                  {/* Category Media Preview */}
                  <CategoryMedia
                    image={item.image}
                    video={isVideoMode ? item.video : ''}
                    alt={item.name}
                    className="absolute inset-0 w-full h-full"
                  />

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                  {/* Slot Number & Action Buttons */}
                  <div className="relative z-10 p-2 flex items-center justify-between">
                    <span className="px-1.5 py-0.5 rounded-md bg-black/60 text-amber-300 text-[10px] font-mono font-bold backdrop-blur-xs shadow-xs">
                      #{idx + 1}
                    </span>

                    <div className="flex items-center gap-1">
                      {/* Change Media Action Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenChangePicker(item)}
                        disabled={isItemBusy || Boolean(actionLoadingId)}
                        className="w-7 h-7 rounded-lg bg-black/60 hover:bg-[#D4AF37] hover:text-[#0A1128] text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs shadow-xs disabled:opacity-50"
                        title="Change storefront media"
                        aria-label={`Change media for ${item.name}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Remove Action Button */}
                      <button
                        type="button"
                        onClick={() => setRemoveConfirmItem(item)}
                        disabled={isItemBusy || Boolean(actionLoadingId)}
                        className="w-7 h-7 rounded-lg bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs shadow-xs disabled:opacity-50"
                        title={`Remove ${item.name} from Home`}
                        aria-label={`Remove ${item.name}`}
                      >
                        {isItemBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Category Name Label at Bottom */}
                  <div className="relative z-10 p-2.5 pt-0">
                    <p className="text-white font-bold text-xs line-clamp-2 drop-shadow-xs leading-tight">
                      {item.name}
                    </p>
                    {isVideoMode ? (
                      <span className="text-[9.5px] text-amber-300 font-semibold flex items-center gap-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                        Video Card
                      </span>
                    ) : (
                      <span className="text-[9.5px] text-slate-300 font-medium flex items-center gap-1 mt-0.5">
                        <ImageIcon className="w-3 h-3 text-slate-400" />
                        Image Card
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. SECTION: AVAILABLE CATEGORIES                                          */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-4 rounded-full bg-[#FF5A00]" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Available Categories ({availableCategories.length})
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Categories ready to be featured on storefront home bento slots.
            </p>
          </div>

          {/* Search box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search available categories..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAF8F5] border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128] transition-all font-sans"
            />
          </div>
        </div>

        {/* Warning if 14 slots reached */}
        {isFull && (
          <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl flex items-center gap-2.5 text-amber-900 text-xs font-medium">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Maximum 14 categories reached on the home page. Remove an existing category above to add another.
            </span>
          </div>
        )}

        {/* Available list */}
        {filteredAvailable.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            {search.trim()
              ? `No available categories match "${search}".`
              : 'All catalog categories are currently displayed on the home page.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredAvailable.map((cat) => {
              const catId = cat._id || cat.id;
              const catName = typeof cat.name === 'string' ? cat.name : 'Category';
              const catImg = extractMediaUrl(cat.image) || extractMediaUrl(cat.thumbnail);
              const catVid = extractMediaUrl(cat.video);
              const isCatBusy = actionLoadingId === `add-${catId}`;

              return (
                <div
                  key={catId}
                  className="p-3 rounded-xl border border-stone-200/80 hover:border-[#D4AF37]/50 bg-[#FAF8F5] hover:bg-white transition-all flex items-center justify-between gap-3 shadow-2xs group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-stone-200 bg-stone-100">
                      <CategoryMedia image={catImg} video={catVid} alt={catName} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-slate-900 truncate">{catName}</p>
                      <p className="text-[10.5px] text-slate-400 font-mono truncate">
                        {cat.slug || cat.status || 'Active Catalog'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenAddPicker(cat)}
                    disabled={isFull || isCatBusy || Boolean(actionLoadingId)}
                    title={isFull ? 'Maximum 14 categories reached' : 'Select media & add to Home'}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                      isFull
                        ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                        : isCatBusy
                        ? 'bg-[#FF5A00] text-white opacity-70 cursor-wait'
                        : 'bg-[#FF5A00] hover:bg-black text-amber-400 shadow-2xs active:scale-95'
                    }`}
                  >
                    {isCatBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Add</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 4. MODAL: MEDIA PICKER (ADD or CHANGE)                                    */}
      {/* ========================================================================= */}
      {pickerModalCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-sans">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-xl w-full p-6 space-y-5 animate-scale-up">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-stone-100 pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase bg-[#FAF8F5] border border-stone-200 text-[#0A1128]">
                  {pickerMode === 'ADD' ? 'Storefront Bento Setup' : 'Update Media Preference'}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1 font-serif">
                  {pickerMode === 'ADD' ? 'Choose Media for Home Bento' : 'Change Home Bento Media'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select which media to showcase for{' '}
                  <span className="font-bold text-slate-800">
                    "{pickerModalCategory.name || 'Category'}"
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPickerModalCategory(null);
                  setPickerSelectedMedia(null);
                }}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Media Cards List */}
            {modalMediaList.length === 0 ? (
              <div className="py-10 px-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-center space-y-3">
                <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">No media uploaded for this category</h4>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">
                    This category does not have any photo or video attached. Please edit this category in the Catalog tab to upload media before featuring it.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Available Media Options ({modalMediaList.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {modalMediaList.map((media) => {
                    const isSelected = pickerSelectedMedia?.url === media.url;
                    const isVideo = media.type === 'video';

                    return (
                      <div
                        key={media.id || media.url}
                        onClick={() => setPickerSelectedMedia(media)}
                        className={`relative rounded-2xl p-3 border-2 transition-all cursor-pointer flex flex-col justify-between group ${
                          isSelected
                            ? 'border-[#0A1128] bg-slate-50 shadow-md ring-2 ring-[#0A1128]/10'
                            : 'border-stone-200 hover:border-stone-300 bg-white hover:bg-stone-50/50'
                        }`}
                      >
                        {/* Media Preview Box */}
                        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-stone-900 border border-stone-200/60 relative">
                          {isVideo ? (
                            <video
                              src={media.url}
                              muted
                              autoPlay
                              loop
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={media.url}
                              alt={media.fieldLabel}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.src =
                                  'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80';
                              }}
                            />
                          )}

                          {/* Top Badges */}
                          <div className="absolute top-2 left-2 flex items-center gap-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1 backdrop-blur-md shadow-xs ${
                                isVideo
                                  ? 'bg-amber-400 text-slate-900'
                                  : 'bg-black/60 text-white border border-white/20'
                              }`}
                            >
                              {isVideo ? (
                                <>
                                  <VideoIcon className="w-2.5 h-2.5" />
                                  <span>Video</span>
                                </>
                              ) : (
                                <>
                                  <ImageIcon className="w-2.5 h-2.5" />
                                  <span>Image</span>
                                </>
                              )}
                            </span>
                          </div>

                          {/* Selected Check Indicator */}
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#FF5A00] text-white flex items-center justify-center shadow-md">
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </div>
                          )}
                        </div>

                        {/* Media Description */}
                        <div className="mt-2.5 flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-slate-900">{media.fieldLabel}</p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              {isVideo ? 'Autoplay reel loop' : 'High-res showcase image'}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              isSelected
                                ? 'bg-[#FF5A00] text-amber-400'
                                : 'bg-stone-100 text-slate-500 group-hover:bg-stone-200'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => {
                  setPickerModalCategory(null);
                  setPickerSelectedMedia(null);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmMediaSelection}
                disabled={!pickerSelectedMedia || isSubmittingMedia || modalMediaList.length === 0}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md inline-flex items-center gap-1.5 cursor-pointer ${
                  !pickerSelectedMedia || modalMediaList.length === 0
                    ? 'bg-stone-200 text-stone-400 cursor-not-allowed shadow-none'
                    : isSubmittingMedia
                    ? 'bg-[#FF5A00] text-white opacity-80 cursor-wait'
                    : 'bg-[#FF5A00] hover:bg-black text-amber-400 active:scale-95'
                }`}
              >
                {isSubmittingMedia ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {pickerMode === 'ADD' ? 'Confirm & Add to Home' : 'Save Media Preference'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: CONFIRM REMOVAL FROM HOME                                       */}
      {/* ========================================================================= */}
      {removeConfirmItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in font-sans">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl max-w-sm w-full p-5 sm:p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-slate-900 font-serif">
                Remove from Home?
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Are you sure you want to remove <span className="font-bold text-slate-900">"{removeConfirmItem.name}"</span> from the storefront home bento showcase? This will free up 1 slot.
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRemoveConfirmItem(null)}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemove}
                className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomeCategoriesTab;

