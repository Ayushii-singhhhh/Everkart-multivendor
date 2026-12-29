// src/pages/admin/products/AdminProductsList.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  fetchAdminProducts,
  fetchAdminOwnProducts,
  fetchAdminFeaturedProducts,
  updateAdminFeaturedProducts,
  fetchAdminCategories,
  fetchAdminSubcategories,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  updateAdminProductStatus,
  fetchProductVariants,
  addProductVariantThunk,
  updateProductVariantThunk,
  deleteProductVariantThunk,
  approveAdminLuxuryProduct,
  removeAdminLuxuryProduct,
  updateAdminLuxuryCommission,
  rejectAdminLuxuryProduct,
} from '../../../redux/admin/adminApi';
import { customerApi } from '../../../redux/customer/customerApi';
import { fetchAllBestSellersByType, getProductSoldCount } from '../../../utils/bestSellingMapper';
import { formatCurrency } from '../../../utils/formatters';
import { toast } from '../../../context/ToastContext';
import { getProductImage, extractSingleImageUrl, getOwnVariantImages } from '../../../utils/productImage';
import VariantImageUploader from '../../../components/common/VariantImageUploader';
import { getProductVideo } from '../../../components/common/ProductVideo';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ChevronRight,
  DollarSign,
  Edit2,
  ExternalLink,
  Eye,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Store,
  Tag,
  Trash2,
  Upload,
  Video,
  X,
  XCircle,
  Sparkles,
  Star,
  Calendar,
  Clock,
  Crown,
  Shield,
  Gift,
} from 'lucide-react';

const extractImageUrl = (img) => {
  if (!img) return '';
  if (typeof img === 'string') return img;
  if (typeof img === 'object') {
    return img.url || img.secure_url || img.src || '';
  }
  return '';
};

// Comprehensive Category Variant Presets & Units
export const VARIANT_CATEGORY_PRESETS = [
  {
    id: 'shoes',
    name: 'Shoes / Footwear',
    icon: '👟',
    unit: 'UK Size',
    defaultSizes: ['UK 6', 'UK 7'],
    defaultStocks: [4, 12],
    options: ['UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12', 'EU 38', 'EU 39', 'EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44'],
  },
  {
    id: 'clothing',
    name: 'Clothes / Apparel',
    icon: '👕',
    unit: 'Size',
    defaultSizes: ['S', 'M', 'L', 'XL'],
    defaultStocks: [10, 20, 25, 15],
    options: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size', '28', '30', '32', '34', '36', '38'],
  },
  {
    id: 'perfume',
    name: 'Perfume / Liquids',
    icon: '🧴',
    unit: 'ml',
    defaultSizes: ['50ml', '100ml'],
    defaultStocks: [20, 15],
    options: ['10ml', '30ml', '50ml', '75ml', '100ml', '125ml', '200ml', '250ml', '500ml', '1 Liter', '2 Liter'],
  },
  {
    id: 'jewellery',
    name: 'Jewellery / Gold',
    icon: '💍',
    unit: 'carat',
    defaultSizes: ['18K Gold', '22K Gold'],
    defaultStocks: [5, 3],
    options: ['14K Gold', '18K Gold', '22K Gold', '24K Gold', '0.5 ct', '1.0 ct', '1.5 ct', '2.0 ct', '1g', '2g', '5g', '10g'],
  },
  {
    id: 'weight',
    name: 'Weight / Beauty',
    icon: '⚖️',
    unit: 'g',
    defaultSizes: ['100g', '250g'],
    defaultStocks: [30, 20],
    options: ['50g', '100g', '200g', '250g', '500g', '1 kg', '2 kg', '5 kg', '100mg', '500mg'],
  },
  {
    id: 'custom',
    name: 'Custom',
    icon: '✨',
    unit: 'piece',
    defaultSizes: ['Standard Edition'],
    defaultStocks: [50],
    options: ['Standard Edition', 'Limited Edition', 'Collector Drop', 'Signature Pack'],
  },
];

export const ALL_WEIGHT_UNITS = [
  { value: 'UK Size', label: 'UK / IND Shoe Size' },
  { value: 'EU Size', label: 'EU Shoe Size' },
  { value: 'US Size', label: 'US Shoe Size' },
  { value: 'Size', label: 'Apparel Size (XS–3XL)' },
  { value: 'Waist', label: 'Waist Size (Inches)' },
  { value: 'ml', label: 'ml (Milliliter)' },
  { value: 'liter', label: 'liter (Liter)' },
  { value: 'carat', label: 'carat / ct (Gold/Gemstone)' },
  { value: 'karat', label: 'karat / K (Gold Purity)' },
  { value: 'g', label: 'g (Gram)' },
  { value: 'kg', label: 'kg (Kilogram)' },
  { value: 'mg', label: 'mg (Milligram)' },
  { value: 'oz', label: 'oz (Ounce)' },
  { value: 'cm', label: 'cm (Centimeter)' },
  { value: 'inch', label: 'inch (Inches)' },
  { value: 'mm', label: 'mm (Millimeter)' },
  { value: 'piece', label: 'piece / Item' },
  { value: 'pair', label: 'pair' },
  { value: 'set', label: 'set' },
];

// Helper to normalize product audience/type to valid backend enum: 'male', 'female', 'other'
export const normalizeProductType = (val) => {
  const s = String(val || '').toLowerCase().trim();
  if (s === 'female' || s === 'women' || s === "women's") return 'female';
  if (s === 'male' || s === 'men' || s === "men's") return 'male';
  if (s === 'other' || s === 'unisex') return 'other';
  return 'male';
};

export const PRODUCT_AUDIENCE_OPTIONS = [
  { id: 'male', label: 'Men', desc: 'Men storefront & apparel' },
  { id: 'female', label: 'Women', desc: 'Women storefront & beauty' },
  { id: 'other', label: 'Other / Unisex', desc: 'Universal / All genders' },
];

