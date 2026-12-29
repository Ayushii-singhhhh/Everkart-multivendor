// src/pages/admin/luxury/AdminLuxuryAds.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Film,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  Upload,
  X,
  Play,
  AlertTriangle,
  Loader2,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { adminApi } from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'mov', 'webm'];
const MAX_FILE_SIZE_MB = 50;

export default function AdminLuxuryAds() {
  const [ads, setAds] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Filters
  const [mediaTypeFilter, setMediaTypeFilter] = useState('ALL'); // 'ALL' | 'image' | 'video'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingAd, setEditingAd] = useState(null);
  const [deletingAd, setDeletingAd] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toggleActiveId, setToggleActiveId] = useState(null);

  // Form State
  const [formValues, setFormValues] = useState({
    title: '',
    subTitle: '',
    description: '',
    isActive: true,
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [fileType, setFileType] = useState(null); // 'image' | 'video'
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef(null);

  // Prevent double fetch in development/StrictMode
  const isFetchingRef = useRef(false);

  // Fetch Ads List from backend
  const fetchAds = async (page = 1, showRefreshToast = false) => {
    if (isFetchingRef.current && !showRefreshToast) return;
    isFetchingRef.current = true;

    if (showRefreshToast) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      setApiError(null);
      const params = {
        page,
        limit: pagination.limit || 10,
      };

      if (mediaTypeFilter !== 'ALL') {
        params.mediaType = mediaTypeFilter;
      }
      if (statusFilter === 'ACTIVE') {
        params.isActive = 'true';
      } else if (statusFilter === 'INACTIVE') {
        params.isActive = 'false';
      }

      const res = await adminApi.getLuxuryAds(params);
      const data = res?.data?.data || res?.data || {};

      const items = Array.isArray(data.items)
        ? data.items
        : Array.isArray(data.ads)
        ? data.ads
        : Array.isArray(data)
        ? data
        : [];

      const pag = data.pagination || {
        page,
        limit: 10,
        total: items.length,
        totalPages: Math.max(1, Math.ceil(items.length / 10)),
      };

      setAds(items);
      setPagination({
        page: pag.page || page,
        limit: pag.limit || 10,
        total: pag.total ?? items.length,
        totalPages: pag.totalPages || pag.pages || 1,
      });

      if (showRefreshToast) {
        toast.success(res?.data?.message || 'Advertisements refreshed successfully.');
      }
    } catch (err) {
      console.error('[AdminLuxuryAds] Fetch error:', err);
      const statusCode = err?.response?.status;
      const backendMessage = err?.response?.data?.message || err?.message;

      if (statusCode === 404) {
        setApiError('Luxury ads service available nahi hai.');
        toast.error('Luxury ads service available nahi hai.');
      } else {
        setApiError(backendMessage || 'Failed to load luxury ads.');
        toast.error(backendMessage || 'Failed to load luxury ads.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
      isFetchingRef.current = false;
    }
  };

  useEffect(() => {
    fetchAds(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaTypeFilter, statusFilter]);

  // Client-side search filtering on the fetched items
  const filteredAds = useMemo(() => {
    if (!searchQuery.trim()) return ads;
    const q = searchQuery.toLowerCase().trim();
    return ads.filter(
      (ad) =>
        ad.title?.toLowerCase().includes(q) ||
        ad.subTitle?.toLowerCase().includes(q) ||
        ad.description?.toLowerCase().includes(q)
    );
  }, [ads, searchQuery]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingAd(null);
    setFormValues({
      title: '',
      subTitle: '',
      description: '',
      isActive: true,
    });
    setSelectedFile(null);
    setFilePreview(null);
    setFileType(null);
    setFileError('');
    setModalMode('create');
  };

  // Open Edit Modal
  const handleOpenEdit = (ad) => {
    setEditingAd(ad);
    setFormValues({
      title: ad.title || '',
      subTitle: ad.subTitle || '',
      description: ad.description || '',
      isActive: ad.isActive !== false,
    });
    setSelectedFile(null);
    setFilePreview(ad.media?.url || ad.mediaUrl || ad.imageUrl || ad.videoUrl || null);
    const existingType =
      ad.media?.type ||
      (ad.mediaType?.includes('video') || ad.videoUrl || /\.(mp4|mov|webm)$/i.test(ad.media?.url || '')
        ? 'video'
        : 'image');
    setFileType(existingType);
    setFileError('');
    setModalMode('edit');
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setEditingAd(null);
    setSelectedFile(null);
    setFilePreview(null);
    setFileType(null);
    setFileError('');
  };

  // File Selection & Validation
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError('');
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setFileError(`Invalid file format .${ext}. Allowed: JPG, PNG, WEBP, MP4, MOV, WEBM.`);
      return;
    }

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setFileError(`File size exceeds ${MAX_FILE_SIZE_MB}MB limit.`);
      return;
    }

    setSelectedFile(file);
    const isVid = file.type.startsWith('video/') || ['mp4', 'mov', 'webm'].includes(ext);
    setFileType(isVid ? 'video' : 'image');

    const previewUrl = URL.createObjectURL(file);
    setFilePreview(previewUrl);
  };

  // Submit Create or Edit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formValues.title.trim()) {
      toast.error('Title is required.');
      return;
    }

    if (modalMode === 'create' && !selectedFile) {
      setFileError('Please upload a media file (Image or Video) for the slide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();

      if (modalMode === 'create') {
        formData.append('title', formValues.title.trim());
        if (formValues.subTitle.trim()) formData.append('subTitle', formValues.subTitle.trim());
        if (formValues.description.trim()) formData.append('description', formValues.description.trim());
        formData.append('isActive', formValues.isActive ? 'true' : 'false');
        if (selectedFile) {
          formData.append('media', selectedFile);
        }
        const res = await adminApi.createLuxuryAd(formData);
        toast.success(res?.data?.message || `Luxury Ad "${formValues.title}" created successfully.`);
      } else if (modalMode === 'edit' && editingAd) {
        // Send ONLY changed fields
        if (formValues.title.trim() !== (editingAd.title || '')) {
          formData.append('title', formValues.title.trim());
        }
        if (formValues.subTitle.trim() !== (editingAd.subTitle || '')) {
          formData.append('subTitle', formValues.subTitle.trim());
        }
        if (formValues.description.trim() !== (editingAd.description || '')) {
          formData.append('description', formValues.description.trim());
        }
        const initialActive = editingAd.isActive !== false;
        if (formValues.isActive !== initialActive) {
          formData.append('isActive', formValues.isActive ? 'true' : 'false');
        }
        if (selectedFile) {
          formData.append('media', selectedFile);
        }

        const res = await adminApi.updateLuxuryAd(editingAd._id || editingAd.id, formData);
        toast.success(res?.data?.message || `Luxury Ad "${formValues.title}" updated successfully.`);
      }

      handleCloseModal();
      await fetchAds(pagination.page);
    } catch (err) {
      console.error('[AdminLuxuryAds] Save error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to save advertisement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active/Inactive
  const handleToggleActive = async (ad) => {
    const adId = ad._id || ad.id;
    const nextState = !ad.isActive;
    setToggleActiveId(adId);

    try {
      const formData = new FormData();
      formData.append('isActive', nextState ? 'true' : 'false');

      const res = await adminApi.updateLuxuryAd(adId, formData);
      toast.success(
        res?.data?.message || `Ad "${ad.title}" ${nextState ? 'Activated' : 'Deactivated'} successfully.`
      );
      await fetchAds(pagination.page);
    } catch (err) {
      console.error('[AdminLuxuryAds] Toggle error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to toggle status.');
    } finally {
      setToggleActiveId(null);
    }
  };

  // Delete Ad
  const handleConfirmDelete = async () => {
    if (!deletingAd) return;
    const adId = deletingAd._id || deletingAd.id;
    setIsDeleting(true);

    try {
      const res = await adminApi.deleteLuxuryAd(adId);
      toast.success(res?.data?.message || `Luxury ad deleted`);
      setDeletingAd(null);
      await fetchAds(pagination.page);
    } catch (err) {
      console.error('[AdminLuxuryAds] Delete error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to delete advertisement.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4 pb-8 antialiased font-sans">
      {/* Top Breadcrumb & Page Header (Compact & Elegant) */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-stone-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              to="/admin/influencers/videos"
              className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-slate-400 hover:text-slate-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Influencer Videos</span>
            </Link>
            <span className="text-slate-300">/</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/70 text-amber-900 text-[10px] font-mono uppercase tracking-wider font-bold">
              <Sparkles className="w-2.5 h-2.5 text-amber-600 fill-amber-500" />
              <span>Storefront Showcase</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 tracking-tight">
              Luxury Advertisement
            </h1>
            <span className="text-xs text-slate-400 hidden sm:inline">•</span>
            <p className="text-xs text-slate-500 hidden sm:inline">
              Manage /luxury-store hero carousel slides
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchAds(pagination.page, true)}
            disabled={isRefreshing || isLoading}
            className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50 text-slate-600 transition-all cursor-pointer shadow-2xs hover:text-slate-900 disabled:opacity-50"
            title="Refresh Slides"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-amber-600' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF5A00] text-white text-xs font-bold hover:bg-black transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Ad</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar (Clean Compact Row) */}
      <div className="bg-white rounded-xl px-4 py-2.5 border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2.5">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search slides by title..."
            className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Media Type Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-slate-400 uppercase hidden md:inline">Media:</span>
            <select
              value={mediaTypeFilter}
              onChange={(e) => setMediaTypeFilter(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Media Types</option>
              <option value="image">Images Only</option>
              <option value="video">Videos Only</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-slate-400 uppercase hidden md:inline">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Retry Banner (e.g. 404 service unavailable or network error) */}
      {apiError && !isLoading && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-rose-800 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-rose-900">{apiError}</p>
              <p className="text-[11px] text-rose-700">Please verify backend service connection or try refreshing.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchAds(pagination.page, true)}
            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs shrink-0 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Ads List Content */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-stone-200/80 p-8 text-center shadow-2xs space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto" />
          <p className="text-[11px] font-mono text-slate-500 uppercase tracking-widest">
            Loading Luxury Advertisement Slides...
          </p>
        </div>
      ) : filteredAds.length === 0 ? (
        <div className="bg-white rounded-xl border border-stone-200/80 py-8 px-6 text-center shadow-2xs">
          <div className="max-w-xs mx-auto space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center mx-auto text-amber-600">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-base font-bold text-slate-900">
              No advertisements yet
            </h3>
            <p className="text-[11.5px] text-slate-500 leading-relaxed font-sans">
              Create your first luxury hero carousel slide to showcase high-profile collections on the /luxury-store storefront.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={handleOpenCreate}
                className="px-3.5 py-1.5 bg-[#FF5A00] text-white rounded-lg text-xs font-bold hover:bg-black transition-colors"
              >
                Create Ad Now
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-xs font-sans">
              <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-2.5 px-3.5 w-28">Preview</th>
                  <th className="py-2.5 px-3.5 min-w-[200px]">Slide Title & Subtitle</th>
                  <th className="py-2.5 px-3.5 min-w-[200px]">Product Link</th>
                  <th className="py-2.5 px-3.5 text-center">Media Type</th>
                  <th className="py-2.5 px-3.5 text-center">Status</th>
                  <th className="py-2.5 px-3.5 text-center">Created At</th>
                  <th className="py-2.5 px-3.5 text-center w-28">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredAds.map((ad) => {
                  const adId = ad._id || ad.id;
                  const isVideo =
                    ad.media?.type === 'video' ||
                    ad.mediaType === 'video' ||
                    Boolean(ad.videoUrl) ||
                    /\.(mp4|mov|webm)$/i.test(ad.media?.url || '');
                  const mediaUrl = ad.media?.url || ad.mediaUrl || ad.imageUrl || ad.videoUrl || '';
                  const isActive = ad.isActive !== false;

                  return (
                    <tr key={adId} className="hover:bg-stone-50/60 transition-colors">
                      {/* Media Preview (Compact & Clean with video muted & controls) */}
                      <td className="py-2.5 px-3.5">
                        <div className="w-28 h-18 rounded-lg overflow-hidden bg-stone-900 border border-stone-200 relative shrink-0 flex items-center justify-center">
                          {isVideo ? (
                            <video
                              src={mediaUrl}
                              muted
                              controls
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover rounded-lg"
                            />
                          ) : (
                            <img
                              src={mediaUrl}
                              alt={ad.title}
                              onError={(e) => {
                                e.target.src = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80';
                              }}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      </td>

                      {/* Title & Subtitle */}
                      <td className="py-2.5 px-3.5">
                        <div className="space-y-0.5">
                          <p className="font-serif font-bold text-slate-900 text-xs sm:text-sm leading-snug">
                            {ad.title}
                          </p>
                          {ad.subTitle && (
                            <p className="text-[10px] font-mono tracking-wider uppercase text-amber-700 font-semibold">
                              {ad.subTitle}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Product Link (Stored in description) */}
                      <td className="py-2.5 px-3.5">
                        {ad.description ? (
                          <div className="flex items-center gap-1.5 max-w-[220px]">
                            <span className="text-[11.5px] font-mono text-amber-700 bg-amber-50/70 border border-amber-200/60 px-2 py-0.5 rounded truncate" title={ad.description}>
                              {ad.description}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300 italic text-[11px]">No link configured</span>
                        )}
                      </td>

                      {/* Media Type Badge */}
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold uppercase tracking-wider ${
                            isVideo
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {isVideo ? (
                            <>
                              <Film className="w-2.5 h-2.5" />
                              <span>Video</span>
                            </>
                          ) : (
                            <>
                              <ImageIcon className="w-2.5 h-2.5" />
                              <span>Image</span>
                            </>
                          )}
                        </span>
                      </td>

                      {/* Active Status Badge & Toggle */}
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(ad)}
                          disabled={toggleActiveId === adId}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold tracking-tight transition-all cursor-pointer shadow-2xs ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                              : 'bg-stone-100 text-stone-500 border border-stone-200 hover:bg-stone-200 hover:text-stone-700'
                          }`}
                          title={`Click to ${isActive ? 'Deactivate' : 'Activate'}`}
                        >
                          {toggleActiveId === adId ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : isActive ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <XCircle className="w-3 h-3 text-stone-400" />
                          )}
                          <span>{isActive ? 'Active' : 'Inactive'}</span>
                        </button>
                      </td>

                      {/* Created Date */}
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap text-[10.5px] text-slate-500 font-mono">
                        {ad.createdAt
                          ? new Date(ad.createdAt).toLocaleDateString('en-GB')
                          : '—'}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(ad)}
                            className="p-1 rounded-md text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Edit Slide"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingAd(ad)}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Slide"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="px-5 py-3 bg-[#FAF9F7] border-t border-stone-200 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-500">
                Page <span className="font-bold text-slate-900">{pagination.page}</span> of{' '}
                <span className="font-bold text-slate-900">{pagination.totalPages}</span> (
                {pagination.total} Total Slides)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fetchAds(pagination.page - 1)}
                  disabled={pagination.page <= 1 || isLoading}
                  className="px-2.5 py-1 rounded-md border border-stone-200 bg-white text-xs font-semibold text-slate-700 hover:bg-stone-50 disabled:opacity-40 transition-colors flex items-center gap-1"
                >
                  <ChevronLeft className="w-3 h-3" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => fetchAds(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages || isLoading}
                  className="px-2.5 py-1 rounded-md border border-stone-200 bg-white text-xs font-semibold text-slate-700 hover:bg-stone-50 disabled:opacity-40 transition-colors flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-stone-200/90 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-[#0A1128] via-[#101A38] to-[#0A1128] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-400 text-stone-950 flex items-center justify-center shadow-xs">
                  <Sparkles className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-white">
                    {modalMode === 'create' ? 'Create Luxury Advertisement' : 'Edit Luxury Advertisement'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Hero carousel slide on /luxury-store
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={isSubmitting}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
              {/* Title */}
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formValues.title}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. The Royal Nocturne Edition"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
                />
              </div>

              {/* Subtitle */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700">
                    Subtitle (Optional)
                  </label>
                  <span className="text-[10px] text-slate-400 font-sans">Displayed below title</span>
                </div>
                <textarea
                  rows={2}
                  value={formValues.subTitle}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, subTitle: e.target.value }))}
                  placeholder="e.g. Evocative description celebrating fine materials and artisanal craftsmanship..."
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
                />
              </div>

              {/* Product Link (Stored in description) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700">
                    Product Link (Optional)
                  </label>
                  <span className="text-[10px] text-slate-400 font-sans">Destination for hero CTA button</span>
                </div>
                <input
                  type="text"
                  value={formValues.description}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Paste product page link or product ID (e.g. /product/123 or 64b8f...)"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
                />
              </div>

              {/* Media Upload Area */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700">
                    Media File {modalMode === 'create' && <span className="text-rose-500">*</span>}
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    JPG, PNG, WEBP, MP4, MOV, WEBM (Max {MAX_FILE_SIZE_MB}MB)
                  </span>
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-200 hover:border-amber-400 bg-stone-50/70 hover:bg-stone-50 rounded-2xl p-4 text-center cursor-pointer transition-colors relative overflow-hidden"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {filePreview ? (
                    <div className="space-y-3">
                      <div className="w-full h-36 rounded-xl overflow-hidden bg-black relative flex items-center justify-center">
                        {fileType === 'video' ? (
                          <video
                            src={filePreview}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={filePreview}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-black/70 text-amber-300 uppercase">
                          {selectedFile ? 'New File Selected' : 'Current Media'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium">
                        Click to change or select another file
                      </p>
                    </div>
                  ) : (
                    <div className="py-4 space-y-2">
                      <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center mx-auto text-slate-500 shadow-2xs">
                        <Upload className="w-5 h-5 text-amber-600" />
                      </div>
                      <p className="text-xs font-semibold text-slate-700">
                        Click to upload slide media
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        High-resolution images or short aesthetic luxury looping videos
                      </p>
                    </div>
                  )}
                </div>

                {fileError && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{fileError}</span>
                  </p>
                )}
              </div>

              {/* Active Toggle */}
              <div className="pt-2 flex items-center justify-between p-3.5 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <p className="font-bold text-slate-900 text-xs">Live on Luxury Storefront</p>
                  <p className="text-[10.5px] text-slate-500">
                    Active slides appear immediately in the /luxury-store hero carousel
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formValues.isActive}
                    onChange={(e) => setFormValues((prev) => ({ ...prev, isActive: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-stone-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-slate-600 hover:bg-stone-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#FF5A00] hover:bg-black text-white font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : modalMode === 'create' ? 'Create Slide' : 'Update Slide'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAd && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white max-w-sm w-full rounded-2xl p-6 shadow-2xl border border-stone-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-base text-slate-900">
                Delete Advertisement?
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                Are you sure you want to delete <span className="font-bold text-slate-900">"{deletingAd.title}"</span>? This will remove it from the hero carousel slides.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingAd(null)}
                disabled={isDeleting}
                className="flex-1 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
