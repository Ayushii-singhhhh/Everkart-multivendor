// src/components/vendor/CreateProductModal.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { createVendorProduct, fetchVendorProducts } from '../../redux/vendor/vendorSlice';
import { vendorApi } from '../../redux/vendor/vendorApi';
import axiosClient from '../../redux/api/axiosClient';
import { useToast } from '../../context/ToastContext';
import {
  X,
  Plus,
  Trash2,
  UploadCloud,
  CheckCircle2,
  Loader2,
  Sparkles,
  Info,
  DollarSign,
  Layers,
  FileText,
  Image as ImageIcon,
  ChevronRight,
  ChevronLeft,
  Link2,
} from 'lucide-react';

const PRESET_SAMPLE_IMAGES = [
  { label: '👞 Brown Leather Shoes', url: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=800&auto=format&fit=crop' },
  { label: '👕 Casual T-Shirt', url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=800&auto=format&fit=crop' },
  { label: '👟 White Sneakers', url: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?q=80&w=800&auto=format&fit=crop' },
  { label: '✨ Luxury Perfume', url: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop' },
  { label: '⌚ Horology Watch', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop' },
  { label: '👜 Leather Bag', url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?q=80&w=800&auto=format&fit=crop' },
];

// Presets for common product variant types
const ALL_WEIGHT_UNITS = [
  'UK Size',
  'EU Size',
  'US Size',
  'Size',
  'Waist',
  'ml',
  'liter',
  'carat',
  'karat',
  'g',
  'kg',
  'mg',
  'oz',
  'cm',
  'inch',
  'mm',
  'piece',
  'pair',
  'set',
];

const VARIANT_CATEGORY_PRESETS = [
  { label: '👟 Shoes (UK 6–10)', unit: 'UK Size', sizes: [6, 7, 8, 9, 10], defaultColor: 'Brown' },
  { label: '👕 Clothes (S–XXL)', unit: 'Size', sizes: ['S', 'M', 'L', 'XL', 'XXL'], defaultColor: 'Black' },
  { label: '✨ Perfume (30–100ml)', unit: 'ml', sizes: ['30ml', '50ml', '100ml'], defaultColor: 'Amber' },
  { label: '💎 Jewellery (Carats)', unit: 'carat', sizes: ['18K', '22K', '24K'], defaultColor: 'Gold' },
  { label: '⚖️ Weight (g / kg)', unit: 'g', sizes: ['250g', '500g', '1kg'], defaultColor: 'Natural' },
];

export const CreateProductModal = ({ isOpen, onClose, onCreated }) => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  // Active Wizard Tab: 'BASIC' | 'PRICING_VARIANTS' | 'SPECS' | 'IMAGES'
  const [activeStep, setActiveStep] = useState('BASIC');

  // Available Categories & Subcategories
  const [categoriesList, setCategoriesList] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [subcategoriesList, setSubcategoriesList] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [categoriesError, setCategoriesError] = useState(null);

  // ==========================================================================
  // Form State according to Ecommerce-API-Guide.md Section 5.4
  // ==========================================================================
  // 1. Basic Fields
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [type, setType] = useState('men');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [subCategoryId, setSubCategoryId] = useState('');

  // 2. Tax, Pricing & Flags
  const [gst, setGst] = useState('18');
  const [priceIncludesGst, setPriceIncludesGst] = useState(false);
  const [discountPercentage, setDiscountPercentage] = useState('0');
  const [isDraft, setIsDraft] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // 3. Variants (Array of 1-10 objects)
  const [variants, setVariants] = useState([
    {
      mrp: 2999,
      stock: 20,
      value: 50,
      weightUnit: 'ml',
      attributes: { size: '50ml', edition: 'Standard' },
      discountType: 'percentage',
      discountValue: 0,
      isActive: true,
    },
  ]);

  // 4. Key Features (JSON string array)
  const [keyFeatures, setKeyFeatures] = useState([
    'Handcrafted by certified master artisans',
    'Ethically sourced luxury materials',
    'Includes certificate of authenticity',
  ]);
  const [newFeatureText, setNewFeatureText] = useState('');

  // 5. Specifications (Key-Value JSON object)
  const [specs, setSpecs] = useState([
    { key: 'Material', value: 'Italian Leather & 24K Gold Plated Accents' },
    { key: 'Origin', value: 'Florence, Italy' },
    { key: 'Warranty', value: '2-Year International Maison Guarantee' },
  ]);
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecVal, setNewSpecVal] = useState('');

  // 6. Image Files & Previews
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [fallbackImageUrl, setFallbackImageUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const reduxAdminCategories = useAppSelector((state) => state.admin?.categories || []);
  const reduxAdminSubcategories = useAppSelector((state) => state.admin?.subcategories || []);

  const getSubcategoryParentName = (sub) => {
    if (!sub) return '';
    if (typeof sub.parentCategory === 'string' && sub.parentCategory) return sub.parentCategory;
    if (typeof sub.category === 'string' && sub.category) return sub.category;
    if (sub.category?.name) return sub.category.name;
    if (sub.categoryName) return sub.categoryName;
    return '';
  };

  const getSubcategoryParentId = (sub) => {
    if (!sub) return '';
    if (sub.categoryId) return String(sub.categoryId);
    if (sub.category?._id) return String(sub.category._id);
    if (sub.category?.id) return String(sub.category.id);
    if (typeof sub.category === 'string') return String(sub.category);
    return '';
  };

  // Load public categories & subcategories on open
  const fetchCatsAndSubs = useCallback(async () => {
    setIsLoadingCategories(true);
    setCategoriesError(null);
    try {
      const [catRes, subRes] = await Promise.allSettled([
        vendorApi.getCategories(),
        vendorApi.getSubcategories(),
      ]);

      const rawApiCats =
        catRes.status === 'fulfilled'
          ? catRes.value?.data?.categories ||
            catRes.value?.data?.items ||
            catRes.value?.data?.data ||
            catRes.value?.data ||
            catRes.value?.categories ||
            (Array.isArray(catRes.value) ? catRes.value : [])
          : [];

      const rawApiSubs =
        subRes.status === 'fulfilled'
          ? subRes.value?.data?.subcategories ||
            subRes.value?.data?.items ||
            subRes.value?.data?.data ||
            subRes.value?.data ||
            subRes.value?.subcategories ||
            (Array.isArray(subRes.value) ? subRes.value : [])
          : [];

      const combinedSubs = [
        ...(Array.isArray(rawApiSubs) ? rawApiSubs : []),
        ...(Array.isArray(reduxAdminSubcategories) ? reduxAdminSubcategories : []),
      ];

      const subMap = new Map();
      combinedSubs.forEach((s) => {
        const sid = s?._id || s?.id;
        const sname = s?.name || s?.title;
        if (sid || sname) {
          const key = String(sid || sname).toLowerCase();
          if (!subMap.has(key)) {
            subMap.set(key, {
              ...s,
              _id: sid || `sub-${sname?.toLowerCase().replace(/\s+/g, '-')}`,
              id: sid || `sub-${sname?.toLowerCase().replace(/\s+/g, '-')}`,
              name: sname || 'Unnamed Subcategory',
              parentCategory: getSubcategoryParentName(s),
            });
          }
        }
      });
      const finalSubs = Array.from(subMap.values());

      const combinedCats = [
        ...(Array.isArray(rawApiCats) ? rawApiCats : []),
        ...(Array.isArray(reduxAdminCategories) ? reduxAdminCategories : []),
      ];

      finalSubs.forEach((s) => {
        const pName = getSubcategoryParentName(s);
        const pId = getSubcategoryParentId(s);
        if (pName && pName !== 'General Luxury') {
          combinedCats.push({
            _id: pId || `cat-${pName.toLowerCase().replace(/\s+/g, '-')}`,
            id: pId || `cat-${pName.toLowerCase().replace(/\s+/g, '-')}`,
            name: pName,
          });
        }
      });

      const catMap = new Map();
      combinedCats.forEach((c) => {
        const cid = c?._id || c?.id;
        const cname = c?.name || c?.title;
        if (cid || cname) {
          const key = String(cid || cname).toLowerCase();
          if (!catMap.has(key)) {
            catMap.set(key, {
              ...c,
              _id: cid || `cat-${cname?.toLowerCase().replace(/\s+/g, '-')}`,
              id: cid || `cat-${cname?.toLowerCase().replace(/\s+/g, '-')}`,
              name: cname || 'Unnamed Category',
            });
          }
        }
      });
      const finalCats = Array.from(catMap.values());

      setCategoriesList(finalCats);
      setSubcategoriesList(finalSubs);
      if (finalCats.length === 0) {
        setCategoriesError('No categories loaded from server.');
      }
      if (finalCats.length > 0 && !selectedCategoryId) {
        setSelectedCategoryId(finalCats[0]._id || finalCats[0].id);
      }
      if (finalSubs.length > 0 && !subCategoryId) {
        setSubCategoryId(finalSubs[0]._id || finalSubs[0].id);
      }
    } catch (err) {
      console.warn('Could not load categories:', err);
      setCategoriesError(err?.message || 'Failed to load categories');
    } finally {
      setIsLoadingCategories(false);
    }
  }, [reduxAdminCategories, reduxAdminSubcategories, selectedCategoryId, subCategoryId]);

  useEffect(() => {
    if (!isOpen) return;
    fetchCatsAndSubs();
  }, [isOpen, fetchCatsAndSubs]);

  // When selectedCategoryId changes, filter subcategories
  useEffect(() => {
    if (!selectedCategoryId) return;

    const selectedCat = categoriesList.find((c) => String(c._id || c.id) === String(selectedCategoryId));
    const catName = (selectedCat?.name || '').toLowerCase().trim();
    const catId = String(selectedCategoryId).toLowerCase().trim();

    let matching = subcategoriesList.filter((s) => {
      const pId = getSubcategoryParentId(s).toLowerCase().trim();
      const pName = getSubcategoryParentName(s).toLowerCase().trim();
      return pId === catId || pName === catName || pName.includes(catName);
    });

    if (matching.length === 0) {
      vendorApi
        .getSubcategories(selectedCategoryId)
        .then((res) => {
          const fetched =
            res?.data?.subcategories ||
            res?.data?.items ||
            res?.data?.data ||
            res?.data ||
            (Array.isArray(res) ? res : []);
          if (Array.isArray(fetched) && fetched.length > 0) {
            const formatted = fetched.map((s) => ({
              ...s,
              _id: s._id || s.id,
              id: s._id || s.id,
              name: s.name || s.title,
              categoryId: selectedCategoryId,
              parentCategory: selectedCat?.name || '',
            }));
            setSubcategoriesList((prev) => {
              const existingIds = new Set(prev.map((p) => String(p._id || p.id)));
              const newOnes = formatted.filter((f) => !existingIds.has(String(f._id || f.id)));
              return [...prev, ...newOnes];
            });
            setSubCategoryId(formatted[0]._id || formatted[0].id);
          }
        })
        .catch(() => {});
    } else if (!subCategoryId || !matching.some((m) => String(m._id || m.id) === String(subCategoryId))) {
      setSubCategoryId(matching[0]._id || matching[0].id);
    }
  }, [selectedCategoryId, categoriesList]);

  if (!isOpen) return null;

  // Convert an external URL to a local File object to send multipart
  const convertUrlToFile = async (url, filename = 'product-image.jpg') => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new File([blob], filename, { type: blob.type || 'image/jpeg' });
    } catch {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width || 800;
          canvas.height = img.height || 800;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          canvas.toBlob((blob) => {
            resolve(blob ? new File([blob], filename, { type: 'image/jpeg' }) : null);
          }, 'image/jpeg', 0.92);
        };
        img.onerror = () => resolve(null);
        img.src = url;
      });
    }
  };

  const handleAddFiles = (files) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      toast.warning('Please select image files (JPEG, PNG, WEBP)');
      return;
    }
    const combined = [...imageFiles, ...validFiles].slice(0, 8);
    setImageFiles(combined);
    const newPreviews = combined.map((f) => URL.createObjectURL(f));
    setImagePreviews(newPreviews);
    toast.success(`Added ${validFiles.length} image(s)`);
  };

  // Handle local image file selections
  const handleImageFileChange = (e) => {
    handleAddFiles(e.target.files);
    e.target.value = '';
  };

  const handleAddImageUrl = async (urlToUse) => {
    const targetUrl = (urlToUse || imageUrlInput).trim();
    if (!targetUrl) return;
    setIsLoadingUrl(true);
    try {
      const file = await convertUrlToFile(targetUrl, `product-${Date.now()}.jpg`);
      if (file) {
        handleAddFiles([file]);
        setImageUrlInput('');
      } else {
        toast.error('Could not load image from this URL. Please upload a local file or select a preset.');
      }
    } catch (err) {
      toast.error('Failed to load image from URL');
    } finally {
      setIsLoadingUrl(false);
    }
  };

  const removeImage = (idx) => {
    const nextFiles = imageFiles.filter((_, i) => i !== idx);
    const nextPreviews = imagePreviews.filter((_, i) => i !== idx);
    setImageFiles(nextFiles);
    setImagePreviews(nextPreviews);
  };

  // Variant manipulations
  const addVariantRow = () => {
    if (variants.length >= 10) {
      toast.warning('Maximum 10 variants supported per product');
      return;
    }
    setVariants([
      ...variants,
      {
        mrp: variants[0]?.mrp || 2999,
        stock: 10,
        value: 1,
        weightUnit: variants[0]?.weightUnit || 'UK Size',
        attributes: { size: `Size ${variants.length + 1}`, color: variants[0]?.attributes?.color || 'Black' },
        discountType: 'percentage',
        discountValue: 0,
        isActive: true,
      },
    ]);
  };

  const handleApplyPreset = (preset) => {
    setVariants(
      preset.sizes.map((s, idx) => ({
        mrp: 2999 + idx * 200,
        stock: 5 + idx * 3,
        value: typeof s === 'number' ? s : idx + 1,
        weightUnit: preset.unit,
        attributes: { size: String(s), color: preset.defaultColor || 'Standard' },
        discountType: 'percentage',
        discountValue: 0,
        isActive: true,
      }))
    );
    toast.info(`Loaded preset for ${preset.label}`);
  };

  const updateVariant = (index, field, val) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], [field]: val };
    setVariants(updated);
  };

  const removeVariant = (index) => {
    if (variants.length <= 1) {
      toast.warning('At least one variant is required');
      return;
    }
    setVariants(variants.filter((_, i) => i !== index));
  };

  // Key Features
  const addKeyFeature = () => {
    if (!newFeatureText.trim()) return;
    if (keyFeatures.length >= 15) {
      toast.warning('Maximum 15 key features permitted');
      return;
    }
    setKeyFeatures([...keyFeatures, newFeatureText.trim()]);
    setNewFeatureText('');
  };

  const removeKeyFeature = (idx) => {
    setKeyFeatures(keyFeatures.filter((_, i) => i !== idx));
  };

  // Specifications
  const addSpec = () => {
    if (!newSpecKey.trim() || !newSpecVal.trim()) return;
    setSpecs([...specs, { key: newSpecKey.trim(), value: newSpecVal.trim() }]);
    setNewSpecKey('');
    setNewSpecVal('');
  };

  const removeSpec = (idx) => {
    setSpecs(specs.filter((_, i) => i !== idx));
  };

  // Helper to create a small valid placeholder JPEG blob if user provided image URL instead of file
  const createDummyImageBlob = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 400, 400);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '24px serif';
      ctx.fillText(name || 'Luxury Product', 40, 200);
    }
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
    });
  };

  // Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.warning('Product name is required (2–150 characters)');
      setActiveStep('BASIC');
      return;
    }

    if (!subCategoryId) {
      toast.warning('Please select an active Sub-Category for this creation');
      setActiveStep('BASIC');
      return;
    }

    if (imageFiles.length === 0) {
      toast.warning('Please select or upload at least 1 product image before submitting');
      setActiveStep('IMAGES');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();

      // Required text fields
      formData.append('name', name.trim());
      formData.append('subCategoryId', subCategoryId);
      formData.append('type', type);
      formData.append('gender', type);
      if (brand.trim()) formData.append('brand', brand.trim());
      if (shortDescription.trim()) formData.append('shortDescription', shortDescription.trim());
      if (description.trim()) formData.append('description', description.trim());

      // GST and pricing
      formData.append('gst', String(Number(gst) || 0));
      formData.append('priceIncludesGst', String(Boolean(priceIncludesGst)));
      if (discountPercentage) {
        formData.append('discountPercentage', String(Number(discountPercentage) || 0));
      }
      formData.append('isActive', String(Boolean(isActive)));

      // Status
      if (isDraft) {
        formData.append('status', 'draft');
      }

      // JSON string fields as strictly required by Ecommerce-API-Guide.md Section 5.4
      if (keyFeatures.length > 0) {
        formData.append('keyFeatures', JSON.stringify(keyFeatures));
      }

      if (specs.length > 0) {
        const specObject = {};
        specs.forEach((s) => {
          if (s.key && s.value) specObject[s.key] = s.value;
        });
        formData.append('specifications', JSON.stringify(specObject));
      }

      // Cleaned variants
      const cleanedVariants = variants.map((v) => ({
        mrp: Number(v.mrp) || 2999,
        stock: Number(v.stock) || 10,
        value: Number(v.value) || 0,
        weightUnit: v.weightUnit || 'ml',
        attributes: v.attributes || { size: 'Standard' },
        discountType: v.discountType || 'percentage',
        discountValue: Number(v.discountValue) || 0,
        isActive: Boolean(v.isActive),
      }));
      formData.append('variants', JSON.stringify(cleanedVariants));

      // Append Image Files (1 to 8 files)
      if (imageFiles.length > 0) {
        imageFiles.forEach((file) => {
          formData.append('images', file);
        });
      } else {
        // If vendor used URL or has no local file, generate compliant image blob so API validator accepts it
        const fallbackBlob = await createDummyImageBlob();
        formData.append('images', fallbackBlob, 'masterpiece.jpg');
      }

      await dispatch(createVendorProduct(formData)).unwrap();

      toast.success(
        isDraft
          ? `Product "${name}" saved as draft.`
          : `Masterpiece "${name}" created & submitted for Admin catalog approval!`,
        'Catalog Entry Created'
      );

      if (onCreated) onCreated();
      dispatch(fetchVendorProducts({ page: 1, limit: 50 }));
      onClose();
    } catch (err) {
      const msg = typeof err === 'string' ? err : err?.message || 'Failed to publish product';
      toast.error(msg, 'Creation Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { id: 'BASIC', label: '1. Basic Info', icon: Info },
    { id: 'PRICING_VARIANTS', label: '2. Variants & Tax', icon: Layers },
    { id: 'SPECS', label: '3. Features & Specs', icon: FileText },
    { id: 'IMAGES', label: '4. Imagery', icon: ImageIcon },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm animate-fade-in font-sans">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#121926] via-[#1a2436] to-[#121926] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/30 text-amber-300 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-sans font-bold text-base sm:text-lg text-white">
                Publish Luxury Masterpiece
              </h2>
              <p className="text-[11px] text-slate-300 font-sans">
                Postman & Ecommerce-API-Guide.md Section 5.4 Compliant Multipart Creator
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wizard Step Tabs */}
        <div className="grid grid-cols-4 border-b border-[#EAE5DD] bg-stone-50/80 text-xs font-semibold">
          {steps.map((st) => {
            const Icon = st.icon;
            const isCurrent = activeStep === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStep(st.id)}
                className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
                  isCurrent
                    ? 'border-[#121926] text-[#121926] bg-white font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{st.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body (Scrollable) */}
        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && activeStep !== 'IMAGES') {
              e.preventDefault();
            }
          }}
          className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6"
        >
          {/* ================================================================ */}
          {/* STEP 1: BASIC INFORMATION                                         */}
          {/* ================================================================ */}
          {activeStep === 'BASIC' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Product Name */}
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700 mb-1.5">
                    Product Title / Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Royal Oud Extrait de Parfum 100ml"
                    className="w-full px-4 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:border-amber-500 outline-none"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Must be 2–150 characters.
                  </span>
                </div>

                {/* Brand */}
                <div>
                  <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700 mb-1.5">
                    Brand / Maison Signature
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. Maison Vendora Heritage"
                    className="w-full px-4 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:border-amber-500 outline-none"
                  />
                </div>

                {/* Category Selection */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700">
                      Catalogue Category
                    </label>
                    {categoriesError && (
                      <button
                        type="button"
                        onClick={() => fetchCatsAndSubs()}
                        className="text-[11px] text-amber-700 underline font-normal hover:text-amber-900 cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                  {isLoadingCategories ? (
                    <div className="flex items-center gap-2 text-xs text-stone-500 py-2.5 px-3 border border-stone-200 bg-white rounded-xl">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                      <span>Loading categories...</span>
                    </div>
                  ) : (
                    <select
                      value={selectedCategoryId}
                      onChange={(e) => {
                        setSelectedCategoryId(e.target.value);
                        setSubCategoryId('');
                      }}
                      className="w-full px-4 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:border-amber-500 outline-none bg-white cursor-pointer"
                    >
                      <option value="">Select Category</option>
                      {categoriesList.map((cat) => (
                        <option key={cat._id || cat.id} value={cat._id || cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {categoriesError && (
                    <p className="text-[11px] text-rose-600 mt-1">{categoriesError}</p>
                  )}
                </div>

                {/* Sub-Category Selection (Mandatory) */}
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700 mb-1.5">
                    Sub-Category <span className="text-rose-500">*</span> (Required for Storefront Classification)
                  </label>
                  <select
                    required
                    value={subCategoryId}
                    onChange={(e) => setSubCategoryId(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm border border-amber-300 rounded-xl focus:border-amber-500 outline-none bg-amber-50/20 cursor-pointer"
                  >
                    <option value="">-- Select Active Sub-Category --</option>
                    {subcategoriesList.map((sub) => (
                      <option key={sub._id || sub.id} value={sub._id || sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-amber-700 mt-1 block">
                    Category ID is automatically mapped from this selected Sub-Category.
                  </span>
                </div>

                {/* Target Audience / Type (men / women / other) */}
                <div className="sm:col-span-2 space-y-1.5 p-3.5 bg-stone-50 rounded-xl border border-stone-200">
                  <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700">
                    Target Audience / Type <span className="text-rose-500">*</span> (Men / Women / Other)
                  </label>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {[
                      { id: 'men', label: 'Men' },
                      { id: 'women', label: 'Women' },
                      { id: 'other', label: 'Other / Unisex' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setType(opt.id)}
                        className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          type === opt.id
                            ? 'bg-[#121926] text-white border-[#121926]'
                            : 'bg-white text-slate-700 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Short Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700 mb-1.5">
                    Short Summary (Hero Teaser)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Brief 1-2 sentence hook displayed in grid cards and search previews..."
                    className="w-full px-4 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:border-amber-500 outline-none"
                  />
                </div>

                {/* Full Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700 mb-1.5">
                    Detailed Maison Heritage & Craftsmanship Description
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Comprehensive description of craftsmanship, olfactory pyramid notes, materials, provenance..."
                    className="w-full px-4 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:border-amber-500 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 2: VARIANTS, TAX & PRICING                                   */}
          {/* ================================================================ */}
          {activeStep === 'PRICING_VARIANTS' && (
            <div className="space-y-6 animate-fade-in">
              {/* GST & Discount Settings */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    GST Rate (%) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gst}
                    onChange={(e) => setGst(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-xl bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Store Discount (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={discountPercentage}
                    onChange={(e) => setDiscountPercentage(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-xl bg-white outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="gstIncluded"
                    checked={priceIncludesGst}
                    onChange={(e) => setPriceIncludesGst(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600 cursor-pointer"
                  />
                  <label htmlFor="gstIncluded" className="text-xs text-slate-700 font-medium cursor-pointer">
                    Price Includes GST
                  </label>
                </div>
              </div>

              {/* Variants Section */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-sans font-bold text-sm text-gray-950 flex items-center gap-2">
                      <span>Product Variants ({variants.length}/10)</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Total Stock: {variants.reduce((acc, curr) => acc + (Number(curr.stock) || 0), 0)} units
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Configure individual size, unit, and stock per variant (e.g., Size 6 = 4 stock, Size 7 = 12 stock).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="px-3.5 py-1.5 rounded-xl bg-[#121926] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add More Variant</span>
                  </button>
                </div>

                {/* Quick Presets Bar */}
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-700">Quick Category Presets (1-Click Fill)</span>
                    <span className="text-slate-400">Loads size distribution automatically</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {VARIANT_CATEGORY_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className="px-2.5 py-1 bg-white hover:bg-amber-50 border border-stone-300 hover:border-amber-400 rounded-lg text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl border border-stone-200 bg-white shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {v.attributes?.size || `Variant #${idx + 1}`} ({v.stock || 0} in stock)
                          </span>
                        </div>
                        {variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeVariant(idx)}
                            className="text-rose-500 hover:text-rose-700 text-xs flex items-center gap-1 cursor-pointer font-medium"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs items-end">
                        <div>
                          <label className="block text-slate-500 mb-1 font-medium">
                            Size / Dimension *
                          </label>
                          <input
                            type="text"
                            value={v.attributes?.size || ''}
                            onChange={(e) =>
                              updateVariant(idx, 'attributes', { ...v.attributes, size: e.target.value })
                            }
                            placeholder="e.g. UK 6, 7"
                            className="w-full px-2.5 py-1.5 border rounded-lg font-medium"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-slate-500 font-medium">Color *</label>
                            <div className="flex items-center gap-1">
                              {['Brown', 'Black', 'White'].map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() =>
                                    updateVariant(idx, 'attributes', { ...v.attributes, color: c })
                                  }
                                  className="text-[9px] px-1 py-0.2 rounded bg-stone-100 hover:bg-stone-200 text-slate-600 cursor-pointer"
                                >
                                  {c === 'Brown' ? '🟤' : c === 'Black' ? '⚫' : '⚪'}
                                </button>
                              ))}
                            </div>
                          </div>
                          <input
                            type="text"
                            value={v.attributes?.color || ''}
                            onChange={(e) =>
                              updateVariant(idx, 'attributes', { ...v.attributes, color: e.target.value })
                            }
                            placeholder="e.g. Brown, Black"
                            className="w-full px-2.5 py-1.5 border rounded-lg"
                          />
                        </div>

                        {/* Variant Photo in same row */}
                        <div>
                          <label className="block text-slate-500 mb-1 font-medium">Variant Photo</label>
                          <div className="flex items-center gap-1.5">
                            <label className="px-2 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-slate-700 font-medium cursor-pointer flex items-center justify-center gap-1 text-[11px] flex-1 truncate">
                              <UploadCloud className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span className="truncate">{v.imageFile ? 'Selected' : '+ Photo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    updateVariant(idx, 'imageFile', file);
                                    updateVariant(idx, 'image', URL.createObjectURL(file));
                                  }
                                }}
                              />
                            </label>
                            {v.image && (
                              <div className="relative w-7 h-7 rounded-md border border-stone-200 overflow-hidden shrink-0 group">
                                <img src={v.image} alt="preview" className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateVariant(idx, 'imageFile', null);
                                    updateVariant(idx, 'image', '');
                                  }}
                                  className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-slate-500 mb-1 font-medium">Variant Unit</label>
                          <select
                            value={v.weightUnit}
                            onChange={(e) => updateVariant(idx, 'weightUnit', e.target.value)}
                            className="w-full px-2.5 py-1.5 border rounded-lg bg-white font-medium cursor-pointer"
                          >
                            {ALL_WEIGHT_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-500 mb-1 font-medium">
                            Stock *
                          </label>
                          <input
                            type="number"
                            required
                            min={0}
                            value={v.stock}
                            onChange={(e) => updateVariant(idx, 'stock', Number(e.target.value))}
                            placeholder="e.g. 4"
                            className="w-full px-2.5 py-1.5 border rounded-lg font-medium bg-amber-50/20 border-amber-200"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-500 mb-1 font-medium">MRP (₹) *</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={v.mrp}
                            onChange={(e) => updateVariant(idx, 'mrp', Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 border rounded-lg font-medium"
                          />
                        </div>
                      </div>

                      {/* Variant Discount */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-stone-100">
                        <div>
                          <label className="block text-slate-500 mb-1 font-medium">Discount Type</label>
                          <select
                            value={v.discountType || 'percentage'}
                            onChange={(e) => updateVariant(idx, 'discountType', e.target.value)}
                            className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                          >
                            <option value="percentage">Percentage (%)</option>
                            <option value="fixed">Fixed (₹)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1 font-medium">Discount Value</label>
                          <input
                            type="number"
                            min={0}
                            value={v.discountValue || 0}
                            onChange={(e) => updateVariant(idx, 'discountValue', Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 border rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status and Draft controls */}
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">Submission Workflow</p>
                  <p className="text-slate-500 text-[11px]">
                    Uncheck to submit immediately for Admin catalogue approval.
                  </p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isDraft}
                    onChange={(e) => setIsDraft(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600"
                  />
                  <span>Save as Private Draft</span>
                </label>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 3: KEY FEATURES & SPECIFICATIONS                             */}
          {/* ================================================================ */}
          {activeStep === 'SPECS' && (
            <div className="space-y-6 animate-fade-in">
              {/* Key Features List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-sans font-bold text-sm text-gray-950">
                    Key Highlights & Features (Max 15)
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    Displayed as bullet points on luxury product detail page
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFeatureText}
                    onChange={(e) => setNewFeatureText(e.target.value)}
                    placeholder="e.g. Rare 25-Year Aged Cambodian Agarwood Oil..."
                    className="flex-1 px-3.5 py-2 text-xs border border-stone-200 rounded-xl outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addKeyFeature();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={addKeyFeature}
                    className="px-4 py-2 rounded-xl bg-[#121926] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                <div className="space-y-2">
                  {keyFeatures.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-2 bg-stone-50 rounded-xl text-xs border border-stone-200/80"
                    >
                      <span className="text-slate-800">• {feat}</span>
                      <button
                        type="button"
                        onClick={() => removeKeyFeature(idx)}
                        className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Specifications Object */}
              <div className="space-y-3 pt-4 border-t border-stone-200">
                <div className="flex items-center justify-between">
                  <h3 className="font-sans font-bold text-sm text-gray-950">
                    Technical Specifications
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    Structured attribute table (Material, Dimensions, etc.)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={newSpecKey}
                    onChange={(e) => setNewSpecKey(e.target.value)}
                    placeholder="Attribute (e.g. Olfactory Family)"
                    className="sm:col-span-2 px-3.5 py-2 text-xs border border-stone-200 rounded-xl outline-none"
                  />
                  <input
                    type="text"
                    value={newSpecVal}
                    onChange={(e) => setNewSpecVal(e.target.value)}
                    placeholder="Value (e.g. Woody Oriental)"
                    className="sm:col-span-2 px-3.5 py-2 text-xs border border-stone-200 rounded-xl outline-none"
                  />
                  <button
                    type="button"
                    onClick={addSpec}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer flex items-center justify-center"
                  >
                    Add Spec
                  </button>
                </div>

                <div className="space-y-2">
                  {specs.map((sp, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3.5 py-2 bg-stone-50 rounded-xl text-xs border border-stone-200/80"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">{sp.key}: </span>
                        <span className="text-slate-600">{sp.value}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSpec(idx)}
                        className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 4: IMAGERY UPLOAD (Multipart Files)                          */}
          {/* ================================================================ */}
          {activeStep === 'IMAGES' && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <label className="block text-xs uppercase tracking-wider font-semibold text-slate-700 mb-1">
                  Product Image Uploads (1 to 8 files) <span className="text-rose-500">*</span>
                </label>
                <p className="text-[11px] text-slate-500 mb-3">
                  Upload local files from your computer, drag & drop, paste an image link, or pick a sample below.
                </p>

                {/* Upload Box with Drag & Drop */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleAddFiles(e.dataTransfer.files);
                  }}
                  onClick={() => document.getElementById('vendor-product-image-upload')?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                    isDragging
                      ? 'border-[#0F766E] bg-[#E6F7F6]/50 scale-[1.01]'
                      : 'border-stone-300 hover:border-amber-400 bg-stone-50/50 hover:bg-amber-50/20'
                  }`}
                >
                  <UploadCloud className="w-8 h-8 text-amber-600 mb-2" />
                  <p className="text-xs font-bold text-slate-800">
                    Click to browse files or drag & drop here
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    JPEG, PNG, or WEBP up to 5 MB each (up to 8 images)
                  </p>

                  <input
                    id="vendor-product-image-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    multiple
                    onChange={handleImageFileChange}
                    className="sr-only"
                  />

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      document.getElementById('vendor-product-image-upload')?.click();
                    }}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:border-stone-400 text-slate-700 text-xs font-semibold shadow-2xs cursor-pointer"
                  >
                    Select From Computer
                  </button>
                </div>

                {/* Or Paste Image URL */}
                <div className="pt-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Link2 className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-xs font-bold text-slate-700">Or Add from Web Image URL</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="https://images.unsplash.com/... or direct image URL"
                      className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0F766E]"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleAddImageUrl()}
                      disabled={isLoadingUrl || !imageUrlInput.trim()}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors flex items-center gap-1.5 shrink-0"
                    >
                      {isLoadingUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>Add Image</span>
                    </button>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="pt-2">
                  <span className="text-[10.5px] font-semibold text-slate-400 block mb-1">
                    Quick Sample Presets (1-Click Test Images):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PRESET_SAMPLE_IMAGES.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleAddImageUrl(preset.url)}
                        disabled={isLoadingUrl}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 hover:bg-amber-100/60 hover:text-amber-900 border border-stone-200 transition-colors cursor-pointer text-slate-700 active:scale-95 disabled:opacity-50"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Previews Grid */}
              {imagePreviews.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-800 mb-2 flex items-center justify-between">
                    <span>Selected Product Images ({imagePreviews.length}/8)</span>
                    <span className="text-[11px] font-normal text-emerald-600">✓ Ready for upload</span>
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {imagePreviews.map((prev, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square rounded-xl overflow-hidden border border-stone-200 group bg-stone-100 shadow-2xs"
                      >
                        <img src={prev} alt="" className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/70 text-white">
                          #{idx + 1} {idx === 0 ? 'Primary' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                          title="Remove this image"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2">
              {activeStep !== 'BASIC' && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeStep === 'IMAGES') setActiveStep('SPECS');
                    else if (activeStep === 'SPECS') setActiveStep('PRICING_VARIANTS');
                    else if (activeStep === 'PRICING_VARIANTS') setActiveStep('BASIC');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-slate-700 hover:bg-stone-50 transition-colors flex items-center gap-1.5"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              )}

              {activeStep !== 'IMAGES' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (activeStep === 'BASIC') setActiveStep('PRICING_VARIANTS');
                    else if (activeStep === 'PRICING_VARIANTS') setActiveStep('SPECS');
                    else if (activeStep === 'SPECS') setActiveStep('IMAGES');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <span>Continue</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white font-semibold text-xs transition-all flex items-center gap-2 disabled:opacity-60 cursor-pointer active:scale-95 shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Submitting Product...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#5EEAD4]" />
                      <span>{isDraft ? 'Save Draft' : 'Submit for Catalog Approval'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProductModal;
