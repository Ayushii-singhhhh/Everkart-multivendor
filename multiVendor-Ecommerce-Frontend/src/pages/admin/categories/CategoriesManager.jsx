// src/pages/admin/categories/CategoriesManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  fetchAdminBanners,
  createAdminBanner,
  updateAdminBanner,
  deleteAdminBanner,
  fetchAdminProducts,
} from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';
import HomeCategoriesTab from './HomeCategoriesTab';
import {
  AlertTriangle,
  Box,
  CheckCircle,
  CheckCircle2,
  Edit,
  ExternalLink,
  Eye,
  Grid,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Video,
  X,
  XCircle,
  Crown,
  Filter,
} from 'lucide-react';

export const CategoriesManager = () => {
  const dispatch = useAppDispatch();
  const rawCategories = useAppSelector((state) => state.admin?.categories || []);
  const rawBanners = useAppSelector((state) => state.admin?.banners || []);
  const rawProducts = useAppSelector((state) => state.admin?.products || []);

  // Active Tab: 'CATEGORIES' or 'BANNERS' (api_documentation.md: Catalog Management - Categories & Banners)
  const [activeTab, setActiveTab] = useState('CATEGORIES');

  const [search, setSearch] = useState('');
  const [bannerSearch, setBannerSearch] = useState('');
  const [categoryTypeFilter, setCategoryTypeFilter] = useState('ALL'); // 'ALL' | 'CLASSIC' | 'LUXURY'

  // Category Modal Mode
  const [modalMode, setModalMode] = useState(null); // 'CREATE' | 'EDIT' | null
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Banner Modal Mode
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [deleteBannerConfirm, setDeleteBannerConfirm] = useState(null);
  const [previewBanner, setPreviewBanner] = useState(null); // Max Space Full Image Lightbox Preview

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Category Form state
  const [formType, setFormType] = useState('classic'); // 'classic' | 'luxury'
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formReturnDays, setFormReturnDays] = useState(7);
  const [formStatus, setFormStatus] = useState('Active');
  const [formError, setFormError] = useState('');

  // Category Media state
  const [originalImageUrl, setOriginalImageUrl] = useState('');
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const [newImageFile, setNewImageFile] = useState(null);
  const [lowResWarning, setLowResWarning] = useState('');
  const [imageSizeTip, setImageSizeTip] = useState('');

  const [originalVideoUrl, setOriginalVideoUrl] = useState('');
  const [previewVideoUrl, setPreviewVideoUrl] = useState('');
  const [newVideoFile, setNewVideoFile] = useState(null);
  const [removeVideo, setRemoveVideo] = useState(false);
  const [videoSizeTip, setVideoSizeTip] = useState('');

  const [homeRefreshTrigger, setHomeRefreshTrigger] = useState(0);

  // Banner Form state (POST /api/banners per api_documentation.md)
  const [bannerForm, setBannerForm] = useState({
    title: '',
    type: 'luxury',
    imageUrl: '',
    linkUrl: '',
    isActive: true,
  });
  const [bannerFormFile, setBannerFormFile] = useState(null);
  const [bannerFormError, setBannerFormError] = useState('');

  const loadData = async (targetTab = activeTab) => {
    setIsRefreshing(true);
    try {
      if (targetTab === 'BANNERS') {
        await dispatch(fetchAdminBanners());
      } else {
        await Promise.allSettled([
          dispatch(fetchAdminCategories()),
          dispatch(fetchAdminProducts({ page: 1, limit: 100 })),
        ]);
      }
    } catch (err) {
      console.warn('Could not fetch data:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(activeTab);
  }, [dispatch, activeTab]);

  // Handle ESC key to dismiss full-screen lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && previewBanner) {
        setPreviewBanner(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewBanner]);

  // Safe URL extractor for string or object images (Cloudinary)
  const extractImageUrl = (img) => {
    if (!img) return '';
    if (typeof img === 'string') return img;
    if (typeof img === 'object') return img.url || img.secure_url || img.path || '';
    return '';
  };

  // Safe URL extractor for string or object videos
  const extractVideoUrl = (vid) => {
    if (!vid) return '';
    if (typeof vid === 'string') return vid;
    if (typeof vid === 'object') return vid.url || vid.secure_url || vid.path || '';
    return '';
  };

  // Normalize category schema with derived store usage based on products
  const normalizedCategories = useMemo(() => {
    // Build a map of category usage from rawProducts
    const catUsageMap = new Map();
    if (Array.isArray(rawProducts)) {
      rawProducts.forEach((p) => {
        const catId = String(p.categoryId || p.category?._id || p.category || '');
        const isLux = Boolean(p.isLuxury || p.luxuryStatus === 'approved' || p.requestLuxury);
        if (catId) {
          if (!catUsageMap.has(catId)) {
            catUsageMap.set(catId, { classic: false, luxury: false, count: 0 });
          }
          const usage = catUsageMap.get(catId);
          usage.count += 1;
          if (isLux) usage.luxury = true;
          else usage.classic = true;
        }
      });
    }

    return rawCategories.map((c) => {
      const id = String(c._id || c.id || `CAT-${Math.random().toString().slice(2, 6)}`);
      const name = c.name || 'Unnamed Category';
      const slug = c.slug || name.toLowerCase().replace(/\s+/g, '-');
      const description = c.description || '';
      const image =
        extractImageUrl(c.image) ||
        extractImageUrl(c.thumbnail) ||
        'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
      const status = c.status || (c.isActive !== false ? 'Active' : 'Inactive');
      const subCount = c.subcategoriesCount ?? c.subcategories?.length ?? 0;
      
      const usage = catUsageMap.get(id);
      const prodCount = c.productsCount ?? c.productCount ?? (usage?.count ?? 0);
      const createdDate = c.createdAt
        ? new Date(c.createdAt).toLocaleDateString('en-GB')
        : 'Active Catalog';

      // Derived store usage from actual products
      let storeUsage = 'Unassigned';
      if (usage?.luxury && usage?.classic) {
        storeUsage = 'Classic & Luxury';
      } else if (usage?.luxury) {
        storeUsage = 'Luxury';
      } else if (usage?.classic) {
        storeUsage = 'Classic';
      } else if (prodCount > 0) {
        storeUsage = 'Classic';
      }

      return {
        ...c,
        id,
        name,
        slug,
        description,
        image,
        status,
        subCount,
        prodCount,
        createdDate,
        storeUsage,
      };
    });
  }, [rawCategories, rawProducts]);

  // Normalize banners schema from database
  const normalizedBanners = useMemo(() => {
    let list = [];
    if (Array.isArray(rawBanners) && rawBanners.length > 0) {
      list = rawBanners;
    } else if (rawBanners?.items && Array.isArray(rawBanners.items)) {
      list = rawBanners.items;
    } else if (rawBanners?.data && Array.isArray(rawBanners.data)) {
      list = rawBanners.data;
    } else if (rawBanners?.banners && Array.isArray(rawBanners.banners)) {
      list = rawBanners.banners;
    }

    return list.map((b) => {
      const bannerId = b._id || b.id;
      const title =
        b.title ||
        (b.type ? `${b.type.charAt(0).toUpperCase() + b.type.slice(1)} Banner` : 'Promotional Banner');
      const imageUrl =
        extractImageUrl(b.image) ||
        b.imageUrl ||
        'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80';
      const linkUrl = b.link || b.linkUrl || '/';
      const isActive = b.isActive !== false;
      const createdDate = b.createdAt
        ? new Date(b.createdAt).toLocaleDateString('en-GB')
        : 'Active';

      return {
        ...b,
        id: bannerId,
        _id: bannerId,
        title,
        type: b.type || 'luxury',
        imageUrl,
        linkUrl,
        isActive,
        createdDate,
      };
    });
  }, [rawBanners]);

  const filteredCategories = normalizedCategories.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase());

    const matchesType =
      categoryTypeFilter === 'ALL' ||
      (categoryTypeFilter === 'LUXURY' && (c.storeUsage === 'Luxury' || c.storeUsage === 'Classic & Luxury')) ||
      (categoryTypeFilter === 'CLASSIC' && (c.storeUsage === 'Classic' || c.storeUsage === 'Classic & Luxury'));

    return matchesSearch && matchesType;
  });

  const filteredBanners = normalizedBanners.filter(
    (b) =>
      b.title.toLowerCase().includes(bannerSearch.toLowerCase()) ||
      b.linkUrl.toLowerCase().includes(bannerSearch.toLowerCase())
  );

  // Cleanup helper for object URLs
  const revokeBlobUrls = () => {
    if (previewImageUrl && previewImageUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewImageUrl);
      } catch (_) {}
    }
    if (previewVideoUrl && previewVideoUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewVideoUrl);
      } catch (_) {}
    }
  };

  // Close Category Modal with cleanup
  const closeCategoryModal = () => {
    revokeBlobUrls();
    setModalMode(null);
    setEditingCategory(null);
    setFormError('');
    setNewImageFile(null);
    setNewVideoFile(null);
    setRemoveVideo(false);
    setLowResWarning('');
    setImageSizeTip('');
    setVideoSizeTip('');
  };

  // Open Category Create
  const openCreateModal = () => {
    revokeBlobUrls();
    setModalMode('CREATE');
    setEditingCategory(null);
    setFormType('classic');
    setFormName('');
    setFormDesc('');
    setFormReturnDays(7);
    setFormStatus('Active');
    setFormError('');

    setOriginalImageUrl('');
    setPreviewImageUrl('');
    setNewImageFile(null);
    setLowResWarning('');
    setImageSizeTip('');

    setOriginalVideoUrl('');
    setPreviewVideoUrl('');
    setNewVideoFile(null);
    setRemoveVideo(false);
    setVideoSizeTip('');
  };

  // Open Category Edit
  const openEditModal = (cat) => {
    revokeBlobUrls();
    const currentImg = extractImageUrl(cat.image) || extractImageUrl(cat.thumbnail) || '';
    const currentVid = extractVideoUrl(cat.video) || extractVideoUrl(cat.videoUrl) || '';

    setModalMode('EDIT');
    setEditingCategory(cat);
    setFormType(cat.type || 'classic');
    setFormName(cat.name || '');
    setFormDesc(cat.description || '');
    setFormReturnDays(cat.returnDays ?? 7);
    setFormStatus(cat.status || (cat.isActive !== false ? 'Active' : 'Inactive'));
    setFormError('');

    setOriginalImageUrl(currentImg);
    setPreviewImageUrl(currentImg);
    setNewImageFile(null);
    setLowResWarning('');
    setImageSizeTip('');

    setOriginalVideoUrl(currentVid);
    setPreviewVideoUrl(currentVid);
    setNewVideoFile(null);
    setRemoveVideo(false);
    setVideoSizeTip('');
  };

  // File Picker Handlers for Image
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    // Hard limit: 2 MB
    if (file.size > 2 * 1024 * 1024) {
      setFormError('Image size exceeds 2 MB hard limit. Please select a smaller image.');
      return;
    }

    // Recommended limit: 300 KB
    if (file.size > 300 * 1024) {
      setImageSizeTip(`Selected: ${(file.size / 1024).toFixed(0)} KB (Recommended < 300 KB for optimal speed)`);
    } else {
      setImageSizeTip(`Selected: ${(file.size / 1024).toFixed(0)} KB`);
    }

    if (previewImageUrl && previewImageUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewImageUrl);
      } catch (_) {}
    }

    const objectUrl = URL.createObjectURL(file);
    setNewImageFile(file);
    setPreviewImageUrl(objectUrl);
    setFormError('');

    // Check natural dimensions (< 600px width warning)
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth || 0;
      const h = img.naturalHeight || 0;
      if (w > 0 && w < 600) {
        setLowResWarning(`Low-res image (${w}×${h}px). Recommended width ≥ 600px for sharp high-DPI storefront cards.`);
      } else {
        setLowResWarning('');
      }
    };
    img.src = objectUrl;
  };

  const handleUndoImage = () => {
    if (previewImageUrl && previewImageUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewImageUrl);
      } catch (_) {}
    }
    setNewImageFile(null);
    setPreviewImageUrl(originalImageUrl);
    setLowResWarning('');
    setImageSizeTip('');
  };

  // File Picker Handlers for Video
  const handleVideoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    // Hard limit: 10 MB
    if (file.size > 10 * 1024 * 1024) {
      setFormError('Video size exceeds 10 MB limit. Please select a video under 10 MB.');
      return;
    }

    setVideoSizeTip(`Selected: ${(file.size / (1024 * 1024)).toFixed(1)} MB`);

    if (previewVideoUrl && previewVideoUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewVideoUrl);
      } catch (_) {}
    }

    const objectUrl = URL.createObjectURL(file);
    setNewVideoFile(file);
    setPreviewVideoUrl(objectUrl);
    setRemoveVideo(false);
    setFormError('');
  };

  const handleRemoveVideo = () => {
    if (previewVideoUrl && previewVideoUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewVideoUrl);
      } catch (_) {}
    }
    setNewVideoFile(null);
    setPreviewVideoUrl('');
    setRemoveVideo(true);
    setVideoSizeTip('Video will be removed on save.');
  };

  const handleUndoVideo = () => {
    if (previewVideoUrl && previewVideoUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewVideoUrl);
      } catch (_) {}
    }
    setNewVideoFile(null);
    setRemoveVideo(false);
    setPreviewVideoUrl(originalVideoUrl);
    setVideoSizeTip('');
  };

  // Submit Category (POST /api/admin/categories or PATCH /api/admin/categories/:id)
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Category name is required.');
      return;
    }

    if (modalMode === 'CREATE' && !newImageFile && !previewImageUrl) {
      setFormError('Category image is required for new categories.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      if (modalMode === 'CREATE') {
        let payload;
        if (newImageFile) {
          payload = new FormData();
          // Silently default type to 'classic' if backend schema validates it, while frontend treats categories as unified
          payload.append('type', 'classic');
          payload.append('name', formName.trim());
          payload.append('image', newImageFile);
          if (newVideoFile) payload.append('video', newVideoFile);
          if (formDesc.trim()) payload.append('description', formDesc.trim());
          payload.append('returnDays', String(formReturnDays || 7));
          payload.append('isActive', String(formStatus === 'Active'));
        } else {
          payload = {
            type: 'classic',
            name: formName.trim(),
            image: typeof previewImageUrl === 'string' ? previewImageUrl.trim() : '',
            description: formDesc.trim(),
            returnDays: Number(formReturnDays) || 7,
            isActive: formStatus === 'Active',
          };
        }

        await dispatch(createAdminCategory(payload)).unwrap();
        toast.success(`Category "${formName.trim()}" created successfully.`);
        closeCategoryModal();
        await dispatch(fetchAdminCategories());
        setHomeRefreshTrigger((prev) => prev + 1);
      } else {
        // EDIT MODE
        const catId = editingCategory?._id || editingCategory?.id;
        const hasMediaChange = Boolean(newImageFile || newVideoFile || removeVideo);

        let payload;
        if (hasMediaChange) {
          // Multipart FormData for media replace
          payload = new FormData();
          payload.append('type', 'classic');
          payload.append('name', formName.trim());
          payload.append('description', formDesc.trim());
          payload.append('returnDays', String(formReturnDays || 7));
          payload.append('isActive', String(formStatus === 'Active'));
          if (newImageFile) {
            payload.append('image', newImageFile);
          }
          if (newVideoFile) {
            payload.append('video', newVideoFile);
          }
          if (removeVideo) {
            payload.append('removeVideo', 'true');
          }
        } else {
          // No media change -> Send clean JSON so existing image/video stays untouched
          payload = {
            type: 'classic',
            name: formName.trim(),
            description: formDesc.trim(),
            returnDays: Number(formReturnDays) || 7,
            isActive: formStatus === 'Active',
          };
        }

        await dispatch(
          updateAdminCategory({
            id: catId,
            data: payload,
          })
        ).unwrap();

        toast.success(`Category "${formName.trim()}" updated successfully.`);
        closeCategoryModal();
        await dispatch(fetchAdminCategories());
        setHomeRefreshTrigger((prev) => prev + 1);
      }
    } catch (err) {
      console.error('[CategoriesManager] Category save error:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        (typeof err === 'string' ? err : 'Operation failed');

      const isMultipartIssue =
        modalMode === 'EDIT' &&
        (newImageFile || newVideoFile) &&
        (errMsg.includes('Multer') ||
          errMsg.includes('Unexpected field') ||
          errMsg.includes('multipart') ||
          errMsg.includes('form-data') ||
          errMsg.includes('boundary') ||
          errMsg.includes('not supported') ||
          errMsg.includes('415'));

      if (isMultipartIssue) {
        setFormError(
          `Image badalne ke liye backend update support chahiye. (${errMsg})`
        );
      } else {
        setFormError(errMsg);
      }
      toast.error(errMsg);
      // Keep modal open so admin can review or retry
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Category
  const handleDeleteCategory = async () => {
    if (!deleteConfirm) return;
    const catId = deleteConfirm.id || deleteConfirm._id;
    try {
      // Validate MongoDB ObjectId (24 hex characters)
      if (!catId || !/^[0-9a-fA-F]{24}$/.test(catId)) {
        dispatch({ type: 'admin/deleteCategory/fulfilled', payload: catId });
        toast.success(`Category removed.`);
        setDeleteConfirm(null);
        return;
      }
      await dispatch(deleteAdminCategory(catId)).unwrap();
      toast.success(`Deleted category "${deleteConfirm.name}".`);
      setDeleteConfirm(null);
      await dispatch(fetchAdminCategories());
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete category.');
    }
  };

  // Toggle Category Status
  const toggleCategoryStatus = async (cat) => {
    const nextStatus = cat.status === 'Active' ? 'Inactive' : 'Active';
    const catId = cat.id || cat._id;
    try {
      if (!catId || !/^[0-9a-fA-F]{24}$/.test(catId)) {
        toast.warning('Invalid category identifier.');
        return;
      }
      await dispatch(
        updateAdminCategory({
          id: catId,
          data: { isActive: nextStatus === 'Active' },
        })
      ).unwrap();
      toast.success(`Category status updated to ${nextStatus}.`);
      await loadData();
    } catch (err) {
      toast.error('Failed to update category status.');
    }
  };

  // Open Banner Create Modal
  const openCreateBannerModal = () => {
    setEditingBanner(null);
    setBannerForm({
      title: '',
      type: 'luxury',
      imageUrl: '',
      linkUrl: '',
      isActive: true,
    });
    setBannerFormFile(null);
    setBannerFormError('');
    setShowBannerModal(true);
  };

  // Open Banner Edit Modal
  const openEditBannerModal = (banner) => {
    setEditingBanner(banner);
    setBannerForm({
      title: banner.title || '',
      type: (banner.type || 'luxury').toLowerCase(),
      imageUrl: banner.imageUrl || '',
      linkUrl: banner.linkUrl && banner.linkUrl !== 'none' ? banner.linkUrl : '',
      isActive: banner.isActive !== false,
    });
    setBannerFormFile(null);
    setBannerFormError('');
    setShowBannerModal(true);
  };

  // Submit Banner (POST /api/admin/banners or PATCH /api/admin/banners/:id)
  const handleBannerSubmit = async (e) => {
    e.preventDefault();
    if (!bannerFormFile && !bannerForm.imageUrl?.trim()) {
      setBannerFormError('Please upload a banner image file or provide an image URL.');
      return;
    }

    setIsSubmitting(true);
    setBannerFormError('');

    try {
      if (editingBanner) {
        // Edit mode (PATCH /api/admin/banners/:id)
        const bannerId = editingBanner.id || editingBanner._id;
        let payload;
        if (bannerFormFile) {
          payload = new FormData();
          payload.append('type', bannerForm.type || 'luxury');
          payload.append('title', bannerForm.title?.trim() || '');
          payload.append('image', bannerFormFile);
          payload.append('link', bannerForm.linkUrl?.trim() || '');
          payload.append('isActive', String(Boolean(bannerForm.isActive)));
        } else {
          payload = {
            type: bannerForm.type || 'luxury',
            title: bannerForm.title?.trim() || '',
            link: bannerForm.linkUrl?.trim() || '',
            isActive: Boolean(bannerForm.isActive),
          };
          if (bannerForm.imageUrl?.trim() && !bannerForm.imageUrl.startsWith('blob:')) {
            payload.image = bannerForm.imageUrl.trim();
          }
        }

        await dispatch(updateAdminBanner({ id: bannerId, data: payload })).unwrap();
        toast.success(`Banner updated successfully.`);
      } else {
        // Create mode (POST /api/admin/banners)
        let payload;
        if (bannerFormFile) {
          payload = new FormData();
          payload.append('type', bannerForm.type || 'luxury');
          if (bannerForm.title?.trim()) payload.append('title', bannerForm.title.trim());
          payload.append('image', bannerFormFile);
          if (bannerForm.linkUrl?.trim()) payload.append('link', bannerForm.linkUrl.trim());
          payload.append('isActive', String(Boolean(bannerForm.isActive)));
        } else {
          payload = {
            type: bannerForm.type || 'luxury',
            title: bannerForm.title?.trim() || '',
            image: bannerForm.imageUrl.trim(),
            link: bannerForm.linkUrl?.trim() || '',
            isActive: Boolean(bannerForm.isActive),
          };
        }

        await dispatch(createAdminBanner(payload)).unwrap();
        toast.success(`Promotional banner published successfully.`);
      }
      setShowBannerModal(false);
      setEditingBanner(null);
      await dispatch(fetchAdminBanners());
    } catch (err) {
      toast.error(err.message || 'Failed to save banner.');
      setBannerFormError(err.message || 'Banner operation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Banner
  const handleDeleteBanner = async () => {
    if (!deleteBannerConfirm) return;
    const bannerId = deleteBannerConfirm.id || deleteBannerConfirm._id;
    try {
      // Validate MongoDB ObjectId (24 hex characters)
      if (!bannerId || !/^[0-9a-fA-F]{24}$/.test(bannerId)) {
        // If it's a non-MongoDB or mock ID, remove from state without calling backend with invalid ID
        dispatch({ type: 'admin/deleteBanner/fulfilled', payload: bannerId });
        toast.success(`Banner removed.`);
        setDeleteBannerConfirm(null);
        return;
      }
      await dispatch(deleteAdminBanner(bannerId)).unwrap();
      toast.success(`Banner "${deleteBannerConfirm.title}" removed.`);
      setDeleteBannerConfirm(null);
      await dispatch(fetchAdminBanners());
    } catch (err) {
      toast.error(err.message || 'Failed to delete banner.');
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 font-sans max-w-[1480px] mx-auto px-1 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] text-amber-700 font-semibold tracking-wider uppercase bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70">
              Catalog Management
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-sans text-slate-900 tracking-tight">
            {activeTab === 'CATEGORIES'
              ? 'Category Management'
              : activeTab === 'BANNERS'
              ? 'Storefront Promotional Banners'
              : 'Home Categories Showcase'}
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            {activeTab === 'CATEGORIES'
              ? 'Configure top-level storefront luxury categories, descriptions, and activation statuses.'
              : activeTab === 'BANNERS'
              ? 'Add and manage active promotional hero banners for the client storefront.'
              : 'Manage up to 14 featured categories displayed on the storefront home bento grid.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'
              }`}
            />
            <span>Refresh</span>
          </button>

          {activeTab === 'CATEGORIES' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Create Category</span>
            </button>
          )}
          {activeTab === 'BANNERS' && (
            <button
              type="button"
              onClick={openCreateBannerModal}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Add Promotional Banner</span>
            </button>
          )}
        </div>
      </div>

      {/* Catalog Management Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-stone-200/80 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('CATEGORIES')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'CATEGORIES'
              ? 'bg-[#FF5A00] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-stone-100 border border-stone-200'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>Categories ({normalizedCategories.length})</span>
        </button>

        {/* Filter between derived Store views (Derived from products) */}
        <div className="flex items-center gap-1 bg-stone-100/90 p-1 rounded-xl border border-stone-200/80 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('CATEGORIES');
              setCategoryTypeFilter('ALL');
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'CATEGORIES' && categoryTypeFilter === 'ALL'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            All Common
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('CATEGORIES');
              setCategoryTypeFilter('CLASSIC');
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer ${
              activeTab === 'CATEGORIES' && categoryTypeFilter === 'CLASSIC'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
            title="Shows categories with active products in Classic Store"
          >
            <span>Used in Classic</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('CATEGORIES');
              setCategoryTypeFilter('LUXURY');
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer ${
              activeTab === 'CATEGORIES' && categoryTypeFilter === 'LUXURY'
                ? 'bg-[#FAF3E0] text-[#875E0A] font-bold shadow-xs border border-[#D4AF37]/50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
            title="Shows categories with active products in Luxury Store"
          >
            <Crown className="w-3 h-3 text-[#B7950B] fill-[#B7950B]" />
            <span>Used in Luxury</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('BANNERS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'BANNERS'
              ? 'bg-[#FF5A00] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-stone-100 border border-stone-200'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
          <span>Homepage Banners ({normalizedBanners.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('HOME_CATEGORIES')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'HOME_CATEGORIES'
              ? 'bg-[#FF5A00] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-stone-100 border border-stone-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Home Categories</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: CATEGORIES MANAGEMENT (POST /api/categories, GET /api/categories)  */}
      {/* ========================================================================= */}
      {activeTab === 'CATEGORIES' && (
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories by name or description..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
              />
            </div>
            <span className="text-xs text-slate-400 font-semibold hidden sm:inline-block">
              Total: {normalizedCategories.length} Categories
            </span>
          </div>

          {/* Categories Grid Table */}
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-xs font-sans">
                <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-4">Category Image & Name</th>
                    <th className="py-3 px-4">Store Usage</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 text-center">Subcategories</th>
                    <th className="py-3 px-4 text-center">Linked Products</th>
                    <th className="py-3 px-4">Created Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredCategories.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-16 text-center">
                        <div className="max-w-xs mx-auto text-center space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                            <Box className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-bold text-slate-800">No categories found</p>
                          <p className="text-xs text-slate-400">
                            Create your first luxury category to organize storefront articles.
                          </p>
                          <button
                            type="button"
                            onClick={openCreateModal}
                            className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
                          >
                            Create Category
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-[#FAF9F7]/70 transition-colors group">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={cat.image}
                              alt={cat.name}
                              className="w-10 h-10 rounded-xl object-cover border border-stone-200 shrink-0 bg-stone-100"
                              onError={(e) => {
                                e.target.src =
                                  'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
                              }}
                            />
                            <div>
                              <p className="font-bold text-slate-900 group-hover:text-black transition-colors">
                                {cat.name}
                              </p>
                              <span className="text-[11px] text-slate-400 font-mono">
                                /{cat.slug}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {cat.storeUsage === 'Luxury' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#FAF3E0] text-[#875E0A] border border-[#D4AF37]/60">
                              <Crown className="w-3 h-3 text-[#B7950B] fill-[#B7950B]" />
                              <span>Used in Luxury</span>
                            </span>
                          ) : cat.storeUsage === 'Classic & Luxury' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-slate-800 border border-amber-300">
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <span>Classic & Luxury</span>
                            </span>
                          ) : cat.storeUsage === 'Classic' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-stone-100 text-slate-700 border border-stone-200">
                              <span>Used in Classic</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-stone-100 text-stone-400">
                              No products yet
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                          {cat.description}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/80">
                            <Layers className="w-3 h-3 text-amber-600" />
                            <span>{cat.subCount}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-slate-700">
                            {cat.prodCount} products
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">{cat.createdDate}</td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => toggleCategoryStatus(cat)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                              cat.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-stone-100 text-slate-500 border border-stone-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                cat.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            <span>{cat.status}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(cat)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                              title="Edit Category"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(cat)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Category"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PROMOTIONAL BANNERS (POST /api/banners, GET /api/banners)          */}
      {/* ========================================================================= */}
      {activeTab === 'BANNERS' && (
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bannerSearch}
                onChange={(e) => setBannerSearch(e.target.value)}
                placeholder="Search banners by title or link URL..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
              />
            </div>
            <span className="text-xs text-slate-400 font-semibold hidden sm:inline-block">
              Total: {normalizedBanners.length} Banners
            </span>
          </div>

          {/* Banners Grid Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBanners.length === 0 ? (
              <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-stone-200/80 shadow-2xs">
                <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                <p className="font-semibold text-slate-700 text-sm">No promotional banners in catalog</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Click &quot;+ Create Banner&quot; above to publish official promotional banners for the storefront.
                </p>
              </div>
            ) : (
              filteredBanners.map((banner) => (
                <div
                  key={banner.id}
                  onClick={() => setPreviewBanner(banner)}
                  className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden group hover:border-[#D4AF37] hover:shadow-md transition-all flex flex-col cursor-pointer"
                  title="Click to view banner in full space"
                >
                  <div className="h-44 sm:h-52 w-full relative overflow-hidden bg-stone-900">
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.target.src =
                          'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80';
                      }}
                    />
                    {/* Hover expand hint */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/80 backdrop-blur-md text-white text-xs font-semibold shadow-lg border border-white/20">
                        <Maximize2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>View Full Banner</span>
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold shadow-md ${
                          banner.isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-800/80 text-slate-200'
                        }`}
                      >
                        {banner.isActive ? 'Active on Storefront' : 'Hidden'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#9A7B1C] transition-colors">
                          {banner.title}
                        </h3>
                        <span className="text-[10px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 shrink-0">
                          {banner.type || 'luxury'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 font-mono">
                        <Tag className="w-3 h-3 text-amber-600 shrink-0" />
                        <span className="truncate">{banner.linkUrl}</span>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs text-slate-400">
                      <span>Published: {banner.createdDate}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditBannerModal(banner);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                          title="Edit banner"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewBanner(banner);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                          title="Expand Full Banner Image"
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteBannerConfirm(banner);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete banner"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: HOME CATEGORIES SHOWCASE                                          */}
      {/* ========================================================================= */}
      {activeTab === 'HOME_CATEGORIES' && (
        <HomeCategoriesTab key={`home-tab-${homeRefreshTrigger}`} allCategories={normalizedCategories} />
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: CREATE / EDIT CATEGORY MODAL                                      */}
      {/* ========================================================================= */}
      {modalMode && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[88vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 shrink-0 bg-white">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                {modalMode === 'CREATE' ? 'Create New Category' : 'Edit Category'}
              </h3>
              <button
                type="button"
                onClick={closeCategoryModal}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              id="category-form"
              onSubmit={handleCategorySubmit}
              className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1"
            >
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Category Name */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Fine Jewellery, High Perfumery, Haute Horlogerie"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Editorial description of this luxury merchandise tier..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
                />
              </div>

              {/* Return Policy Days */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Return Policy (Days)
                </label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={formReturnDays}
                  onChange={(e) => setFormReturnDays(Number(e.target.value) || 0)}
                  placeholder="e.g. 7"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
                />
                <span className="text-[10.5px] text-slate-400 mt-1 block">
                  Return window for customer orders under this category.
                </span>
              </div>

              {/* Category Image Section */}
              <div className="space-y-2 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-700 font-semibold">
                    Category Image {modalMode === 'CREATE' && <span className="text-rose-500">*</span>}
                  </label>
                  {newImageFile && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 uppercase tracking-wider">
                      New Image Selected
                    </span>
                  )}
                </div>

                {/* Image Preview Box */}
                <div className="relative w-full h-44 rounded-xl border border-stone-200 bg-stone-100 overflow-hidden flex items-center justify-center">
                  {previewImageUrl ? (
                    <img
                      src={previewImageUrl}
                      alt="Category Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-stone-400 gap-1.5 p-4 text-center">
                      <ImageIcon className="w-8 h-8 stroke-1" />
                      <span className="text-xs">No image selected</span>
                    </div>
                  )}

                  {/* Low-res warning badge overlay if detected */}
                  {lowResWarning && (
                    <div className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-amber-500/90 backdrop-blur-xs text-white text-[10.5px] font-semibold flex items-center gap-1 shadow-xs">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Low-Res</span>
                    </div>
                  )}
                </div>

                {/* Action buttons under image */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <label className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-slate-800 font-semibold cursor-pointer inline-flex items-center gap-1.5 text-xs shadow-2xs transition-colors">
                    <Upload className="w-3.5 h-3.5 text-slate-600" />
                    <span>{previewImageUrl ? 'Change image' : 'Upload image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleImageChange}
                    />
                  </label>

                  {newImageFile && (
                    <button
                      type="button"
                      onClick={handleUndoImage}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-100 hover:bg-stone-200 text-slate-700 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Revert to original image"
                    >
                      <RotateCcw className="w-3 h-3 text-slate-500" />
                      <span>Undo</span>
                    </button>
                  )}

                  <span className="text-[10.5px] text-slate-400 font-mono ml-auto">
                    JPG, PNG, WEBP • Max 2 MB (≤300 KB recommended)
                  </span>
                </div>

                {/* Dimension warning message */}
                {lowResWarning && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                    <span>{lowResWarning}</span>
                  </div>
                )}

                {imageSizeTip && (
                  <div className="text-[11px] text-slate-500 font-mono">
                    {imageSizeTip}
                  </div>
                )}
              </div>

              {/* Category Video Section */}
              <div className="space-y-2 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-700 font-semibold">
                    Category Video (Optional Reel / Teaser)
                  </label>
                  {newVideoFile && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 uppercase tracking-wider">
                      New Video Selected
                    </span>
                  )}
                </div>

                {/* Video Preview Box */}
                {removeVideo ? (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center justify-between">
                    <span>Video will be removed upon saving.</span>
                    <button
                      type="button"
                      onClick={handleUndoVideo}
                      className="text-xs font-bold text-rose-800 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Undo</span>
                    </button>
                  </div>
                ) : previewVideoUrl ? (
                  <div className="relative w-full h-44 rounded-xl border border-stone-800 bg-black overflow-hidden flex items-center justify-center">
                    <video
                      src={previewVideoUrl}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-stone-200 bg-stone-50/70 text-slate-400 text-xs flex items-center justify-center gap-2">
                    <Video className="w-4 h-4 text-slate-400" />
                    <span>No video attached to this category</span>
                  </div>
                )}

                {/* Video Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <label className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-slate-800 font-semibold cursor-pointer inline-flex items-center gap-1.5 text-xs shadow-2xs transition-colors">
                    <Upload className="w-3.5 h-3.5 text-slate-600" />
                    <span>{previewVideoUrl && !removeVideo ? 'Change video' : 'Upload video'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm"
                      className="hidden"
                      onChange={handleVideoChange}
                    />
                  </label>

                  {previewVideoUrl && !removeVideo && (
                    <button
                      type="button"
                      onClick={handleRemoveVideo}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove video</span>
                    </button>
                  )}

                  {(newVideoFile || removeVideo) && (
                    <button
                      type="button"
                      onClick={handleUndoVideo}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-100 hover:bg-stone-200 text-slate-700 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3 text-slate-500" />
                      <span>Undo</span>
                    </button>
                  )}

                  <span className="text-[10.5px] text-slate-400 font-mono ml-auto">
                    MP4, MOV, WEBM • Max 10 MB
                  </span>
                </div>

                {videoSizeTip && (
                  <div className="text-[11px] text-slate-500 font-mono">
                    {videoSizeTip}
                  </div>
                )}
              </div>

              {/* Status */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                >
                  <option value="Active">Active (Visible in Storefront)</option>
                  <option value="Inactive">Inactive (Hidden)</option>
                </select>
              </div>
            </form>

            {/* Pinned Modal Footer */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={closeCategoryModal}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="category-form"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                {isSubmitting
                  ? 'Saving...'
                  : modalMode === 'CREATE'
                  ? 'Create Category'
                  : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD PROMOTIONAL BANNER MODAL (POST /api/banners)                  */}
      {/* ========================================================================= */}
      {showBannerModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-500" />
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {editingBanner ? 'Edit Homepage Banner' : 'Add Homepage Banner'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBannerModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              id="banner-form"
              onSubmit={handleBannerSubmit}
              className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1"
            >
              {bannerFormError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{bannerFormError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Banner Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={bannerForm.type}
                    onChange={(e) => setBannerForm({ ...bannerForm, type: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 text-xs"
                  >
                    <option value="luxury">Luxury (Storefront Showcase)</option>
                    <option value="classic">Classic (Promotional Banner)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Campaign Title
                  </label>
                  <input
                    type="text"
                    value={bannerForm.title}
                    onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                    placeholder="e.g. Summer Perfumery"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 text-xs"
                  />
                  {bannerForm.type === 'luxury' && (
                    <p className="text-[10.5px] text-amber-800/90 mt-1 leading-snug">
                      Shown as the hero heading. Use | to split lines. Text after | is italic.
                      <br />
                      <span className="font-medium text-amber-900">Example:</span> Essence That | Captures Your Spirit
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Destination Link URL
                </label>
                <input
                  type="text"
                  value={bannerForm.linkUrl}
                  onChange={(e) => setBannerForm({ ...bannerForm, linkUrl: e.target.value })}
                  placeholder="e.g. /category/watches or /customer/founders-drop"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white font-mono text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-slate-700 font-semibold mb-1">
                  Banner Image (High-Res)
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={typeof bannerForm.imageUrl === 'string' ? bannerForm.imageUrl : ''}
                    onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                    placeholder="Image URL or upload a file below"
                    className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white text-xs"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-slate-700 font-medium cursor-pointer inline-flex items-center gap-1.5 text-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Banner Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setBannerFormFile(file);
                          setBannerForm({ ...bannerForm, imageUrl: URL.createObjectURL(file) });
                        }
                      }}
                    />
                  </label>
                  {bannerFormFile && (
                    <span className="text-slate-500 text-[11px] truncate max-w-[200px]">
                      {bannerFormFile.name}
                    </span>
                  )}
                </div>

                {/* Helpful Frame Sizing Hint */}
                <p className="text-[11px] text-amber-800 bg-amber-50/80 p-2 rounded-lg border border-amber-200/60 leading-relaxed font-sans">
                  {bannerForm.type === 'luxury'
                    ? 'Luxury: displayed in an arch frame (recommended 1200x1600 portrait). Image will be auto-fitted.'
                    : 'Classic: wide banner (recommended 1920x700). Image will be auto-fitted.'}
                </p>

                {/* Live Shape Preview */}
                {bannerForm.imageUrl && typeof bannerForm.imageUrl === 'string' && (
                  <div className="p-3 bg-stone-100 rounded-xl border border-stone-200/90 flex flex-col items-center">
                    <span className="text-[10px] font-mono text-stone-500 uppercase tracking-wider mb-2 font-semibold">
                      Live Storefront Frame Preview ({bannerForm.type === 'luxury' ? 'Arch Frame' : 'Wide Aspect 16:6'})
                    </span>
                    {bannerForm.type === 'luxury' ? (
                      <div className="w-28 h-36 rounded-t-full rounded-b-md overflow-hidden border-2 border-stone-800 shadow-md bg-stone-900">
                        <img
                          src={bannerForm.imageUrl}
                          alt="Arch Preview"
                          className="w-full h-full object-cover object-center"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-full max-w-[280px] aspect-[16/6] rounded-lg overflow-hidden border-2 border-stone-800 shadow-md bg-stone-900">
                        <img
                          src={bannerForm.imageUrl}
                          alt="Wide Preview"
                          className="w-full h-full object-cover object-center"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <span className="font-semibold text-slate-800 block text-xs">Active on Storefront</span>
                  <span className="text-[11px] text-slate-500">
                    Show immediately in customer homepage hero carousel.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={bannerForm.isActive}
                  onChange={(e) => setBannerForm({ ...bannerForm, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[#0A1128] cursor-pointer"
                />
              </div>
            </form>

            {/* Pinned Modal Footer */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowBannerModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="banner-form"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                {isSubmitting
                  ? (editingBanner ? 'Saving...' : 'Publishing...')
                  : (editingBanner ? 'Save Changes' : 'Publish Banner')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal for Category */}
      {deleteConfirm && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Delete Category</h4>
                <p className="text-xs text-slate-500">
                  Are you sure you want to delete "{deleteConfirm.name}"?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCategory}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal for Banner */}
      {deleteBannerConfirm && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Remove Banner</h4>
                <p className="text-xs text-slate-500">
                  Are you sure you want to remove "{deleteBannerConfirm.title}"?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteBannerConfirm(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteBanner}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: FULL SPACE BANNER IMAGE LIGHTBOX MODAL                           */}
      {/* ========================================================================= */}
      {previewBanner && createPortal(
        <div
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex flex-col justify-between p-3 sm:p-5 md:p-6 overflow-hidden animate-fade-in font-sans select-none"
          onClick={() => setPreviewBanner(null)}
        >
          {/* Lightbox Top Control Bar */}
          <div
            className="flex items-center justify-between w-full max-w-7xl mx-auto z-10 pb-3 border-b border-white/10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 border border-white/15">
                <ImageIcon className="w-4 h-4 text-amber-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-white font-bold text-sm sm:text-base truncate drop-shadow-sm">
                    {previewBanner.title}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${
                      previewBanner.isActive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-stone-700/50 text-stone-300 border border-stone-600'
                    }`}
                  >
                    {previewBanner.isActive ? 'Active on Storefront' : 'Hidden'}
                  </span>
                  <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded bg-white/10 text-amber-300 font-bold border border-white/15 shrink-0">
                    {previewBanner.type || 'luxury'}
                  </span>
                </div>
                {previewBanner.linkUrl && previewBanner.linkUrl !== 'none' && (
                  <p className="text-xs text-white/60 font-mono truncate mt-0.5 flex items-center gap-1.5">
                    <Tag className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>Destination: {previewBanner.linkUrl}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {previewBanner.imageUrl && (
                <a
                  href={previewBanner.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/15 cursor-pointer"
                  title="Open original image in new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open Raw</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setPreviewBanner(null)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white flex items-center justify-center transition-colors border border-white/15 cursor-pointer group"
                title="Close (Esc)"
              >
                <X className="w-5 h-5 group-hover:scale-110 transition-transform" />
              </button>
            </div>
          </div>

          {/* Lightbox Center: Max Space Full Image View */}
          <div
            className="flex-1 w-full flex items-center justify-center my-auto p-2 sm:p-4 overflow-hidden"
            onClick={() => setPreviewBanner(null)}
          >
            <div
              className="relative max-w-full max-h-[82vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={previewBanner.imageUrl}
                alt={previewBanner.title}
                className="max-w-full max-h-[82vh] w-auto h-auto object-contain rounded-xl sm:rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.8)] border border-white/15 transition-all"
              />
            </div>
          </div>

          {/* Lightbox Bottom Footer Bar */}
          <div
            className="flex flex-col sm:flex-row items-center justify-between gap-2 w-full max-w-7xl mx-auto pt-3 border-t border-white/10 text-xs text-white/60 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span>Published: {previewBanner.createdDate}</span>
              <span>•</span>
              <span className="font-mono text-[11px] text-amber-300/80">Maximum Space View</span>
            </div>
            <div className="text-[11px] text-white/50">
              Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono text-[10px] border border-white/20">Esc</kbd> or click outside to dismiss
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default CategoriesManager;