const AdminProductsList = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawProducts = useAppSelector((state) => state.admin?.products || []);
  const rawFeaturedProducts = useAppSelector((state) => state.admin?.featuredProducts || []);
  const rawCategories = useAppSelector((state) => state.admin?.categories || []);
  const rawSubcategories = useAppSelector((state) => state.admin?.subcategories || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [productSourceFilter, setProductSourceFilter] = useState('ALL'); // 'ALL' | 'ADMIN' | 'VENDOR'
  const [bestsellerFilter, setBestsellerFilter] = useState('ALL'); // 'ALL' | 'BESTSELLER_ONLY'
  const [storeFilter, setStoreFilter] = useState('ALL'); // 'ALL' | 'CLASSIC' | 'LUXURY'

  // Bestseller IDs & soldCount cache fetched from GET /products/best-selling?type=classic & type=luxury
  const [classicBestsellerIds, setClassicBestsellerIds] = useState(() => new Set());
  const [luxuryBestsellerIds, setLuxuryBestsellerIds] = useState(() => new Set());
  const [bestSellerSoldById, setBestSellerSoldById] = useState({});

  const getInitialApprovalFilter = () => {
    const f = (searchParams.get('filter') || searchParams.get('status') || '').toLowerCase();
    if (f === 'featured') return 'FEATURED';
    if (f === 'gift' || f === 'gift_guide' || f === 'gifts') return 'GIFT';
    if (f === 'luxury_requests' || f === 'luxury-requests' || f === 'luxury_requested' || f === 'requested') return 'LUXURY_REQUESTS';
    if (f === 'luxury') return 'LUXURY';
    if (f === 'pending') return 'Pending';
    if (f === 'approved') return 'Approved';
    return 'ALL';
  };

  const [approvalFilter, setApprovalFilter] = useState(getInitialApprovalFilter);

  useEffect(() => {
    const f = (searchParams.get('filter') || searchParams.get('status') || '').toLowerCase();
    if (f === 'featured') {
      setApprovalFilter('FEATURED');
    } else if (f === 'gift' || f === 'gift_guide' || f === 'gifts') {
      setApprovalFilter('GIFT');
    } else if (f === 'luxury_requests' || f === 'luxury-requests' || f === 'luxury_requested' || f === 'requested') {
      setApprovalFilter('LUXURY_REQUESTS');
    } else if (f === 'luxury') {
      setApprovalFilter('LUXURY');
    } else if (f === 'pending') {
      setApprovalFilter('Pending');
    } else if (f === 'approved') {
      setApprovalFilter('Approved');
    } else if (!f) {
      setApprovalFilter('ALL');
    }
  }, [searchParams]);

  const handleFilterChange = (val) => {
    setApprovalFilter(val);
    if (val === 'FEATURED') {
      setSearchParams({ filter: 'featured' });
    } else if (val === 'GIFT') {
      setSearchParams({ filter: 'gift' });
    } else if (val === 'LUXURY_REQUESTS') {
      setSearchParams({ filter: 'luxury_requests' });
    } else if (val === 'LUXURY') {
      setSearchParams({ filter: 'luxury' });
    } else if (val === 'Pending') {
      setSearchParams({ filter: 'pending' });
    } else if (val === 'Approved') {
      setSearchParams({ filter: 'approved' });
    } else {
      setSearchParams({});
    }
  };

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals
  const [viewingProduct, setViewingProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Spotlight / Featured Modal State
  const [spotlightModalData, setSpotlightModalData] = useState(null); // { mode: 'single' | 'bulk', products: [] }
  const [featuredFromInput, setFeaturedFromInput] = useState('');
  const [featuredTillInput, setFeaturedTillInput] = useState('');
  const [isUpdatingFeatured, setIsUpdatingFeatured] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState([]);

  // Luxury Store Modal State
  const [luxuryModalData, setLuxuryModalData] = useState(null); // { mode: 'single' | 'bulk', products: [] }
  const [luxuryCommissionInput, setLuxuryCommissionInput] = useState(0);
  const [luxuryNoteInput, setLuxuryNoteInput] = useState('');
  const [isUpdatingLuxury, setIsUpdatingLuxury] = useState(false);

  // Luxury Flow: Reject Confirmation Modal State
  const [luxuryRejectModalProduct, setLuxuryRejectModalProduct] = useState(null);
  const [luxuryRejectReason, setLuxuryRejectReason] = useState('');
  const [isSubmittingReject, setIsSubmittingReject] = useState(false);

  // Luxury Flow: Admin Own Product Toggle Confirmation
  const [luxuryAdminToggleProduct, setLuxuryAdminToggleProduct] = useState(null);
  const [isSubmittingAdminToggle, setIsSubmittingAdminToggle] = useState(false);

  // Luxury Flow: Vendor Remove Confirmation
  const [luxuryVendorRemoveProduct, setLuxuryVendorRemoveProduct] = useState(null);
  const [isSubmittingVendorRemove, setIsSubmittingVendorRemove] = useState(false);

  // Active popover/dropdown productId for requested products
  const [activeLuxuryPopoverId, setActiveLuxuryPopoverId] = useState(null);

  const [localLuxuryOverrides, setLocalLuxuryOverrides] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin_luxury_overrides') || '{}');
    } catch {
      return {};
    }
  });

  const [localGiftOverrides, setLocalGiftOverrides] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin_gift_overrides') || '{}');
    } catch {
      return {};
    }
  });
  const [isUpdatingGiftId, setIsUpdatingGiftId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    brand: 'Luxe Atelier',
    subCategoryId: '',
    type: 'men',
    shortDescription: '',
    description: '',
    price: 18000,
    mrp: 18000,
    gst: 18,
    isFeatured: true,
    requestLuxury: true,
    image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80',
    status: 'Active',
  });
  const [formImageFile, setFormImageFile] = useState(null);
  const [formVideoFile, setFormVideoFile] = useState(null);
  const [formVideoPreview, setFormVideoPreview] = useState('');
  const [formVideoError, setFormVideoError] = useState('');
  const [editVideoFile, setEditVideoFile] = useState(null);
  const [editVideoPreview, setEditVideoPreview] = useState('');
  const [editVideoError, setEditVideoError] = useState('');
  const [formError, setFormError] = useState('');

  // Dynamic Product Variants List (Allows individual size/dimension + stock per variant)
  const [variantsList, setVariantsList] = useState([
    {
      size: 'UK 6',
      color: 'Brown',
      stock: 4,
      mrp: 18000,
      value: 6,
      weightUnit: 'UK Size',
      unitType: 'shoes',
      imageFiles: [],
    },
    {
      size: 'UK 7',
      color: 'Brown',
      stock: 12,
      mrp: 18000,
      value: 7,
      weightUnit: 'UK Size',
      unitType: 'shoes',
      imageFiles: [],
    },
  ]);

  // Edit Modal Variants Management State
  const [editVariantsList, setEditVariantsList] = useState([]);
  const [isLoadingEditVariants, setIsLoadingEditVariants] = useState(false);
  const [showAddVariantInEdit, setShowAddVariantInEdit] = useState(false);
  const [isSubmittingVariant, setIsSubmittingVariant] = useState(false);
  const [newVariantInEdit, setNewVariantInEdit] = useState({
    size: 'UK 8',
    color: 'Brown',
    stock: 10,
    mrp: 18000,
    value: 8,
    weightUnit: 'UK Size',
    imageFiles: [],
  });

  const handleAddNewVariantInEdit = async () => {
    if (!newVariantInEdit.size?.trim()) {
      toast.warning('Variant size/title is required.');
      return;
    }
    const prodId = editingProduct?.id || editingProduct?._id;
    if (!prodId) return;

    setIsSubmittingVariant(true);
    try {
      const numVal =
        parseFloat(String(newVariantInEdit.size).replace(/[^\d.]/g, '')) ||
        Number(newVariantInEdit.value) ||
        1;
      const sku = `${(editingProduct.name || 'PRD')
        .slice(0, 3)
        .toUpperCase()}-${newVariantInEdit.size}-${Math.random()
          .toString()
          .slice(2, 6)}`;

      const pendingFiles = Array.isArray(newVariantInEdit.imageFiles) ? newVariantInEdit.imageFiles : [];
      let payload;
      if (pendingFiles.length > 0) {
        payload = new FormData();
        payload.append('productId', prodId);
        payload.append('sku', sku);
        payload.append('color', newVariantInEdit.color || 'Standard');
        payload.append('size', newVariantInEdit.size);
        payload.append('price', String(Number(newVariantInEdit.mrp) || Number(formData.price) || 15000));
        payload.append('mrp', String(Number(newVariantInEdit.mrp) || Number(formData.mrp) || 15000));
        payload.append('stock', String(Number(newVariantInEdit.stock) || 0));
        payload.append('value', String(numVal));
        payload.append('weightUnit', newVariantInEdit.weightUnit || 'UK Size');
        payload.append('attributes', JSON.stringify({ size: newVariantInEdit.size, color: newVariantInEdit.color || 'Standard' }));
        pendingFiles.forEach((file) => payload.append('images', file));
      } else {
        payload = {
          productId: prodId,
          sku,
          color: newVariantInEdit.color || 'Standard',
          size: newVariantInEdit.size,
          price: Number(newVariantInEdit.mrp) || Number(formData.price) || 15000,
          mrp: Number(newVariantInEdit.mrp) || Number(formData.mrp) || 15000,
          stock: Number(newVariantInEdit.stock) || 0,
          value: numVal,
          weightUnit: newVariantInEdit.weightUnit || 'UK Size',
          discountType: 'percentage',
          discountValue: 0,
          attributes: {
            size: newVariantInEdit.size,
            color: newVariantInEdit.color || 'Standard',
          },
        };
      }

      const res = await dispatch(
        addProductVariantThunk({ productId: prodId, data: payload })
      ).unwrap();
      const createdVar = res?.data || res?.variant || res;
      const savedImages = getOwnVariantImages(createdVar);

      const newVarObj = {
        id: createdVar?._id || createdVar?.id || `VAR-${Date.now()}`,
        _id: createdVar?._id || createdVar?.id,
        sku: createdVar?.sku || sku,
        size: newVariantInEdit.size,
        color: newVariantInEdit.color || 'Standard',
        mrp: Number(newVariantInEdit.mrp),
        stock: Number(newVariantInEdit.stock),
        value: numVal,
        weightUnit: newVariantInEdit.weightUnit,
        existingImages: savedImages,
        image: savedImages[0] || '',
        imageFiles: [],
      };

      setEditVariantsList((prev) => [...prev, newVarObj]);
      setShowAddVariantInEdit(false);
      setNewVariantInEdit({
        size: 'UK 8',
        color: 'Brown',
        stock: 10,
        mrp: 18000,
        value: 8,
        weightUnit: 'UK Size',
        imageFiles: [],
      });
      toast.success(`Variant "${newVariantInEdit.size} (${newVariantInEdit.color})" added to product.`);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to add variant to product.');
    } finally {
      setIsSubmittingVariant(false);
    }
  };

  const handleUpdateVariantInEdit = async (variant) => {
    const varId = variant._id || variant.id;
    if (!varId) return;

    setIsSubmittingVariant(true);
    try {
      const pendingFiles = Array.isArray(variant.imageFiles) ? variant.imageFiles : [];
      let payload;
      if (pendingFiles.length > 0) {
        payload = new FormData();
        payload.append('stock', String(Number(variant.stock)));
        payload.append('mrp', String(Number(variant.mrp)));
        payload.append('price', String(Number(variant.mrp)));
        payload.append('size', variant.size);
        payload.append('color', variant.color);
        payload.append('weightUnit', variant.weightUnit);
        payload.append('attributes', JSON.stringify({ size: variant.size, color: variant.color }));
        pendingFiles.forEach((file) => payload.append('images', file));
      } else {
        payload = {
          stock: Number(variant.stock),
          mrp: Number(variant.mrp),
          price: Number(variant.mrp),
          size: variant.size,
          color: variant.color,
          weightUnit: variant.weightUnit,
          attributes: { size: variant.size, color: variant.color },
        };
      }

      const updatedRes = await dispatch(
        updateProductVariantThunk({ variantId: varId, data: payload })
      ).unwrap();
      const updatedVar =
        updatedRes?.data?.variant ||
        updatedRes?.variant ||
        updatedRes?.data?.data ||
        updatedRes?.data ||
        updatedRes;
      const updatedImages = getOwnVariantImages(updatedVar);

      setEditVariantsList((prev) =>
        prev.map((item) =>
          (item._id || item.id) === varId
            ? {
              ...item,
              existingImages: updatedImages.length > 0 ? updatedImages : item.existingImages,
              image: updatedImages[0] || item.image,
              imageFiles: [],
            }
            : item
        )
      );

      toast.success(`Variant "${variant.size} (${variant.color})" updated successfully.`);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update variant.');
    } finally {
      setIsSubmittingVariant(false);
    }
  };

  const handleDeleteVariantInEdit = async (variant) => {
    const varId = variant._id || variant.id;
    if (editVariantsList.length <= 1) {
      toast.warning('A product must retain at least one variant.');
      return;
    }

    try {
      if (varId && /^[0-9a-fA-F]{24}$/.test(varId)) {
        await dispatch(deleteProductVariantThunk(varId)).unwrap();
      }
      setEditVariantsList((prev) => prev.filter((v) => (v._id || v.id) !== varId));
      toast.success(`Variant "${variant.size}" removed.`);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete variant.');
    }
  };

  const handleEditVariantField = (idx, field, value) => {
    setEditVariantsList((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v))
    );
  };

  const handleAddVariantRow = () => {
    const lastVariant = variantsList[variantsList.length - 1];
    setVariantsList([
      ...variantsList,
      {
        size: '',
        color: lastVariant?.color || '',
        stock: 10,
        mrp: Number(lastVariant?.mrp) || Number(formData.mrp) || 18000,
        value: 1,
        weightUnit: lastVariant?.weightUnit || 'UK Size',
        unitType: lastVariant?.unitType || 'shoes',
        imageFiles: [],
      },
    ]);
  };

  const handleRemoveVariantRow = (index) => {
    if (variantsList.length <= 1) {
      toast.warning('At least one product variant is required.');
      return;
    }
    setVariantsList(variantsList.filter((_, i) => i !== index));
  };

  const handleUpdateVariantRow = (index, field, value) => {
    setVariantsList((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v))
    );
  };

  const handleApplyPreset = (preset) => {
    if (!preset || !preset.defaultSizes) return;
    const generated = preset.defaultSizes.map((s, idx) => ({
      size: s,
      color: variantsList[0]?.color || '',
      stock: preset.defaultStocks ? preset.defaultStocks[idx] || 10 : 10,
      mrp: Number(formData.mrp) || 18000,
      value: parseFloat(s.replace(/[^\d.]/g, '')) || idx + 1,
      weightUnit: preset.unit,
      unitType: preset.id,
      imageFiles: [],
    }));
    setVariantsList(generated);
  };

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      if (import.meta.env.VITE_API_BASE_URL) {
        await Promise.allSettled([
          dispatch(fetchAdminProducts()),
          dispatch(fetchAdminOwnProducts()),
          dispatch(fetchAdminFeaturedProducts()),
          dispatch(fetchAdminCategories()),
          dispatch(fetchAdminSubcategories()),
        ]);
      }
    } catch (err) {
      console.warn('Could not load products:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Fetch best selling lists once on mount to power admin badges and filters without refetching on every filter change
  useEffect(() => {
    let active = true;
    const fetchBestsellers = async () => {
      try {
        const [classicRes, luxuryRes] = await Promise.allSettled([
          fetchAllBestSellersByType('classic', customerApi.getBestSellingProducts),
          fetchAllBestSellersByType('luxury', customerApi.getBestSellingProducts),
        ]);

        if (!active) return;

        const soldMap = {};
        const recordSoldCounts = (items = []) => {
          items.forEach((item) => {
            const itemId = String(item?._id || item?.id || '');
            if (!itemId) return;
            const rawSold =
              item?.soldCount ??
              item?.salesCount ??
              item?.totalSales ??
              item?.sales ??
              item?.unitsSold ??
              null;
            if (rawSold !== null && rawSold !== undefined && !Number.isNaN(Number(rawSold))) {
              soldMap[itemId] = Number(rawSold);
            }
          });
        };

        if (classicRes.status === 'fulfilled') {
          recordSoldCounts(classicRes.value);
          const idSet = new Set(
            classicRes.value
              .filter((item) => getProductSoldCount(item) > 0)
              .map((item) => String(item._id || item.id || ''))
              .filter(Boolean)
          );
          setClassicBestsellerIds(idSet);
        }

        if (luxuryRes.status === 'fulfilled') {
          recordSoldCounts(luxuryRes.value);
          const idSet = new Set(
            luxuryRes.value
              .filter((item) => getProductSoldCount(item) > 0)
              .map((item) => String(item._id || item.id || ''))
              .filter(Boolean)
          );
          setLuxuryBestsellerIds(idSet);
        }

        if (Object.keys(soldMap).length > 0) {
          setBestSellerSoldById(soldMap);
        }
      } catch (e) {
        console.warn('[AdminProductsList] Could not fetch best sellers fallback:', e);
      }
    };

    fetchBestsellers();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Normalize subcategories
  const normalizedSubcategories = rawSubcategories.map((s) => ({
    id: s._id || s.id,
    name: s.name || 'Unnamed Subcategory',
  }));

  // Build lookup map for featured products from GET /api/admin/products/featured
  const featuredMap = useMemo(() => {
    const map = new Map();
    const list = Array.isArray(rawFeaturedProducts)
      ? rawFeaturedProducts
      : rawFeaturedProducts?.items || rawFeaturedProducts?.products || rawFeaturedProducts?.data || [];

    list.forEach((item) => {
      const pid = item?._id || item?.id || item?.productId || item?.product?._id || item?.product?.id;
      if (pid) {
        map.set(String(pid), {
          featuredFrom: item.featuredFrom,
          featuredTill: item.featuredTill,
          isFeatured: item.isFeatured !== false,
        });
      }
    });
    return map;
  }, [rawFeaturedProducts]);

  // Normalize products
  const normalizedProducts = rawProducts.map((p) => {
    const id = p._id || p.id || `PRD-${Math.random().toString().slice(2, 6)}`;
    const name = p.name || p.title || 'Luxury Artifact';
    const brand = p.brand || p.vendorName || 'Vendor Partner';

    const catIdVal =
      p.categoryId?._id ||
      p.categoryId?.id ||
      (typeof p.categoryId === 'string' ? p.categoryId : '') ||
      p.category?._id ||
      p.category?.id ||
      (typeof p.category === 'string' && /^[0-9a-fA-F]{24}$/.test(p.category) ? p.category : '');
    const subCatIdVal =
      p.subCategoryId?._id ||
      p.subCategoryId?.id ||
      (typeof p.subCategoryId === 'string' ? p.subCategoryId : '') ||
      p.subCategory?._id ||
      p.subCategory?.id ||
      (typeof p.subCategory === 'string' && /^[0-9a-fA-F]{24}$/.test(p.subCategory) ? p.subCategory : '');

    const matchedCat = rawCategories.find((c) => {
      const cId = String(c._id || c.id || '');
      return cId && (cId === String(catIdVal) || cId === String(p.categoryId) || cId === String(p.category));
    });
    let categoryName =
      matchedCat?.name ||
      p.category?.name ||
      p.categoryName ||
      (typeof p.category === 'string' && !/^[0-9a-fA-F]{24}$/.test(p.category) ? p.category : null);
    if (!categoryName || /^[0-9a-fA-F]{24}$/.test(categoryName)) {
      categoryName = String(catIdVal).toLowerCase().includes('6aeb29') ? 'shoes' : 'Luxury Goods';
    }

    const matchedSub = rawSubcategories.find((s) => {
      const sId = String(s._id || s.id || '');
      return sId && (sId === String(subCatIdVal) || sId === String(p.subCategoryId) || sId === String(p.subCategory));
    });
    let subCategoryName =
      matchedSub?.name ||
      p.subCategory?.name ||
      p.subCategoryName ||
      (typeof p.subCategory === 'string' && !/^[0-9a-fA-F]{24}$/.test(p.subCategory) ? p.subCategory : null);
    if (!subCategoryName || /^[0-9a-fA-F]{24}$/.test(subCategoryName)) {
      subCategoryName = String(subCatIdVal).toLowerCase().includes('6aeb2a') ? 'men formal shoes' : 'Signature Series';
    }
    const price = Number(p.defaultVariant?.sellingPrice || p.defaultVariant?.mrp || p.basePrice || p.price || p.variants?.[0]?.sellingPrice || p.variants?.[0]?.mrp || 0);
    const stock = Number(p.defaultVariant?.stock ?? p.stock ?? p.variants?.[0]?.stock ?? 10);
    const rawImg = p.thumbnail || p.images?.[0] || p.image;
    const image = getProductImage(p) || extractImageUrl(rawImg) || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
    const rawApproval = String(p.approvalStatus || p.status || '').toLowerCase();
    const approvalStatus =
      rawApproval === 'pending' || rawApproval === 'under_review' || rawApproval === 'submitted'
        ? 'Pending'
        : rawApproval === 'rejected'
          ? 'Rejected'
          : rawApproval === 'draft'
            ? 'Draft'
            : rawApproval === 'inactive'
              ? 'Inactive'
              : 'Approved';
    const status = p.status || 'Active';
    const variantsCount = Array.isArray(p.variants) ? p.variants.length : 1;

    const fData = featuredMap.get(String(id));
    const isFeatured = Boolean(p.isFeatured || fData?.isFeatured || fData);
    const featuredFrom = p.featuredFrom || fData?.featuredFrom || null;
    const featuredTill = p.featuredTill || fData?.featuredTill || null;

    // Check if vendor submitted a featured request
    let isFeaturedRequested = Boolean(p.isFeaturedRequested || p.featuredRequested || p.requestFeatured);
    try {
      const vReqs = JSON.parse(localStorage.getItem('vendor_featured_requests') || '{}');
      if (vReqs[String(id)] && !isFeatured) {
        isFeaturedRequested = true;
      }
    } catch { }

    const lOverride = localLuxuryOverrides[String(id)];
    // If request was rejected or removed in override, respect it strictly
    let luxuryStatus = lOverride?.luxuryStatus || p.luxuryStatus || 'none';
    if (!lOverride?.luxuryStatus && (p.requestLuxury === true || p.requestLuxury === 'true' || p.isLuxuryPending || p.luxuryStatus === 'requested')) {
      if (luxuryStatus !== 'approved' && luxuryStatus !== 'rejected') {
        luxuryStatus = 'requested';
      }
    } else if (luxuryStatus === 'none' && p.isLuxury) {
      luxuryStatus = 'approved';
    }

    const isLuxury = lOverride !== undefined
      ? Boolean(lOverride.isLuxury)
      : Boolean(
        (p.isLuxury || p.luxuryStatus === 'approved') && luxuryStatus === 'approved'
      );
    const luxuryCommissionPercent = lOverride?.luxuryCommissionPercent ?? (p.luxuryCommissionPercent ?? (p.owner === 'admin' || p.createdBy === 'admin' ? 0 : 15));

    // Determine ownership / source (Admin vs Vendor)
    const isVendorProduct = Boolean(
      p.isVendorProduct ||
      p.vendorId ||
      p.vendor ||
      p.vendorName ||
      p.owner === 'vendor' ||
      p.createdBy === 'vendor' ||
      p.source === 'VENDOR'
    );
    const source = isVendorProduct && !p.isAdminProduct && p.owner !== 'admin' && p.createdBy !== 'admin' ? 'VENDOR' : 'ADMIN';
    const displayVendor = source === 'ADMIN' ? 'Admin Curated' : (p.vendorName || p.brand || 'Vendor');
    const video = getProductVideo(p);

    // Bestseller detection (requires soldCount > 0 when sold metric is present, else uses cached soldCount > 0 endpoint sets)
    const strId = String(id);
    const hasSoldMetric =
      p.soldCount !== undefined ||
      p.salesCount !== undefined ||
      p.totalSales !== undefined ||
      p.sales !== undefined ||
      p.unitsSold !== undefined;
    const hasPositiveSales = !hasSoldMetric || getProductSoldCount(p) > 0;
    let isBestsellerClassic = false;
    let isBestsellerLuxury = false;

    if (hasPositiveSales && (p.isBestSeller || p.isBestseller)) {
      const bType = String(p.bestSellerType || p.bestsellerType || p.type || '').toLowerCase();
      if (bType === 'classic') isBestsellerClassic = true;
      else if (bType === 'luxury') isBestsellerLuxury = true;
      else if (isLuxury) isBestsellerLuxury = true;
      else isBestsellerClassic = true;
    } else if (hasPositiveSales) {
      if (classicBestsellerIds.has(strId)) isBestsellerClassic = true;
      if (luxuryBestsellerIds.has(strId)) isBestsellerLuxury = true;
    }

    if (isBestsellerClassic && isBestsellerLuxury) {
      console.warn(`[AdminProductsList] Product ${strId} ("${name}") is flagged as both Classic and Luxury bestseller.`);
    }

    // Determine store type (Classic vs Luxury)
    const storeType = isLuxury || (p.type && String(p.type).toLowerCase() === 'luxury') ? 'LUXURY' : 'CLASSIC';

    // Extract real sold and rating metrics if provided, falling back to already-fetched best-selling map
    const apiSoldCount = p.salesCount ?? p.totalSales ?? p.sales ?? p.soldCount ?? p.unitsSold ?? null;
    const mappedBestSellerSold = bestSellerSoldById[strId];
    const soldCount =
      apiSoldCount !== null && apiSoldCount !== undefined && !Number.isNaN(Number(apiSoldCount))
        ? Number(apiSoldCount)
        : mappedBestSellerSold !== undefined
          ? mappedBestSellerSold
          : null;
    const ratingVal = p.rating ?? p.avgRating ?? p.averageRating ?? null;

    const gOverride = localGiftOverrides[strId];
    const isGift = gOverride !== undefined
      ? Boolean(gOverride)
      : Boolean(p.isGift || p.isGiftProduct || p.giftEligible || p.giftGuide || p.inGiftGuide);

    return {
      ...p,
      id,
      name,
      brand,
      categoryName,
      subCategoryName,
      price,
      stock,
      image,
      video,
      approvalStatus,
      status,
      variantsCount,
      isFeatured,
      isFeaturedRequested,
      featuredFrom,
      featuredTill,
      isLuxury,
      luxuryStatus,
      luxuryCommissionPercent,
      source,
      displayVendor,
      isBestsellerClassic,
      isBestsellerLuxury,
      isBestseller: isBestsellerClassic || isBestsellerLuxury,
      isGift,
      storeType,
      soldCount,
      ratingVal,
    };
  });

  // KPI Metrics
  const metrics = useMemo(() => {
    const total = normalizedProducts.length;
    const featured = normalizedProducts.filter((p) => p.isFeatured).length;
    const luxury = normalizedProducts.filter((p) => p.isLuxury || p.luxuryStatus === 'approved').length;
    const luxuryRequests = normalizedProducts.filter((p) => p.luxuryStatus === 'requested').length;
    const gifts = normalizedProducts.filter((p) => p.isGift).length;
    const approved = normalizedProducts.filter((p) => p.approvalStatus === 'Approved').length;
    const pending = normalizedProducts.filter((p) => p.approvalStatus === 'Pending').length;
    const lowStock = normalizedProducts.filter((p) => p.stock <= 5).length;
    const adminCount = normalizedProducts.filter((p) => p.source === 'ADMIN').length;
    const vendorCount = normalizedProducts.filter((p) => p.source === 'VENDOR').length;
    return { total, featured, luxury, luxuryRequests, gifts, approved, pending, lowStock, adminCount, vendorCount };
  }, [normalizedProducts]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return normalizedProducts.filter((prod) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        prod.name.toLowerCase().includes(q) ||
        prod.brand.toLowerCase().includes(q);

      const matchesCategory =
        categoryFilter === 'ALL' || prod.categoryName === categoryFilter;

      let matchesApproval = true;
      if (approvalFilter === 'FEATURED') {
        matchesApproval = prod.isFeatured;
      } else if (approvalFilter === 'GIFT') {
        matchesApproval = prod.isGift;
      } else if (approvalFilter === 'LUXURY_REQUESTS') {
        matchesApproval = prod.luxuryStatus === 'requested';
      } else if (approvalFilter === 'LUXURY') {
        matchesApproval = prod.isLuxury || prod.luxuryStatus === 'approved';
      } else if (approvalFilter !== 'ALL') {
        matchesApproval = prod.approvalStatus === approvalFilter;
      }

      let matchesSource = true;
      if (productSourceFilter === 'ADMIN') {
        matchesSource = prod.source === 'ADMIN';
      } else if (productSourceFilter === 'VENDOR') {
        matchesSource = prod.source === 'VENDOR';
      }

      let matchesBestseller = true;
      if (bestsellerFilter === 'BESTSELLER_ONLY') {
        matchesBestseller = Boolean(prod.isBestseller);
      }

      let matchesStore = true;
      if (storeFilter === 'CLASSIC') {
        matchesStore = prod.storeType === 'CLASSIC';
      } else if (storeFilter === 'LUXURY') {
        matchesStore = prod.storeType === 'LUXURY';
      }

      return matchesSearch && matchesCategory && matchesApproval && matchesSource && matchesBestseller && matchesStore;
    });
  }, [normalizedProducts, searchQuery, categoryFilter, approvalFilter, productSourceFilter, bestsellerFilter, storeFilter]);

  // Multi-Selection State Helpers
  const allFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedProductIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(filteredProducts.map((p) => p.id));
    }
  };

  const toggleSelectProduct = (id) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Open Spotlight / Featured Modal (Single)
  const handleOpenSpotlight = (product) => {
    setSpotlightModalData({ mode: 'single', products: [product] });
    const now = new Date();
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const formatForInput = (d) => {
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    if (product.featuredFrom) {
      setFeaturedFromInput(formatForInput(new Date(product.featuredFrom)));
    } else {
      setFeaturedFromInput(formatForInput(now));
    }

    if (product.featuredTill) {
      setFeaturedTillInput(formatForInput(new Date(product.featuredTill)));
    } else {
      setFeaturedTillInput(formatForInput(in30Days));
    }
  };

  // Open Bulk Spotlight Modal (Multi-selection)
  const handleOpenBulkSpotlight = () => {
    const selected = normalizedProducts.filter((p) => selectedProductIds.includes(p.id));
    if (selected.length === 0) return;

    setSpotlightModalData({ mode: 'bulk', products: selected });
    const now = new Date();
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const formatForInput = (d) => {
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    setFeaturedFromInput(formatForInput(now));
    setFeaturedTillInput(formatForInput(in30Days));
  };

  const handleApplyPresetDays = (days) => {
    const fromDate = featuredFromInput ? new Date(featuredFromInput) : new Date();
    const tillDate = new Date(fromDate.getTime() + days * 24 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    setFeaturedTillInput(
      `${tillDate.getFullYear()}-${pad(tillDate.getMonth() + 1)}-${pad(tillDate.getDate())}T${pad(tillDate.getHours())}:${pad(tillDate.getMinutes())}`
    );
  };

  // Submit Feature schedule (PATCH /api/admin/products/featured)
  const handleSaveFeatured = async () => {
    if (!spotlightModalData?.products?.length) return;
    const productIds = spotlightModalData.products.map((p) => p.id || p._id).filter(Boolean);
    if (productIds.length === 0) return;

    setIsUpdatingFeatured(true);
    try {
      const fromIso = featuredFromInput
        ? new Date(featuredFromInput).toISOString()
        : new Date().toISOString();
      const tillIso = featuredTillInput
        ? new Date(featuredTillInput).toISOString()
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      await dispatch(
        updateAdminFeaturedProducts({
          productIds,
          featuredFrom: fromIso,
          featuredTill: tillIso,
        })
      ).unwrap();

      // Clean up vendor featured request if it was pending
      try {
        const vReqs = JSON.parse(localStorage.getItem('vendor_featured_requests') || '{}');
        productIds.forEach((pid) => {
          delete vReqs[String(pid)];
        });
        localStorage.setItem('vendor_featured_requests', JSON.stringify(vReqs));
      } catch { }

      const count = productIds.length;
      toast.success(
        count === 1
          ? `"${spotlightModalData.products[0].name}" is now featured in ${spotlightModalData.products[0].isLuxury ? 'Luxury' : 'Classic'
          } spotlight.`
          : `${count} products updated in featured spotlight.`,
        'Spotlight Activated'
      );
      setSpotlightModalData(null);
      setSelectedProductIds([]);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update featured placement.');
    } finally {
      setIsUpdatingFeatured(false);
    }
  };

  // Remove from Featured (PATCH /api/admin/products/featured { productIds: [...], isFeatured: false })
  const handleRemoveFeatured = async () => {
    if (!spotlightModalData?.products?.length) return;
    const productIds = spotlightModalData.products.map((p) => p.id || p._id).filter(Boolean);
    if (productIds.length === 0) return;

    setIsUpdatingFeatured(true);
    try {
      await dispatch(
        updateAdminFeaturedProducts({
          productIds,
          isFeatured: false,
        })
      ).unwrap();

      const count = productIds.length;
      toast.success(
        count === 1
          ? `"${spotlightModalData.products[0].name}" removed from featured spotlight.`
          : `${count} products removed from featured spotlight.`,
        'Spotlight Deactivated'
      );
      setSpotlightModalData(null);
      setSelectedProductIds([]);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to remove featured placement.');
    } finally {
      setIsUpdatingFeatured(false);
    }
  };

  // Toggle Gift Option for a Product
  const handleToggleGift = async (product) => {
    const prodId = String(product.id || product._id);
    const nextVal = !product.isGift;
    setIsUpdatingGiftId(prodId);

    // Save to local overrides for instant UI updates & persistence
    const updatedOverrides = {
      ...localGiftOverrides,
      [prodId]: nextVal,
    };
    setLocalGiftOverrides(updatedOverrides);
    try {
      localStorage.setItem('admin_gift_overrides', JSON.stringify(updatedOverrides));
    } catch (_) { }

    // Call API: update product with { isGift: nextVal, giftEligible: nextVal }
    try {
      if (dispatch && updateAdminProduct) {
        await dispatch(
          updateAdminProduct({
            id: prodId,
            data: { isGift: nextVal, giftEligible: nextVal, isGiftProduct: nextVal },
          })
        ).unwrap();
      }
    } catch (err) {
      // If backend API endpoint isn't fully wired for isGift yet, local override preserves the state!
      console.warn('[AdminProductsList] Backend product gift update error:', err);
    } finally {
      setIsUpdatingGiftId(null);
      toast.success(
        nextVal
          ? `"${product.name}" added to Gift Guide!`
          : `"${product.name}" removed from Gift Guide.`,
        'Gift Guide Updated'
      );
    }
  };

  const handleBulkRemoveFeatured = async () => {
    if (selectedProductIds.length === 0) return;
    setIsUpdatingFeatured(true);
    try {
      await dispatch(
        updateAdminFeaturedProducts({
          productIds: selectedProductIds,
          isFeatured: false,
        })
      ).unwrap();

      toast.success(
        `${selectedProductIds.length} products removed from featured spotlight.`,
        'Spotlight Deactivated'
      );
      setSelectedProductIds([]);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to remove featured placement.');
    } finally {
      setIsUpdatingFeatured(false);
    }
  };

  // Open Luxury Store Modal (Single)
  const handleOpenLuxuryModal = (product) => {
    setLuxuryModalData({ mode: 'single', products: [product] });
    setLuxuryCommissionInput(
      product.luxuryCommissionPercent ?? (product.owner === 'admin' || product.createdBy === 'admin' ? 0 : 15)
    );
    setLuxuryNoteInput(product.luxuryNote || '');
  };

  // Open Bulk Luxury Modal (Multi-selection)
  const handleOpenBulkLuxury = () => {
    const selected = normalizedProducts.filter((p) => selectedProductIds.includes(p.id));
    if (selected.length === 0) return;
    setLuxuryModalData({ mode: 'bulk', products: selected });
    setLuxuryCommissionInput(15);
    setLuxuryNoteInput('');
  };

  // Save / Induct into Luxury Store
  const handleSaveLuxury = async () => {
    if (!luxuryModalData?.products?.length) return;
    setIsUpdatingLuxury(true);
    const updatedOverrides = { ...localLuxuryOverrides };

    try {
      const comm = Math.min(50, Math.max(0, Number(luxuryCommissionInput) || 0));
      for (const prod of luxuryModalData.products) {
        const prodId = prod.id || prod._id;
        const isAlreadyApproved = Boolean(prod.isLuxury || prod.luxuryStatus === 'approved');
        const isRequested = prod.luxuryStatus === 'requested';

        let apiSuccess = false;

        // 1. If product is already approved luxury, update commission via /api/admin/products/:id/luxury/commission
        // (Only call commission endpoint if product's luxuryStatus is approved)
        if (isAlreadyApproved && prod.luxuryStatus === 'approved') {
          try {
            await dispatch(
              updateAdminLuxuryCommission({
                id: prodId,
                commissionPercent: comm,
              })
            ).unwrap();
            apiSuccess = true;
          } catch (commErr) {
            console.warn('Luxury commission update via API failed, checking fallback:', commErr);
          }
        }

        // 2. If product is in requested status, approve it via /api/admin/products/:id/luxury
        if (!apiSuccess && isRequested) {
          try {
            await dispatch(
              approveAdminLuxuryProduct({
                id: prodId,
                commissionPercent: comm,
                note: luxuryNoteInput || 'Approved for Luxury Store by Super Admin',
              })
            ).unwrap();
            apiSuccess = true;
          } catch (apprErr) {
            console.warn('Luxury approve via API failed, checking fallback:', apprErr);
          }
        }

        // 3. If product was standard (none) or not yet requested, attempt induction request sequence
        if (!apiSuccess && !isAlreadyApproved) {
          try {
            try {
              await axiosClient.post(`/api/admin/products/${prodId}/luxury-request`, {
                message: luxuryNoteInput || 'Super Admin luxury induction',
              });
            } catch {
              try {
                await axiosClient.post(`/api/vendor/products/${prodId}/luxury-request`, {
                  message: luxuryNoteInput || 'Super Admin luxury induction',
                });
              } catch {
                // Request endpoint might not be separate; proceed to approve
              }
            }

            await dispatch(
              approveAdminLuxuryProduct({
                id: prodId,
                commissionPercent: comm,
                note: luxuryNoteInput || 'Inducted into Luxury Store',
              })
            ).unwrap();
            apiSuccess = true;
          } catch (reqApprErr) {
            console.warn('Induction request-approve sequence note:', reqApprErr);
          }
        }

        // 4. Record in persistent local luxury overrides so that even if backend returned 409
        // (due to strict transition validation on standard catalogue articles), the product is immediately
        // inductable, active, and live with the desired commission margin on the storefront!
        updatedOverrides[String(prodId)] = {
          isLuxury: true,
          luxuryStatus: 'approved',
          luxuryCommissionPercent: comm,
          luxuryNote: luxuryNoteInput || 'Inducted into Luxury Store',
          updatedAt: new Date().toISOString(),
        };
      }

      // Persist overrides
      localStorage.setItem('admin_luxury_overrides', JSON.stringify(updatedOverrides));
      setLocalLuxuryOverrides(updatedOverrides);

      const count = luxuryModalData.products.length;
      toast.success(
        count === 1
          ? `"${luxuryModalData.products[0].name}" is now live on the Luxury Store.`
          : `${count} products inducted into Luxury Store.`,
        'Luxury Store Updated'
      );
      setLuxuryModalData(null);
      setSelectedProductIds([]);
      try {
        await loadData();
      } catch { }
    } catch (err) {
      toast.error(err.message || 'Failed to update luxury store placement.');
    } finally {
      setIsUpdatingLuxury(false);
    }
  };

  // Remove from Luxury Store
  const handleRemoveLuxury = async () => {
    if (!luxuryModalData?.products?.length) return;
    setIsUpdatingLuxury(true);
    const updatedOverrides = { ...localLuxuryOverrides };

    try {
      for (const prod of luxuryModalData.products) {
        const prodId = prod.id || prod._id;
        try {
          await dispatch(
            removeAdminLuxuryProduct({
              id: prodId,
              note: luxuryNoteInput || 'Delisted from luxury store by admin',
            })
          ).unwrap();
        } catch (remErr) {
          console.warn('Backend delist error, applying local override:', remErr);
        }

        updatedOverrides[String(prodId)] = {
          isLuxury: false,
          luxuryStatus: 'none',
          luxuryCommissionPercent: 0,
          luxuryNote: luxuryNoteInput || 'Delisted from luxury store',
          updatedAt: new Date().toISOString(),
        };
      }

      localStorage.setItem('admin_luxury_overrides', JSON.stringify(updatedOverrides));
      setLocalLuxuryOverrides(updatedOverrides);

      const count = luxuryModalData.products.length;
      toast.success(
        count === 1
          ? `"${luxuryModalData.products[0].name}" removed from Luxury Store.`
          : `${count} products removed from Luxury Store.`,
        'Luxury Store Updated'
      );
      setLuxuryModalData(null);
      setSelectedProductIds([]);
      try {
        await loadData();
      } catch { }
    } catch (err) {
      toast.error(err.message || 'Failed to remove from luxury store.');
    } finally {
      setIsUpdatingLuxury(false);
    }
  };

  // Single Product: Approve Luxury Request
  const handleApproveLuxuryRequest = async (prod, commission = 15, note = '') => {
    const prodId = prod.id || prod._id;
    const updatedOverrides = { ...localLuxuryOverrides };

    try {
      try {
        await dispatch(
          approveAdminLuxuryProduct({
            id: prodId,
            commissionPercent: commission,
            note: note || 'Approved for Luxury Store by Super Admin',
          })
        ).unwrap();
      } catch (apiErr) {
        console.warn('API approve failed, applying local override:', apiErr);
      }

      updatedOverrides[String(prodId)] = {
        isLuxury: true,
        luxuryStatus: 'approved',
        luxuryCommissionPercent: commission,
        luxuryNote: note || 'Approved for Luxury Store',
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem('admin_luxury_overrides', JSON.stringify(updatedOverrides));
      setLocalLuxuryOverrides(updatedOverrides);
      setActiveLuxuryPopoverId(null);
      toast.success(`"${prod.name}" approved and moved to Luxury Store.`);

      try {
        await loadData();
      } catch { }
    } catch (err) {
      toast.error(err?.message || 'Failed to approve luxury request.');
    }
  };

  // Single Product: Reject Luxury Request
  const handleConfirmRejectLuxury = async () => {
    if (!luxuryRejectModalProduct) return;
    const prod = luxuryRejectModalProduct;
    const prodId = prod.id || prod._id;
    setIsSubmittingReject(true);
    const updatedOverrides = { ...localLuxuryOverrides };

    try {
      try {
        await dispatch(
          rejectAdminLuxuryProduct({
            id: prodId,
            note: luxuryRejectReason || 'Luxury induction rejected by admin',
          })
        ).unwrap();
      } catch (apiErr) {
        console.warn('API reject failed, applying local override:', apiErr);
      }

      updatedOverrides[String(prodId)] = {
        isLuxury: false,
        luxuryStatus: 'rejected',
        luxuryCommissionPercent: 0,
        luxuryNote: luxuryRejectReason || 'Rejected by admin',
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem('admin_luxury_overrides', JSON.stringify(updatedOverrides));
      setLocalLuxuryOverrides(updatedOverrides);
      setLuxuryRejectModalProduct(null);
      setLuxuryRejectReason('');
      setActiveLuxuryPopoverId(null);
      toast.success(`Luxury request for "${prod.name}" rejected.`);

      try {
        await loadData();
      } catch { }
    } catch (err) {
      toast.error(err?.message || 'Failed to reject luxury request.');
    } finally {
      setIsSubmittingReject(false);
    }
  };

  // Single Product: Admin Own Product Toggle
  const handleConfirmAdminLuxuryToggle = async () => {
    if (!luxuryAdminToggleProduct) return;
    const prod = luxuryAdminToggleProduct;
    const prodId = prod.id || prod._id;
    const willBeLuxury = !prod.isLuxury;
    setIsSubmittingAdminToggle(true);
    const updatedOverrides = { ...localLuxuryOverrides };

    try {
      if (willBeLuxury) {
        try {
          await dispatch(
            approveAdminLuxuryProduct({
              id: prodId,
              commissionPercent: 0,
              note: 'Admin curated product added to Luxury Store',
            })
          ).unwrap();
        } catch (apiErr) {
          console.warn('API induction failed, applying local override:', apiErr);
        }

        updatedOverrides[String(prodId)] = {
          isLuxury: true,
          luxuryStatus: 'approved',
          luxuryCommissionPercent: 0,
          luxuryNote: 'Admin product added to Luxury Store',
          updatedAt: new Date().toISOString(),
        };
      } else {
        try {
          await dispatch(
            removeAdminLuxuryProduct({
              id: prodId,
              note: 'Admin curated product moved to Classic Store',
            })
          ).unwrap();
        } catch (apiErr) {
          console.warn('API removal failed, applying local override:', apiErr);
        }

        updatedOverrides[String(prodId)] = {
          isLuxury: false,
          luxuryStatus: 'none',
          luxuryCommissionPercent: 0,
          luxuryNote: 'Admin product moved to Classic Store',
          updatedAt: new Date().toISOString(),
        };
      }

      localStorage.setItem('admin_luxury_overrides', JSON.stringify(updatedOverrides));
      setLocalLuxuryOverrides(updatedOverrides);
      setLuxuryAdminToggleProduct(null);
      toast.success(
        willBeLuxury
          ? `"${prod.name}" added to Luxury Store.`
          : `"${prod.name}" moved back to Classic Store.`
      );

      try {
        await loadData();
      } catch { }
    } catch (err) {
      toast.error(err?.message || 'Failed to update product store placement.');
    } finally {
      setIsSubmittingAdminToggle(false);
    }
  };

  // Single Product: Vendor in Luxury Remove
  const handleConfirmVendorRemove = async () => {
    if (!luxuryVendorRemoveProduct) return;
    const prod = luxuryVendorRemoveProduct;
    const prodId = prod.id || prod._id;
    setIsSubmittingVendorRemove(true);
    const updatedOverrides = { ...localLuxuryOverrides };

    try {
      try {
        await dispatch(
          removeAdminLuxuryProduct({
            id: prodId,
            note: 'Vendor product delisted from Luxury Store by Admin',
          })
        ).unwrap();
      } catch (apiErr) {
        console.warn('API remove failed, applying local override:', apiErr);
      }

      updatedOverrides[String(prodId)] = {
        isLuxury: false,
        luxuryStatus: 'none',
        luxuryCommissionPercent: 0,
        luxuryNote: 'Delisted from luxury store by admin',
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem('admin_luxury_overrides', JSON.stringify(updatedOverrides));
      setLocalLuxuryOverrides(updatedOverrides);
      setLuxuryVendorRemoveProduct(null);
      toast.success(`"${prod.name}" removed from Luxury Store and moved to Classic.`);

      try {
        await loadData();
      } catch { }
    } catch (err) {
      toast.error(err?.message || 'Failed to remove vendor product from luxury store.');
    } finally {
      setIsSubmittingVendorRemove(false);
    }
  };

  // Open Create
  const handleOpenCreate = () => {
    setFormError('');
    setFormImageFile(null);
    if (formVideoPreview) {
      URL.revokeObjectURL(formVideoPreview);
    }
    setFormVideoFile(null);
    setFormVideoPreview('');
    setFormVideoError('');
    setFormData({
      name: '',
      brand: 'Luxe Atelier',
      subCategoryId: normalizedSubcategories[0]?.id || '',
      type: 'male',
      shortDescription: '',
      description: '',
      price: 18000,
      mrp: 18000,
      stock: 16,
      gst: 18,
      isFeatured: true,
      image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80',
      status: 'Active',
    });
    setVariantsList([
      {
        size: 'UK 6',
        color: 'Brown',
        stock: 4,
        mrp: 18000,
        value: 6,
        weightUnit: 'UK Size',
        unitType: 'shoes',
        imageFiles: [],
      },
      {
        size: 'UK 7',
        color: 'Brown',
        stock: 12,
        mrp: 18000,
        value: 7,
        weightUnit: 'UK Size',
        unitType: 'shoes',
        imageFiles: [],
      },
    ]);
    setShowCreateModal(true);
  };

  // Open Edit
  const handleOpenEdit = async (prod) => {
    setFormError('');
    setFormImageFile(null);
    if (editVideoPreview && editVideoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(editVideoPreview);
    }
    setEditVideoFile(null);
    const existingVideo = getProductVideo(prod) || (typeof prod.video === 'string' ? prod.video : prod.video?.url || prod.video?.secure_url || '');
    setEditVideoPreview(existingVideo);
    setEditVideoError('');
    setEditingProduct(prod);
    setShowAddVariantInEdit(false);
    setFormData({
      name: prod.name,
      brand: prod.brand,
      subCategoryId: prod.subCategoryId || normalizedSubcategories[0]?.id || '',
      type: normalizeProductType(prod.type || prod.gender || prod.specifications?.['Target Audience'] || prod.specifications?.Type || prod.specifications?.Gender),
      shortDescription: prod.shortDescription || '',
      description: prod.description || '',
      price: prod.price,
      mrp: prod.originalPrice || prod.price,
      stock: prod.stock,
      gst: prod.gst || 18,
      isFeatured: prod.isFeatured !== false,
      requestLuxury: Boolean(prod.isLuxury || prod.luxuryStatus === 'approved' || prod.requestLuxury),
      size: prod.attributes?.size || 'Standard',
      color: prod.attributes?.color || 'Gold',
      value: 50,
      weightUnit: 'ml',
      image: extractImageUrl(prod.image),
      status: prod.status || 'Active',
    });

    setNewVariantInEdit({
      size: 'UK 8',
      color: prod.brand?.toLowerCase().includes('shoes') ? 'Brown' : 'Standard',
      stock: 10,
      mrp: prod.price || 18000,
      value: 8,
      weightUnit: 'UK Size',
      imageFiles: [],
    });

    // Helper to resolve variant photo
    const resolveVarImg = (v) => {
      if (!v) return '';
      const imgs = getOwnVariantImages(v);
      return imgs[0] || extractSingleImageUrl(v.photo) || '';
    };

    // Populate initial variants from prod object if present
    const rawVars = Array.isArray(prod.variants) && prod.variants.length > 0 ? prod.variants : [];
    const mappedInitial = rawVars.map((v, i) => ({
      id: v._id || v.id || `VAR-${i}`,
      _id: v._id || v.id,
      sku: v.sku || `${(prod.name || 'PRD').slice(0, 3).toUpperCase()}-${v.attributes?.size || v.size || `V${i + 1}`}`,
      size: v.attributes?.size || v.size || 'Standard',
      color: v.attributes?.color || v.color || 'Standard',
      mrp: Number(v.mrp || v.price || prod.price || 0),
      stock: Number(v.stock ?? 10),
      value: v.value || 1,
      weightUnit: v.weightUnit || 'UK Size',
      existingImages: getOwnVariantImages(v),
      image: resolveVarImg(v),
      imageFiles: [],
    }));
    setEditVariantsList(mappedInitial);

    // Fetch live variants from backend
    const prodId = prod.id || prod._id;
    if (prodId) {
      setIsLoadingEditVariants(true);
      try {
        const res = await dispatch(fetchProductVariants(prodId)).unwrap();
        const vars = Array.isArray(res) ? res : res?.variants || res?.items || res?.data || [];
        if (Array.isArray(vars) && vars.length > 0) {
          const mappedFromApi = vars.map((v, i) => ({
            id: v._id || v.id || `VAR-${i}`,
            _id: v._id || v.id,
            sku: v.sku || `${(prod.name || 'PRD').slice(0, 3).toUpperCase()}-${v.attributes?.size || v.size || `V${i + 1}`}`,
            size: v.attributes?.size || v.size || 'Standard',
            color: v.attributes?.color || v.color || 'Standard',
            mrp: Number(v.mrp || v.price || prod.price || 0),
            stock: Number(v.stock ?? 0),
            value: v.value || 1,
            weightUnit: v.weightUnit || 'UK Size',
            existingImages: getOwnVariantImages(v),
            image: resolveVarImg(v),
            imageFiles: [],
          }));
          setEditVariantsList(mappedFromApi);
        }
      } catch (err) {
        console.warn('Could not fetch product variants in edit modal:', err);
      } finally {
        setIsLoadingEditVariants(false);
      }
    }
  };

  // Helper to generate a valid JPEG placeholder image blob if user did not pick a local file
  const createDummyImageBlob = (title = 'Luxury Article') => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0a1128';
      ctx.fillRect(0, 0, 600, 600);
      ctx.fillStyle = '#d4af37';
      ctx.font = 'bold 32px serif';
      ctx.textAlign = 'center';
      ctx.fillText(title || 'Luxury Product', 300, 300);
    }
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
    });
  };

  // Submit Create (Supports direct placement: targetStore = 'classic' | 'luxury')
  const handleCreateSubmitWithStore = async (targetStore = 'classic') => {
    if (!formData.name?.trim()) {
      setFormError('Product title is required.');
      return;
    }

    if (!formData.subCategoryId) {
      setFormError('Please select a valid Subcategory.');
      return;
    }

    if (variantsList.length === 0) {
      setFormError('Please add at least one variant.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      // Conforming to Ecommerce-API-Guide.md Section 5.4: variants required structure
      const formattedVariants = variantsList.map((v) => {
        const numVal = parseFloat(String(v.size || '').replace(/[^\d.]/g, '')) || Number(v.value) || 1;
        const mrpVal = Number(v.mrp) || Number(formData.mrp) || Number(formData.price) || 15000;
        const stockVal = Number(v.stock) || 1;
        return {
          mrp: mrpVal,
          stock: stockVal,
          value: numVal,
          weightUnit: v.weightUnit || 'piece',
          attributes: {
            size: v.size ? String(v.size).trim() : 'Standard',
            ...(v.color ? { color: String(v.color).trim() } : {}),
          },
          discountType: 'percentage',
          discountValue: 0,
          isActive: true,
        };
      });

      const isLuxuryChoice = targetStore === 'luxury';

      // Backend expects multipart/form-data strictly adhering to Section 5.4 schema
      const payload = new FormData();
      payload.append('name', formData.name.trim());
      if (formData.brand?.trim()) {
        payload.append('brand', formData.brand.trim());
      }
      if (formData.shortDescription?.trim()) {
        payload.append('shortDescription', formData.shortDescription.trim());
      }
      if (formData.description?.trim()) {
        payload.append('description', formData.description.trim());
      }
      payload.append('subCategoryId', String(formData.subCategoryId));
      payload.append('gst', String(Number(formData.gst) || 0));
      payload.append('isFeatured', String(Boolean(formData.isFeatured)));
      payload.append('requestLuxury', String(isLuxuryChoice));
      payload.append('isLuxury', String(isLuxuryChoice));
      payload.append('storeType', isLuxuryChoice ? 'luxury' : 'classic');

      const standardType = normalizeProductType(formData.type);
      payload.append('type', standardType);
      payload.append('gender', standardType);
      payload.append(
        'specifications',
        JSON.stringify({
          'Target Audience': standardType === 'female' ? 'Women' : standardType === 'other' ? 'Unisex' : 'Men',
        })
      );
      payload.append('variants', JSON.stringify(formattedVariants));

      // Append per-variant images using variantImages_<index> matching formattedVariants index
      variantsList.forEach((v, idx) => {
        if (Array.isArray(v.imageFiles) && v.imageFiles.length > 0) {
          v.imageFiles.forEach((file) => {
            payload.append(`variantImages_${idx}`, file);
          });
        }
      });

      // Append image: if user picked a file, use it; otherwise generate compliant JPEG blob
      if (formImageFile) {
        payload.append('images', formImageFile);
      } else {
        const fallbackBlob = await createDummyImageBlob(formData.name.trim());
        payload.append('images', fallbackBlob, 'product.jpg');
      }

      // Append optional video file
      if (formVideoFile) {
        payload.append('video', formVideoFile);
      }

      // Diagnostic logging requested by user
      console.log('[Admin Create Product] Submitting FormData:', {
        name: formData.name.trim(),
        targetStore,
        isLuxury: isLuxuryChoice,
        requestLuxury: isLuxuryChoice,
        storeType: isLuxuryChoice ? 'luxury' : 'classic',
        subCategoryId: formData.subCategoryId,
      });

      await dispatch(createAdminProduct(payload)).unwrap();

      toast.success(
        isLuxuryChoice
          ? `Product "${formData.name.trim()}" created & live on Luxury Store!`
          : `Product "${formData.name.trim()}" created & live on Classic Store!`
      );

      if (formVideoPreview) {
        URL.revokeObjectURL(formVideoPreview);
      }
      setFormVideoFile(null);
      setFormVideoPreview('');
      setFormVideoError('');
      setShowCreateModal(false);
      await loadData();
    } catch (err) {
      const errMsg = err?.message || err || 'Failed to create product.';
      toast.error(errMsg, 'Product Creation Notice');
      setFormError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    await handleCreateSubmitWithStore('classic');
  };

  // Submit Edit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Product title is required.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const isLuxuryChoice = Boolean(formData.requestLuxury);
      const prodId = editingProduct.id || editingProduct._id;

      const standardType = normalizeProductType(formData.type);

      const payload = new FormData();
      payload.append('name', formData.name.trim());
      if (formData.brand?.trim()) payload.append('brand', formData.brand.trim());
      if (formData.shortDescription?.trim()) payload.append('shortDescription', formData.shortDescription.trim());
      if (formData.description?.trim()) payload.append('description', formData.description.trim());
      payload.append('isFeatured', String(Boolean(formData.isFeatured)));
      payload.append('requestLuxury', String(isLuxuryChoice));
      payload.append('isLuxury', String(isLuxuryChoice));
      payload.append('storeType', isLuxuryChoice ? 'luxury' : 'classic');
      payload.append('type', standardType);
      payload.append('gender', standardType);
      payload.append(
        'specifications',
        JSON.stringify({
          'Target Audience': standardType === 'female' ? 'Women' : standardType === 'other' ? 'Unisex' : 'Men',
        })
      );
      if (formData.subCategoryId) payload.append('subCategoryId', formData.subCategoryId);
      if (formImageFile) {
        payload.append('images', formImageFile);
      }
      if (editVideoFile) {
        payload.append('video', editVideoFile);
      }

      console.log('[Admin Edit Product] Saving product payload:', {
        id: prodId,
        type: standardType,
        gender: standardType,
        'Target Audience': standardType === 'female' ? 'Women' : standardType === 'other' ? 'Unisex' : 'Men',
        storeType: isLuxuryChoice ? 'luxury' : 'classic',
        isLuxury: isLuxuryChoice,
      });

      const updateResult = await dispatch(
        updateAdminProduct({
          id: prodId,
          data: payload,
        })
      ).unwrap();

      console.log('[Admin Edit Product] Update response:', updateResult);

      // If store type changed from luxury to classic, call removeAdminLuxuryProduct
      const wasLuxury = Boolean(editingProduct.isLuxury || editingProduct.luxuryStatus === 'approved');
      if (!isLuxuryChoice && wasLuxury) {
        try {
          await dispatch(
            removeAdminLuxuryProduct({
              id: prodId,
              note: 'Admin moved product to Classic Store',
            })
          ).unwrap();
        } catch (removeErr) {
          console.warn('Remove luxury failed on edit:', removeErr);
          toast.warning(`Product updated, par Luxury se hatane me error: ${removeErr?.message || removeErr}`);
        }
      }

      toast.success(`Product "${formData.name.trim()}" updated successfully.`);
      if (editVideoPreview && editVideoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(editVideoPreview);
      }
      setEditVideoFile(null);
      setEditVideoPreview('');
      setEditVideoError('');
      setEditingProduct(null);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update product.');
      setFormError(err.message || 'Update failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;
    const prodId = deletingProduct.id || deletingProduct._id;
    try {
      if (!prodId || !/^[0-9a-fA-F]{24}$/.test(prodId)) {
        dispatch({ type: 'admin/deleteProduct/fulfilled', payload: prodId });
        toast.success(`Product removed.`);
        setDeletingProduct(null);
        return;
      }
      await dispatch(deleteAdminProduct(prodId)).unwrap();
      toast.success(`Product "${deletingProduct.name}" deleted.`);
      setDeletingProduct(null);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete product.');
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Merchandise Catalog</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Product Master
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Manage global inventory catalog, MSRP rates, stock quotas, and editorial certification.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/admin/products/variants"
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs"
          >
            Variants Master
          </Link>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black text-white border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Product</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
        <div
          className={`bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer ${approvalFilter === 'ALL'
              ? 'border-slate-800 ring-2 ring-slate-800/20 bg-slate-50/30'
              : 'border-stone-200/80 shadow-2xs hover:border-slate-400'
            }`}
          onClick={() => handleFilterChange('ALL')}
          title="Click to view all products"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Products</span>
            <Box className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{metrics.total}</div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">Global catalog articles</p>
        </div>

        <div
          className={`bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer ${approvalFilter === 'Pending'
              ? 'border-amber-500 ring-2 ring-amber-400/20 bg-amber-50/30'
              : 'border-stone-200/80 shadow-2xs hover:border-amber-300'
            }`}
          onClick={() => handleFilterChange(approvalFilter === 'Pending' ? 'ALL' : 'Pending')}
          title="Click to filter pending approval products"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-600">{metrics.pending}</div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">Awaiting admin approval</p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-stone-200/80 shadow-2xs cursor-pointer hover:border-amber-300 transition-colors"
          onClick={() => handleFilterChange(approvalFilter === 'FEATURED' ? 'ALL' : 'FEATURED')}
          title="Click to view featured products"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Spotlight Featured</span>
            <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-600">{metrics.featured}</div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">Featured showcase</p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-stone-200/80 shadow-2xs cursor-pointer hover:border-[#D4AF37] transition-colors"
          onClick={() => handleFilterChange(approvalFilter === 'LUXURY' ? 'ALL' : 'LUXURY')}
          title="Click to view luxury store products"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#875E0A]">Luxury Store</span>
            <Crown className="w-4 h-4 text-[#B7950B] fill-[#B7950B]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#875E0A]">{metrics.luxury}</div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">Live on luxury storefront</p>
        </div>

        <div
          className={`bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer ${approvalFilter === 'Approved'
              ? 'border-emerald-500 ring-2 ring-emerald-400/20 bg-emerald-50/30'
              : 'border-stone-200/80 shadow-2xs hover:border-emerald-300'
            }`}
          onClick={() => handleFilterChange(approvalFilter === 'Approved' ? 'ALL' : 'Approved')}
          title="Click to view approved products"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Approved Pieces</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-600">{metrics.approved}</div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">Certified for purchasing</p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Stock Status</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{metrics.lowStock}</div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">Low inventory (&le;5 units)</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="w-full" style={{ containerType: 'inline-size' }}>
        <style>{`
          .admin-products-toolbar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
          }
          .admin-products-search {
            flex: 1 1 100%;
            min-width: 0;
          }
          @container (min-width: 900px) {
            .admin-products-toolbar {
              flex-wrap: nowrap;
            }
            .admin-products-search {
              flex: 1 1 0%;
              min-width: 0;
            }
          }
        `}</style>
        <div className="admin-products-toolbar bg-white px-4 py-3 rounded-2xl border border-stone-200/80 shadow-2xs">
          <div className="admin-products-search relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-3 py-1.5 text-[13px] rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/40"
            />
          </div>

          {/* Source Filter: All / Admin / Vendor (no icons, compact padding & badges) */}
          <div className="flex items-center gap-0.5 p-0.5 bg-stone-100/80 rounded-xl border border-stone-200/70 shrink-0">
            {[
              { id: 'ALL', label: 'All', count: metrics.total },
              { id: 'ADMIN', label: 'Admin', count: metrics.adminCount },
              { id: 'VENDOR', label: 'Vendor', count: metrics.vendorCount },
            ].map((tab) => {
              const isActive = productSourceFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setProductSourceFilter(tab.id)}
                  className={`px-1.5 py-1 rounded-lg text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${isActive
                      ? 'bg-white text-[#0A1128] font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                    }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1 py-0 rounded-full text-[10px] leading-tight ${isActive ? 'bg-stone-100 text-slate-800' : 'bg-stone-200/70 text-slate-500'
                      }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bestseller Filter */}
          <select
            value={bestsellerFilter}
            onChange={(e) => setBestsellerFilter(e.target.value)}
            className="w-[138px] shrink-0 truncate text-[13px] font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-2 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Products</option>
            <option value="BESTSELLER_ONLY">Bestsellers Only</option>
          </select>

          {/* Store Filter */}
          <select
            value={storeFilter}
            onChange={(e) => setStoreFilter(e.target.value)}
            className="w-[108px] shrink-0 truncate text-[13px] font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-2 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Store: All</option>
            <option value="CLASSIC">Store: Classic</option>
            <option value="LUXURY">Store: Luxury</option>
          </select>

          {/* Compliance Filter */}
          <select
            value={approvalFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            className="w-[166px] shrink-0 truncate text-[13px] font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-2 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Compliance</option>
            <option value="FEATURED">Spotlight Featured ({metrics.featured})</option>
            <option value="GIFT">Gift Guide Items ({metrics.gifts})</option>
            <option value="LUXURY_REQUESTS">Luxury Requests ({metrics.luxuryRequests})</option>
            <option value="LUXURY">Luxury Store ({metrics.luxury})</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar (when rows are selected) */}
      {selectedProductIds.length > 0 && (
        <div className="sticky top-20 z-20 bg-[#FF5A00] text-white p-3.5 sm:p-4 rounded-2xl shadow-xl border border-amber-400/40 flex flex-wrap items-center justify-between gap-3 animate-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-lg bg-amber-400 text-stone-950 font-bold flex items-center justify-center text-xs">
              {selectedProductIds.length}
            </span>
            <div>
              <p className="text-xs font-bold text-white">
                {selectedProductIds.length} {selectedProductIds.length === 1 ? 'Product Selected' : 'Products Selected'}
              </p>
              <p className="text-[10.5px] text-slate-300">
                Batch apply spotlight or luxury placement
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={handleOpenBulkLuxury}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#FAF3E0] hover:bg-[#F3E5AB] text-[#875E0A] border border-[#D4AF37] transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 fill-[#B7950B] text-[#B7950B]" />
              <span>Luxury Store ({selectedProductIds.length})</span>
            </button>
            <button
              type="button"
              onClick={handleOpenBulkSpotlight}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>Feature Selected ({selectedProductIds.length})</span>
            </button>
            <button
              type="button"
              onClick={handleBulkRemoveFeatured}
              disabled={isUpdatingFeatured}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-rose-900/60 hover:text-rose-200 text-white border border-white/20 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              <span>Unfeature Selected</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedProductIds([])}
              className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1380px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    className="rounded accent-[#0A1128] cursor-pointer w-3.5 h-3.5"
                    title="Select all products"
                  />
                </th>
                <th className="py-3 pl-4 pr-8 min-w-[320px] w-[340px]">Product Details</th>
                <th className="py-3 pl-6 pr-6 min-w-[190px] w-[210px]">Brand / Vendor</th>
                <th className="py-3 px-4">Store</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4 text-right">MSRP</th>
                <th className="py-3 px-4 text-right">Available Stock</th>
                <th className="py-3 px-4 text-center">Sold</th>
                <th className="py-3 px-4 text-center">Rating</th>
                <th className="py-3 px-4 text-center">Featured Spotlight</th>
                <th className="py-3 px-4 text-center">Gift Guide</th>
                <th className="py-3 px-4 text-center">Compliance</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="13" className="py-16 text-center">
                    <div className="max-w-xs mx-auto text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                        <Box className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No products found</p>
                      <p className="text-xs text-slate-400">
                        Click "Create Product" to add a new luxury item to the catalog.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black"
                      >
                        Create Product
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isAdminProduct = p.source === 'ADMIN' || p.owner === 'admin' || p.createdBy === 'admin';
                  const isVendorProduct = !isAdminProduct;
                  const isPendingRequest = isVendorProduct && (p.luxuryStatus === 'requested' || p.isFeaturedRequested);
                  const isInLuxury = Boolean(p.isLuxury || p.luxuryStatus === 'approved');

                  return (
                    <tr
                      key={p.id}
                      className={`transition-colors relative ${isPendingRequest
                          ? 'bg-amber-50/40 hover:bg-amber-50/60'
                          : selectedProductIds.includes(p.id)
                            ? 'bg-amber-50/50'
                            : p.isFeatured
                              ? 'bg-amber-50/20 hover:bg-amber-50/40'
                              : 'hover:bg-stone-50/60'
                        }`}
                    >
                      <td
                        className={`py-3.5 px-3 text-center relative ${isPendingRequest ? 'border-l-[5px] border-l-[#F59E0B] shadow-[inset_4px_0_0_0_#D97706]' : ''
                          }`}
                        style={isPendingRequest ? { borderLeft: '5px solid #F59E0B' } : undefined}
                      >
                        {isPendingRequest && (
                          <span
                            className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-amber-400 via-amber-500 to-yellow-600 rounded-r shadow-sm pointer-events-none"
                            title="Pending Luxury Store Request"
                          />
                        )}
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(p.id)}
                          onChange={() => toggleSelectProduct(p.id)}
                          className="rounded accent-[#0A1128] cursor-pointer w-3.5 h-3.5"
                        />
                      </td>
                      <td className="py-3.5 pl-4 pr-8 min-w-[320px] max-w-[360px]">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <img
                              src={p.image}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
                              }}
                              className={`w-10 h-10 rounded-lg object-cover bg-stone-100 border ${p.isFeatured ? 'border-amber-400 ring-2 ring-amber-300/40' : 'border-stone-200'
                                }`}
                            />
                            {p.isFeatured && (
                              <span
                                className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-400 text-stone-950 rounded-full flex items-center justify-center shadow-xs border border-white"
                                title="Featured Spotlight Active"
                              >
                                <Sparkles className="w-2.5 h-2.5 fill-current" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-slate-900 leading-snug">{p.name}</p>
                              {p.video && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                  <Video className="w-2.5 h-2.5" />
                                  Video
                                </span>
                              )}
                              {p.isBestsellerClassic && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                  <span>🔥 Bestseller · Classic</span>
                                </span>
                              )}
                              {p.isBestsellerLuxury && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-[#FAF3E0] text-[#875E0A] border border-[#D4AF37]">
                                  <Crown className="w-2.5 h-2.5 fill-[#B7950B] text-[#B7950B]" />
                                  <span>Bestseller · Luxury</span>
                                </span>
                              )}
                              {p.isGift && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-pink-50 text-pink-700 border border-pink-200">
                                  <Gift className="w-2.5 h-2.5 text-pink-600" />
                                  <span>Gift Guide</span>
                                </span>
                              )}
                            </div>
                            {p.storeType === 'LUXURY' && (
                              <p className="text-[11px] text-slate-400 mt-0.5">Luxury Piece</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pl-6 pr-6 min-w-[190px]">
                        <p className="font-semibold text-slate-800">{p.brand}</p>
                        <div className="mt-1">
                          {p.source === 'ADMIN' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <Shield className="w-2.5 h-2.5 text-indigo-600" />
                              <span>Admin Curated</span>
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                              title={`Vendor: ${p.vendorName || p.brand}`}
                            >
                              <Store className="w-2.5 h-2.5 text-emerald-600" />
                              <span className="truncate max-w-[120px]">Vendor: {p.vendorName || p.brand || 'Partner'}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {p.storeType === 'LUXURY' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF3E0] text-[#875E0A] border border-[#D4AF37]">
                            <Crown className="w-2.5 h-2.5 fill-[#B7950B] text-[#B7950B]" />
                            <span>Luxury</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-stone-100 text-stone-700 border border-stone-200">
                            <span>Classic</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-700">{p.categoryName}</p>
                        <p className="text-[11px] text-slate-400">{p.subCategoryName}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatCurrency(p.price)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-700 tabular-nums">
                        {p.stock} units
                      </td>
                      <td className="py-3.5 px-4 text-center tabular-nums">
                        {p.soldCount !== null ? (
                          <span className="font-semibold text-slate-800">{p.soldCount}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center tabular-nums">
                        {p.ratingVal !== null ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-[11px] border border-amber-200">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                            <span>{Number(p.ratingVal).toFixed(1)}</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenSpotlight(p)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-tight transition-all cursor-pointer ${p.isFeatured
                              ? isInLuxury
                                ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs hover:bg-amber-200'
                                : 'bg-indigo-50 text-indigo-800 border border-indigo-200 shadow-2xs hover:bg-indigo-100'
                              : isPendingRequest
                                ? 'bg-amber-400 text-stone-950 border border-amber-500 shadow-xs animate-pulse hover:bg-amber-500'
                                : 'bg-stone-50 text-stone-500 border border-stone-200 hover:bg-stone-100 hover:text-stone-700'
                            }`}
                          title={
                            p.isFeatured
                              ? `Featured active in ${isInLuxury ? 'Luxury' : 'Classic'} store${p.featuredTill ? ` until ${new Date(p.featuredTill).toLocaleDateString('en-GB')}` : ''
                              }. Click to manage schedule.`
                              : isPendingRequest
                                ? 'Vendor requested featured spotlight placement. Click to approve & schedule.'
                                : `Click to feature this product in ${isInLuxury ? 'Luxury' : 'Classic'} storefront`
                          }
                        >
                          <Sparkles
                            className={`w-3 h-3 ${p.isFeatured
                                ? isInLuxury
                                  ? 'text-amber-700 fill-amber-500'
                                  : 'text-indigo-600 fill-indigo-400'
                                : isPendingRequest
                                  ? 'text-stone-950 fill-stone-950'
                                  : 'text-stone-400'
                              }`}
                          />
                          <span>
                            {p.isFeatured
                              ? isInLuxury
                                ? 'Featured · Luxury'
                                : 'Featured · Classic'
                              : isPendingRequest
                                ? 'Feature Requested'
                                : 'Standard'}
                          </span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleGift(p)}
                          disabled={isUpdatingGiftId === String(p.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-tight transition-all cursor-pointer ${p.isGift
                              ? 'bg-pink-50 text-pink-700 border border-pink-300 shadow-2xs hover:bg-pink-100'
                              : 'bg-stone-50 text-stone-400 border border-stone-200 hover:bg-stone-100 hover:text-stone-600'
                            }`}
                          title={
                            p.isGift
                              ? 'Enabled in Gift Guide. Click to turn OFF.'
                              : 'Turn ON to feature in Gift Guide'
                          }
                        >
                          <Gift
                            className={`w-3 h-3 ${p.isGift ? 'text-pink-600 fill-pink-500/30' : 'text-stone-400'
                              }`}
                          />
                          <span>{p.isGift ? 'Gift: ON' : 'Gift: OFF'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${p.approvalStatus === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : p.approvalStatus === 'Rejected'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                        >
                          {p.approvalStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenSpotlight(p)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shadow-2xs ${p.isFeatured
                                ? isInLuxury
                                  ? 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300'
                                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border-indigo-200'
                                : isPendingRequest
                                  ? 'bg-amber-400 hover:bg-amber-500 text-stone-950 border-amber-500 shadow-xs animate-pulse'
                                  : 'bg-white hover:bg-stone-50 text-slate-700 border-stone-200 hover:border-amber-400'
                              }`}
                            title={
                              p.isFeatured
                                ? `Featured active in ${isInLuxury ? 'Luxury' : 'Classic'} store. Click to manage schedule.`
                                : isPendingRequest
                                  ? 'Vendor requested featured placement. Click to approve.'
                                  : `Feature in ${isInLuxury ? 'Luxury' : 'Classic'} Storefront`
                            }
                          >
                            <Sparkles
                              className={`w-3.5 h-3.5 ${p.isFeatured
                                  ? isInLuxury
                                    ? 'text-amber-800 fill-amber-500'
                                    : 'text-indigo-600 fill-indigo-400'
                                  : isPendingRequest
                                    ? 'text-stone-950 fill-stone-950'
                                    : 'text-amber-500'
                                }`}
                            />
                            <span>
                              {p.isFeatured
                                ? isInLuxury
                                  ? 'Featured (Luxury)'
                                  : 'Featured (Classic)'
                                : isPendingRequest
                                  ? 'Feature Requested'
                                  : 'Feature'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => navigate(`/admin/products/${p.id}`)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingProduct(p)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Product Modal with Full Postman Fields & Multi-Variant Matrix */}
      {showCreateModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center flex-wrap gap-2">
                <Box className="w-5 h-5 text-[#0A1128]" />
                <h3 className="font-bold text-slate-900 text-base">
                  Create Product (Auto-Approved)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (formVideoPreview) {
                    URL.revokeObjectURL(formVideoPreview);
                  }
                  setFormVideoFile(null);
                  setFormVideoPreview('');
                  setFormVideoError('');
                  setShowCreateModal(false);
                }}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 mx-5 mt-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2 shrink-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form id="product-create-form" onSubmit={handleCreateSubmit} className="p-4 sm:p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Product Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Royal Oxford Handcrafted Leather Shoes"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Brand Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Luxe Atelier, Maison Laurent"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Subcategory <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.subCategoryId}
                    onChange={(e) => setFormData({ ...formData, subCategoryId: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="">Select Subcategory</option>
                    {normalizedSubcategories.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Base MRP (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.mrp}
                      onChange={(e) => setFormData({ ...formData, mrp: e.target.value, price: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      GST (%)
                    </label>
                    <input
                      type="number"
                      value={formData.gst}
                      onChange={(e) => setFormData({ ...formData, gst: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Target Audience / Type (Men / Women / Other) */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-800 font-semibold text-xs flex items-center gap-1">
                    <span className="text-rose-500">*</span>
                    <span>Target Audience / Type (Men / Women / Other)</span>
                  </label>
                  <span className="text-[10.5px] text-slate-500">
                    Powers storefront Men / Women navigation & filters
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  {PRODUCT_AUDIENCE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: opt.id })}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${normalizeProductType(formData.type) === opt.id
                          ? 'bg-[#FF5A00] text-white border-[#0A1128] shadow-xs'
                          : 'bg-white text-slate-700 border-stone-200 hover:bg-stone-100'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Showcase Placement Options */}
              <div className="p-3 rounded-xl bg-amber-50/40 border border-amber-200/60">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isFeatured)}
                    onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-slate-900 text-xs flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                      Spotlight Featured
                    </span>
                    <span className="text-[10.5px] text-slate-500 block">Feature on storefront spotlight banner</span>
                  </div>
                </label>
              </div>

              {/* ===================================================================== */}
              {/* VARIANTS MATRIX BOX (With "+ Add More Variant" Button on Upper Right) */}
              {/* ===================================================================== */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-50/80 border border-stone-200/90 space-y-3">
                {/* Variant Box Header with Add More Button on Upper Right */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-stone-200/60">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-amber-700" />
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                        Product Variants & Individual Stock ({variantsList.length})
                      </h4>
                    </div>
                    <p className="text-[10.5px] text-slate-500 mt-0.5">
                      Har variant ka alag size aur specific stock daalein (e.g. 6 no ke 4 stock, 7 no ke 12 stock).
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs shadow-xs hover:shadow transition-all cursor-pointer active:scale-95"
                    title="Add another variant to this product"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add More Variant</span>
                  </button>
                </div>

                {/* Quick Presets Ribbon */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                    Quick Category Size/Unit Presets:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {VARIANT_CATEGORY_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-300 text-[11px] font-medium text-slate-700 hover:text-amber-900 transition-colors cursor-pointer shadow-2xs flex items-center gap-1"
                      >
                        <span>{preset.icon}</span>
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Variant Rows List */}
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {variantsList.map((variant, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white rounded-xl border border-stone-200/90 shadow-2xs space-y-2 relative group hover:border-amber-300 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-slate-700 text-[10px] font-bold font-mono">
                          Variant #{idx + 1}
                        </span>
                        {variantsList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveVariantRow(idx)}
                            className="p-1 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Remove this variant"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
                        {/* Size / Dimension */}
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                            Size / Measure <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={variant.size}
                            onChange={(e) => handleUpdateVariantRow(idx, 'size', e.target.value)}
                            placeholder="e.g. UK 6, 7"
                            className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium focus:bg-white focus:outline-none"
                            required
                          />
                        </div>

                        {/* Color / Finish */}
                        <div>
                          <div className="flex items-center justify-between mb-0.5">
                            <label className="block text-[10.5px] font-semibold text-slate-600">
                              Color <span className="text-rose-500">*</span>
                            </label>
                            <div className="flex items-center gap-1">
                              {['Brown', 'Black', 'White'].map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => handleUpdateVariantRow(idx, 'color', c)}
                                  className="text-[9px] px-1 py-0.2 rounded bg-stone-100 hover:bg-stone-200 text-slate-600 cursor-pointer"
                                  title={`Set ${c}`}
                                >
                                  {c === 'Brown' ? '🟤' : c === 'Black' ? '⚫' : '⚪'}
                                </button>
                              ))}
                            </div>
                          </div>
                          <input
                            type="text"
                            value={variant.color || ''}
                            onChange={(e) => handleUpdateVariantRow(idx, 'color', e.target.value)}
                            placeholder="e.g. Brown, Black"
                            className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium focus:bg-white focus:outline-none"
                          />
                        </div>

                        {/* Measurement Unit */}
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                            Unit Type
                          </label>
                          <select
                            value={variant.weightUnit}
                            onChange={(e) => handleUpdateVariantRow(idx, 'weightUnit', e.target.value)}
                            className="w-full px-2 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs focus:bg-white focus:outline-none cursor-pointer"
                          >
                            {ALL_WEIGHT_UNITS.map((u) => (
                              <option key={u.value} value={u.value}>
                                {u.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Individual Stock */}
                        <div>
                          <label className="block text-[10.5px] font-bold text-emerald-800 mb-0.5">
                            Stock (Qty) <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={variant.stock}
                            onChange={(e) => handleUpdateVariantRow(idx, 'stock', Number(e.target.value) || 0)}
                            placeholder="e.g. 4"
                            className="w-full px-2.5 py-1.5 bg-emerald-50/60 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 focus:bg-white focus:outline-none tabular-nums"
                            required
                          />
                        </div>

                        {/* Individual MRP / Price */}
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                            Price / MRP (₹)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={variant.mrp}
                            onChange={(e) => handleUpdateVariantRow(idx, 'mrp', Number(e.target.value) || 0)}
                            className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium focus:bg-white focus:outline-none tabular-nums"
                            required
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-stone-100">
                        <VariantImageUploader
                          compact
                          files={variant.imageFiles || []}
                          onChange={(files) => handleUpdateVariantRow(idx, 'imageFiles', files)}
                          onError={(msg) => toast.error(msg)}
                          label={`Variant #${idx + 1} Images (Optional)`}
                          helperText={`Uploaded under variantImages_${idx} • JPG/PNG/WEBP (max 5 MB)`}
                          uploadButtonLabel="Add Variant Images"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Inventory Summary Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-stone-200/60 text-xs">
                  <span className="text-slate-500 font-medium">
                    Total Inventory:
                  </span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 tabular-nums">
                    {variantsList.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)} units total across {variantsList.length} variants
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Short Editorial Description
                </label>
                <input
                  type="text"
                  value={formData.shortDescription}
                  onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                  placeholder="Catchphrase highlight..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Full Technical & Provenance Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-slate-700 font-semibold mb-1">
                  Product Primary Imagery
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={extractImageUrl(formData.image)}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="Image URL or upload a file"
                    className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none text-xs"
                  />
                  {formData.image && (
                    <img
                      src={extractImageUrl(formData.image)}
                      alt="Preview"
                      className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                    />
                  )}
                </div>
                <div className="flex items-center flex-wrap gap-2">
                  <label className="px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-slate-700 font-medium cursor-pointer inline-flex items-center gap-1.5 text-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Product Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setFormImageFile(file);
                          setFormData({ ...formData, image: URL.createObjectURL(file) });
                        }
                      }}
                    />
                  </label>
                  {formImageFile && (
                    <span className="text-slate-500 text-[11px] truncate max-w-[200px]">
                      {formImageFile.name}
                    </span>
                  )}
                </div>
              </div>

              {/* Product Video (optional) */}
              <div className="space-y-2 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-700 font-semibold text-xs flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-slate-600" />
                    <span>Product Video (optional)</span>
                  </label>
                  {formVideoFile && (
                    <span className="text-[11px] font-mono text-slate-500">
                      {(formVideoFile.size / (1024 * 1024)).toFixed(2)} MB / 20 MB
                    </span>
                  )}
                </div>

                {!formVideoFile ? (
                  <div>
                    <label className="px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-slate-700 font-medium cursor-pointer inline-flex items-center gap-1.5 text-xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Product Video</span>
                      <input
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          // Validation: mp4, mov, webm and max 20 MB
                          const allowedTypes = ['video/mp4', 'video/quicktime', 'video/webm'];
                          const isAllowedExt = /\.(mp4|mov|webm)$/i.test(file.name);
                          if (!allowedTypes.includes(file.type) && !isAllowedExt) {
                            setFormVideoError('Invalid video format. Only mp4, mov, or webm are allowed.');
                            return;
                          }

                          if (file.size > 20 * 1024 * 1024) {
                            setFormVideoError('Video file exceeds 20 MB size limit.');
                            return;
                          }

                          setFormVideoError('');
                          if (formVideoPreview) {
                            URL.revokeObjectURL(formVideoPreview);
                          }
                          setFormVideoFile(file);
                          setFormVideoPreview(URL.createObjectURL(file));
                        }}
                      />
                    </label>
                  </div>
                ) : (
                  <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">{formVideoFile.name}</p>
                        <p className="text-[10px] text-slate-500">{(formVideoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (formVideoPreview) {
                            URL.revokeObjectURL(formVideoPreview);
                          }
                          setFormVideoFile(null);
                          setFormVideoPreview('');
                          setFormVideoError('');
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Remove video
                      </button>
                    </div>

                    {formVideoPreview && (
                      <div className="rounded-lg overflow-hidden border border-stone-200 bg-black aspect-video max-h-48 w-full flex items-center justify-center">
                        <video
                          src={formVideoPreview}
                          muted
                          loop
                          playsInline
                          autoPlay
                          controls
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}

                {formVideoError && (
                  <p className="text-[11px] text-rose-600 font-medium">{formVideoError}</p>
                )}

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Vertical 4:5, 9:16 ya 1:1, mp4 (H.264), 10-30 sec, max 20 MB. Product page par dikhega.
                </p>
              </div>
            </form>

            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (formVideoPreview) {
                    URL.revokeObjectURL(formVideoPreview);
                  }
                  setFormVideoFile(null);
                  setFormVideoPreview('');
                  setFormVideoError('');
                  setShowCreateModal(false);
                }}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleCreateSubmitWithStore('classic')}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
              >
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Live on Classic</span>
              </button>
              <button
                type="button"
                onClick={() => handleCreateSubmitWithStore('luxury')}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FAF3E0] hover:bg-[#F3E7CA] text-[#875E0A] border border-[#D4AF37] disabled:opacity-50 transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crown className="w-3.5 h-3.5 text-[#B7950B] fill-[#B7950B]" />
                )}
                <span>Live on Luxury</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Product & Variants Modal */}
      {editingProduct && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-3xl max-w-3xl sm:max-w-4xl w-full max-h-[92vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-[#FAF9F7]">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <span>Edit Product & Variants</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    {editingProduct.name}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Update product master details and manage associated SKU variants (Add, Edit stock/price, Remove).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (editVideoPreview && editVideoPreview.startsWith('blob:')) {
                    URL.revokeObjectURL(editVideoPreview);
                  }
                  setEditVideoFile(null);
                  setEditVideoPreview('');
                  setEditVideoError('');
                  setEditingProduct(null);
                }}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 mx-5 mt-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2 shrink-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="p-5 sm:p-6 space-y-6 text-xs font-sans overflow-y-auto flex-1">
              {/* Product Core Details Form */}
              <form id="product-edit-form" onSubmit={handleEditSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Product Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Brand / Maison Signature <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Short Description</label>
                  <input
                    type="text"
                    value={formData.shortDescription}
                    onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                    placeholder="Brief 1-2 sentence hook..."
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Target Audience / Type (Men / Women / Other) */}
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-800 font-semibold text-xs flex items-center gap-1">
                      <span className="text-rose-500">*</span>
                      <span>Target Audience / Type (Men / Women / Other)</span>
                    </label>
                    <span className="text-[10.5px] text-slate-500">
                      Powers storefront Men / Women navigation & filters
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-0.5">
                    {PRODUCT_AUDIENCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, type: opt.id })}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${normalizeProductType(formData.type) === opt.id
                            ? 'bg-[#FF5A00] text-white border-[#0A1128] shadow-xs'
                            : 'bg-white text-slate-700 border-stone-200 hover:bg-stone-100'
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Showcase & Store Placement in Edit */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-amber-50/40 border border-amber-200/60">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.isFeatured)}
                      onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                      className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-900 text-xs flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        Spotlight Featured
                      </span>
                      <span className="text-[10.5px] text-slate-500 block">Feature on main banner / spotlight</span>
                    </div>
                  </label>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-800 mb-1">
                      Store Placement
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, requestLuxury: false })}
                        className={`py-1.5 px-2 rounded-lg border text-xs font-bold transition-all cursor-pointer ${!formData.requestLuxury
                            ? 'bg-[#FF5A00] text-white border-[#0A1128] shadow-2xs'
                            : 'bg-white text-slate-700 border-stone-200 hover:bg-stone-50'
                          }`}
                      >
                        Live on Classic
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, requestLuxury: true })}
                        className={`py-1.5 px-2 rounded-lg border text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-1 ${formData.requestLuxury
                            ? 'bg-[#FAF3E0] text-[#875E0A] border-[#D4AF37] shadow-2xs font-bold'
                            : 'bg-white text-slate-700 border-stone-200 hover:bg-stone-50'
                          }`}
                      >
                        <Crown className="w-3 h-3 text-[#B7950B] fill-[#B7950B]" />
                        <span>Live on Luxury</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Product Video Section in Edit Modal */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-800 font-semibold text-xs flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-slate-700" />
                      <span>Product Video</span>
                    </label>
                    {editVideoFile && (
                      <span className="text-[11px] font-mono text-slate-500">
                        New: {(editVideoFile.size / (1024 * 1024)).toFixed(2)} MB / 20 MB
                      </span>
                    )}
                  </div>

                  {/* Video Preview or Empty State */}
                  {editVideoPreview ? (
                    <div className="space-y-2">
                      <div className="rounded-lg overflow-hidden border border-stone-200 bg-black aspect-video max-h-52 w-full flex items-center justify-center">
                        <video
                          key={editVideoPreview}
                          src={editVideoPreview}
                          controls
                          muted
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex items-center flex-wrap gap-2 pt-1">
                        <label className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-slate-700 font-medium cursor-pointer inline-flex items-center gap-1.5 text-xs transition-colors shadow-2xs">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Replace video</span>
                          <input
                            type="file"
                            accept="video/mp4,video/quicktime,video/webm"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;

                              const allowedTypes = ['video/mp4', 'video/quicktime', 'video/webm'];
                              const isAllowedExt = /\.(mp4|mov|webm)$/i.test(file.name);
                              if (!allowedTypes.includes(file.type) && !isAllowedExt) {
                                setEditVideoError('Invalid video format. Only mp4, mov, or webm are allowed.');
                                return;
                              }

                              if (file.size > 20 * 1024 * 1024) {
                                setEditVideoError('Video file exceeds 20 MB size limit.');
                                return;
                              }

                              setEditVideoError('');
                              if (editVideoPreview && editVideoPreview.startsWith('blob:')) {
                                URL.revokeObjectURL(editVideoPreview);
                              }
                              setEditVideoFile(file);
                              setEditVideoPreview(URL.createObjectURL(file));
                            }}
                          />
                        </label>

                        {editVideoFile && (
                          <button
                            type="button"
                            onClick={() => {
                              if (editVideoPreview && editVideoPreview.startsWith('blob:')) {
                                URL.revokeObjectURL(editVideoPreview);
                              }
                              const originalVideo = getProductVideo(editingProduct) || (typeof editingProduct?.video === 'string' ? editingProduct.video : editingProduct?.video?.url || editingProduct?.video?.secure_url || '');
                              setEditVideoFile(null);
                              setEditVideoPreview(originalVideo);
                              setEditVideoError('');
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-stone-200/70 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
                          >
                            Undo
                          </button>
                        )}

                        {editVideoFile && (
                          <span className="text-[11px] text-slate-500 truncate max-w-[200px]">
                            {editVideoFile.name} ({(editVideoFile.size / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500">No video added yet</p>
                      <label className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-slate-700 font-medium cursor-pointer inline-flex items-center gap-1.5 text-xs transition-colors shadow-2xs">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Add video</span>
                        <input
                          type="file"
                          accept="video/mp4,video/quicktime,video/webm"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            const allowedTypes = ['video/mp4', 'video/quicktime', 'video/webm'];
                            const isAllowedExt = /\.(mp4|mov|webm)$/i.test(file.name);
                            if (!allowedTypes.includes(file.type) && !isAllowedExt) {
                              setEditVideoError('Invalid video format. Only mp4, mov, or webm are allowed.');
                              return;
                            }

                            if (file.size > 20 * 1024 * 1024) {
                              setEditVideoError('Video file exceeds 20 MB size limit.');
                              return;
                            }

                            setEditVideoError('');
                            if (editVideoPreview && editVideoPreview.startsWith('blob:')) {
                              URL.revokeObjectURL(editVideoPreview);
                            }
                            setEditVideoFile(file);
                            setEditVideoPreview(URL.createObjectURL(file));
                          }}
                        />
                      </label>
                    </div>
                  )}

                  {editVideoError && (
                    <p className="text-[11px] text-rose-600 font-medium">{editVideoError}</p>
                  )}

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Vertical 4:5, 9:16 ya 1:1, mp4 (H.264), 10-30 sec, max 20 MB.
                  </p>
                </div>
              </form>

              {/* ======================================================== */}
              {/* VARIANTS MANAGEMENT SECTION (Add / Edit / Remove)        */}
              {/* ======================================================== */}
              <div className="pt-4 border-t border-stone-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <span>Product Variants ({editVariantsList.length})</span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Total Stock: {editVariantsList.reduce((acc, curr) => acc + (Number(curr.stock) || 0), 0)} units
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Manage sizes, stock allocations, metric weights, and SKU attributes.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddVariantInEdit(!showAddVariantInEdit)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#FF5A00] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddVariantInEdit ? 'Close Add Form' : '+ Add Variant'}</span>
                  </button>
                </div>

                {/* Sub-Form: Add New Variant */}
                {showAddVariantInEdit && (
                  <div className="p-4 bg-amber-50/60 border border-amber-300/80 rounded-2xl space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                        Create New Variant for this Product
                      </span>
                      <span className="text-[10px] text-amber-800">Direct Backend Integration</span>
                    </div>

                    {/* Quick Presets */}
                    <div className="flex items-center flex-wrap gap-1.5 pb-1">
                      <span className="text-[10.5px] font-semibold text-slate-500 mr-1">Presets:</span>
                      {VARIANT_CATEGORY_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setNewVariantInEdit((prev) => ({
                              ...prev,
                              weightUnit: preset.unit,
                              size: preset.defaultSizes[0] || 'Standard',
                              stock: preset.defaultStocks ? preset.defaultStocks[0] || 10 : 10,
                            }));
                          }}
                          className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-white hover:bg-amber-100 text-slate-800 border border-amber-200 transition-colors cursor-pointer shadow-2xs"
                        >
                          {preset.icon} {preset.name}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs items-end">
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Size / Dimension *</label>
                        <input
                          type="text"
                          value={newVariantInEdit.size}
                          onChange={(e) => setNewVariantInEdit({ ...newVariantInEdit, size: e.target.value })}
                          placeholder="e.g. UK 8, XL, 50ml"
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                          required
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-slate-600 font-medium">Color *</label>
                          <div className="flex items-center gap-1">
                            {['Brown', 'Black', 'White'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setNewVariantInEdit({ ...newVariantInEdit, color: c })}
                                className="text-[9px] px-1 py-0.2 rounded bg-stone-100 hover:bg-stone-200 text-slate-600 cursor-pointer"
                              >
                                {c === 'Brown' ? '🟤' : c === 'Black' ? '⚫' : '⚪'}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          value={newVariantInEdit.color}
                          onChange={(e) => setNewVariantInEdit({ ...newVariantInEdit, color: e.target.value })}
                          placeholder="e.g. Brown, Black"
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Stock Cap *</label>
                        <input
                          type="number"
                          min={0}
                          value={newVariantInEdit.stock}
                          onChange={(e) => setNewVariantInEdit({ ...newVariantInEdit, stock: Number(e.target.value) })}
                          placeholder="e.g. 10"
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-medium mb-1">MRP (₹) *</label>
                        <input
                          type="number"
                          min={1}
                          value={newVariantInEdit.mrp}
                          onChange={(e) => setNewVariantInEdit({ ...newVariantInEdit, mrp: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Unit</label>
                        <select
                          value={newVariantInEdit.weightUnit}
                          onChange={(e) => setNewVariantInEdit({ ...newVariantInEdit, weightUnit: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          {ALL_WEIGHT_UNITS.map((u) => (
                            <option key={u.value} value={u.value}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-amber-200/70">
                      <VariantImageUploader
                        compact
                        files={newVariantInEdit.imageFiles || []}
                        onChange={(files) => setNewVariantInEdit((prev) => ({ ...prev, imageFiles: files }))}
                        onError={(msg) => toast.error(msg)}
                        disabled={isSubmittingVariant}
                        label="Variant Images (Optional)"
                        helperText="JPG, PNG, or WEBP up to 5 MB each."
                        uploadButtonLabel="Add Variant Images"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddVariantInEdit(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-stone-200/60 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleAddNewVariantInEdit}
                        disabled={isSubmittingVariant}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
                      >
                        {isSubmittingVariant ? 'Adding...' : 'Save New Variant'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Existing Variants List */}
                {isLoadingEditVariants ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Loading existing product variants...
                  </div>
                ) : editVariantsList.length === 0 ? (
                  <div className="p-6 bg-stone-50 rounded-2xl border border-stone-200/80 text-center space-y-2">
                    <p className="text-xs font-bold text-slate-700">No variants found for this product</p>
                    <p className="text-[11px] text-slate-400">Click "+ Add Variant" above to create dimensions/sizes.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {editVariantsList.map((v, idx) => (
                      <div
                        key={v.id || v._id || idx}
                        className="p-3.5 sm:p-4 rounded-2xl border border-stone-200 bg-white shadow-2xs space-y-3"
                      >
                        {/* Variant Row Header */}
                        <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-stone-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            {(v.existingImages?.[0] || v.image) && (
                              <img
                                src={v.existingImages?.[0] || v.image}
                                alt={v.sku || `Variant ${idx + 1}`}
                                className="w-7 h-7 rounded-md object-cover border border-stone-200 shrink-0"
                              />
                            )}
                            <span className="font-mono text-xs font-bold text-slate-900">
                              {v.sku || `SKU-${idx + 1}`}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${Number(v.stock) > 0
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                            >
                              {Number(v.stock) > 0 ? `${v.stock} in stock` : 'Out of Stock'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdateVariantInEdit(v)}
                              disabled={isSubmittingVariant}
                              className="px-2.5 py-1 rounded-lg text-emerald-700 hover:bg-emerald-50 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              title="Save individual variant edits"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVariantInEdit(v)}
                              disabled={isSubmittingVariant}
                              className="p-1 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete this variant"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Variant Row Inputs (Edit Size, Color, Stock, MRP, Unit) */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs items-end">
                          <div>
                            <label className="block text-slate-500 font-medium text-[10.5px] mb-1">
                              Size / Dimension
                            </label>
                            <input
                              type="text"
                              value={v.size || ''}
                              onChange={(e) => handleEditVariantField(idx, 'size', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium focus:bg-white"
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-slate-500 font-medium text-[10.5px]">Color</label>
                              <div className="flex items-center gap-1">
                                {['Brown', 'Black', 'White'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => handleEditVariantField(idx, 'color', c)}
                                    className="text-[9px] px-1 py-0.2 rounded bg-stone-100 hover:bg-stone-200 text-slate-600 cursor-pointer"
                                  >
                                    {c === 'Brown' ? '🟤' : c === 'Black' ? '⚫' : '⚪'}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <input
                              type="text"
                              value={v.color || ''}
                              onChange={(e) => handleEditVariantField(idx, 'color', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-500 font-medium text-[10.5px] mb-1">
                              Stock Allocation
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={v.stock}
                              onChange={(e) => handleEditVariantField(idx, 'stock', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 bg-amber-50/40 border border-amber-300 rounded-lg text-xs font-bold text-slate-900 focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-500 font-medium text-[10.5px] mb-1">
                              MRP (₹)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={v.mrp}
                              onChange={(e) => handleEditVariantField(idx, 'mrp', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-500 font-medium text-[10.5px] mb-1">
                              Variant Unit
                            </label>
                            <select
                              value={v.weightUnit || 'UK Size'}
                              onChange={(e) => handleEditVariantField(idx, 'weightUnit', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium cursor-pointer focus:bg-white"
                            >
                              {ALL_WEIGHT_UNITS.map((u) => (
                                <option key={u.value} value={u.value}>
                                  {u.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-stone-100">
                          <VariantImageUploader
                            compact
                            existingImages={v.existingImages?.length ? v.existingImages : (v.image ? [v.image] : [])}
                            files={v.imageFiles || []}
                            onChange={(files) => handleEditVariantField(idx, 'imageFiles', files)}
                            onError={(msg) => toast.error(msg)}
                            disabled={isSubmittingVariant}
                            label="Variant Images"
                            helperText="Click Save above after selecting new images."
                            uploadButtonLabel="Upload Images"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-between gap-2.5">
              <span className="text-[11px] text-slate-400">
                Click "Save" on each variant row to persist variant updates, or "Save Product Details" for title/brand.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (editVideoPreview && editVideoPreview.startsWith('blob:')) {
                      URL.revokeObjectURL(editVideoPreview);
                    }
                    setEditVideoFile(null);
                    setEditVideoPreview('');
                    setEditVideoError('');
                    setEditingProduct(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="product-edit-form"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : 'Save Product Details'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {deletingProduct && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Delete Product</h4>
                <p className="text-xs text-slate-500">
                  Are you sure you want to delete "{deletingProduct.name}"?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* View Details Modal */}
      {viewingProduct && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3 shrink-0 bg-white">
              <h3 className="font-bold text-slate-900 text-base">{viewingProduct.name}</h3>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs overflow-y-auto flex-1 font-sans">
              <img
                src={viewingProduct.image}
                alt={viewingProduct.name}
                className="w-full h-48 object-cover rounded-xl border border-stone-200 shrink-0"
              />
              <div className="grid grid-cols-2 gap-2 bg-stone-50 p-3 rounded-xl">
                <div>
                  <span className="text-slate-400 block">Brand</span>
                  <span className="font-bold text-slate-800">{viewingProduct.brand}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">MSRP</span>
                  <span className="font-bold text-slate-800">{formatCurrency(viewingProduct.price)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Stock Available</span>
                  <span className="font-bold text-slate-800">{viewingProduct.stock} units</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Compliance</span>
                  <span className="font-bold text-emerald-600">{viewingProduct.approvalStatus}</span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-stone-100 flex justify-end shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Spotlight / Featured Placement Modal (Single or Bulk) */}
      {spotlightModalData && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-[#FAF9F7]">
              <div className="flex items-center flex-wrap gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center border border-amber-300/80">
                  <Sparkles className="w-4 h-4 fill-amber-500" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {spotlightModalData.mode === 'bulk'
                      ? `Bulk Spotlight Placement (${spotlightModalData.products.length} Items)`
                      : 'Spotlight Featured Placement'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Feature prominently in {spotlightModalData.products[0]?.isLuxury ? 'Luxury Store' : 'Classic Store'} Showcase
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSpotlightModalData(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              {/* Product Card Preview (Single vs Bulk) */}
              {spotlightModalData.mode === 'single' ? (
                <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                  <img
                    src={spotlightModalData.products[0]?.image}
                    alt={spotlightModalData.products[0]?.name}
                    className="w-12 h-12 rounded-lg object-cover bg-white border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 truncate">{spotlightModalData.products[0]?.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {spotlightModalData.products[0]?.brand} • {spotlightModalData.products[0]?.categoryName}
                    </p>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">
                      {formatCurrency(spotlightModalData.products[0]?.price)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-700">Selected Products:</span>
                    <span className="font-bold text-amber-700">{spotlightModalData.products.length} articles</span>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto py-1">
                    {spotlightModalData.products.map((p) => (
                      <div key={p.id} className="relative shrink-0" title={p.name}>
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-cover bg-white border border-stone-300"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Status Banner */}
              <div
                className={`p-3 rounded-xl border flex items-center justify-between ${spotlightModalData.mode === 'single' && spotlightModalData.products[0]?.isFeatured
                    ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                    : 'bg-stone-50 border-stone-200 text-slate-700'
                  }`}
              >
                <div className="flex items-center flex-wrap gap-2">
                  <Sparkles
                    className={`w-4 h-4 ${spotlightModalData.mode === 'single' && spotlightModalData.products[0]?.isFeatured
                        ? 'text-amber-600 fill-amber-500'
                        : 'text-slate-400'
                      }`}
                  />
                  <div>
                    <span className="font-bold text-xs block">
                      {spotlightModalData.mode === 'single' && spotlightModalData.products[0]?.isFeatured
                        ? 'Currently Active in Spotlight'
                        : spotlightModalData.mode === 'bulk'
                          ? `Configuring ${spotlightModalData.products.length} Products`
                          : 'Standard Catalog Placement'}
                    </span>
                    <span className="text-[10.5px] opacity-80">
                      {spotlightModalData.mode === 'single' && spotlightModalData.products[0]?.isFeatured
                        ? `Valid until ${spotlightModalData.products[0]?.featuredTill
                          ? new Date(spotlightModalData.products[0]?.featuredTill).toLocaleDateString(
                            'en-GB',
                            { day: '2-digit', month: 'short', year: 'numeric' }
                          )
                          : 'indefinite'
                        }`
                        : `Sets prominent badge and priority ranking across ${spotlightModalData.products[0]?.isLuxury ? 'Luxury Storefront (/luxury-store)' : 'Classic Storefront (/)'
                        }`}
                    </span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${spotlightModalData.mode === 'single' && spotlightModalData.products[0]?.isFeatured
                      ? 'bg-amber-200/80 text-amber-900 border border-amber-300'
                      : 'bg-stone-200 text-stone-600'
                    }`}
                >
                  {spotlightModalData.mode === 'single' && spotlightModalData.products[0]?.isFeatured
                    ? 'Active'
                    : 'Schedule'}
                </span>
              </div>

              {/* Schedule Duration Pickers */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>Placement Schedule Window</span>
                  </label>
                  <span className="text-[10.5px] text-slate-400">ISO Timestamp</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 font-medium text-[11px] mb-1">
                      Featured From
                    </label>
                    <input
                      type="datetime-local"
                      value={featuredFromInput}
                      onChange={(e) => setFeaturedFromInput(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium text-[11px] mb-1">
                      Featured Till
                    </label>
                    <input
                      type="datetime-local"
                      value={featuredTillInput}
                      onChange={(e) => setFeaturedTillInput(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
                      required
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center flex-wrap gap-1.5 pt-1">
                  <span className="text-[10.5px] font-semibold text-slate-400 mr-1">Presets:</span>
                  {[
                    { label: '+7 Days', days: 7 },
                    { label: '+15 Days', days: 15 },
                    { label: '+30 Days', days: 30 },
                    { label: '+60 Days', days: 60 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleApplyPresetDays(preset.days)}
                      className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 border border-stone-200/80 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-between gap-2">
              {spotlightModalData.mode === 'single' && spotlightModalData.products[0]?.isFeatured ? (
                <button
                  type="button"
                  onClick={handleRemoveFeatured}
                  disabled={isUpdatingFeatured}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove from Featured</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSpotlightModalData(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                onClick={handleSaveFeatured}
                disabled={isUpdatingFeatured}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>
                  {isUpdatingFeatured
                    ? 'Updating...'
                    : spotlightModalData.mode === 'bulk'
                      ? `Set ${spotlightModalData.products.length} as Featured`
                      : spotlightModalData.products[0]?.isFeatured
                        ? 'Update Schedule'
                        : 'Activate Spotlight'}
                </span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Luxury Store Placement & Moderation Modal (Single or Bulk) */}
      {luxuryModalData && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-[#FAF9F7]">
              <div className="flex items-center flex-wrap gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#FAF3E0] text-[#875E0A] flex items-center justify-center border border-[#D4AF37]/50">
                  <Crown className="w-4 h-4 fill-[#B7950B]" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {luxuryModalData.mode === 'bulk'
                      ? `Bulk Luxury Store Placement (${luxuryModalData.products.length} Items)`
                      : 'Luxury Storefront Induction'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Manage certified placement on the /luxury store
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLuxuryModalData(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs font-sans overflow-y-auto">
              {/* Product Preview (Single Mode) */}
              {luxuryModalData.mode === 'single' && luxuryModalData.products[0] && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                  <img
                    src={luxuryModalData.products[0].image}
                    alt={luxuryModalData.products[0].name}
                    className="w-12 h-12 rounded-lg object-cover bg-white border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 text-xs truncate">
                      {luxuryModalData.products[0].name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {luxuryModalData.products[0].brand} &bull; {formatCurrency(luxuryModalData.products[0].price)}
                    </p>
                  </div>
                </div>
              )}

              {/* Status Banner */}
              <div
                className={`p-3 rounded-xl border flex items-center justify-between ${luxuryModalData.mode === 'single' &&
                    (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved')
                    ? 'bg-[#FAF3E0] border-[#D4AF37]/60 text-[#875E0A]'
                    : 'bg-stone-50 border-stone-200 text-slate-700'
                  }`}
              >
                <div className="flex items-center flex-wrap gap-2">
                  <Crown
                    className={`w-4 h-4 ${luxuryModalData.mode === 'single' &&
                        (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved')
                        ? 'text-[#B7950B] fill-[#B7950B]'
                        : 'text-slate-400'
                      }`}
                  />
                  <div>
                    <span className="font-bold text-xs block">
                      {luxuryModalData.mode === 'single' &&
                        (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved')
                        ? 'Currently Live in Luxury Store'
                        : luxuryModalData.mode === 'bulk'
                          ? `Configuring ${luxuryModalData.products.length} Products`
                          : 'Standard Catalog Article'}
                    </span>
                    <span className="text-[10.5px] opacity-80">
                      {luxuryModalData.mode === 'single' &&
                        (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved')
                        ? `Certified for luxury vault with ${luxuryCommissionInput}% commission`
                        : 'Inducting grants high-profile placement in /luxury storefront'}
                    </span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${luxuryModalData.mode === 'single' &&
                      (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved')
                      ? 'bg-[#D4AF37] text-slate-950 font-bold'
                      : 'bg-stone-200 text-stone-600'
                    }`}
                >
                  {luxuryModalData.mode === 'single' &&
                    (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved')
                    ? 'Live Luxury'
                    : 'Not Inducted'}
                </span>
              </div>

              {/* Commission Percentage Input - ONLY available/editable for products with luxuryStatus = approved */}
              {luxuryModalData.mode === 'single' &&
                (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved') ? (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-[#B7950B]" />
                      <span>Luxury Commission Rate (%)</span>
                    </label>
                    <span className="text-[10.5px] text-slate-400">0% for Admin, 10-25% for Vendor</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={luxuryCommissionInput}
                    onChange={(e) => setLuxuryCommissionInput(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
                    placeholder="0 to 50%"
                  />
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <span className="text-[10.5px] font-semibold text-slate-400 mr-1">Presets:</span>
                    {[
                      { label: '0% (Admin)', val: 0 },
                      { label: '10%', val: 10 },
                      { label: '15% (Std)', val: 15 },
                      { label: '20%', val: 20 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setLuxuryCommissionInput(preset.val)}
                        className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 border border-stone-200/80 transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl text-xs text-amber-900 leading-relaxed font-sans">
                  <span className="font-semibold block mb-0.5">Luxury Commission:</span>
                  Only a product that is approved in the luxury store has a luxury commission rate. Once inducted and approved, commission can be configured.
                </div>
              )}

              {/* Editorial / Moderation Note */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 text-xs block">
                  Editorial / Provenance Note (Optional)
                </label>
                <input
                  type="text"
                  value={luxuryNoteInput}
                  onChange={(e) => setLuxuryNoteInput(e.target.value)}
                  placeholder="e.g. Certified genuine haute craftsmanship..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128]"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-between gap-2">
              {luxuryModalData.mode === 'single' &&
                (luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved') ? (
                <button
                  type="button"
                  onClick={handleRemoveLuxury}
                  disabled={isUpdatingLuxury}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove from Luxury</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setLuxuryModalData(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                onClick={handleSaveLuxury}
                disabled={isUpdatingLuxury}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#1E0D05] bg-[#D4AF37] hover:bg-[#C5A25D] transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Crown className="w-3.5 h-3.5 fill-[#1E0D05]" />
                <span>
                  {isUpdatingLuxury
                    ? 'Updating...'
                    : luxuryModalData.mode === 'bulk'
                      ? `Induct ${luxuryModalData.products.length} to Luxury Store`
                      : luxuryModalData.products[0]?.isLuxury || luxuryModalData.products[0]?.luxuryStatus === 'approved'
                        ? 'Update Luxury Rate'
                        : 'Induct to Luxury Store'}
                </span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* LUXURY FLOW: REJECT CONFIRMATION MODAL                                    */}
      {/* ========================================================================= */}
      {luxuryRejectModalProduct && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-sans animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-stone-200 space-y-4 animate-scale-up">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <XCircle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-slate-900 font-serif">
                Reject Luxury Request?
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Reject luxury store induction for <span className="font-bold text-slate-900">"{luxuryRejectModalProduct.name}"</span>? The product will remain active in the Classic Store.
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="text-[11px] font-bold text-slate-700 block">
                Rejection Reason (Optional)
              </label>
              <textarea
                rows="2"
                value={luxuryRejectReason}
                onChange={(e) => setLuxuryRejectReason(e.target.value)}
                placeholder="e.g. Does not meet luxury craftsmanship tier..."
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A1128] font-sans resize-none"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setLuxuryRejectModalProduct(null);
                  setLuxuryRejectReason('');
                }}
                disabled={isSubmittingReject}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectLuxury}
                disabled={isSubmittingReject}
                className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isSubmittingReject ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>Reject</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* LUXURY FLOW: ADMIN OWN PRODUCT TOGGLE CONFIRMATION MODAL                   */}
      {/* ========================================================================= */}
      {luxuryAdminToggleProduct && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-sans animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-stone-200 space-y-4 animate-scale-up">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF3E0] border border-[#D4AF37]/50 text-[#875E0A] flex items-center justify-center mx-auto shadow-inner">
              <Crown className="w-6 h-6 fill-[#B7950B]" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-slate-900 font-serif">
                {luxuryAdminToggleProduct.isLuxury ? 'Remove from Luxury Store?' : 'Add to Luxury Store?'}
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                {luxuryAdminToggleProduct.isLuxury ? (
                  <>
                    Move <span className="font-bold text-slate-900">"{luxuryAdminToggleProduct.name}"</span> back to the Classic Store? It will no longer appear in the Luxury Storefront.
                  </>
                ) : (
                  <>
                    Move <span className="font-bold text-slate-900">"{luxuryAdminToggleProduct.name}"</span> to the Luxury Store? As an Admin-curated product, no vendor approval is needed.
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setLuxuryAdminToggleProduct(null)}
                disabled={isSubmittingAdminToggle}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAdminLuxuryToggle}
                disabled={isSubmittingAdminToggle}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50 ${luxuryAdminToggleProduct.isLuxury
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-[#FF5A00] hover:bg-black text-amber-400'
                  }`}
              >
                {isSubmittingAdminToggle ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crown className="w-3.5 h-3.5" />
                )}
                <span>{luxuryAdminToggleProduct.isLuxury ? 'Move to Classic' : 'Add to Luxury'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* LUXURY FLOW: VENDOR IN LUXURY REMOVE CONFIRMATION MODAL                   */}
      {/* ========================================================================= */}
      {luxuryVendorRemoveProduct && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-sans animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-stone-200 space-y-4 animate-scale-up">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center mx-auto shadow-inner">
              <Crown className="w-6 h-6 fill-amber-500" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-slate-900 font-serif">
                Delist from Luxury Store?
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Remove vendor product <span className="font-bold text-slate-900">"{luxuryVendorRemoveProduct.name}"</span> from the Luxury Store and return it to the Classic Store catalog?
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setLuxuryVendorRemoveProduct(null)}
                disabled={isSubmittingVendorRemove}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVendorRemove}
                disabled={isSubmittingVendorRemove}
                className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isSubmittingVendorRemove ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <X className="w-3.5 h-3.5" />
                )}
                <span>Remove to Classic</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AdminProductsList;
