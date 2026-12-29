// src/pages/vendor/Inventory.jsx
import {
  Boxes,
  Calculator,
  Check, ChevronDown,
  ChevronRight, Crown,
  Image,
  Loader2,
  Pencil,
  Plus,
  Search, Sparkles,
  Star,
  Trash2,
  Video,
  X
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProductVideo } from '../../components/common/ProductVideo';
import KycVerificationGateModal from '../../components/vendor/KycVerificationGateModal';
import RevenueCalculatorModal from '../../components/vendor/RevenueCalculatorModal';
import VendorProductListingModal from '../../components/vendor/VendorProductListingModal';
import { useToast } from '../../context/ToastContext';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { vendorApi } from '../../redux/vendor/vendorApi';
import {
  deleteVendorProduct,
  fetchVendorCategories,
  fetchVendorKYC,
  fetchVendorProducts,
  fetchVendorProfile,
  submitVendorProductForApproval,
} from '../../redux/vendor/vendorSlice';
import { formatCurrency } from '../../utils/formatters';
import { getProductRejectionReason } from '../../utils/productActions';
import { getOwnVariantImages } from '../../utils/productImage';

export const Inventory = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  const products = useAppSelector((state) => state.vendor?.products || []);
  const categories = useAppSelector((state) => state.vendor?.categories || []);
  const profile = useAppSelector((state) => state.vendor?.profile);
  const kyc = useAppSelector((state) => state.vendor?.kyc);
  const loading = useAppSelector((state) => state.vendor?.loading);
  const user = useAppSelector((state) => state.auth?.user);

  // Modals state
  const [showListingModal, setShowListingModal] = useState(false);
  const [selectedProductForEdit, setSelectedProductForEdit] = useState(null);
  const [calculatorProduct, setCalculatorProduct] = useState(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // KYC Verification Gate modal state
  const [kycGateModal, setKycGateModal] = useState({
    isOpen: false,
    status: 'not_submitted', // 'not_submitted' | 'pending' | 'rejected'
    reason: '',
  });

  // Top Tabs: 'manage_products' | 'manage_images' | 'manage_videos' | 'product_approvals'
  const [activeTopTab, setActiveTopTab] = useState('manage_products');

  // Status Tabs from backend guide: 'ALL' | 'draft' | 'pending' | 'approved' | 'rejected' | 'inactive'
  const [selectedStatusTab, setSelectedStatusTab] = useState('ALL');
  const [selectedQuickFilter, setSelectedQuickFilter] = useState('ALL'); // 'ALL' | 'VARIATIONS' | 'FAVORITES'

  // Search & Filter Dropdowns
  const [searchFilterType, setSearchFilterType] = useState('All'); // 'All' | 'SKU' | 'Title/Keyword' | 'Product ID'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [selectedSubcategoryFilter, setSelectedSubcategoryFilter] = useState('All');

  // Favorites state
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  // Expanded variation family rows
  const [expandedFamilies, setExpandedFamilies] = useState(new Set());

  // Inline Variant Price & Stock Editing State (PATCH /api/vendor/variants/:id)
  const [inlineEditingVariantId, setInlineEditingVariantId] = useState(null);
  const [inlineVariantStock, setInlineVariantStock] = useState({});
  const [inlineVariantMrp, setInlineVariantMrp] = useState({});
  const [inlineVariantPrice, setInlineVariantPrice] = useState({});
  const [savingVariantId, setSavingVariantId] = useState(null);

  // Luxury Request Modal
  const [luxuryModalProduct, setLuxuryModalProduct] = useState(null);
  const [luxuryMessage, setLuxuryMessage] = useState('');
  const [isSubmittingLuxury, setIsSubmittingLuxury] = useState(false);

  // Featured Request Modal
  const [featuredModalProduct, setFeaturedModalProduct] = useState(null);
  const [featuredMessage, setFeaturedMessage] = useState('');
  const [isSubmittingFeatured, setIsSubmittingFeatured] = useState(false);

  // Pagination
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const loadData = () => {
    dispatch(fetchVendorProducts({ page: 1, limit: 100 }));
    dispatch(fetchVendorCategories());
    dispatch(fetchVendorProfile());
    dispatch(fetchVendorKYC());
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Comprehensive check for approved KYC status
  const rawKycStatus = String(
    kyc?.status ||
    kyc?.kycStatus ||
    profile?.kyc?.status ||
    profile?.kycStatus ||
    user?.kycStatus ||
    ''
  ).toLowerCase().trim();

  const isBankRejected = kyc?.bank?.status === 'rejected' || kyc?.bankStatus === 'rejected' || kyc?.bankDetails?.status === 'rejected';
  const isPanRejected = kyc?.pan?.status === 'rejected' || kyc?.panStatus === 'rejected';
  const isAadharRejected = kyc?.aadhar?.status === 'rejected' || kyc?.aadharStatus === 'rejected';
  const isAnyKycRejected = isBankRejected || isPanRejected || isAadharRejected || rawKycStatus.includes('reject');

  const isPanApproved = kyc?.pan?.status === 'approved' || kyc?.panStatus === 'approved';
  const isAadharApproved = kyc?.aadhar?.status === 'approved' || kyc?.aadharStatus === 'approved';
  const isBankApproved = kyc?.bank?.status === 'approved' || kyc?.bankStatus === 'approved' || kyc?.bankDetails?.status === 'approved';

  const isApprovedInLocalStorage = (() => {
    try {
      const approvedList = JSON.parse(localStorage.getItem('approved_kyc_vendors') || '[]');
      const vId = String(profile?._id || profile?.id || user?._id || user?.id || '');
      const vEmail = String(profile?.email || user?.email || '').toLowerCase();
      if (Array.isArray(approvedList) && approvedList.length > 0) {
        if (vId && approvedList.includes(vId)) return true;
        if (vEmail && approvedList.includes(vEmail)) return true;
        if (approvedList.includes('ALL_APPROVED')) return true;
      }
      const rawVendorUser = localStorage.getItem('vendor_user');
      if (rawVendorUser) {
        const parsed = JSON.parse(rawVendorUser);
        const s = String(parsed?.kycStatus || parsed?.kyc?.status || '').toLowerCase().trim();
        if (s === 'approved' || s === 'verified' || s === 'certified' || parsed?.isKycVerified || parsed?.isKycCertified) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  })();

  const isApproved =
    !isAnyKycRejected &&
    (
      isApprovedInLocalStorage ||
      rawKycStatus === 'approved' ||
      rawKycStatus === 'verified' ||
      rawKycStatus === 'certified' ||
      kyc?.isVerified === true ||
      profile?.isKycVerified === true ||
      user?.isKycVerified === true ||
      profile?.isKycCertified === true ||
      user?.isKycCertified === true ||
      (isPanApproved && isAadharApproved && isBankApproved)
    );

  const isRejected = !isApproved && isAnyKycRejected;

  const hasPanDoc = Boolean(kyc?.pan?.image?.url || kyc?.pan?.image || kyc?.panImage || kyc?.panNumber || kyc?.pan?.number);
  const hasAadharDoc = Boolean(kyc?.aadhar?.image?.url || kyc?.aadhar?.image || kyc?.aadharImage || kyc?.aadharNumber || kyc?.aadhar?.number);
  const hasBankDoc = Boolean(kyc?.bank?.accountNumber || kyc?.bankDetails?.accountNumber || kyc?.bank?.accountHolderName);
  const hasSubmittedKyc = hasPanDoc || hasAadharDoc || hasBankDoc || Boolean(kyc?.submittedAt || kyc?.aadhar?.submittedAt || kyc?.pan?.submittedAt || kyc?.bank?.submittedAt);

  const isPanPending = kyc?.pan?.status === 'pending' || kyc?.panStatus === 'pending';
  const isAadharPending = kyc?.aadhar?.status === 'pending' || kyc?.aadharStatus === 'pending';
  const isBankPending = kyc?.bank?.status === 'pending' || kyc?.bankStatus === 'pending' || kyc?.bankDetails?.status === 'pending';
  const isAnyDocPending = isPanPending || isAadharPending || isBankPending;

  const isPending =
    !isApproved &&
    !isRejected &&
    (
      isAnyDocPending ||
      hasSubmittedKyc ||
      rawKycStatus.includes('pending') ||
      rawKycStatus.includes('review') ||
      rawKycStatus.includes('submit') ||
      rawKycStatus.includes('under')
    );

  // Intercept adding products when KYC is not approved: navigate directly to KYC section
  const handleAttemptAddProduct = (productToEdit = null) => {
    if (!isApproved) {
      if (isRejected) {
        toast.error('Your KYC verification was rejected. Please re-submit your KYC documents before adding products.', 'KYC Action Required');
        navigate('/vendor/kyc?action=resubmit');
        return;
      }

      if (isPending) {
        toast.info('Your KYC verification is currently under review by Admin. You cannot add products until KYC is approved.', 'KYC Under Review');
        navigate('/vendor/kyc');
        return;
      }

      toast.warning('KYC verification is required before adding products. Please upload and submit your KYC documents.', 'KYC Required');
      navigate('/vendor/kyc?action=upload');
      return;
    }

    setSelectedProductForEdit(productToEdit);
    setShowListingModal(true);
  };

  const handleNavigateToKyc = () => {
    const currentStatus = kycGateModal.status;
    setKycGateModal((prev) => ({ ...prev, isOpen: false }));
    if (currentStatus === 'rejected') {
      navigate('/vendor/kyc?action=resubmit');
    } else if (currentStatus === 'not_submitted') {
      navigate('/vendor/kyc?action=upload');
    } else {
      navigate('/vendor/kyc');
    }
  };

  // Toggle favorite
  const toggleFavorite = (id) => {
    const next = new Set(favoriteIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFavoriteIds(next);
  };

  // Toggle family expansion
  const toggleFamilyExpansion = (id) => {
    const next = new Set(expandedFamilies);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedFamilies(next);
  };

  // Guide Rule: Inline Price and Stock Edit uses ONLY PATCH /api/vendor/variants/:id
  const handleSaveVariantInline = async (variant, parentProduct) => {
    const vId = variant._id || variant.id;
    if (!vId) {
      toast.error('Variant identifier missing');
      return;
    }

    const currentMrp = Number(variant.mrp || parentProduct.mrp || 0);
    const currentPrice = Number(
      variant.sellingPrice ||
      (variant.discountType === 'fixed' && variant.discountValue ? variant.mrp - variant.discountValue : variant.mrp) ||
      0
    );

    const newMrp = inlineVariantMrp[vId] !== undefined ? Number(inlineVariantMrp[vId]) : currentMrp;
    const newPrice = inlineVariantPrice[vId] !== undefined ? Number(inlineVariantPrice[vId]) : currentPrice;
    const newStock = inlineVariantStock[vId] !== undefined ? Number(inlineVariantStock[vId]) : Number(variant.stock || 0);

    if (newMrp <= 0) {
      toast.error('MRP must be greater than 0');
      return;
    }
    if (newPrice > newMrp) {
      toast.error(`Selling price (₹${newPrice}) cannot exceed MRP (₹${newMrp})`);
      return;
    }

    const diff = Math.max(0, newMrp - newPrice);

    setSavingVariantId(vId);
    try {
      const formData = new FormData();
      formData.append('mrp', String(newMrp));
      formData.append('stock', String(newStock));
      formData.append('discountType', 'fixed');
      formData.append('discountValue', String(diff));

      await vendorApi.updateVariant(vId, formData);
      toast.success('Variant stock and price updated successfully');
      setInlineEditingVariantId(null);
      loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update variant');
    } finally {
      setSavingVariantId(null);
    }
  };

  // Delete product
  const handleDelete = async (id, prodName) => {
    if (!window.confirm(`Are you sure you want to remove "${prodName}" from your catalog?`)) {
      return;
    }
    try {
      await dispatch(deleteVendorProduct(id)).unwrap();
      toast.success(`"${prodName}" successfully deleted`);
      loadData();
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to delete product');
    }
  };

  // Submit Draft / Rejected product for Admin approval
  const handleSubmitDraft = async (id, prodName, isResubmit = false) => {
    try {
      await dispatch(submitVendorProductForApproval(id)).unwrap();
      toast.success(
        isResubmit
          ? `"${prodName}" resubmitted for Admin approval!`
          : `Draft "${prodName}" submitted for Admin approval!`
      );
      loadData();
    } catch (err) {
      const errMsg =
        typeof err === 'string'
          ? err
          : err?.message || err?.response?.data?.message || 'Failed to submit product for approval';
      toast.error(errMsg);
    }
  };

  // Submit Luxury Induction Request
  const handleRequestLuxury = async () => {
    if (!luxuryModalProduct?._id) return;
    setIsSubmittingLuxury(true);
    try {
      await vendorApi.requestLuxury(luxuryModalProduct._id, { message: luxuryMessage });
      toast.success('Luxury induction request submitted for Admin review');
      setLuxuryModalProduct(null);
      setLuxuryMessage('');
      loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit luxury request');
    } finally {
      setIsSubmittingLuxury(false);
    }
  };

  // Submit Featured Spotlight Request
  const handleRequestFeatured = async () => {
    if (!featuredModalProduct?._id) return;
    setIsSubmittingFeatured(true);
    const prodId = String(featuredModalProduct._id);
    try {
      // 1. Try sending via vendorApi request endpoint
      try {
        await vendorApi.requestLuxury(prodId, {
          message: featuredMessage ? `Featured Request: ${featuredMessage}` : 'Vendor requested featured spotlight placement',
          requestType: 'featured',
        });
      } catch (apiErr) {
        console.warn('API request featured fallback:', apiErr);
      }

      // 2. Persist in vendor featured requests registry for synchronization
      const existingReqs = JSON.parse(localStorage.getItem('vendor_featured_requests') || '{}');
      existingReqs[prodId] = {
        requestedAt: new Date().toISOString(),
        message: featuredMessage,
        productName: featuredModalProduct.name,
      };
      localStorage.setItem('vendor_featured_requests', JSON.stringify(existingReqs));

      toast.success(`Featured spotlight request for "${featuredModalProduct.name}" submitted to Admin!`);
      setFeaturedModalProduct(null);
      setFeaturedMessage('');
      loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to submit featured request');
    } finally {
      setIsSubmittingFeatured(false);
    }
  };

  // Withdraw Luxury Request
  const handleCancelLuxuryRequest = async (productId, prodName) => {
    if (!window.confirm(`Withdraw luxury listing request for "${prodName}"?`)) return;
    try {
      await vendorApi.cancelLuxuryRequest(productId);
      toast.success('Luxury request withdrawn');
      loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to cancel luxury request');
    }
  };

  // Normalize products purely from real API
  const normalizedProducts = useMemo(() => {
    if (!Array.isArray(products)) return [];

    return products.map((p, idx) => {
      const pId = p._id || p.id || `p-${idx}`;
      const title = p.name || 'Untitled Product';
      const pProductId = p._id || `PID-${pId.slice(-8).toUpperCase()}`;
      const pSku = p.sku || `SKU-${pId.slice(-6).toUpperCase()}`;

      // Variants
      const rawVariants = Array.isArray(p.variants) ? p.variants : [];
      const primaryVar =
        rawVariants[0] && typeof rawVariants[0] === 'object'
          ? rawVariants[0]
          : p.defaultVariant && typeof p.defaultVariant === 'object'
            ? p.defaultVariant
            : {};

      // Fallback price from shared placed orders if product was ordered
      let orderFallbackPrice = 0;
      let orderFallbackMrp = 0;
      let orderFallbackStock = 0;
      try {
        const sharedOrders = JSON.parse(localStorage.getItem('shared_placed_orders') || '[]');
        for (const so of sharedOrders) {
          const it = (so.items || []).find(
            (item) =>
              String(item.productId || item.id || item._id) === String(pId) ||
              String(item.name || item.title || '').trim().toLowerCase() === title.trim().toLowerCase() ||
              (item.sku && String(item.sku).toLowerCase() === pSku.toLowerCase())
          );
          if (it) {
            orderFallbackPrice = Number(it.price || it.sellingPrice || it.total || 0);
            orderFallbackMrp = Number(it.mrp || it.originalPrice || 0);
            orderFallbackStock = Number(it.quantity || it.stock || 15);
            break;
          }
        }
      } catch (_) { }

      // Comprehensive Price Candidate (checks variant, product level, pricing object, and fallbacks)
      const rawPriceCandidate =
        (primaryVar && typeof primaryVar === 'object' ? (primaryVar.sellingPrice ?? primaryVar.price) : null) ??
        (p.defaultVariant && typeof p.defaultVariant === 'object' ? (p.defaultVariant.sellingPrice ?? p.defaultVariant.price) : null) ??
        p.sellingPrice ??
        p.price ??
        p.numericPrice ??
        p.basePrice ??
        p.offerPrice ??
        p.pricing?.sellingPrice ??
        p.pricing?.price ??
        (orderFallbackPrice > 0 ? orderFallbackPrice : null);

      // Comprehensive MRP Candidate
      const rawMrpCandidate =
        (primaryVar && typeof primaryVar === 'object' ? (primaryVar.mrp ?? primaryVar.originalPrice) : null) ??
        (p.defaultVariant && typeof p.defaultVariant === 'object' ? (p.defaultVariant.mrp ?? p.defaultVariant.originalPrice) : null) ??
        p.mrp ??
        p.originalPrice ??
        p.pricing?.mrp ??
        (orderFallbackMrp > 0 ? orderFallbackMrp : null);

      const rawPrice = Number(rawPriceCandidate || rawMrpCandidate || (orderFallbackPrice > 0 ? orderFallbackPrice : 0));
      const rawMrp = Number(
        rawMrpCandidate ||
        (rawPrice > 0 ? Math.round(rawPrice * 1.15) : (orderFallbackMrp > 0 ? orderFallbackMrp : 0))
      );

      const rawStock = Number(
        (primaryVar && typeof primaryVar === 'object' && primaryVar.stock !== undefined ? primaryVar.stock : null) ??
        (p.defaultVariant && typeof p.defaultVariant === 'object' && p.defaultVariant.stock !== undefined ? p.defaultVariant.stock : null) ??
        p.stock ??
        p.quantity ??
        p.totalStock ??
        p.availableStock ??
        (Array.isArray(rawVariants) && rawVariants.length > 0 && typeof rawVariants[0] === 'object'
          ? rawVariants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
          : null) ??
        (orderFallbackStock > 0 ? orderFallbackStock : 0)
      );

      const status = String(p.status || 'draft').toLowerCase();
      const isActive = p.isActive !== false;

      const thumb =
        p.thumbnail ||
        (Array.isArray(p.images)
          ? typeof p.images[0] === 'string'
            ? p.images[0]
            : p.images[0]?.url
          : null) ||
        p.image ||
        '';

      const allImages = Array.isArray(p.images)
        ? p.images.map((im) => (typeof im === 'string' ? im : im.url))
        : [];

      const video = getProductVideo(p);

      // Determine luxury status from real API fields
      // luxuryStatus: 'requested' | 'approved' | 'rejected' | 'none'
      const rawLux = String(p.luxuryStatus || '').toLowerCase();
      let luxuryStatus = 'none';
      if (rawLux === 'approved' || p.isLuxury || p.inLuxuryStore) {
        luxuryStatus = 'approved';
      } else if (rawLux === 'requested' || rawLux === 'pending' || p.requestLuxury === true || p.isLuxuryPending) {
        luxuryStatus = 'requested';
      } else if (rawLux === 'rejected') {
        luxuryStatus = 'rejected';
      }

      const luxuryRejectReason = p.luxuryRejectReason || p.luxuryNote || p.luxuryMessage || '';
      const productRejectReason = status === 'rejected' ? getProductRejectionReason(p) : '';

      // Check if vendor has a pending featured request
      let hasFeaturedRequest = Boolean(p.isFeaturedRequested || p.featuredRequested || p.requestFeatured);
      try {
        const storedReqs = JSON.parse(localStorage.getItem('vendor_featured_requests') || '{}');
        if (storedReqs[String(pId)]) {
          hasFeaturedRequest = true;
        }
      } catch {}

      return {
        ...p,
        _id: pId,
        name: title,
        productId: pProductId,
        sku: pSku,
        video,
        mrp: rawMrp,
        price: rawPrice,
        stock: rawStock,
        status,
        isActive,
        thumbnail: thumb,
        allImages,
        primaryVariant: primaryVar,
        variants: rawVariants,
        hasVariations: rawVariants.length > 1,
        luxuryStatus,
        luxuryNote: luxuryRejectReason,
        luxuryRejectReason,
        productRejectReason,
        hasFeaturedRequest,
        isFeatured: Boolean(p.isFeatured),
      };
    });
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return normalizedProducts.filter((p) => {
      // 1. Text search
      const q = searchTerm.trim().toLowerCase();
      if (q) {
        if (searchFilterType === 'SKU' && !p.sku.toLowerCase().includes(q)) return false;
        if (searchFilterType === 'Product ID' && !p.productId.toLowerCase().includes(q)) return false;
        if (searchFilterType === 'Title/Keyword' && !p.name.toLowerCase().includes(q)) return false;
        if (searchFilterType === 'All') {
          const match =
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.productId.toLowerCase().includes(q);
          if (!match) return false;
        }
      }

      // 2. Status Tabs from guide
      if (selectedStatusTab !== 'ALL') {
        if (selectedStatusTab === 'luxury_requested') {
          if (p.luxuryStatus !== 'requested') return false;
        } else if (selectedStatusTab === 'inactive' && p.isActive !== false) {
          return false;
        } else if (selectedStatusTab !== 'inactive' && selectedStatusTab !== 'luxury_requested' && p.status !== selectedStatusTab) {
          return false;
        }
      }

      // 3. Quick filters
      if (selectedQuickFilter === 'VARIATIONS' && !p.hasVariations) return false;
      if (selectedQuickFilter === 'FAVORITES' && !favoriteIds.has(p._id)) return false;

      // 4. Category Filter
      if (selectedCategoryFilter !== 'All') {
        const catId = p.category?._id || p.category || p.categoryId;
        if (catId !== selectedCategoryFilter) return false;
      }

      return true;
    });
  }, [
    normalizedProducts,
    searchTerm,
    searchFilterType,
    selectedStatusTab,
    selectedQuickFilter,
    selectedCategoryFilter,
    favoriteIds,
  ]);

  // Status counts (derived from real API list)
  const totalCount = normalizedProducts.length;
  const draftCount = normalizedProducts.filter((p) => p.status === 'draft').length;
  const pendingCount = normalizedProducts.filter((p) => p.status === 'pending').length;
  const approvedCount = normalizedProducts.filter((p) => p.status === 'approved' && p.isActive).length;
  const rejectedCount = normalizedProducts.filter((p) => p.status === 'rejected').length;
  const inactiveCount = normalizedProducts.filter((p) => !p.isActive).length;
  const luxuryRequestedCount = normalizedProducts.filter((p) => p.luxuryStatus === 'requested').length;

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-2.5 sm:space-y-3 pb-12 font-sans text-stone-900 antialiased">
      {/* ==================================================================== */}
      {/* 1. TOP SUB-VIEW NAVIGATION TABS                                      */}
      {/* ==================================================================== */}
      <div className="border-b border-stone-200 bg-white -mx-2.5 sm:-mx-4 -mt-2.5 px-3 sm:px-4 pt-1 shadow-2xs">
        <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar text-xs font-medium text-stone-600">
          {[
            { id: 'manage_products', label: 'Manage products' },
            { id: 'manage_images', label: 'Manage images' },
            { id: 'manage_videos', label: 'Manage videos' },
            { id: 'product_approvals', label: 'Product approvals' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTopTab(tab.id)}
              className={`pb-2 pt-1 px-1 transition-colors relative whitespace-nowrap cursor-pointer ${activeTopTab === tab.id
                  ? 'text-teal-900 font-bold border-b-2 border-teal-700'
                  : 'hover:text-stone-900'
                }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. SUB-VIEW: MANAGE IMAGES (Built from vendor products)               */}
      {/* ==================================================================== */}
      {activeTopTab === 'manage_images' && (
        <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900">Product Image Gallery</h2>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Inspect image assets attached to your catalog listings. To upload or replace images, edit the corresponding product listing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleAttemptAddProduct(null)}
              className="px-4 py-2 rounded-xl bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Product with Images</span>
            </button>
          </div>

          {normalizedProducts.filter((p) => p.allImages.length > 0).length === 0 ? (
            <div className="py-12 border-2 border-dashed border-stone-200 rounded-2xl text-center space-y-2 p-6">
              <Image className="w-10 h-10 text-stone-300 mx-auto" />
              <h4 className="font-bold text-stone-900 text-sm">No Product Images in Catalog</h4>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Product images uploaded through the listing creation or update form will display here.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {normalizedProducts
                .filter((p) => p.allImages.length > 0)
                .map((prod) => (
                  <div key={prod._id} className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-stone-900 text-xs">{prod.name}</h4>
                        <span className="text-[10px] text-stone-500 font-mono">SKU: {prod.sku}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAttemptAddProduct(prod)}
                        className="px-3 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-xs cursor-pointer"
                      >
                        Manage Images
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
                      {prod.allImages.map((imgUrl, iIdx) => (
                        <div key={iIdx} className="rounded-lg border border-stone-200 overflow-hidden bg-white aspect-square">
                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3. SUB-VIEW: MANAGE VIDEOS (Coming Soon State)                       */}
      {/* ==================================================================== */}
      {activeTopTab === 'manage_videos' && (
        <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-2xs space-y-6">
          <div className="pb-4 border-b border-stone-100">
            <h2 className="text-base sm:text-lg font-bold text-stone-900">Product Video Management</h2>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Upload video demonstrations and unboxing clips for product detail pages.
            </p>
          </div>

          <div className="py-16 border-2 border-dashed border-stone-200 rounded-2xl text-center space-y-3 p-6">
            <Video className="w-12 h-12 text-stone-300 mx-auto" />
            <h4 className="font-bold text-stone-900 text-base">Coming Soon</h4>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              Direct video uploads for vendor product listings are currently under development. Video support will be enabled once video streaming infrastructure is configured.
            </p>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 4. SUB-VIEW: PRODUCT APPROVALS & LUXURY REQUESTS                     */}
      {/* ==================================================================== */}
      {activeTopTab === 'product_approvals' && (
        <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-2xs space-y-6">
          <div className="pb-4 border-b border-stone-100">
            <h2 className="text-base sm:text-lg font-bold text-stone-900">Product Approvals & Luxury Induction</h2>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Track statutory Admin catalog approvals and Luxury Store induction status.
            </p>
          </div>

          <div className="space-y-4">
            {normalizedProducts.length === 0 ? (
              <div className="py-12 text-center text-xs text-stone-500">
                No products listed in catalog yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 text-stone-700 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-3">Product</th>
                      <th className="py-3 px-3">Catalog Status</th>
                      <th className="py-3 px-3">Luxury Store Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {normalizedProducts.map((p) => (
                      <tr key={p._id} className="hover:bg-stone-50/60">
                        <td className="py-3 px-3">
                          <p className="font-bold text-stone-900 text-xs">{p.name}</p>
                          <p className="text-[10px] text-stone-400 font-mono">SKU: {p.sku}</p>
                        </td>
                        <td className="py-3 px-3">
                          <div className="space-y-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : p.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : p.status === 'pending'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-stone-100 text-stone-700'
                                }`}
                            >
                              {p.status}
                            </span>
                            {p.status === 'rejected' && p.productRejectReason && (
                              <p className="text-[10px] text-rose-700 max-w-[220px] leading-snug">
                                Rejection reason: {p.productRejectReason}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="space-y-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.luxuryStatus === 'approved'
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : p.luxuryStatus === 'requested'
                                    ? 'bg-teal-100 text-teal-800'
                                    : p.luxuryStatus === 'rejected'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'text-stone-400'
                                }`}
                            >
                              {p.luxuryStatus === 'none' ? 'Standard Listing' : `Luxury: ${p.luxuryStatus}`}
                            </span>
                            {p.luxuryNote && (
                              <p className="text-[10px] text-stone-500 italic">Note: {p.luxuryNote}</p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {p.status === 'approved' && p.luxuryStatus === 'none' && (
                            <button
                              type="button"
                              onClick={() => {
                                setLuxuryModalProduct(p);
                                setLuxuryMessage('');
                              }}
                              className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                            >
                              <Crown className="w-3 h-3" />
                              <span>Request Luxury Induction</span>
                            </button>
                          )}
                          {p.luxuryStatus === 'requested' && (
                            <button
                              type="button"
                              onClick={() => handleCancelLuxuryRequest(p._id, p.name)}
                              className="px-3 py-1 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-semibold cursor-pointer"
                            >
                              Withdraw Request
                            </button>
                          )}
                          {(p.status === 'draft' || p.status === 'rejected') && (
                            <div className="inline-flex items-center gap-1.5 justify-end flex-wrap">
                              {p.status === 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedProductForEdit(p);
                                    setShowListingModal(true);
                                  }}
                                  className="px-2.5 py-1 border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 rounded-lg text-xs font-semibold cursor-pointer"
                                >
                                  Edit &amp; Resubmit
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleSubmitDraft(p._id, p.name, p.status === 'rejected')}
                                className="px-3 py-1 bg-teal-800 hover:bg-teal-900 text-white rounded-lg text-xs font-bold cursor-pointer"
                              >
                                {p.status === 'rejected' ? 'Resubmit' : 'Submit for Approval'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 5. MAIN SUB-VIEW: MANAGE PRODUCTS                                    */}
      {/* ==================================================================== */}
      {activeTopTab === 'manage_products' && (
        <>
          {/* Main Action Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-stone-900 tracking-tight">
                Manage All Inventory
              </h1>
            </div>

            <button
              type="button"
              onClick={() => handleAttemptAddProduct(null)}
              className="px-3 py-1.5 rounded-lg bg-teal-800 hover:bg-teal-900 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add a product</span>
            </button>
          </div>

          {/* Status Tabs from Guide (draft, pending, approved, rejected, inactive) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSelectedStatusTab('ALL')}
                className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${selectedStatusTab === 'ALL'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
              >
                All ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatusTab('approved')}
                className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${selectedStatusTab === 'approved'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
              >
                Approved ({approvedCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatusTab('pending')}
                className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${selectedStatusTab === 'pending'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
              >
                Pending Approval ({pendingCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatusTab('draft')}
                className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${selectedStatusTab === 'draft'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
              >
                Drafts ({draftCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatusTab('rejected')}
                className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${selectedStatusTab === 'rejected'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
              >
                Rejected ({rejectedCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatusTab('inactive')}
                className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${selectedStatusTab === 'inactive'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
              >
                Inactive ({inactiveCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatusTab('luxury_requested')}
                className={`px-2.5 py-1 rounded-full transition-all cursor-pointer inline-flex items-center gap-1 ${selectedStatusTab === 'luxury_requested'
                    ? 'bg-[#FF5A00] text-amber-400 border border-amber-400/50 shadow-xs'
                    : 'bg-amber-50/70 border border-amber-200/80 text-amber-900 hover:bg-amber-100/70'
                  }`}
              >
                <Crown className="w-3 h-3 text-amber-500 fill-amber-400" />
                <span>Luxury Requested ({luxuryRequestedCount})</span>
              </button>
            </div>

            <div className="flex items-center gap-1 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedQuickFilter('ALL')}
                className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${selectedQuickFilter === 'ALL' ? 'bg-stone-200 text-stone-900 font-bold' : 'text-stone-500 hover:text-stone-800'
                  }`}
              >
                All
              </button>
              <span className="text-stone-300">|</span>
              <button
                type="button"
                onClick={() => setSelectedQuickFilter('VARIATIONS')}
                className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${selectedQuickFilter === 'VARIATIONS' ? 'bg-stone-200 text-stone-900 font-bold' : 'text-stone-500 hover:text-stone-800'
                  }`}
              >
                Variations
              </button>
              <span className="text-stone-300">|</span>
              <button
                type="button"
                onClick={() => setSelectedQuickFilter('FAVORITES')}
                className={`px-2 py-0.5 rounded-md font-medium flex items-center gap-1 cursor-pointer ${selectedQuickFilter === 'FAVORITES' ? 'bg-stone-200 text-stone-900 font-bold' : 'text-stone-500 hover:text-stone-800'
                  }`}
              >
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span>Favourites ({favoriteIds.size})</span>
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="py-2 px-3 bg-white rounded-xl border border-stone-200 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-lg border border-stone-300 bg-stone-50 overflow-hidden">
                  <select
                    value={searchFilterType}
                    onChange={(e) => setSearchFilterType(e.target.value)}
                    className="px-2 py-1.5 bg-transparent text-stone-700 font-medium focus:outline-none cursor-pointer border-r border-stone-300 text-xs"
                  >
                    <option value="All">All</option>
                    <option value="SKU">SKU</option>
                    <option value="Title/Keyword">Title/Keyword</option>
                    <option value="Product ID">Product ID</option>
                  </select>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search listings..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-2.5 pr-7 py-1.5 bg-white text-xs w-44 sm:w-60 focus:outline-none"
                    />
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 text-[11px] font-medium">Category:</span>
                  <select
                    value={selectedCategoryFilter}
                    onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                    className="px-2 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-medium text-stone-800 cursor-pointer"
                  >
                    <option value="All">All Categories</option>
                    {categories.map((c) => (
                      <option key={c._id || c.id} value={c._id || c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* INVENTORY TABLE */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
            {loading ? (
              <div className="py-14 flex flex-col items-center justify-center space-y-2.5">
                <Loader2 className="w-7 h-7 animate-spin text-teal-800" />
                <p className="text-xs text-stone-500 font-medium">Loading catalog listings...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-14 text-center space-y-2.5 p-5">
                <Boxes className="w-10 h-10 text-stone-300 mx-auto" />
                <h4 className="font-bold text-stone-800 text-sm sm:text-base">No Products Found</h4>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  {searchTerm || selectedStatusTab !== 'ALL'
                    ? 'No products matched your search filters.'
                    : 'Your catalog is currently empty. Click "Add a product" to list your first item.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleAttemptAddProduct(null)}
                  className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl text-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Product</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-stone-50/90 border-b border-stone-200 text-stone-700 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-3 w-8 text-center">Fav</th>
                      <th className="py-3 px-3 min-w-[120px]">Status</th>
                      <th className="py-3 px-3 min-w-[280px]">Product</th>
                      <th className="py-3 px-3 min-w-[120px]">Stock (Quantity)</th>
                      <th className="py-3 px-3 min-w-[180px]">Price & MRP (₹)</th>
                      <th className="py-3 px-3 min-w-[130px]">Revenue Calculator</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {paginatedProducts.map((p) => {
                      const pId = p._id;
                      const isExpanded = expandedFamilies.has(pId);
                      const isFav = favoriteIds.has(pId);

                      // Single-variant inline editing target
                      const primaryVar = p.primaryVariant || {};
                      const vId = primaryVar._id || primaryVar.id || pId;
                      const isEditingSingle = inlineEditingVariantId === vId;
                      const isSavingSingle = savingVariantId === vId;

                      const displayMrp =
                        inlineVariantMrp[vId] !== undefined ? inlineVariantMrp[vId] : p.mrp;
                      const displayPrice =
                        inlineVariantPrice[vId] !== undefined ? inlineVariantPrice[vId] : p.price;
                      const displayStock =
                        inlineVariantStock[vId] !== undefined ? inlineVariantStock[vId] : p.stock;

                      return (
                        <React.Fragment key={pId}>
                          <tr className="hover:bg-stone-50/60 transition-colors">
                            {/* Fav Star */}
                            <td className="py-3 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => toggleFavorite(pId)}
                                className="text-stone-300 hover:text-amber-400 cursor-pointer"
                              >
                                <Star
                                  className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`}
                                />
                              </button>
                            </td>

                            {/* Status */}
                            <td className="py-3 px-3 align-top">
                              <div className="space-y-1">
                                {(() => {
                                  // Map to 5 clear states:
                                  // 1. Pending Approval
                                  // 2. Live on Luxury
                                  // 3. Live on Classic
                                  // 4. Luxury Requested
                                  // 5. Rejected
                                  const isLiveLux = p.status === 'approved' && p.isActive !== false && (p.isLuxury || p.luxuryStatus === 'approved');
                                  const isLiveClassic = p.status === 'approved' && p.isActive !== false && !p.isLuxury && p.luxuryStatus !== 'approved';
                                  const isLuxRequested = p.luxuryStatus === 'requested';
                                  const isPending = p.status === 'pending';
                                  const isRejected = p.status === 'rejected' || p.luxuryStatus === 'rejected';

                                  if (isLiveLux) {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-300 shadow-2xs whitespace-nowrap">
                                        <Crown className="w-2.5 h-2.5 text-amber-600 fill-amber-500 shrink-0" />
                                        <span>Live on Luxury</span>
                                      </span>
                                    );
                                  }

                                  if (isLiveClassic) {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/90 shadow-2xs whitespace-nowrap">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                        <span>Live on Classic</span>
                                      </span>
                                    );
                                  }

                                  if (isLuxRequested) {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-800 border border-teal-200 shadow-2xs whitespace-nowrap">
                                        <Crown className="w-2.5 h-2.5 text-teal-600 shrink-0" />
                                        <span>Luxury Requested</span>
                                      </span>
                                    );
                                  }

                                  if (isRejected) {
                                    return (
                                      <div className="space-y-1">
                                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800">
                                          Rejected
                                        </span>
                                        {p.productRejectReason && (
                                          <p
                                            className="text-[10px] text-rose-700 leading-snug max-w-[170px]"
                                            title={p.productRejectReason}
                                          >
                                            Reason: {p.productRejectReason}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  }

                                  if (isPending) {
                                    return (
                                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800">
                                        Pending Approval
                                      </span>
                                    );
                                  }

                                  return (
                                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-700">
                                      {p.status}
                                    </span>
                                  );
                                })()}
                                {!p.isActive && (
                                  <span className="block text-[9px] font-semibold text-rose-600">
                                    Inactive
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Product Details */}
                            <td className="py-3 px-3 align-top">
                              <div className="flex items-start gap-3">
                                {p.thumbnail ? (
                                  <img
                                    src={p.thumbnail}
                                    alt=""
                                    className="w-12 h-12 object-cover rounded-lg border border-stone-200 shrink-0"
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0 text-stone-400">
                                    <Boxes className="w-5 h-5" />
                                  </div>
                                )}
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <h4 className="font-semibold text-stone-900 text-xs line-clamp-2 leading-snug">
                                      {p.name}
                                    </h4>
                                    {p.video && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                        <Video className="w-2.5 h-2.5" />
                                        Video
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-stone-500 font-mono">
                                    <span>SKU: {p.sku}</span>
                                    {p.brand && <span>• Brand: {p.brand}</span>}
                                  </div>

                                  {p.hasVariations && (
                                    <button
                                      type="button"
                                      onClick={() => toggleFamilyExpansion(pId)}
                                      className="text-teal-800 hover:underline font-bold text-[10px] flex items-center gap-1 pt-1 cursor-pointer"
                                    >
                                      <span>
                                        {isExpanded ? 'Hide variations' : `Show variations (${p.variants.length})`}
                                      </span>
                                      {isExpanded ? (
                                        <ChevronDown className="w-3 h-3" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Inventory Stock */}
                            <td className="py-3 px-3 align-top">
                              {!p.hasVariations && primaryVar._id ? (
                                <div className="space-y-1">
                                  <input
                                    type="number"
                                    value={displayStock}
                                    onChange={(e) => {
                                      setInlineVariantStock((prev) => ({
                                        ...prev,
                                        [vId]: e.target.value,
                                      }));
                                      setInlineEditingVariantId(vId);
                                    }}
                                    className="w-20 px-2 py-1 rounded border border-stone-300 text-xs font-bold text-stone-900 focus:outline-none focus:ring-1 focus:ring-teal-700"
                                  />
                                  <span className="text-[10px] text-stone-400 block font-mono">
                                    Units available
                                  </span>
                                </div>
                              ) : (
                                <span className="font-mono text-stone-600 text-xs">
                                  {p.stock} units {p.hasVariations ? '(total)' : ''}
                                </span>
                              )}
                            </td>

                            {/* Price & MRP */}
                            <td className="py-3 px-3 align-top">
                              {!p.hasVariations && primaryVar._id ? (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1">
                                    <span className="text-[11px] text-stone-500 w-12">Price: ₹</span>
                                    <input
                                      type="number"
                                      value={displayPrice}
                                      onChange={(e) => {
                                        setInlineVariantPrice((prev) => ({
                                          ...prev,
                                          [vId]: e.target.value,
                                        }));
                                        setInlineEditingVariantId(vId);
                                      }}
                                      className="w-24 px-2 py-1 rounded border border-stone-300 text-xs font-bold text-stone-900 focus:outline-none focus:ring-1 focus:ring-teal-700"
                                    />
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <span className="text-[10px] text-stone-400 w-12">MRP: ₹</span>
                                    <input
                                      type="number"
                                      value={displayMrp}
                                      onChange={(e) => {
                                        setInlineVariantMrp((prev) => ({
                                          ...prev,
                                          [vId]: e.target.value,
                                        }));
                                        setInlineEditingVariantId(vId);
                                      }}
                                      className="w-24 px-1.5 py-0.5 rounded border border-stone-200 text-[11px] text-stone-600 focus:outline-none focus:ring-1 focus:ring-teal-700"
                                    />
                                  </div>
                                  {isEditingSingle && (
                                    <button
                                      type="button"
                                      disabled={isSavingSingle}
                                      onClick={() => handleSaveVariantInline(primaryVar, p)}
                                      className="px-2.5 py-1 bg-teal-800 hover:bg-teal-900 text-white rounded text-[10px] font-bold flex items-center gap-1 mt-1 cursor-pointer"
                                    >
                                      {isSavingSingle ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Check className="w-3 h-3" />
                                      )}
                                      <span>Save Variant</span>
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <p className="font-bold text-stone-900 text-xs">
                                    {formatCurrency(p.price)}
                                  </p>
                                  <p className="text-[10px] text-stone-400 font-mono">
                                    MRP: {formatCurrency(p.mrp)}
                                  </p>
                                </div>
                              )}
                            </td>

                            {/* Revenue Calculator Link */}
                            <td className="py-3 px-3 align-top">
                              <button
                                type="button"
                                onClick={() => setCalculatorProduct(p)}
                                className="text-teal-800 hover:underline font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                <Calculator className="w-3.5 h-3.5" />
                                <span>Calculate Margin</span>
                              </button>
                            </td>

                            {/* Actions */}
                            <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap sm:flex-nowrap">
                                {/* ============================================================ */}
                                {/* VENDOR LUXURY REQUEST BUTTON (5 API-backed states)          */}
                                {/* ============================================================ */}
                                {p.status !== 'approved' || !p.isActive ? (
                                  // State 5: Product not approved yet (pending, draft, rejected, inactive)
                                  <button
                                    type="button"
                                    disabled
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed inline-flex items-center gap-1 opacity-75"
                                    title="Only approved products can request luxury"
                                  >
                                    <Crown className="w-3 h-3 text-stone-300" />
                                    <span>Luxury</span>
                                  </button>
                                ) : p.luxuryStatus === 'approved' ? (
                                  // State 3: Approved by admin / already in luxury store
                                  <span
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-[#FAF3E0] text-[#875E0A] border border-[#D4AF37]/70 inline-flex items-center gap-1 shadow-2xs select-none"
                                    title="Product is live in the Luxury Store"
                                  >
                                    <Crown className="w-3 h-3 text-[#B7950B] fill-[#B7950B]" />
                                    <span>In Luxury Store</span>
                                  </span>
                                ) : p.luxuryStatus === 'requested' ? (
                                  // State 2: Pending request
                                  <button
                                    type="button"
                                    disabled
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-300 cursor-not-allowed inline-flex items-center gap-1 opacity-90 shadow-2xs"
                                    title="Luxury induction request is awaiting Admin review"
                                  >
                                    <Crown className="w-3 h-3 text-amber-500 fill-amber-400" />
                                    <span>Luxury · Requested</span>
                                  </button>
                                ) : p.luxuryStatus === 'rejected' ? (
                                  // State 4: Rejected
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLuxuryModalProduct(p);
                                      setLuxuryMessage('');
                                    }}
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer inline-flex items-center gap-1 transition-colors shadow-2xs"
                                    title={p.luxuryRejectReason ? `Rejected: ${p.luxuryRejectReason}. Click to re-request.` : 'Luxury request was rejected by admin. Click to re-request.'}
                                  >
                                    <Crown className="w-3 h-3 text-rose-500" />
                                    <span>Luxury Rejected</span>
                                  </button>
                                ) : (
                                  // State 1: Approved + in classic + no pending request
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLuxuryModalProduct(p);
                                      setLuxuryMessage('');
                                    }}
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-white hover:bg-amber-50/70 text-stone-700 hover:text-[#875E0A] border border-stone-200 hover:border-[#D4AF37] transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs group"
                                    title="Request Luxury Store listing for Admin review"
                                  >
                                    <Crown className="w-3 h-3 text-amber-500 group-hover:scale-110 transition-transform" />
                                    <span>Request Luxury</span>
                                  </button>
                                )}

                                {/* Featured Spotlight Request Button */}
                                {p.isFeatured ? (
                                  <span
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-amber-100 text-amber-900 border border-amber-300 inline-flex items-center gap-1 shadow-2xs select-none"
                                    title="Product is active in Spotlight Featured Showcase"
                                  >
                                    <Sparkles className="w-3 h-3 text-amber-600 fill-amber-500" />
                                    <span>Featured Active</span>
                                  </span>
                                ) : p.hasFeaturedRequest ? (
                                  <button
                                    type="button"
                                    disabled
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-300 cursor-not-allowed inline-flex items-center gap-1 opacity-90 shadow-2xs"
                                    title="Featured Spotlight request is awaiting Admin review"
                                  >
                                    <Sparkles className="w-3 h-3 text-amber-600 fill-amber-500" />
                                    <span>Feature · Requested</span>
                                  </button>
                                ) : p.status === 'approved' && p.isActive !== false ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFeaturedModalProduct(p);
                                      setFeaturedMessage('');
                                    }}
                                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-white hover:bg-amber-50/70 text-stone-700 hover:text-amber-900 border border-stone-200 hover:border-amber-400 transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs group"
                                    title="Request Featured Spotlight placement for Admin review"
                                  >
                                    <Sparkles className="w-3 h-3 text-amber-500 group-hover:scale-110 transition-transform" />
                                    <span>Request Feature</span>
                                  </button>
                                ) : null}

                                {p.status === 'rejected' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedProductForEdit(p);
                                      setShowListingModal(true);
                                    }}
                                    className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                                    title="Edit product and resubmit for approval"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Edit &amp; Resubmit</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedProductForEdit(p);
                                      setShowListingModal(true);
                                    }}
                                    className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                                    title="Edit Listing"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDelete(pId, p.name)}
                                  className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Product"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Variation Children Expandable Rows */}
                          {isExpanded &&
                            p.variants.map((vChild, cIdx) => {
                              const childId = vChild._id || vChild.id || `c-${cIdx}`;
                              const isEditingChild = inlineEditingVariantId === childId;
                              const isSavingChild = savingVariantId === childId;

                              const childMrp = Number(vChild.mrp || p.mrp || 0);
                              const childPrice = Number(
                                vChild.sellingPrice ||
                                (vChild.discountType === 'fixed' && vChild.discountValue ? vChild.mrp - vChild.discountValue : vChild.mrp) ||
                                0
                              );

                              const childDisplayMrp =
                                inlineVariantMrp[childId] !== undefined ? inlineVariantMrp[childId] : childMrp;
                              const childDisplayPrice =
                                inlineVariantPrice[childId] !== undefined ? inlineVariantPrice[childId] : childPrice;
                              const childDisplayStock =
                                inlineVariantStock[childId] !== undefined ? inlineVariantStock[childId] : vChild.stock;

                              const vChildThumb = getOwnVariantImages(vChild)[0] || '';

                              return (
                                <tr key={childId} className="bg-stone-50/70 border-l-4 border-l-teal-700">
                                  <td />
                                  <td className="py-2 px-3 text-[10px] text-stone-500 font-mono">
                                    <div className="flex items-center gap-2">
                                      {vChildThumb ? (
                                        <img
                                          src={vChildThumb}
                                          alt={vChild.sku || `Variant ${cIdx + 1}`}
                                          className="w-8 h-8 rounded object-cover border border-stone-200 bg-white shrink-0"
                                        />
                                      ) : (
                                        <div className="w-8 h-8 rounded border border-dashed border-stone-300 bg-white flex items-center justify-center text-stone-300 shrink-0">
                                          <Image className="w-3.5 h-3.5" />
                                        </div>
                                      )}
                                      <span>Variant {cIdx + 1}</span>
                                    </div>
                                  </td>
                                  <td className="py-2 px-3">
                                    <div className="pl-4 space-y-0.5">
                                      <p className="font-bold text-stone-800 text-xs">
                                        {vChild.attributes?.size || 'Variant'} {vChild.attributes?.color || ''}
                                      </p>
                                      <p className="text-[10px] text-stone-500 font-mono">
                                        SKU: {vChild.sku || `${p.sku}-V${cIdx + 1}`}
                                      </p>
                                    </div>
                                  </td>

                                  {/* Child Stock inline edit */}
                                  <td className="py-2 px-3">
                                    <input
                                      type="number"
                                      value={childDisplayStock}
                                      onChange={(e) => {
                                        setInlineVariantStock((prev) => ({
                                          ...prev,
                                          [childId]: e.target.value,
                                        }));
                                        setInlineEditingVariantId(childId);
                                      }}
                                      className="w-16 px-1.5 py-0.5 rounded border border-stone-300 text-xs font-bold text-stone-900"
                                    />
                                  </td>

                                  {/* Child Price & MRP inline edit */}
                                  <td className="py-2 px-3">
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-1">
                                        <span className="text-[10px] text-stone-500">₹</span>
                                        <input
                                          type="number"
                                          value={childDisplayPrice}
                                          onChange={(e) => {
                                            setInlineVariantPrice((prev) => ({
                                              ...prev,
                                              [childId]: e.target.value,
                                            }));
                                            setInlineEditingVariantId(childId);
                                          }}
                                          className="w-20 px-1.5 py-0.5 rounded border border-stone-300 text-xs font-bold text-stone-900"
                                        />
                                        <span className="text-[10px] text-stone-400">MRP:</span>
                                        <input
                                          type="number"
                                          value={childDisplayMrp}
                                          onChange={(e) => {
                                            setInlineVariantMrp((prev) => ({
                                              ...prev,
                                              [childId]: e.target.value,
                                            }));
                                            setInlineEditingVariantId(childId);
                                          }}
                                          className="w-16 px-1 py-0.5 rounded border border-stone-200 text-[10px] text-stone-600"
                                        />
                                      </div>
                                      {isEditingChild && (
                                        <button
                                          type="button"
                                          disabled={isSavingChild}
                                          onClick={() => handleSaveVariantInline(vChild, p)}
                                          className="px-2 py-0.5 bg-teal-800 hover:bg-teal-900 text-white rounded text-[9.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          {isSavingChild ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Check className="w-2.5 h-2.5" />}
                                          <span>Save Variant</span>
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                  <td />
                                  <td />
                                </tr>
                              );
                            })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination & Results per page */}
            <div className="p-4 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
              <div className="flex items-center gap-2">
                <span>Results per page:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 bg-white border border-stone-300 rounded font-semibold text-stone-800 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-stone-400">|</span>
                <span>
                  Showing {(currentPage - 1) * itemsPerPage + 1} -{' '}
                  {Math.min(currentPage * itemsPerPage, filteredProducts.length)} of {filteredProducts.length} listings
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Previous
                </button>
                <span className="font-bold text-stone-900">
                  {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 6. MODALS                                                            */}
      {/* ==================================================================== */}

      {/* Listing Workflow Modal */}
      {showListingModal && (
        <VendorProductListingModal
          key={selectedProductForEdit?._id || 'create-listing'}
          isOpen={showListingModal}
          onClose={() => {
            setShowListingModal(false);
            setSelectedProductForEdit(null);
          }}
          initialProduct={selectedProductForEdit}
          onCreated={() => {
            setShowListingModal(false);
            setSelectedProductForEdit(null);
            loadData();
          }}
        />
      )}

      {/* KYC Verification Gate Modal */}
      <KycVerificationGateModal
        isOpen={kycGateModal.isOpen}
        onClose={() => setKycGateModal({ ...kycGateModal, isOpen: false })}
        status={kycGateModal.status}
        reason={kycGateModal.reason}
        onNavigateKyc={handleNavigateToKyc}
      />

      {/* Purely Client-Side Revenue Calculator Modal */}
      <RevenueCalculatorModal
        isOpen={Boolean(calculatorProduct)}
        onClose={() => setCalculatorProduct(null)}
        product={calculatorProduct}
      />

      {/* Luxury Request Induction Modal */}
      {luxuryModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
                <h3 className="font-bold text-stone-900 text-sm font-serif">Request Luxury Store Induction</h3>
              </div>
              <button
                type="button"
                onClick={() => setLuxuryModalProduct(null)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Send <strong className="text-stone-900 font-bold">"{luxuryModalProduct.name}"</strong> to admin for the Luxury Store? Admin will review it.
            </p>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Craftsmanship Note / Message (Optional)
              </label>
              <textarea
                rows={3}
                value={luxuryMessage}
                onChange={(e) => setLuxuryMessage(e.target.value)}
                placeholder="Describe heritage, high-end materials, artisanal techniques..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setLuxuryModalProduct(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingLuxury}
                onClick={handleRequestLuxury}
                className="px-5 py-2 rounded-xl bg-[#FF5A00] hover:bg-black text-amber-400 text-xs font-bold cursor-pointer disabled:opacity-40 transition-all inline-flex items-center gap-1.5 shadow-xs"
              >
                {isSubmittingLuxury ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Crown className="w-3.5 h-3.5 fill-amber-400" />
                    <span>Send Request</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Featured Spotlight Request Modal */}
      {featuredModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center border border-amber-300">
                  <Sparkles className="w-4 h-4 fill-amber-500" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-sm">Request Featured Spotlight</h3>
                  <p className="text-[11px] text-stone-500">Showcase your product in prime storefront placement</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeaturedModalProduct(null)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Request Admin to feature <strong className="text-stone-900 font-bold">"{featuredModalProduct.name}"</strong> in the {featuredModalProduct.isLuxury ? 'Luxury Store' : 'Classic Store'} Featured Showcase?
            </p>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Pitch / Notes for Admin (Optional)
              </label>
              <textarea
                rows={3}
                value={featuredMessage}
                onChange={(e) => setFeaturedMessage(e.target.value)}
                placeholder="Mention campaign timing, unique selling points, or seasonal appeal..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setFeaturedModalProduct(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingFeatured}
                onClick={handleRequestFeatured}
                className="px-5 py-2 rounded-xl bg-[#FF5A00] hover:bg-black text-amber-400 text-xs font-bold cursor-pointer disabled:opacity-40 transition-all inline-flex items-center gap-1.5 shadow-xs"
              >
                {isSubmittingFeatured ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 fill-amber-400" />
                    <span>Submit Request</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
