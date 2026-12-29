// src/components/vendor/VendorProductListingModal.jsx
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  createVendorProduct,
  updateVendorProduct,
  fetchVendorProducts,
} from '../../redux/vendor/vendorSlice';
import { vendorApi } from '../../redux/vendor/vendorApi';
import { useToast } from '../../context/ToastContext';
import { getProductRejectionReason } from '../../utils/productActions';
import { getOwnVariantImages } from '../../utils/productImage';
import VariantImageUploader from '../common/VariantImageUploader';
import {
  X,
  UploadCloud,
  CheckCircle2,
  Loader2,
  Info,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  HelpCircle,
  AlertCircle,
  FileText,
  DollarSign,
  Package,
  Layers,
  ShieldCheck,
  Tag,
  Check,
  AlertTriangle,
  Video,
  Upload,
  Crown,
} from 'lucide-react';

// Strict Guide Rules: JPEG, PNG, WEBP only; Max 5 MB per file
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const VendorProductListingModal = ({
  isOpen,
  onClose,
  initialProduct = null,
  onCreated,
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const rightContentRef = useRef(null);

  const reduxAdminCategories = useAppSelector((state) => state.admin?.categories || []);
  const reduxAdminSubcategories = useAppSelector((state) => state.admin?.subcategories || []);
  const vendorKyc = useAppSelector((state) => state.vendor?.kyc);
  const vendorProfile = useAppSelector((state) => state.vendor?.profile);
  const vendorProducts = useAppSelector((state) => state.vendor?.products || []);

  const rawKycStatus = String(
    vendorKyc?.status ||
    vendorProfile?.kyc?.status ||
    vendorProfile?.kycStatus ||
    vendorProfile?.status ||
    ''
  ).toLowerCase();

  // Check individual KYC document statuses from backend (data.aadhar.status, data.bank.status, data.pan.status, data.qr.status)
  const hasApprovedKycDoc = Boolean(
    vendorKyc?.aadhar?.status === 'approved' ||
    vendorKyc?.pan?.status === 'approved' ||
    vendorKyc?.bank?.status === 'approved' ||
    vendorKyc?.qr?.status === 'approved' ||
    vendorKyc?.aadharStatus === 'approved' ||
    vendorKyc?.panStatus === 'approved' ||
    vendorKyc?.bankStatus === 'approved' ||
    vendorKyc?.qrStatus === 'approved' ||
    vendorKyc?.status === 'approved' ||
    vendorKyc?.isVerified === true ||
    vendorProfile?.kyc?.aadhar?.status === 'approved' ||
    vendorProfile?.kyc?.pan?.status === 'approved' ||
    vendorProfile?.kyc?.bank?.status === 'approved' ||
    vendorProfile?.kyc?.qr?.status === 'approved' ||
    vendorProfile?.kyc?.status === 'approved' ||
    vendorProfile?.kycStatus === 'approved' ||
    vendorProfile?.isKycVerified === true ||
    vendorProfile?.isKycCertified === true ||
    vendorProfile?.isVerified === true
  );

  const isApprovedInLocalStorage = (() => {
    try {
      const approvedList = JSON.parse(localStorage.getItem('approved_kyc_vendors') || '[]');
      const vId = String(vendorProfile?._id || vendorProfile?.id || '');
      const vEmail = String(vendorProfile?.email || '').toLowerCase();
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

  const isKycVerified =
    isApprovedInLocalStorage ||
    rawKycStatus === 'approved' ||
    rawKycStatus === 'verified' ||
    rawKycStatus === 'certified' ||
    vendorKyc?.isVerified === true ||
    vendorProfile?.isKycCertified === true ||
    vendorProfile?.isVerified === true ||
    vendorProfile?.isKycVerified === true ||
    (
      (vendorKyc?.pan?.status === 'approved' || vendorKyc?.panStatus === 'approved') &&
      (vendorKyc?.aadhar?.status === 'approved' || vendorKyc?.aadharStatus === 'approved') &&
      (vendorKyc?.bank?.status === 'approved' || vendorKyc?.bankStatus === 'approved')
    );

  const isEditing = Boolean(initialProduct?._id);

  // Security gate: non-verified vendors cannot create products
  useEffect(() => {
    if (!isOpen || isEditing || isKycVerified) return;

    // Check if explicitly rejected
    const isExplicitlyRejected =
      vendorKyc?.aadhar?.status === 'rejected' ||
      vendorKyc?.pan?.status === 'rejected' ||
      vendorKyc?.bank?.status === 'rejected' ||
      vendorKyc?.qr?.status === 'rejected' ||
      rawKycStatus.includes('reject');

    if (isExplicitlyRejected) {
      toast.error('Your KYC verification was rejected. Please re-submit your KYC documents.', 'KYC Action Required');
      onClose();
      navigate('/vendor/kyc?action=resubmit');
      return;
    }

    // Only redirect if KYC data is loaded and vendor has no approved documents
    if (vendorKyc && typeof vendorKyc === 'object' && Object.keys(vendorKyc).length > 0) {
      toast.warning('KYC verification is required before listing products. Redirecting to KYC page...', 'KYC Required');
      onClose();
      navigate('/vendor/kyc');
    }
  }, [isOpen, isEditing, isKycVerified, rawKycStatus, vendorKyc, navigate, onClose, toast]);
  const isApprovedOrRejected =
    isEditing &&
    (initialProduct?.status === 'approved' || initialProduct?.status === 'rejected');

  // Luxury Request Modal State inside Listing Modal
  const [showLuxuryModal, setShowLuxuryModal] = useState(false);
  const [luxuryMessageInput, setLuxuryMessageInput] = useState('');
  const [isSubmittingLuxury, setIsSubmittingLuxury] = useState(false);

  const handleRequestLuxuryFromModal = async () => {
    if (!initialProduct?._id) return;
    setIsSubmittingLuxury(true);
    try {
      await vendorApi.requestLuxury(initialProduct._id, { message: luxuryMessageInput });
      toast.success('Luxury induction request submitted for Admin review');
      setShowLuxuryModal(false);
      setLuxuryMessageInput('');
      if (onCreated) onCreated();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit luxury request');
    } finally {
      setIsSubmittingLuxury(false);
    }
  };

  // Active rail tab
  // 'IDENTITY' | 'DESCRIPTION' | 'DETAILS' | 'VARIATIONS' | 'OFFER'
  const [activeTab, setActiveTab] = useState('IDENTITY');

  // Unsaved changes confirm dialog
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  // Filter attributes toggle (Recommended vs All)
  const [filterAttributesMode, setFilterAttributesMode] = useState('Recommended'); // 'Recommended' | 'All'

  // Categories & Subcategories synchronized across platform and admin taxonomy
  const [categoriesList, setCategoriesList] = useState([]);
  const [allSubcategoriesList, setAllSubcategoriesList] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState(
    initialProduct?.subCategory?._id ||
      initialProduct?.subCategory ||
      initialProduct?.subCategoryId ||
      ''
  );
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [categoriesError, setCategoriesError] = useState(null);
  const [isLoadingSubcategories, setIsLoadingSubcategories] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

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

  const displayedSubcategories = useMemo(() => {
    if (!selectedCategoryId) return allSubcategoriesList;
    const selectedCat = categoriesList.find(
      (c) => String(c._id || c.id) === String(selectedCategoryId)
    );
    const catName = (selectedCat?.name || '').toLowerCase().trim();
    const catId = String(selectedCategoryId).toLowerCase().trim();

    const filtered = allSubcategoriesList.filter((s) => {
      const pId = getSubcategoryParentId(s).toLowerCase().trim();
      const pName = getSubcategoryParentName(s).toLowerCase().trim();

      if (catId && pId && (pId === catId || pId.includes(catId))) return true;
      if (catName && pName && (pName === catName || pName.includes(catName))) return true;
      if (catName && pId && (pId === catName || pId.includes(catName))) return true;
      if (catId && pName && (pName === catId || pName.includes(catId))) return true;
      return false;
    });

    return filtered.length > 0 ? filtered : allSubcategoriesList;
  }, [allSubcategoriesList, selectedCategoryId, categoriesList]);

  // =========================================================================
  // 1. Product Identity State (Guide: name, brand, subCategoryId, sku)
  // =========================================================================
  const [sku, setSku] = useState(
    initialProduct?.sku ||
      initialProduct?._id?.slice(-8)?.toUpperCase() ||
      `SKU-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
  );
  const [name, setName] = useState(initialProduct?.name || '');
  const [brand, setBrand] = useState(initialProduct?.brand || '');
  const [type, setType] = useState(
    initialProduct?.type ||
      initialProduct?.gender ||
      initialProduct?.specifications?.Type ||
      initialProduct?.specifications?.Gender ||
      'men'
  );
  const [hasVariations, setHasVariations] = useState(
    Boolean(initialProduct?.variants?.length > 1)
  );

  // Store Placement Choice: 'classic' (default) vs 'luxury' (Request Luxury Store)
  const [storeChoice, setStoreChoice] = useState(
    initialProduct?.isLuxury || initialProduct?.luxuryStatus === 'approved' || initialProduct?.luxuryStatus === 'requested'
      ? 'luxury'
      : 'classic'
  );

  // =========================================================================
  // 2. Description State (Guide: shortDescription, description, keyFeatures, images)
  // =========================================================================
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription || ''
  );
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [bulletPoints, setBulletPoints] = useState(
    Array.isArray(initialProduct?.keyFeatures) && initialProduct.keyFeatures.length > 0
      ? initialProduct.keyFeatures
      : ['']
  );

  // Images state (files for upload + previews/existing URLs)
  const [images, setImages] = useState(
    Array.isArray(initialProduct?.images)
      ? initialProduct.images.map((im) => (typeof im === 'string' ? im : im.url))
      : []
  );
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(
    typeof initialProduct?.video === 'string'
      ? initialProduct.video
      : initialProduct?.video?.url || initialProduct?.video?.secure_url || ''
  );
  const [videoError, setVideoError] = useState('');
  const [swatchImage, setSwatchImage] = useState(
    initialProduct?.specifications?.SwatchImage || ''
  );

  // =========================================================================
  // 3. Product Details State (Mapped to specifications JSON string object)
  // =========================================================================
  const specs = initialProduct?.specifications || {};
  const [material, setMaterial] = useState(specs.Material || '');
  const [color, setColor] = useState(specs.Color || '');
  const [size, setSize] = useState(specs.Size || '');
  const [partNumber, setPartNumber] = useState(specs['Part Number'] || '');
  const [hsnCode, setHsnCode] = useState(specs['HSN Code'] || '');
  const [manufacturer, setManufacturer] = useState(specs.Manufacturer || '');
  const [manufacturerContact, setManufacturerContact] = useState(
    specs['Manufacturer Contact'] || ''
  );
  const [packerContact, setPackerContact] = useState(specs['Packer Contact'] || '');
  const [mountingType, setMountingType] = useState(specs['Mounting Type'] || '');
  const [orientation, setOrientation] = useState(specs.Orientation || '');
  const [prePrintedText, setPrePrintedText] = useState(specs['Pre-Printed Text'] || '');
  const [recommendedUses, setRecommendedUses] = useState(specs['Recommended Uses'] || '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(specs['Country of Origin'] || 'India');
  const [dangerousGoods, setDangerousGoods] = useState(specs['Dangerous Goods'] || 'Not Applicable');

  // Dimensions & Weight
  const [itemLength, setItemLength] = useState(specs['Item Length'] || '');
  const [itemWidth, setItemWidth] = useState(specs['Item Width'] || '');
  const [lengthUnit, setLengthUnit] = useState(specs['Length Unit'] || 'cm');
  const [itemWeight, setItemWeight] = useState(specs['Item Weight'] || '');
  const [weightUnit, setWeightUnit] = useState(specs['Weight Unit'] || 'g');

  // =========================================================================
  // 4. Offer & Tax State (Guide: gst, priceIncludesGst, mrp, stock, discount)
  // =========================================================================
  const primaryVariant = initialProduct?.variants?.[0] || {};
  const initialMrp = primaryVariant.mrp || initialProduct?.mrp || '';
  const initialStock = primaryVariant.stock !== undefined ? primaryVariant.stock : (initialProduct?.stock || '');

  // Calculate initial Your Price from MRP and discount
  const getInitialYourPrice = () => {
    if (primaryVariant.sellingPrice) return primaryVariant.sellingPrice;
    if (primaryVariant.mrp) {
      if (primaryVariant.discountType === 'percentage' && primaryVariant.discountValue) {
        return Math.round(primaryVariant.mrp * (1 - primaryVariant.discountValue / 100));
      }
      if (primaryVariant.discountType === 'fixed' && primaryVariant.discountValue) {
        return Math.max(0, primaryVariant.mrp - primaryVariant.discountValue);
      }
      return primaryVariant.mrp;
    }
    return initialProduct?.price || '';
  };

  const [mrpPrice, setMrpPrice] = useState(initialMrp);
  const [yourPrice, setYourPrice] = useState(getInitialYourPrice());
  const [quantity, setQuantity] = useState(initialStock);
  const [gst, setGst] = useState(initialProduct?.gst !== undefined ? String(initialProduct.gst) : '18');
  const [priceIncludesGst, setPriceIncludesGst] = useState(
    Boolean(initialProduct?.priceIncludesGst)
  );

  // Computed discount
  const computedDiscount = useMemo(() => {
    const mrp = Number(mrpPrice) || 0;
    const price = Number(yourPrice) || 0;
    if (mrp <= 0 || price <= 0 || price >= mrp) {
      return { discountType: 'fixed', discountValue: 0, finalPrice: mrp || price };
    }
    const diff = mrp - price;
    return {
      discountType: 'fixed',
      discountValue: diff,
      finalPrice: price,
    };
  }, [mrpPrice, yourPrice]);

  // =========================================================================
  // 5. Variations List (1 to 10 variants allowed)
  // =========================================================================
  const mapApiVariantsToRows = useCallback((vars = []) => {
    return vars.map((v, i) => {
      const mrpVal = v.mrp ?? '';
      const computedPrice =
        v.sellingPrice ??
        (v.discountType === 'percentage' && v.discountValue && v.mrp
          ? Math.round(v.mrp * (1 - v.discountValue / 100))
          : v.discountType === 'fixed' && v.discountValue && v.mrp
          ? Math.max(0, v.mrp - v.discountValue)
          : v.mrp) ??
        '';
      return {
        id: v._id || v.id || `v-${i}`,
        variantId: v._id || v.id || null,
        size: v.attributes?.size || v.size || '',
        color: v.attributes?.color || v.color || '',
        mrp: mrpVal,
        yourPrice: computedPrice,
        stock: v.stock !== undefined ? v.stock : 10,
        existingImages: getOwnVariantImages(v),
        imageFiles: [],
      };
    });
  }, []);

  const initialVariantRows =
    Array.isArray(initialProduct?.variants) && initialProduct.variants.length > 0
      ? mapApiVariantsToRows(initialProduct.variants)
      : [
          { id: 'v-1', variantId: null, size: 'Small', color: 'Black', mrp: '', yourPrice: '', stock: 10, existingImages: [], imageFiles: [] },
          { id: 'v-2', variantId: null, size: 'Medium', color: 'Black', mrp: '', yourPrice: '', stock: 10, existingImages: [], imageFiles: [] },
        ];

  const [variationsList, setVariationsList] = useState(initialVariantRows);
  const originalVariantIdsRef = useRef(
    Array.isArray(initialProduct?.variants)
      ? initialProduct.variants.map((v) => v._id || v.id).filter(Boolean)
      : []
  );

  // Snapshot for dirty tracking
  const [initialFormSnap] = useState({
    name: initialProduct?.name || '',
    brand: initialProduct?.brand || '',
    type: initialProduct?.type || initialProduct?.gender || 'men',
    shortDescription: initialProduct?.shortDescription || '',
    description: initialProduct?.description || '',
    mrpPrice: initialMrp,
    yourPrice: getInitialYourPrice(),
    quantity: initialStock,
  });

  // Track dynamic "No edits / Edited" status per tab
  const sectionEditedState = useMemo(() => {
    const isIdentityEdited =
      name !== initialFormSnap.name ||
      brand !== initialFormSnap.brand ||
      type !== initialFormSnap.type;
    const isDescEdited =
      shortDescription !== initialFormSnap.shortDescription ||
      description !== initialFormSnap.description ||
      imageFiles.length > 0 ||
      videoFile !== null ||
      images.length !== (initialProduct?.images?.length || 0);
    const isDetailsEdited = Boolean(
      material || color || size || partNumber || hsnCode || manufacturer || prePrintedText
    );
    const isVariationsEdited = hasVariations;
    const isOfferEdited =
      mrpPrice !== initialFormSnap.mrpPrice ||
      yourPrice !== initialFormSnap.yourPrice ||
      quantity !== initialFormSnap.quantity;

    return {
      IDENTITY: isIdentityEdited,
      DESCRIPTION: isDescEdited,
      DETAILS: isDetailsEdited,
      VARIATIONS: isVariationsEdited,
      OFFER: isOfferEdited,
    };
  }, [
    name,
    brand,
    shortDescription,
    description,
    imageFiles,
    videoFile,
    images,
    material,
    color,
    size,
    partNumber,
    hsnCode,
    manufacturer,
    prePrintedText,
    hasVariations,
    mrpPrice,
    yourPrice,
    quantity,
    initialFormSnap,
    initialProduct,
  ]);

  const hasAnyUnsavedEdits = Object.values(sectionEditedState).some(Boolean);

  // Fetch categories and subcategories synchronized with Admin additions
  const fetchCatsAndSubs = useCallback(async () => {
    try {
      setIsLoadingCategories(true);
      setIsLoadingSubcategories(true);
      setCategoriesError(null);

      // Fetch categories & subcategories from API in parallel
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

      // Combine and deduplicate subcategories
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

      // Combine and deduplicate categories
      const combinedCats = [
        ...(Array.isArray(rawApiCats) ? rawApiCats : []),
        ...(Array.isArray(reduxAdminCategories) ? reduxAdminCategories : []),
      ];

      // Synthesize any parent categories referenced by subcategories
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
      setAllSubcategoriesList(finalSubs);

      if (finalCats.length === 0) {
        setCategoriesError('No active categories found from the server.');
      }

      // Initial selection handling
      const initialCatId =
        initialProduct?.category?._id ||
        initialProduct?.category ||
        initialProduct?.categoryId;

      const initialSubId =
        initialProduct?.subCategory?._id ||
        initialProduct?.subCategory ||
        initialProduct?.subCategoryId;

      if (initialSubId) {
        setSelectedSubcategoryId(initialSubId);
        const foundSub = finalSubs.find(
          (s) => String(s._id || s.id) === String(initialSubId)
        );
        if (foundSub) {
          const matchedParent = finalCats.find(
            (c) =>
              String(c._id || c.id) === getSubcategoryParentId(foundSub) ||
              (c.name || '').toLowerCase() === getSubcategoryParentName(foundSub).toLowerCase()
          );
          if (matchedParent) {
            setSelectedCategoryId(matchedParent._id || matchedParent.id);
          }
        }
      } else if (initialCatId) {
        setSelectedCategoryId(initialCatId);
        const matching = finalSubs.filter((s) => {
          const pId = getSubcategoryParentId(s);
          return pId === String(initialCatId);
        });
        if (matching.length > 0) {
          setSelectedSubcategoryId(matching[0]._id || matching[0].id);
        } else if (finalSubs.length > 0) {
          setSelectedSubcategoryId(finalSubs[0]._id || finalSubs[0].id);
        }
      } else if (finalCats.length > 0) {
        const firstCatId = finalCats[0]._id || finalCats[0].id;
        setSelectedCategoryId(firstCatId);
        const matching = finalSubs.filter((s) => {
          const pId = getSubcategoryParentId(s);
          const pName = getSubcategoryParentName(s).toLowerCase();
          const fName = (finalCats[0].name || '').toLowerCase();
          return pId === String(firstCatId) || pName === fName;
        });
        if (matching.length > 0) {
          setSelectedSubcategoryId(matching[0]._id || matching[0].id);
        } else if (finalSubs.length > 0) {
          setSelectedSubcategoryId(finalSubs[0]._id || finalSubs[0].id);
        }
      } else if (finalSubs.length > 0) {
        setSelectedSubcategoryId(finalSubs[0]._id || finalSubs[0].id);
      }
    } catch (err) {
      console.warn('Could not fetch categories/subcategories', err);
      setCategoriesError(err?.message || 'Failed to load categories');
    } finally {
      setIsLoadingCategories(false);
      setIsLoadingSubcategories(false);
    }
  }, [initialProduct, reduxAdminCategories, reduxAdminSubcategories]);

  useEffect(() => {
    if (isOpen) {
      fetchCatsAndSubs();
    }
  }, [isOpen, fetchCatsAndSubs]);

  // Fetch latest variants in edit/re-approval mode via GET /api/vendor/products/:productId/variants
  useEffect(() => {
    if (!isOpen || !isEditing || !initialProduct?._id) return;
    let isCurrent = true;
    vendorApi
      .getProductVariants(initialProduct._id)
      .then((res) => {
        if (!isCurrent) return;
        const raw = res?.data?.variants || res?.data?.data || res?.data || res?.variants || res;
        const list = Array.isArray(raw) ? raw : [];
        if (list.length > 0) {
          originalVariantIdsRef.current = list.map((v) => v._id || v.id).filter(Boolean);
          setVariationsList(mapApiVariantsToRows(list));
          setHasVariations(list.length > 1);
          const primary = list[0];
          if (primary) {
            if (primary.mrp !== undefined) setMrpPrice(primary.mrp);
            if (primary.stock !== undefined) setQuantity(primary.stock);
            const pPrice =
              primary.sellingPrice ??
              (primary.discountType === 'fixed' && primary.discountValue && primary.mrp
                ? Math.max(0, primary.mrp - primary.discountValue)
                : primary.mrp);
            if (pPrice !== undefined) setYourPrice(pPrice);
          }
        }
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [isOpen, isEditing, initialProduct?._id, mapApiVariantsToRows]);

  const handleCategoryChange = async (catId) => {
    setSelectedCategoryId(catId);
    if (!catId) return;

    const selectedCat = categoriesList.find((c) => String(c._id || c.id) === String(catId));
    const catName = (selectedCat?.name || '').toLowerCase().trim();

    let matching = allSubcategoriesList.filter((s) => {
      const pId = getSubcategoryParentId(s).toLowerCase().trim();
      const pName = getSubcategoryParentName(s).toLowerCase().trim();
      return pId === String(catId).toLowerCase().trim() || pName === catName;
    });

    if (matching.length === 0) {
      try {
        setIsLoadingSubcategories(true);
        const res = await vendorApi.getSubcategories(catId);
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
            categoryId: catId,
            parentCategory: selectedCat?.name || '',
          }));
          setAllSubcategoriesList((prev) => {
            const existingIds = new Set(prev.map((p) => String(p._id || p.id)));
            const newOnes = formatted.filter((f) => !existingIds.has(String(f._id || f.id)));
            return [...prev, ...newOnes];
          });
          matching = formatted;
        }
      } catch (err) {
        console.warn('Could not fetch subcategories for category', catId, err);
      } finally {
        setIsLoadingSubcategories(false);
      }
    }

    if (matching.length > 0) {
      setSelectedSubcategoryId(matching[0]._id || matching[0].id);
      if (fieldErrors.subCategoryId) {
        setFieldErrors((prev) => ({ ...prev, subCategoryId: '' }));
      }
    } else {
      setSelectedSubcategoryId('');
    }
  };

  const handleSubcategoryChange = (subId) => {
    setSelectedSubcategoryId(subId);
    if (!subId) return;

    const foundSub = allSubcategoriesList.find((s) => String(s._id || s.id) === String(subId));
    if (foundSub) {
      const pId = getSubcategoryParentId(foundSub);
      const pName = getSubcategoryParentName(foundSub).toLowerCase().trim();

      const matchedCat = categoriesList.find(
        (c) =>
          String(c._id || c.id) === pId ||
          (c.name || '').toLowerCase().trim() === pName
      );
      if (matchedCat && String(matchedCat._id || matchedCat.id) !== String(selectedCategoryId)) {
        setSelectedCategoryId(matchedCat._id || matchedCat.id);
      }
    }
  };

  // Image Upload Validation (Guide: JPEG, PNG, WEBP only, max 5MB, 1 to 8 files)
  const handleImageFilesSelected = (e) => {
    const rawFiles = Array.from(e.target.files || []);
    if (rawFiles.length === 0) return;

    const validFiles = [];
    const newPreviewUrls = [];

    for (const file of rawFiles) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error(`"${file.name}" is not supported. Only JPEG, PNG, and WEBP formats are allowed.`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        toast.error(`"${file.name}" exceeds the maximum allowed file size of 5 MB.`);
        continue;
      }
      if (images.length + validFiles.length >= 8) {
        toast.warning('Maximum 8 product images allowed.');
        break;
      }
      validFiles.push(file);
      newPreviewUrls.push(URL.createObjectURL(file));
    }

    if (validFiles.length > 0) {
      setImageFiles((prev) => [...prev, ...validFiles]);
      setImages((prev) => [...prev, ...newPreviewUrls]);
      toast.success(`${validFiles.length} image(s) added.`);
    }
  };

  const removeImage = (index) => {
    setImages(images.filter((_, idx) => idx !== index));
    if (imageFiles[index]) {
      setImageFiles(imageFiles.filter((_, idx) => idx !== index));
    }
  };

  // Bullet points
  const handleAddBulletPoint = () => {
    if (bulletPoints.length >= 15) {
      toast.warning('Maximum 15 key feature bullet points allowed.');
      return;
    }
    setBulletPoints([...bulletPoints, '']);
  };

  const handleRemoveLastBullet = () => {
    if (bulletPoints.length > 1) {
      setBulletPoints(bulletPoints.slice(0, -1));
    }
  };

  // Close handler with confirmation
  const handleRequestClose = () => {
    if (hasAnyUnsavedEdits) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  // Validation before submit
  const validateForm = () => {
    const errors = {};
    if (!name.trim() || name.trim().length < 2 || name.trim().length > 150) {
      errors.name = 'Product name must be between 2 and 150 characters';
      toast.error(errors.name);
      setActiveTab('IDENTITY');
      setFieldErrors(errors);
      return false;
    }
    if (!selectedSubcategoryId) {
      errors.subCategoryId = 'Please select a sub-category';
      toast.error(errors.subCategoryId);
      setActiveTab('IDENTITY');
      setFieldErrors(errors);
      return false;
    }

    const priceNum = Number(yourPrice);
    const mrpNum = Number(mrpPrice);
    const stockNum = Number(quantity);

    if (!hasVariations) {
      if (isNaN(mrpNum) || mrpNum <= 0) {
        errors.mrp = 'MRP is required and must be greater than 0';
        toast.error(errors.mrp);
        setActiveTab('OFFER');
        setFieldErrors(errors);
        return false;
      }
      if (isNaN(stockNum) || stockNum < 0) {
        errors.stock = 'Stock quantity is required';
        toast.error(errors.stock);
        setActiveTab('OFFER');
        setFieldErrors(errors);
        return false;
      }
      if (priceNum > mrpNum) {
        errors.price = `Your Price (₹${priceNum}) cannot exceed the Maximum Retail Price (MRP ₹${mrpNum}).`;
        toast.error(errors.price);
        setActiveTab('OFFER');
        setFieldErrors(errors);
        return false;
      }
    } else {
      for (let i = 0; i < variationsList.length; i += 1) {
        const vRow = variationsList[i];
        const vMrp = Number(vRow.mrp);
        const vPrice = Number(vRow.yourPrice);
        if (isNaN(vMrp) || vMrp <= 0) {
          toast.error(`Variation #${i + 1}: MRP must be greater than 0`);
          setActiveTab('VARIATIONS');
          return false;
        }
        if (!isNaN(vPrice) && vPrice > vMrp) {
          toast.error(`Variation #${i + 1}: Your Price (₹${vPrice}) cannot exceed MRP (₹${vMrp}).`);
          setActiveTab('VARIATIONS');
          return false;
        }
      }
    }

    // On create, at least 1 image file is required
    if (!isEditing && imageFiles.length === 0) {
      toast.warning('Please upload at least 1 product image (JPEG, PNG, or WEBP, max 5 MB).');
      setActiveTab('DESCRIPTION');
      return false;
    }

    setFieldErrors({});
    return true;
  };

  // Submit Listing Handler
  // statusParam can be 'draft' or omitted (to submit for pending approval)
  const handleSubmitListing = async (statusParam = null) => {
    if (!validateForm()) return;

    if (isApprovedOrRejected) {
      const proceed = window.confirm(
        'Warning: Editing this listing will reset its approval status back to "pending" for Admin review. Do you want to proceed?'
      );
      if (!proceed) return;
    }

    const finalPrice = Number(yourPrice);
    const finalMrp = Number(mrpPrice);
    const finalStock = Number(quantity) || 0;

    // Specifications Object: key max 40 chars, val max 200 chars
    const specificationsObj = {};
    if (material.trim()) specificationsObj['Material'] = material.trim().slice(0, 200);
    if (color.trim()) specificationsObj['Color'] = color.trim().slice(0, 200);
    if (size.trim()) specificationsObj['Size'] = size.trim().slice(0, 200);
    if (partNumber.trim()) specificationsObj['Part Number'] = partNumber.trim().slice(0, 200);
    if (hsnCode.trim()) specificationsObj['HSN Code'] = hsnCode.trim().slice(0, 200);
    if (manufacturer.trim()) specificationsObj['Manufacturer'] = manufacturer.trim().slice(0, 200);
    if (manufacturerContact.trim()) specificationsObj['Manufacturer Contact'] = manufacturerContact.trim().slice(0, 200);
    if (packerContact.trim()) specificationsObj['Packer Contact'] = packerContact.trim().slice(0, 200);
    if (mountingType.trim()) specificationsObj['Mounting Type'] = mountingType.trim().slice(0, 200);
    if (orientation.trim()) specificationsObj['Orientation'] = orientation.trim().slice(0, 200);
    if (prePrintedText.trim()) specificationsObj['Pre-Printed Text'] = prePrintedText.trim().slice(0, 200);
    if (recommendedUses.trim()) specificationsObj['Recommended Uses'] = recommendedUses.trim().slice(0, 200);
    if (countryOfOrigin.trim()) specificationsObj['Country of Origin'] = countryOfOrigin.trim().slice(0, 200);
    if (dangerousGoods.trim()) specificationsObj['Dangerous Goods'] = dangerousGoods.trim().slice(0, 200);
    if (itemLength && itemWidth) {
      specificationsObj['Dimensions'] = `${itemLength} x ${itemWidth} ${lengthUnit}`.slice(0, 200);
    }
    if (itemWeight) {
      specificationsObj['Weight'] = `${itemWeight} ${weightUnit}`.slice(0, 200);
    }
    if (swatchImage) specificationsObj['SwatchImage'] = swatchImage.slice(0, 200);
    specificationsObj['Type'] = type;
    specificationsObj['Gender'] = type;

    // Variants Array (1 to 10 variant objects, NEVER send sellingPrice)
    const formattedVariants = (hasVariations && variationsList.length > 0 ? variationsList : [
      {
        mrp: finalMrp,
        stock: finalStock,
        attributes: {
          size: size.trim() || 'Standard',
          color: color.trim() || 'Default',
        },
        discountType: computedDiscount.discountType,
        discountValue: computedDiscount.discountValue,
        isActive: true,
      },
    ]).slice(0, 10).map((v) => {
      const vMrp = Number(v.mrp) || finalMrp;
      const vPrice = Number(v.yourPrice) || (vMrp - (Number(v.discountValue) || 0)) || vMrp;
      const vDiff = Math.max(0, vMrp - vPrice);
      return {
        mrp: vMrp,
        stock: Number(v.stock !== undefined ? v.stock : finalStock),
        attributes: {
          size: v.size || size || 'Standard',
          color: v.color || color || 'Default',
        },
        discountType: 'fixed',
        discountValue: vDiff,
        isActive: true,
      };
    });

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('name', name.trim().slice(0, 150));
      if (shortDescription.trim()) formData.append('shortDescription', shortDescription.trim().slice(0, 300));
      if (description.trim()) formData.append('description', description.trim().slice(0, 5000));
      if (brand.trim()) formData.append('brand', brand.trim().slice(0, 80));
      formData.append('subCategoryId', selectedSubcategoryId);
      formData.append('type', type);
      formData.append('gender', type);
      formData.append('gst', String(Number(gst) || 18));
      formData.append('priceIncludesGst', String(priceIncludesGst));
      formData.append('isActive', 'true');

      // Key Features (JSON string array, max 15)
      const validFeatures = bulletPoints
        .map((b) => b.trim())
        .filter((b) => b.length > 0)
        .slice(0, 15);
      if (validFeatures.length > 0) {
        formData.append('keyFeatures', JSON.stringify(validFeatures));
      }

      // Specifications (JSON string object)
      formData.append('specifications', JSON.stringify(specificationsObj));

      // Append image files (1 to 8 files, replace on update)
      if (imageFiles.length > 0) {
        imageFiles.slice(0, 8).forEach((file) => formData.append('images', file));
      }

      // Append optional video file
      if (videoFile) {
        formData.append('video', videoFile);
      }

      if (isEditing) {
        // 1. Update product-level fields (PATCH /api/vendor/products/:id)
        const updateRes = await dispatch(
          updateVendorProduct({ id: initialProduct._id, data: formData })
        ).unwrap();
        const updatedEntity =
          updateRes?.data?.product || updateRes?.data || updateRes?.product || updateRes;
        const postSaveStatus = String(
          updatedEntity?.status || initialProduct?.status || ''
        ).toLowerCase();

        // 2. Sync Variations & Offer Pricing via documented vendor variant endpoints
        if (hasVariations) {
          const rowsToSync = variationsList.slice(0, 10);
          const keptIds = new Set(rowsToSync.map((r) => r.variantId).filter(Boolean));
          const deletedIds = originalVariantIdsRef.current.filter((vid) => !keptIds.has(vid));

          for (const delId of deletedIds) {
            await vendorApi.deleteVariant(delId);
          }

          for (const row of rowsToSync) {
            const vMrp = Number(row.mrp) || finalMrp;
            const vPrice = Number(row.yourPrice) || vMrp;
            const vDiff = Math.max(0, vMrp - vPrice);
            const vStock = Number(row.stock !== undefined && row.stock !== '' ? row.stock : finalStock);
            const attrs = {
              size: row.size?.trim() || size.trim() || 'Standard',
              color: row.color?.trim() || color.trim() || 'Default',
            };

            if (row.variantId) {
              const varFd = new FormData();
              varFd.append('mrp', String(vMrp));
              varFd.append('stock', String(vStock));
              varFd.append('discountType', 'fixed');
              varFd.append('discountValue', String(vDiff));
              varFd.append('attributes', JSON.stringify(attrs));
              if (Array.isArray(row.imageFiles) && row.imageFiles.length > 0) {
                row.imageFiles.forEach((file) => varFd.append('images', file));
              }
              await vendorApi.updateVariant(row.variantId, varFd);
            } else if (Array.isArray(row.imageFiles) && row.imageFiles.length > 0) {
              const newVarFd = new FormData();
              newVarFd.append('mrp', String(vMrp));
              newVarFd.append('stock', String(vStock));
              newVarFd.append('discountType', 'fixed');
              newVarFd.append('discountValue', String(vDiff));
              newVarFd.append('attributes', JSON.stringify(attrs));
              newVarFd.append('isActive', 'true');
              row.imageFiles.forEach((file) => newVarFd.append('images', file));
              await vendorApi.addProductVariant(initialProduct._id, newVarFd);
            } else {
              await vendorApi.addProductVariant(initialProduct._id, {
                mrp: vMrp,
                stock: vStock,
                discountType: 'fixed',
                discountValue: vDiff,
                attributes: attrs,
                isActive: true,
              });
            }
          }
        } else {
          const primaryVarId =
            variationsList[0]?.variantId ||
            initialProduct?.variants?.[0]?._id ||
            initialProduct?.variants?.[0]?.id ||
            initialProduct?.defaultVariant?._id ||
            initialProduct?.defaultVariant?.id;

          if (primaryVarId) {
            const varFd = new FormData();
            varFd.append('mrp', String(finalMrp));
            varFd.append('stock', String(finalStock));
            varFd.append('discountType', computedDiscount.discountType);
            varFd.append('discountValue', String(computedDiscount.discountValue));
            if (size.trim() || color.trim()) {
              varFd.append(
                'attributes',
                JSON.stringify({
                  size: size.trim() || initialProduct?.variants?.[0]?.attributes?.size || 'Standard',
                  color: color.trim() || initialProduct?.variants?.[0]?.attributes?.color || 'Default',
                })
              );
            }
            if (Array.isArray(variationsList[0]?.imageFiles) && variationsList[0].imageFiles.length > 0) {
              variationsList[0].imageFiles.forEach((file) => varFd.append('images', file));
            }
            await vendorApi.updateVariant(primaryVarId, varFd);
          }
        }

        // If vendor chose luxury store and it's not already requested/approved, request luxury induction
        if (storeChoice === 'luxury' && initialProduct?.luxuryStatus !== 'approved' && initialProduct?.luxuryStatus !== 'requested') {
          try {
            await vendorApi.requestLuxury(initialProduct._id, {
              message: 'Vendor requested luxury placement during update',
            });
          } catch (luxErr) {
            console.warn('Luxury request after edit failed:', luxErr);
          }
        }

        // If product was rejected/draft and PATCH didn't already move it to pending, call /submit
        if (postSaveStatus === 'pending') {
          toast.success('Listing updated and moved to Pending Approval for Admin review!');
        } else if (
          postSaveStatus === 'draft' ||
          (postSaveStatus === 'rejected' && String(initialProduct?.status || '').toLowerCase() === 'rejected')
        ) {
          try {
            await vendorApi.submitProductForApproval(initialProduct._id, { skipToast: true });
            toast.success('Listing updated and resubmitted for Admin approval!');
          } catch (submitErr) {
            const submitMsg =
              submitErr?.response?.data?.message ||
              submitErr?.response?.data?.error ||
              submitErr?.message ||
              'Listing updated, but resubmission failed.';
            toast.error(submitMsg);
            dispatch(fetchVendorProducts({ page: 1, limit: 50 }));
            return;
          }
        } else {
          toast.success(
            isApprovedOrRejected
              ? 'Listing updated and returned to Pending Approval for review.'
              : 'Listing updated successfully!'
          );
        }
      } else {
        // CREATE (POST /api/vendor/products)
        // Guide rule: variants required (JSON string array, 1-10)
        formData.append('variants', JSON.stringify(formattedVariants));
        if (hasVariations && variationsList.length > 0) {
          variationsList.slice(0, 10).forEach((v, idx) => {
            if (Array.isArray(v.imageFiles) && v.imageFiles.length > 0) {
              v.imageFiles.forEach((file) => {
                formData.append(`variantImages_${idx}`, file);
              });
            }
          });
        }
        if (statusParam === 'draft') {
          formData.append('status', 'draft');
        }
        formData.append('storeType', storeChoice);
        if (storeChoice === 'luxury') {
          formData.append('requestLuxury', 'true');
        }

        const createRes = await dispatch(createVendorProduct(formData)).unwrap();
        const createdId = createRes?.data?._id || createRes?._id || createRes?.data?.product?._id;

        // If vendor selected Request Luxury Store upon creation, trigger luxury request API
        let luxuryRequestSuccess = true;
        let luxuryErrorMessage = '';
        if (storeChoice === 'luxury' && createdId && statusParam !== 'draft') {
          try {
            await vendorApi.requestLuxury(createdId, {
              message: 'Vendor requested luxury placement during creation',
            });
          } catch (luxErr) {
            console.warn('Luxury request trigger notice:', luxErr);
            luxuryRequestSuccess = false;
            luxuryErrorMessage =
              luxErr?.response?.data?.message ||
              luxErr?.message ||
              'Luxury induction request could not be attached automatically.';
          }
        }

        if (statusParam === 'draft') {
          toast.success('Product saved as Draft.');
        } else if (storeChoice === 'luxury') {
          if (luxuryRequestSuccess) {
            toast.success('Product created and submitted for Luxury Store approval!');
          } else {
            // BUG 5 requirement: Product ban chuka hai ye saaf likho, backend ka error message toast me dikhao
            toast.warning(
              `Product create ho gaya hai, par Luxury request attach nahi hui: ${luxuryErrorMessage}`,
              'Product Created'
            );
          }
        } else {
          toast.success('Product created and submitted for Admin approval!');
        }
      }

      dispatch(fetchVendorProducts({ page: 1, limit: 50 }));
      if (onCreated) onCreated();
      onClose();
    } catch (err) {
      console.error('Listing submit error:', err);
      const apiErrors = err?.response?.data?.errors;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        const errMap = {};
        apiErrors.forEach((e) => {
          if (e.field) errMap[e.field] = e.message;
        });
        setFieldErrors(errMap);
        toast.error(apiErrors[0].message || 'Validation error');
      } else {
        toast.error(err?.response?.data?.message || err?.message || 'Failed to submit listing.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit a draft or rejected product for approval (PATCH /api/vendor/products/:id/submit)
  const handleSubmitDraft = async () => {
    if (!initialProduct?._id) return;
    const isRejectedProd = String(initialProduct?.status || '').toLowerCase() === 'rejected';
    try {
      setIsSubmitting(true);
      await vendorApi.submitProductForApproval(initialProduct._id, { skipToast: true });
      toast.success(
        isRejectedProd
          ? 'Product resubmitted for Admin approval!'
          : 'Draft product submitted for Admin approval!'
      );
      dispatch(fetchVendorProducts({ page: 1, limit: 50 }));
      if (onCreated) onCreated();
      onClose();
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to submit product for approval';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[95vh] overflow-hidden border border-stone-200">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-stone-200 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-stone-900 leading-tight">
                  {isEditing ? 'Edit Listing' : 'Create Product Listing'}
                </h1>
                {initialProduct?.status && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      initialProduct.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : initialProduct.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : initialProduct.status === 'draft'
                        ? 'bg-stone-100 text-stone-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {initialProduct.status}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-stone-500 font-mono mt-0.5">
                <span>SKU: <strong className="text-stone-800">{sku}</strong></span>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-2.5 pl-4 border-l border-stone-200">
              <div className="w-9 h-9 rounded-lg bg-stone-100 overflow-hidden border border-stone-200 shrink-0">
                {images[0] ? (
                  <img src={images[0]} alt="Thumb" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-400">
                    <Package className="w-4 h-4" />
                  </div>
                )}
              </div>
              <div className="max-w-xs">
                <p className="text-xs font-semibold text-stone-800 truncate">
                  {name || 'Untitled Listing'}
                </p>
                <p className="text-[11px] text-stone-500 font-mono">
                  {brand ? `Brand: ${brand}` : 'No brand specified'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning / Rejection Banner for Editing Approved/Rejected Product */}
        {isApprovedOrRejected && (
          <div
            className={`px-6 py-2.5 border-b flex items-start gap-2 text-xs font-medium ${
              initialProduct?.status === 'rejected'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <AlertTriangle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                initialProduct?.status === 'rejected' ? 'text-rose-600' : 'text-amber-600'
              }`}
            />
            <div className="space-y-0.5">
              {initialProduct?.status === 'rejected' && getProductRejectionReason(initialProduct) && (
                <p className="font-bold text-rose-900">
                  Rejection reason: {getProductRejectionReason(initialProduct)}
                </p>
              )}
              <p>
                <strong>Note:</strong> Editing an approved or rejected product will return its status to{' '}
                <strong>pending</strong> for Admin review upon saving.
              </p>
            </div>
          </div>
        )}

        {/* Main 2-Column Layout: Left Rail + Center Content */}
        {(() => {
          const modalSections = [
            { id: 'IDENTITY', label: 'Product Identity' },
            { id: 'DESCRIPTION', label: 'Description & Images' },
            { id: 'DETAILS', label: 'Product Details' },
            { id: 'VARIATIONS', label: 'Variations' },
            { id: 'OFFER', label: 'Offer & Pricing' },
          ];
          const currentSectionIndex = modalSections.findIndex((s) => s.id === activeTab);
          const prevSection = currentSectionIndex > 0 ? modalSections[currentSectionIndex - 1] : null;
          const nextSection =
            currentSectionIndex >= 0 && currentSectionIndex < modalSections.length - 1
              ? modalSections[currentSectionIndex + 1]
              : null;

          const goToSection = (sectionId) => {
            setActiveTab(sectionId);
            rightContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          };

          return (
        <div className="flex-1 flex overflow-hidden">
          {/* Left Navigation Rail with Dynamic "No edits / Edited" Status */}
          <div className="w-60 sm:w-64 bg-stone-50/70 border-r border-stone-200 flex flex-col justify-between shrink-0 overflow-y-auto p-4 space-y-2">
            <div className="space-y-1.5">
              {modalSections.map((item) => {
                const isActive = activeTab === item.id;
                const isEdited = sectionEditedState[item.id];
                return (
                  <button
                    key={item.id}
                    onClick={() => goToSection(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-teal-900 shadow-sm border border-stone-200/90 font-bold'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`text-[9.5px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        isEdited
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'text-stone-400 font-normal'
                      }`}
                    >
                      {isEdited ? 'Edited' : 'No edits'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-stone-200 space-y-2">
              {/* Draft / Rejected Submit button */}
              {isEditing && (initialProduct?.status === 'draft' || initialProduct?.status === 'rejected') && (
                <button
                  type="button"
                  onClick={handleSubmitDraft}
                  disabled={isSubmitting}
                  className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {initialProduct?.status === 'rejected'
                      ? 'Resubmit Without Editing'
                      : 'Submit Draft for Approval'}
                  </span>
                </button>
              )}

              {/* Primary Save / Submit */}
              <button
                type="button"
                onClick={() => handleSubmitListing(null)}
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>
                    {isEditing
                      ? initialProduct?.status === 'rejected'
                        ? 'Save & Resubmit'
                        : 'Save Changes'
                      : 'Submit for Approval'}
                  </span>
                )}
              </button>

              {/* Request Luxury Action in Edit Mode */}
              {isEditing && (
                (() => {
                  const rawLux = String(initialProduct?.luxuryStatus || '').toLowerCase();
                  let luxStatus = 'none';
                  if (rawLux === 'approved' || initialProduct?.isLuxury || initialProduct?.inLuxuryStore) {
                    luxStatus = 'approved';
                  } else if (rawLux === 'requested' || rawLux === 'pending' || initialProduct?.requestLuxury === true || initialProduct?.isLuxuryPending) {
                    luxStatus = 'requested';
                  } else if (rawLux === 'rejected') {
                    luxStatus = 'rejected';
                  }

                  const isApproved = initialProduct?.status === 'approved' && initialProduct?.isActive !== false;

                  if (!isApproved) {
                    return (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 rounded-xl border border-stone-200 bg-stone-50 text-stone-400 font-semibold text-xs cursor-not-allowed inline-flex items-center justify-center gap-1.5 opacity-70"
                        title="Only approved products can request luxury"
                      >
                        <Crown className="w-3.5 h-3.5 text-stone-300" />
                        <span>Request Luxury (Approved Only)</span>
                      </button>
                    );
                  }

                  if (luxStatus === 'approved') {
                    return (
                      <div className="w-full py-2 rounded-xl bg-[#FAF3E0] text-[#875E0A] border border-[#D4AF37]/70 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs select-none">
                        <Crown className="w-3.5 h-3.5 text-[#B7950B] fill-[#B7950B]" />
                        <span>Live in Luxury Store</span>
                      </div>
                    );
                  }

                  if (luxStatus === 'requested') {
                    return (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-not-allowed opacity-90 shadow-2xs"
                        title="Luxury induction request is awaiting Admin review"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        <span>Luxury · Requested</span>
                      </button>
                    );
                  }

                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setShowLuxuryModal(true);
                        setLuxuryMessageInput('');
                      }}
                      className="w-full py-2 rounded-xl border border-[#D4AF37] bg-white hover:bg-amber-50/70 text-[#875E0A] font-bold text-xs transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5 text-amber-500" />
                      <span>{luxStatus === 'rejected' ? 'Re-request Luxury Store' : 'Request Luxury Store'}</span>
                    </button>
                  );
                })()
              )}

              {/* Save as Draft (Create only) */}
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => handleSubmitListing('draft')}
                  disabled={isSubmitting}
                  className="w-full py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Save as Draft
                </button>
              )}

              <button
                type="button"
                onClick={handleRequestClose}
                className="w-full py-2 rounded-xl border border-stone-200 text-stone-500 hover:text-stone-700 text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>

          {/* Right Content Area */}
          <div ref={rightContentRef} className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-white text-xs text-stone-800">
            {/* Filter Attributes Toggle */}
            <div className="flex items-center justify-end pb-2 border-b border-stone-100">
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg text-[11px] font-semibold text-stone-600">
                <button
                  type="button"
                  onClick={() => setFilterAttributesMode('Recommended')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    filterAttributesMode === 'Recommended'
                      ? 'bg-white text-teal-900 font-bold shadow-2xs'
                      : 'hover:text-stone-900'
                  }`}
                >
                  Recommended
                </button>
                <button
                  type="button"
                  onClick={() => setFilterAttributesMode('All')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    filterAttributesMode === 'All'
                      ? 'bg-white text-teal-900 font-bold shadow-2xs'
                      : 'hover:text-stone-900'
                  }`}
                >
                  All Attributes
                </button>
              </div>
            </div>

            {/* ================================================================= */}
            {/* TAB 1: PRODUCT IDENTITY */}
            {/* ================================================================= */}
            {activeTab === 'IDENTITY' && (
              <div className="space-y-6 max-w-4xl animate-fade-in">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Product Classification & Identity</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Provide the product name, brand, category, and sub-category.
                  </p>
                </div>

                {/* Item Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                    <span className="text-rose-600">*</span>
                    <span>Product Name (2 to 150 characters)</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    maxLength={150}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-xs font-medium text-stone-900"
                    placeholder="Enter descriptive customer-facing product name"
                  />
                  {fieldErrors.name && (
                    <p className="text-[11px] text-rose-600">{fieldErrors.name}</p>
                  )}
                </div>

                {/* Brand */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-900">
                    <span>Brand (Up to 80 characters)</span>
                  </label>
                  <input
                    type="text"
                    value={brand}
                    maxLength={80}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-xs"
                    placeholder="e.g. Maison Atelier or Generic"
                  />
                </div>

                {/* Category & Subcategory Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-stone-50 rounded-xl border border-stone-200">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-900 flex items-center justify-between">
                      <span>Category</span>
                      {categoriesError && (
                        <button
                          type="button"
                          onClick={() => fetchCatsAndSubs()}
                          className="text-[11px] text-teal-700 underline font-normal hover:text-teal-900 cursor-pointer"
                        >
                          Retry
                        </button>
                      )}
                    </label>
                    {isLoadingCategories ? (
                      <div className="flex items-center gap-2 text-xs text-stone-500 py-2.5 px-3 border border-stone-200 bg-white rounded-lg">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
                        <span>Loading active categories...</span>
                      </div>
                    ) : (
                      <select
                        value={selectedCategoryId}
                        onChange={(e) => handleCategoryChange(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-stone-300 bg-white text-xs font-medium text-stone-800 focus:ring-1 focus:ring-teal-700 focus:outline-none"
                      >
                        <option value="">Select Category</option>
                        {categoriesList.map((c) => (
                          <option key={c._id || c.id} value={c._id || c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {categoriesError && (
                      <p className="text-[11px] text-rose-600 mt-1">{categoriesError}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      <span className="text-rose-600">*</span>
                      <span>Sub-Category</span>
                    </label>
                    {isLoadingSubcategories ? (
                      <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Loading sub-categories...</span>
                      </div>
                    ) : (
                      <select
                        value={selectedSubcategoryId}
                        onChange={(e) => handleSubcategoryChange(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-stone-300 bg-white text-xs font-medium text-stone-800 focus:ring-1 focus:ring-teal-700 focus:outline-none cursor-pointer"
                      >
                        <option value="">Select Sub-Category</option>
                        {displayedSubcategories.map((s) => (
                          <option key={s._id || s.id} value={s._id || s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {fieldErrors.subCategoryId && (
                      <p className="text-[11px] text-rose-600">{fieldErrors.subCategoryId}</p>
                    )}
                  </div>
                </div>

                {/* Target Audience / Type Selection (Men / Women / Other) */}
                <div className="space-y-2 p-4 bg-teal-50/50 rounded-xl border border-teal-200">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      <span className="text-rose-600">*</span>
                      <span>Target Audience / Type (Men / Women / Other)</span>
                    </label>
                    <span className="text-[10.5px] font-medium text-teal-800">
                      Syncs with storefront Men/Women navigation
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {[
                      { id: 'men', label: 'Men', desc: "Men's Luxury Fashion & Apparel" },
                      { id: 'women', label: 'Women', desc: "Women's Couture & Vault Drops" },
                      { id: 'other', label: 'Other / Unisex', desc: 'Universal, Beauty & Horology' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setType(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          type === opt.id
                            ? 'border-[#0F766E] bg-[#FF5A00] text-white shadow-xs'
                            : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs">{opt.label}</span>
                          {type === opt.id && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <span
                          className={`block text-[10px] mt-0.5 truncate ${
                            type === opt.id ? 'text-teal-100' : 'text-stone-400'
                          }`}
                        >
                          {opt.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Storefront Destination Choice (Classic Store vs Request Luxury Store) */}
                <div className="space-y-2 p-4 bg-amber-50/40 rounded-xl border border-amber-200/80">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-600" />
                      <span>Target Storefront Placement</span>
                    </label>
                    <span className="text-[10.5px] font-medium text-amber-800">
                      Choose where this article should be presented
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setStoreChoice('classic')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        storeChoice === 'classic'
                          ? 'border-teal-700 bg-teal-800 text-white shadow-xs'
                          : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">Classic Store</span>
                        {storeChoice === 'classic' && <Check className="w-3.5 h-3.5 text-white" />}
                      </div>
                      <span className={`block text-[10px] mt-0.5 ${storeChoice === 'classic' ? 'text-teal-100' : 'text-stone-500'}`}>
                        Listed on standard marketplace storefront upon Admin approval
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStoreChoice('luxury')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        storeChoice === 'luxury'
                          ? 'border-amber-600 bg-gradient-to-r from-amber-700 to-amber-900 text-white shadow-xs'
                          : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1">
                          <Crown className="w-3 h-3 text-amber-300" />
                          <span>Request Luxury Store</span>
                        </span>
                        {storeChoice === 'luxury' && <Check className="w-3.5 h-3.5 text-white" />}
                      </div>
                      <span className={`block text-[10px] mt-0.5 ${storeChoice === 'luxury' ? 'text-amber-100' : 'text-stone-500'}`}>
                        Submitted for curated Luxury Store review & induction
                      </span>
                    </button>
                  </div>
                </div>

                {!isEditing && (
                  <div className="p-4 bg-teal-50/50 rounded-xl border border-teal-200 space-y-2">
                    <label className="flex items-center gap-2.5 cursor-pointer font-bold text-stone-900">
                      <input
                        type="checkbox"
                        checked={hasVariations}
                        onChange={(e) => setHasVariations(e.target.checked)}
                        className="w-4 h-4 rounded text-teal-800 focus:ring-teal-700 border-stone-300"
                      />
                      <span>This product has multiple variations (e.g. size, colour)</span>
                    </label>
                    <p className="text-[11px] text-stone-600 pl-6.5">
                      Check this box if you want to configure separate SKUs, sizes, or colors under one listing family.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 2: DESCRIPTION & IMAGES */}
            {/* ================================================================= */}
            {activeTab === 'DESCRIPTION' && (
              <div className="space-y-6 max-w-4xl animate-fade-in">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Product Description & Media</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Images must be JPEG, PNG, or WEBP (max 5 MB each). 1 to 8 images allowed.
                  </p>
                </div>

                {/* Short Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-900">
                    <span>Short Description (Up to 300 characters)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-stone-300 text-xs focus:ring-1 focus:ring-teal-700"
                    placeholder="Brief highlights visible on catalog cards"
                  />
                </div>

                {/* Full Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-900">
                    <span>Full Product Description (Up to 5,000 characters)</span>
                  </label>
                  <textarea
                    rows={4}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3 rounded-lg border border-stone-300 text-xs focus:ring-1 focus:ring-teal-700"
                    placeholder="Provide full narrative describing materials, origin, and styling"
                  />
                </div>

                {/* Key Features / Bullet Points */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-900">
                      <span>Key Features / Bullet Points (Max 15 items)</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleAddBulletPoint}
                      className="text-teal-800 hover:underline font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Bullet Point</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {bulletPoints.map((bullet, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-5 text-stone-400 font-mono text-[11px] text-right">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={bullet}
                          onChange={(e) => {
                            const updated = [...bulletPoints];
                            updated[idx] = e.target.value;
                            setBulletPoints(updated);
                          }}
                          placeholder={`Key feature ${idx + 1}`}
                          className="flex-1 p-2 rounded-lg border border-stone-300 text-xs"
                        />
                        {bulletPoints.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setBulletPoints(bulletPoints.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 text-stone-400 hover:text-rose-600 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Images Upload Section */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      <span className="text-rose-600">*</span>
                      <span>Product Images (1 to 8 images, max 5 MB each, JPEG/PNG/WEBP)</span>
                    </label>
                    <span className="text-[11px] text-stone-500 font-mono">
                      {images.length}/8 uploaded
                    </span>
                  </div>

                  {isEditing && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                      Note: Uploading new image files will replace the existing set of product images.
                    </p>
                  )}

                  {/* Dropzone */}
                  <label className="border-2 border-dashed border-stone-300 hover:border-teal-700 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-stone-50/50">
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageFilesSelected}
                      className="hidden"
                    />
                    <UploadCloud className="w-8 h-8 text-stone-400 mb-2" />
                    <p className="font-bold text-stone-800 text-xs">
                      Click to browse or drag and drop image files
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Supported formats: JPEG, PNG, WEBP (Max 5 MB per file)
                    </p>
                  </label>

                  {/* Previews grid */}
                  {images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3 pt-2">
                      {images.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className="group relative rounded-xl border border-stone-200 overflow-hidden bg-stone-100 aspect-square flex items-center justify-center"
                        >
                          <img
                            src={imgUrl}
                            alt={`Preview ${idx}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-rose-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Remove image"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                          {idx === 0 && (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-stone-900/80 text-white text-[9px] font-bold rounded">
                              Main
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Video (optional) */}
                <div className="space-y-3 pt-4 border-t border-stone-200">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-stone-700" />
                      <span>Product Video</span>
                    </label>
                    {videoFile && (
                      <span className="text-[11px] font-mono text-stone-500">
                        New: {(videoFile.size / (1024 * 1024)).toFixed(2)} MB / 20 MB
                      </span>
                    )}
                  </div>

                  {/* Video Preview or Empty State */}
                  {videoPreview ? (
                    <div className="space-y-2">
                      <div className="rounded-lg overflow-hidden border border-stone-200 bg-black aspect-video max-h-52 w-full flex items-center justify-center">
                        <video
                          key={videoPreview}
                          src={videoPreview}
                          controls
                          muted
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex items-center flex-wrap gap-2 pt-1">
                        <label className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold cursor-pointer inline-flex items-center gap-1.5 text-xs transition-colors shadow-2xs">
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
                                setVideoError('Invalid video format. Only mp4, mov, or webm are allowed.');
                                return;
                              }

                              if (file.size > 20 * 1024 * 1024) {
                                setVideoError('Video file exceeds 20 MB size limit.');
                                return;
                              }

                              setVideoError('');
                              if (videoPreview && videoPreview.startsWith('blob:')) {
                                URL.revokeObjectURL(videoPreview);
                              }
                              setVideoFile(file);
                              setVideoPreview(URL.createObjectURL(file));
                            }}
                          />
                        </label>

                        {videoFile && (
                          <button
                            type="button"
                            onClick={() => {
                              if (videoPreview && videoPreview.startsWith('blob:')) {
                                URL.revokeObjectURL(videoPreview);
                              }
                              const originalVideo =
                                typeof initialProduct?.video === 'string'
                                  ? initialProduct.video
                                  : initialProduct?.video?.url || initialProduct?.video?.secure_url || '';
                              setVideoFile(null);
                              setVideoPreview(originalVideo);
                              setVideoError('');
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-stone-600 hover:text-stone-900 bg-stone-200/70 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
                          >
                            Undo
                          </button>
                        )}

                        {videoFile && (
                          <span className="text-[11px] text-stone-500 truncate max-w-[200px]">
                            {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-stone-500">No video added yet</p>
                      <label className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold cursor-pointer inline-flex items-center gap-1.5 text-xs transition-colors shadow-2xs">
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
                              setVideoError('Invalid video format. Only mp4, mov, or webm are allowed.');
                              return;
                            }

                            if (file.size > 20 * 1024 * 1024) {
                              setVideoError('Video file exceeds 20 MB size limit.');
                              return;
                            }

                            setVideoError('');
                            if (videoPreview && videoPreview.startsWith('blob:')) {
                              URL.revokeObjectURL(videoPreview);
                            }
                            setVideoFile(file);
                            setVideoPreview(URL.createObjectURL(file));
                          }}
                        />
                      </label>
                    </div>
                  )}

                  {videoError && (
                    <p className="text-[11px] text-rose-600 font-medium">{videoError}</p>
                  )}

                  <p className="text-[11px] text-stone-500 leading-relaxed">
                    Vertical 4:5, 9:16 ya 1:1, mp4 (H.264), 10-30 sec, max 20 MB. Product page par dikhega.
                  </p>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 3: PRODUCT DETAILS (Stored into specifications JSON object)  */}
            {/* ================================================================= */}
            {activeTab === 'DETAILS' && (
              <div className="space-y-6 max-w-4xl animate-fade-in">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Technical Specifications</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    All attributes here are saved as structured key-value specifications for the storefront.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Material</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                      placeholder="e.g. Silk, 18K Gold, Acrylic"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Color</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="e.g. Champagne Gold, Onyx Black"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Size / Form Factor</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      placeholder="e.g. Standard, 6 Inch, Large"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Part / Model Number</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={partNumber}
                      onChange={(e) => setPartNumber(e.target.value)}
                      placeholder="e.g. M-8890"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">HSN Code</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={hsnCode}
                      onChange={(e) => setHsnCode(e.target.value)}
                      placeholder="e.g. 711319"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Country of Origin</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={countryOfOrigin}
                      onChange={(e) => setCountryOfOrigin(e.target.value)}
                      placeholder="e.g. India"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Manufacturer</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={manufacturer}
                      onChange={(e) => setManufacturer(e.target.value)}
                      placeholder="Manufacturer Name"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Manufacturer Contact</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={manufacturerContact}
                      onChange={(e) => setManufacturerContact(e.target.value)}
                      placeholder="Email / Phone"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Packer Contact</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={packerContact}
                      onChange={(e) => setPackerContact(e.target.value)}
                      placeholder="Packer Contact Details"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Mounting / Installation</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={mountingType}
                      onChange={(e) => setMountingType(e.target.value)}
                      placeholder="e.g. Self-Adhesive, Wall Mount"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Orientation</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value)}
                      placeholder="e.g. Forward Facing, Landscape"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Pre-Printed Text</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={prePrintedText}
                      onChange={(e) => setPrePrintedText(e.target.value)}
                      placeholder="e.g. Restroom, Pull, Push"
                      className="w-full p-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                </div>

                {/* Dimensions and Weight */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-stone-50 rounded-xl border border-stone-200">
                  <div className="space-y-2">
                    <span className="font-bold text-xs text-stone-800">Item Dimensions</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="Length"
                        value={itemLength}
                        onChange={(e) => setItemLength(e.target.value)}
                        className="w-24 p-2 bg-white rounded border border-stone-300 text-xs"
                      />
                      <span>×</span>
                      <input
                        type="number"
                        placeholder="Width"
                        value={itemWidth}
                        onChange={(e) => setItemWidth(e.target.value)}
                        className="w-24 p-2 bg-white rounded border border-stone-300 text-xs"
                      />
                      <select
                        value={lengthUnit}
                        onChange={(e) => setLengthUnit(e.target.value)}
                        className="p-2 bg-white rounded border border-stone-300 text-xs"
                      >
                        <option value="cm">cm</option>
                        <option value="mm">mm</option>
                        <option value="inch">inch</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="font-bold text-xs text-stone-800">Item Weight</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="Weight"
                        value={itemWeight}
                        onChange={(e) => setItemWeight(e.target.value)}
                        className="w-24 p-2 bg-white rounded border border-stone-300 text-xs"
                      />
                      <select
                        value={weightUnit}
                        onChange={(e) => setWeightUnit(e.target.value)}
                        className="p-2 bg-white rounded border border-stone-300 text-xs"
                      >
                        <option value="g">g</option>
                        <option value="kg">kg</option>
                        <option value="ml">ml</option>
                        <option value="l">l</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 4: VARIATIONS (1 to 10 variants)                              */}
            {/* ================================================================= */}
            {activeTab === 'VARIATIONS' && (
              <div className="space-y-6 max-w-4xl animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-stone-900">Product Variations</h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Configure between 1 and 10 variant objects. Selling price is automatically calculated by the backend.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 bg-stone-100 px-3 py-1.5 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasVariations}
                        onChange={(e) => setHasVariations(e.target.checked)}
                        className="w-3.5 h-3.5 rounded text-teal-800 border-stone-300"
                      />
                      <span>Enable Multiple Variations</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!hasVariations) setHasVariations(true);
                        if (variationsList.length >= 10) {
                          toast.warning('Maximum 10 variations allowed per product.');
                          return;
                        }
                        setVariationsList([
                          ...variationsList,
                          {
                            id: `v-${Date.now()}-${variationsList.length + 1}`,
                            variantId: null,
                            size: '',
                            color: '',
                            mrp: mrpPrice,
                            yourPrice: yourPrice,
                            stock: quantity !== '' ? quantity : 10,
                            existingImages: [],
                            imageFiles: [],
                          },
                        ]);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Variation</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {variationsList.map((v, idx) => (
                    <div
                      key={v.id || idx}
                      className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3"
                    >
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-center">
                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase">Size</label>
                          <input
                            type="text"
                            value={v.size}
                            onChange={(e) => {
                              const updated = [...variationsList];
                              updated[idx].size = e.target.value;
                              setVariationsList(updated);
                            }}
                            placeholder="e.g. S, 100ml"
                            className="w-full p-2 bg-white rounded border border-stone-300 text-xs font-semibold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase">Color</label>
                          <input
                            type="text"
                            value={v.color}
                            onChange={(e) => {
                              const updated = [...variationsList];
                              updated[idx].color = e.target.value;
                              setVariationsList(updated);
                            }}
                            placeholder="e.g. Black"
                            className="w-full p-2 bg-white rounded border border-stone-300 text-xs font-semibold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase">MRP (₹)</label>
                          <input
                            type="number"
                            value={v.mrp}
                            onChange={(e) => {
                              const updated = [...variationsList];
                              updated[idx].mrp = e.target.value;
                              setVariationsList(updated);
                            }}
                            placeholder="999"
                            className="w-full p-2 bg-white rounded border border-stone-300 text-xs font-bold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase">Your Price (₹)</label>
                          <input
                            type="number"
                            value={v.yourPrice}
                            onChange={(e) => {
                              const updated = [...variationsList];
                              updated[idx].yourPrice = e.target.value;
                              setVariationsList(updated);
                            }}
                            placeholder="799"
                            className="w-full p-2 bg-white rounded border border-stone-300 text-xs font-bold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase">Stock</label>
                          <input
                            type="number"
                            value={v.stock}
                            onChange={(e) => {
                              const updated = [...variationsList];
                              updated[idx].stock = e.target.value;
                              setVariationsList(updated);
                            }}
                            placeholder="10"
                            className="w-full p-2 bg-white rounded border border-stone-300 text-xs font-bold"
                          />
                        </div>

                        <div className="flex justify-end pt-3 sm:pt-0">
                          {variationsList.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setVariationsList(variationsList.filter((_, i) => i !== idx))
                              }
                              className="p-2 text-stone-400 hover:text-rose-600 rounded cursor-pointer"
                              title="Remove variation"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-stone-200/80">
                        <VariantImageUploader
                          compact
                          existingImages={v.existingImages || []}
                          files={v.imageFiles || []}
                          onChange={(files) => {
                            setVariationsList((prev) =>
                              prev.map((row, rIdx) => (rIdx === idx ? { ...row, imageFiles: files } : row))
                            );
                          }}
                          onError={(msg) => toast.error(msg)}
                          disabled={isSubmitting}
                          label={`Variant #${idx + 1} Images`}
                          helperText={
                            isEditing && v.variantId
                              ? 'Saved variant images are shown above. Select JPG/PNG/WEBP files (max 5 MB each) to upload.'
                              : `Uploaded under variantImages_${idx} • JPG/PNG/WEBP (max 5 MB)`
                          }
                          uploadButtonLabel="Add Variant Images"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 5: OFFER & PRICING                                           */}
            {/* ================================================================= */}
            {activeTab === 'OFFER' && (
              <div className="space-y-6 max-w-4xl animate-fade-in">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">
                    Offer, Pricing &amp; GST
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Define MRP, Your Selling Price, Inventory Stock, and applicable statutory GST rate.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 bg-stone-50 rounded-2xl border border-stone-200">
                  {/* MRP */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      <span className="text-rose-600">*</span>
                      <span>Maximum Retail Price (MRP ₹)</span>
                    </label>
                    <input
                      type="number"
                      value={mrpPrice}
                      onChange={(e) => setMrpPrice(e.target.value)}
                      placeholder="e.g. 1499"
                      className="w-full p-2.5 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-900 focus:ring-1 focus:ring-teal-700"
                    />
                  </div>

                  {/* Your Price */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      <span className="text-rose-600">*</span>
                      <span>Your Price (₹)</span>
                    </label>
                    <input
                      type="number"
                      value={yourPrice}
                      onChange={(e) => setYourPrice(e.target.value)}
                      placeholder="e.g. 999"
                      className="w-full p-2.5 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-900 focus:ring-1 focus:ring-teal-700"
                    />
                    {Number(yourPrice) > Number(mrpPrice) && Number(mrpPrice) > 0 && (
                      <p className="text-[11px] text-rose-600 font-semibold">
                        Your Price cannot exceed MRP.
                      </p>
                    )}
                  </div>

                  {/* Stock Quantity */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      <span className="text-rose-600">*</span>
                      <span>Available Stock Units</span>
                    </label>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="e.g. 25"
                      className="w-full p-2.5 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-900 focus:ring-1 focus:ring-teal-700"
                    />
                  </div>
                </div>

                {/* Read-Only Computed Final Price */}
                <div className="p-4 bg-teal-50/50 rounded-xl border border-teal-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-teal-900 font-bold block">
                      Backend Calculated Final Price: ₹{computedDiscount.finalPrice}
                    </span>
                    <span className="text-stone-600 text-[11px]">
                      Discount Applied: ₹{computedDiscount.discountValue} ({computedDiscount.discountType})
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-teal-100 text-teal-800 rounded font-mono font-bold text-[10px]">
                    Read-Only
                  </span>
                </div>

                {/* GST Settings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 bg-stone-50 rounded-2xl border border-stone-200">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      <span className="text-rose-600">*</span>
                      <span>GST Rate (%)</span>
                    </label>
                    <select
                      value={gst}
                      onChange={(e) => setGst(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-800"
                    >
                      <option value="0">0% (Nil / Exempt)</option>
                      <option value="3">3% (Precious Metals)</option>
                      <option value="5">5% (Apparel / Essentials)</option>
                      <option value="12">12% (Standard Lower)</option>
                      <option value="18">18% (Standard General)</option>
                      <option value="28">28% (Luxury / Demerit)</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-6">
                    <label className="flex items-center gap-2.5 cursor-pointer font-bold text-stone-800 text-xs">
                      <input
                        type="checkbox"
                        checked={priceIncludesGst}
                        onChange={(e) => setPriceIncludesGst(e.target.checked)}
                        className="w-4 h-4 rounded text-teal-800 focus:ring-teal-700 border-stone-300"
                      />
                      <span>Price includes GST (MRP is inclusive of tax)</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Section Stepper: Previous / Next */}
            <div className="max-w-4xl pt-5 mt-6 border-t border-stone-200 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={!prevSection}
                onClick={() => prevSection && goToSection(prevSection.id)}
                className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                  prevSection
                    ? 'border-stone-300 bg-white hover:bg-stone-50 text-stone-700 cursor-pointer active:scale-95'
                    : 'border-stone-200 bg-stone-50 text-stone-300 cursor-not-allowed'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{prevSection ? `Previous: ${prevSection.label}` : 'Previous'}</span>
              </button>

              <span className="text-[11px] font-mono text-stone-400 hidden sm:inline">
                Step {currentSectionIndex + 1} of {modalSections.length}
              </span>

              {nextSection ? (
                <button
                  type="button"
                  onClick={() => goToSection(nextSection.id)}
                  className="px-5 py-2.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer active:scale-95"
                >
                  <span>Next: {nextSection.label}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSubmitListing(null)}
                  className="px-5 py-2.5 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer active:scale-95"
                >
                  <span>
                    {isEditing
                      ? initialProduct?.status === 'rejected'
                        ? 'Save & Resubmit'
                        : 'Save & Submit'
                      : 'Submit for Approval'}
                  </span>
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
          );
        })()}
      </div>

      {/* Discard Confirmation Dialog */}
      {showDiscardConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-stone-200">
            <h3 className="font-bold text-stone-900 text-sm">Discard unsaved changes?</h3>
            <p className="text-xs text-stone-600">
              You have unsaved changes in this listing. If you cancel now, your edits will be lost.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDiscardConfirm(false);
                  onClose();
                }}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Discard & Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Luxury Request Confirmation Dialog from Inside Edit Modal */}
      {showLuxuryModal && initialProduct && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 font-sans animate-fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-stone-200 animate-scale-up">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
                <h3 className="font-bold text-stone-900 text-sm font-serif">Request Luxury Store Induction</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowLuxuryModal(false)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Send <strong className="text-stone-900 font-bold">"{initialProduct.name}"</strong> to admin for the Luxury Store? Admin will review it.
            </p>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Craftsmanship Note / Message (Optional)
              </label>
              <textarea
                rows={3}
                value={luxuryMessageInput}
                onChange={(e) => setLuxuryMessageInput(e.target.value)}
                placeholder="Describe heritage, high-end materials, artisanal techniques..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowLuxuryModal(false)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingLuxury}
                onClick={handleRequestLuxuryFromModal}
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
    </div>
  );
};

export default VendorProductListingModal;
