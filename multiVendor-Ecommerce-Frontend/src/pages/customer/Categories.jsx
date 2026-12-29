// src/pages/customer/Categories.jsx
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  SlidersHorizontal,
  Filter,
  X,
  CheckCircle2,
  ChevronDown,
  ShoppingBag,
  Zap,
  RotateCcw,
  Search,
  Layers,
  Tag,
  Loader2,
} from 'lucide-react';
import ProductCard from '../../components/customer/ProductCard';
import { extractMediaUrl } from '../../components/common/CategoryMedia';
import { getProductImage } from '../../utils/productImage';
import { customerApi } from '../../redux/customer/customerApi';
import {
  fetchAllBestSellersByType,
  getProductSoldCount,
  isProductForStore,
  mapBestSellingProduct,
} from '../../utils/bestSellingMapper';
import { formatCurrency } from '../../utils/formatters';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import {
  fetchCustomerCategories,
  fetchCategorySubcategories,
  fetchProducts,
  fetchFeaturedProducts,
} from '../../redux/customer/customerSlice';

const isMongoObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || '').trim());

/**
 * Helper to build an infinite marquee track by duplicating items until min length,
 * then duplicating the entire array so translateX(0) to translateX(-50%) loops seamlessly.
 */
const makeInfiniteTrack = (items, minItems = 12) => {
  if (!Array.isArray(items) || items.length === 0) return [];
  let base = [...items];
  while (base.length < minItems) {
    base = [...base, ...items];
  }
  return [...base, ...base];
};

/**
 * Strips category name from subcategory name if present (case-insensitive).
 * e.g. "Matte Lipstick" -> "Matte" when category is "lipstick".
 * Falls back to original name if stripping leaves an empty string.
 */
const getCleanSubcategoryName = (subName, catName) => {
  if (!subName || typeof subName !== 'string') return '';
  if (!catName || typeof catName !== 'string' || catName === 'All Products') return subName.trim();

  const cleanCat = catName.trim().replace(/s$/i, '').replace(/[-_]/g, ' ');
  const regex = new RegExp(`\\b${cleanCat}s?\\b`, 'gi');
  const stripped = subName.replace(regex, '').replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
  return stripped.length > 0 ? stripped : subName.trim();
};

// Comprehensive Category Definitions Fallback
const DEFAULT_CATEGORY_TABS = [
  { id: 'all', label: 'All Products' },
  { id: 'featured', label: 'Featured Category', isFeaturedCategory: true },
  { id: 'dresses', label: 'Dresses & Gowns' },
  { id: 'bags', label: 'Luxury Bags' },
  { id: 'perfumes', label: 'Perfumes & Scents' },
  { id: 'jewellery', label: 'Fine Jewellery' },
  { id: 'watches', label: 'Haute Horology' },
  { id: 'makeup', label: 'Couture Makeup' },
  { id: 'haircare', label: 'Hair Care' },
  { id: 'eyecare', label: 'Eye Care' },
  { id: 'skincare', label: 'Skincare' },
  { id: 'heels', label: 'Designer Heels' },
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'eyewear', label: 'Eyewear' },
  { id: 'wallets', label: 'Wallets' },
  { id: 'bottomwear', label: 'Bottomwear' },
  { id: 'sale', label: 'Sale Archive' },
];


const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured / Curated', short: 'Featured' },
  { value: 'high-to-low', label: 'Price: High to Low', short: 'Price: High' },
  { value: 'low-to-high', label: 'Price: Low to High', short: 'Price: Low' },
  { value: 'bestseller', label: 'Bestsellers First', short: 'Bestseller' },
];

// Price Range Presets
const PRICE_PRESETS = [
  { id: 'all', label: 'All Prices', min: 0, max: Infinity },
  { id: 'under-25k', label: 'Under ₹25,000', min: 0, max: 25000 },
  { id: '25k-100k', label: '₹25,000 - ₹1,00,000', min: 25000, max: 100000 },
  { id: '100k-300k', label: '₹1,00,000 - ₹3,00,000', min: 100000, max: 300000 },
  { id: 'above-300k', label: 'Above ₹3,00,000', min: 300000, max: Infinity },
];

// Helper to normalize any product object (backend MongoDB or local static)
const normalizeProduct = (p) => {
  if (!p) return null;
  const id = p._id || p.id;
  const defaultVar = p.defaultVariant || (Array.isArray(p.variants) ? p.variants[0] : null) || {};
  const price = p.price ?? defaultVar.sellingPrice ?? defaultVar.price ?? 0;
  const originalPrice = p.originalPrice ?? p.mrp ?? defaultVar.mrp ?? null;
  const resolveImg = (item) => {
    if (!item) return null;
    if (typeof item === 'string') return item;
    if (typeof item === 'object' && item.url) return item.url;
    return null;
  };

  const image =
    getProductImage(p) ||
    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';
  const categoryName = typeof p.category === 'object' ? p.category?.name : p.category;
  const subCategoryName = typeof p.subCategory === 'object' ? p.subCategory?.name : p.subCategory;
  const categoryId = typeof p.category === 'object' ? p.category?._id : (p.categoryId || '');
  const subCategoryId = typeof p.subCategory === 'object' ? p.subCategory?._id : (p.subCategoryId || '');
  const variantId = defaultVar._id || defaultVar.id || p.variantId || id;
  const isExplicitVendor = Boolean(
    p.isVendorProduct ||
    p.owner === 'vendor' ||
    p.createdBy === 'vendor' ||
    p.created_by === 'vendor' ||
    (p.vendor && (typeof p.vendor === 'object' || typeof p.vendor === 'string')) ||
    p.vendorId ||
    p.brand === 'VendorBrand'
  );
  const isExplicitAdmin = Boolean(
    p.isAdminProduct ||
    p.owner === 'admin' ||
    p.createdBy === 'admin' ||
    p.source === 'admin' ||
    p.isStoreProduct
  );
  const isVendor = !isExplicitAdmin && isExplicitVendor;
  const isAdmin = isExplicitAdmin || !isVendor;

  return {
    ...p,
    id,
    _id: id,
    name: p.name || p.title || 'Luxury Product',
    brand: p.brand || p.designer || categoryName || (isVendor ? 'Vendor Atelier' : 'Exclusive Atelier'),
    price,
    numericPrice: price,
    originalPrice,
    mrp: originalPrice,
    image,
    images: p.images?.length ? p.images : defaultVar.images?.length ? defaultVar.images : [image],
    category: categoryName || p.category || '',
    subCategory: subCategoryName || p.subCategory || '',
    categoryId: String(categoryId || ''),
    subCategoryId: String(subCategoryId || ''),
    variantId,
    type: p.type || p.gender || p.specifications?.Type || 'men',
    gender: p.gender || p.type || p.specifications?.Gender || 'men',
    isAdminProduct: isAdmin,
    isVendorProduct: isVendor,
    owner: isAdmin ? 'admin' : 'vendor',
    isLuxury: Boolean(
      p.isLuxury === true ||
      String(p.storeType || '').toLowerCase() === 'luxury' ||
      String(p.luxuryStatus || '').toLowerCase() === 'approved'
    ),
    isBestseller: Boolean(p.isBestseller || p.badgeType === 'BEST SELLER'),
    badgeType: p.badgeType || (Boolean(p.isLuxury === true || String(p.storeType || '').toLowerCase() === 'luxury') ? 'EXCLUSIVE' : (p.isFeatured ? 'FEATURED' : (isVendor ? 'VENDOR DROP' : null))),
  };
};

export const Categories = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { requireAuth } = useRequireAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Redux Store Selectors
  const reduxCategories = useAppSelector((state) => state.customer.categories) || [];
  const reduxProducts = useAppSelector((state) => state.customer.products) || [];
  const reduxFeaturedProducts = useAppSelector((state) => state.customer.featuredProducts) || [];
  const subcategoriesByCategory = useAppSelector((state) => state.customer.subcategoriesByCategory) || {};
  const loading = useAppSelector((state) => state.customer.loading);

  // Read URL Query Parameters
  const initialCategory =
    searchParams.get('categoryId') ||
    searchParams.get('category') ||
    searchParams.get('vertical') ||
    'all';
  const initialSubCategory = searchParams.get('subCategoryId') || searchParams.get('subCategory') || '';
  const initialLuxury = searchParams.get('luxury') === 'true' || searchParams.get('isLuxury') === 'true';
  const initialBestseller = searchParams.get('bestseller') === 'true' || searchParams.get('isBestseller') === 'true';
  const initialSort = searchParams.get('sort') || 'featured';
  const initialSearch = searchParams.get('q') || searchParams.get('search') || '';

  // Local States
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [activeSubCategory, setActiveSubCategory] = useState(initialSubCategory);
  const [isLuxuryOnly, setIsLuxuryOnly] = useState(initialLuxury);
  const [isBestsellerOnly, setIsBestsellerOnly] = useState(initialBestseller);
  const [selectedPricePreset, setSelectedPricePreset] = useState('all');
  const [customMinPrice, setCustomMinPrice] = useState('');
  const [customMaxPrice, setCustomMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState(initialSort);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(false);
  const [bestSellerProducts, setBestSellerProducts] = useState([]);
  const [bestSellersLoading, setBestSellersLoading] = useState(false);
  const [isSubcategoryPanelOpen, setIsSubcategoryPanelOpen] = useState(
    () => Boolean(initialCategory && initialCategory !== 'all')
  );
  const subcategoryCacheRef = useRef({});
  const categoryScrollRef = useRef(null);
  const selectedCatRef = useRef(null);
  const fetchedRef = useRef(false);

  // Build unified dynamic Category Tabs combining backend + presets
  // Keeps ALL store-mode category pills visible in the exact same order regardless of active category/product filter
  const categoryTabs = useMemo(() => {
    const tabs = [{ id: 'all', label: 'All Products', _id: null }];
    const seenNames = new Set(['all products', 'all']);

    // Backend Categories from Admin
    (reduxCategories || []).forEach((cat) => {
      const name = cat.name || cat.title || '';
      const cleanName = name.toLowerCase().trim();
      const id = String(cat._id || cat.id || cat.slug || cleanName);

      // Strict classic vs luxury separation
      const catType = String(cat.type || (cat.isLuxury ? 'luxury' : '')).toLowerCase().trim();
      if (isLuxuryOnly && catType === 'classic') {
        return;
      }
      if (!isLuxuryOnly && (catType === 'luxury' || cat.isLuxury === true)) {
        return;
      }

      if (cleanName && !seenNames.has(cleanName)) {
        seenNames.add(cleanName);
        tabs.push({
          id,
          _id: cat._id || cat.id,
          label: name,
          slug: cat.slug || cleanName,
          image: cat.image,
          isBackend: true,
        });
      }
    });

    // Default presets only when backend categories have not loaded
    if ((reduxCategories || []).length === 0) {
      DEFAULT_CATEGORY_TABS.forEach((def) => {
        const cleanName = def.label.toLowerCase().trim();
        if (!seenNames.has(cleanName) && !seenNames.has(def.id)) {
          seenNames.add(cleanName);
          tabs.push(def);
        }
      });
    }

    return tabs;
  }, [reduxCategories, isLuxuryOnly]);

  // Find currently active category tab definition (only match 'all' when activeCategory === 'all')
  const currentCategoryTab = useMemo(() => {
    if (!activeCategory || activeCategory === 'all') {
      return categoryTabs[0];
    }
    const target = String(activeCategory).toLowerCase().trim();
    return (
      categoryTabs.find(
        (c) =>
          c.id !== 'all' &&
          (String(c.id).toLowerCase() === target ||
            (c._id && String(c._id).toLowerCase() === target) ||
            String(c.slug || '').toLowerCase() === target ||
            String(c.label).toLowerCase().trim() === target)
      ) || null
    );
  }, [categoryTabs, activeCategory]);

  // List of active subcategories for the selected category with local caching by category ID
  const currentSubcategories = useMemo(() => {
    const catId = currentCategoryTab?._id ? String(currentCategoryTab._id) : '';
    if (!catId) return [];

    const reduxList = subcategoriesByCategory[catId];
    if (Array.isArray(reduxList)) {
      subcategoryCacheRef.current[catId] = reduxList;
      return reduxList;
    }

    const cachedList = subcategoryCacheRef.current[catId];
    if (Array.isArray(cachedList)) {
      return cachedList;
    }

    return [];
  }, [currentCategoryTab?._id, subcategoriesByCategory]);

  // Dynamic Page Title showing Category and Active Subcategory
  const pageTitle = useMemo(() => {
    const urlCatName = searchParams.get('category') || searchParams.get('vertical') || '';
    const catName =
      currentCategoryTab?.label ||
      urlCatName ||
      (activeCategory !== 'all' ? activeCategory : 'All Products');
    if (!activeSubCategory) return catName;
    const subObj = currentSubcategories.find(
      (s) =>
        String(s._id || s.id) === String(activeSubCategory) ||
        String(s.name || '').toLowerCase() === String(activeSubCategory).toLowerCase()
    );
    const urlSubName = searchParams.get('subCategory') || '';
    const subName =
      subObj?.name ||
      subObj?.title ||
      urlSubName ||
      (!isMongoObjectId(activeSubCategory) ? activeSubCategory : '');
    return subName ? `${catName} / ${subName}` : catName;
  }, [currentCategoryTab, activeCategory, activeSubCategory, currentSubcategories, searchParams]);

  // 1. Fetch Categories & Initial Products from Backend on Mount (guarded against duplicate mount calls)
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    dispatch(fetchCustomerCategories());
    const isLux = searchParams.get('luxury') === 'true' || searchParams.get('isLuxury') === 'true';
    const initialParams = { page: 1, limit: 50 };
    if (isLux) {
      initialParams.type = 'luxury';
    } else {
      initialParams.type = 'classic';
    }
    console.log('[Categories Mount] Fetching products with params:', initialParams);
    dispatch(fetchProducts(initialParams));
    dispatch(fetchFeaturedProducts());
  }, [dispatch, searchParams]);

  // 1b. Fetch Products specifically filtered by Category & SubCategory on filter change
  useEffect(() => {
    const rawCatId = currentCategoryTab?._id || (isMongoObjectId(activeCategory) ? activeCategory : undefined);
    const rawSubId = activeSubCategory && isMongoObjectId(activeSubCategory) ? activeSubCategory : undefined;

    const params = { page: 1, limit: 50 };
    if (isLuxuryOnly) {
      params.type = 'luxury';
    } else {
      params.type = 'classic';
    }
    if (rawCatId) {
      params.categoryId = rawCatId;
      params.category = rawCatId;
    } else if (activeCategory && activeCategory !== 'all') {
      params.category = activeCategory;
    }
    if (rawSubId) {
      params.subCategoryId = rawSubId;
    }

    console.log('[Categories Filter] Fetching products with params:', params);
    dispatch(fetchProducts(params));
  }, [activeCategory, activeSubCategory, currentCategoryTab?._id, isLuxuryOnly, dispatch]);

  // 2. Fetch Subcategories when activeCategory changes if it has a MongoDB ID (cached via Redux & Ref to prevent duplicate calls)
  const currentCategoryIdStr = currentCategoryTab?._id ? String(currentCategoryTab._id) : '';

  useEffect(() => {
    if (!currentCategoryIdStr || currentCategoryIdStr === 'all') {
      setSubcategoriesLoading(false);
      return;
    }

    // If already in ref cache or Redux store, use cached data and don't re-fetch
    if (subcategoryCacheRef.current[currentCategoryIdStr] || subcategoriesByCategory[currentCategoryIdStr]) {
      setSubcategoriesLoading(false);
      return;
    }

    setSubcategoriesLoading(true);
    let isSubscribed = true;

    dispatch(fetchCategorySubcategories(currentCategoryIdStr))
      .then((res) => {
        if (!isSubscribed) return;
        const fetchedData = res?.payload?.data || res?.payload;
        const list = Array.isArray(fetchedData?.subcategories)
          ? fetchedData.subcategories
          : Array.isArray(fetchedData?.data)
            ? fetchedData.data
            : Array.isArray(fetchedData)
              ? fetchedData
              : [];
        if (list.length > 0) {
          subcategoryCacheRef.current[currentCategoryIdStr] = list;
        }
      })
      .finally(() => {
        if (isSubscribed) {
          setSubcategoriesLoading(false);
        }
      });

    return () => {
      isSubscribed = false;
    };
  }, [currentCategoryIdStr, dispatch]);

  // 1c. Fetch live best sellers from GET /api/products/best-selling when Bestseller filter or Bestsellers First sort is active
  useEffect(() => {
    if (!isBestsellerOnly && sortBy !== 'bestseller') {
      return undefined;
    }

    let alive = true;
    const storeType = isLuxuryOnly ? 'luxury' : 'classic';
    setBestSellersLoading(true);

    fetchAllBestSellersByType(storeType, customerApi.getBestSellingProducts)
      .then((rawItems) => {
        if (!alive) return;
        const soldItems = rawItems
          .filter((item) => isProductForStore(item, storeType) && getProductSoldCount(item) > 0)
          .map((item, rankIdx) => {
            const mapped = mapBestSellingProduct(item, storeType, { isBestSeller: true });
            const normalized = normalizeProduct({
              ...item,
              ...mapped,
              badgeType: 'BEST SELLER',
              isBestseller: true,
            });
            return normalized ? { ...normalized, bestSellerRank: rankIdx } : null;
          })
          .filter(Boolean);
        setBestSellerProducts(soldItems);
      })
      .catch((err) => {
        console.warn('[Categories] Failed to load best selling products:', err);
        if (alive) setBestSellerProducts([]);
      })
      .finally(() => {
        if (alive) setBestSellersLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [isBestsellerOnly, sortBy, isLuxuryOnly]);

  // Scroll selected pill horizontally within the pill strip only when clipped (no vertical page jump)
  useEffect(() => {
    const container = categoryScrollRef.current;
    const target = selectedCatRef.current;
    if (!container || !target) return;
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    if (tRect.left < cRect.left) {
      container.scrollBy({ left: tRect.left - cRect.left - 12, behavior: 'smooth' });
    } else if (tRect.right > cRect.right) {
      container.scrollBy({ left: tRect.right - cRect.right + 12, behavior: 'smooth' });
    }
  }, [activeCategory, categoryTabs.length]);

  // Sync state when URL params change (including refresh and browser Back/Forward)
  useEffect(() => {
    const cat =
      searchParams.get('categoryId') ||
      searchParams.get('category') ||
      searchParams.get('vertical') ||
      'all';
    setActiveCategory(cat);

    const sub = searchParams.get('subCategoryId') || searchParams.get('subCategory') || '';
    setActiveSubCategory(sub);
    if (cat && cat !== 'all') {
      setIsSubcategoryPanelOpen(true);
    } else {
      setIsSubcategoryPanelOpen(false);
    }

    const isLux = searchParams.get('luxury') === 'true' || searchParams.get('isLuxury') === 'true';
    setIsLuxuryOnly(isLux);

    const isBest = searchParams.get('bestseller') === 'true' || searchParams.get('isBestseller') === 'true';
    setIsBestsellerOnly(isBest);

    const s = searchParams.get('sort') || 'featured';
    setSortBy(s);

    const q = searchParams.get('q') || searchParams.get('search') || '';
    setSearchQuery(q);
  }, [searchParams]);

  // Update URL params helper (pushes history entry so browser Back restores previous selection)
  const updateParams = (newParams) => {
    const updated = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([k, v]) => {
      if (
        v === null ||
        v === undefined ||
        v === '' ||
        (k === 'category' && v === 'all') ||
        (k === 'vertical' && v === 'all')
      ) {
        updated.delete(k);
      } else {
        updated.set(k, String(v));
      }
    });
    setSearchParams(updated);
  };

  // Category matcher helper
  const matchCategory = (prodCategory, prodCatId, target, prod = null) => {
    if (!target || target === 'all') return true;
    if (prodCatId && String(prodCatId) === String(target)) return true;

    const catStr = (prodCategory || '').toLowerCase();
    const tgt = target.toLowerCase();

    if (tgt === 'women' || tgt === "women's") {
      return (
        (prod?.type && prod.type.toLowerCase() === 'women') ||
        (prod?.gender && prod.gender.toLowerCase() === 'women') ||
        catStr.includes('women') ||
        catStr.includes('dress') ||
        catStr.includes('gown') ||
        catStr.includes('heel') ||
        catStr.includes('lip')
      );
    }
    if (tgt === 'men' || tgt === "men's") {
      return (
        (prod?.type && prod.type.toLowerCase() === 'men') ||
        (prod?.gender && prod.gender.toLowerCase() === 'men') ||
        catStr.includes('men') ||
        catStr.includes('suit') ||
        catStr.includes('oxford') ||
        catStr.includes('blazer')
      );
    }
    if (tgt === 'other' || tgt === 'unisex') {
      return (
        (prod?.type && (prod.type.toLowerCase() === 'other' || prod.type.toLowerCase() === 'unisex')) ||
        (prod?.gender && (prod.gender.toLowerCase() === 'other' || prod.gender.toLowerCase() === 'unisex'))
      );
    }
    if (tgt === 'dresses' || tgt === 'dress') {
      return catStr.includes('dress') || catStr.includes('gown') || catStr.includes('couture');
    }
    if (tgt === 'bags' || tgt === 'bag' || tgt === 'handbags' || tgt === 'luxury bags') {
      return (
        catStr.includes('bag') ||
        catStr.includes('leather') ||
        (prod?.subCategory && String(prod.subCategory).toLowerCase().includes('bag')) ||
        (prod?.name && String(prod.name).toLowerCase().includes('bag'))
      );
    }
    if (tgt === 'perfumes' || tgt === 'perfume' || tgt === 'scents') {
      return catStr.includes('perfume') || catStr.includes('scent') || catStr.includes('extrait');
    }
    if (tgt === 'jewellery' || tgt === 'jewelry') {
      return catStr.includes('jewel') || catStr.includes('ring') || catStr.includes('necklace') || catStr.includes('bracelet');
    }
    if (tgt === 'watches' || tgt === 'watch') {
      return catStr.includes('watch') || catStr.includes('horology') || catStr.includes('chronograph');
    }
    if (tgt === 'makeup') {
      return catStr.includes('makeup') || catStr.includes('lip') || catStr.includes('beauty');
    }
    if (tgt === 'haircare' || tgt === 'hair') return catStr.includes('hair');
    if (tgt === 'eyecare' || tgt === 'eye') return catStr.includes('eye');
    if (tgt === 'skincare') return catStr.includes('skincare') || catStr.includes('serum') || catStr.includes('moisturizer');
    if (tgt === 'heels' || tgt === 'heel') return catStr.includes('heel') || catStr.includes('pump') || catStr.includes('sandal');
    if (tgt === 'sneakers' || tgt === 'sneaker') return catStr.includes('sneaker') || catStr.includes('trainer');
    if (tgt === 'eyewear') return catStr.includes('eyewear') || catStr.includes('sunglass');
    if (tgt === 'wallets' || tgt === 'wallet') return catStr.includes('wallet') || catStr.includes('card');
    if (tgt === 'bottomwear') return catStr.includes('bottom') || catStr.includes('trouser') || catStr.includes('pant');
    if (tgt === 'featured' || tgt === 'featured category') {
      return Boolean(prodCatId === 'featured' || catStr.includes('featured'));
    }
    if (tgt === 'sale') return true;

    return catStr.includes(tgt);
  };

  // Subcategory matcher helper
  const matchSubCategory = (prodSubCat, prodSubCatId, target) => {
    if (!target) return true;
    if (prodSubCatId && String(prodSubCatId) === String(target)) return true;
    const subStr = (prodSubCat || '').toLowerCase();
    const tgt = target.toLowerCase();
    return subStr.includes(tgt);
  };

  // Normalize all live backend products (no dummy ALL_PRODUCTS data)
  // USER REQUIREMENT: Admin products MUST be placed first on top, followed by Vendor products!
  const allNormalizedProducts = useMemo(() => {
    const bestSellerRankById = new Map(
      bestSellerProducts.map((bp, idx) => [String(bp.id || bp._id), idx])
    );

    const normalizedRedux = (reduxProducts || []).map(normalizeProduct).filter(Boolean);
    const normalizedFeatured = (reduxFeaturedProducts || []).map((p) =>
      normalizeProduct({ ...p, isFeatured: true, category: p.category || 'Featured Category' })
    ).filter(Boolean);

    const seenIds = new Set(normalizedRedux.map((p) => String(p.id)));
    const merged = [...normalizedRedux];

    normalizedFeatured.forEach((fp) => {
      if (!seenIds.has(String(fp.id))) {
        seenIds.add(String(fp.id));
        merged.push(fp);
      }
    });

    const enriched = merged.map((p) => {
      const rank = bestSellerRankById.get(String(p.id));
      if (rank !== undefined) {
        return { ...p, isBestseller: true, bestSellerRank: rank, badgeType: p.badgeType || 'BEST SELLER' };
      }
      return { ...p, isBestseller: false };
    });

    // Separate and prioritize: ALL Admin products first, then Vendor products
    const adminProducts = enriched.filter((p) => p.isAdminProduct);
    const vendorProducts = enriched.filter((p) => p.isVendorProduct);

    return [...adminProducts, ...vendorProducts];
  }, [reduxProducts, reduxFeaturedProducts, bestSellerProducts]);

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    // When Bestseller filter is active, source directly from GET /api/products/best-selling (soldCount > 0, backend order)
    let result = isBestsellerOnly ? [...bestSellerProducts] : [...allNormalizedProducts];

    // 1. Category Filter
    if (activeCategory && activeCategory !== 'all') {
      const catTarget = currentCategoryTab?._id || currentCategoryTab?.label || activeCategory;
      if (activeCategory === 'sale') {
        result = result.filter(
          (p) => p.badgeType === 'PRICE DROP' || (p.originalPrice && p.originalPrice > p.price)
        );
      } else {
        result = result.filter((p) =>
          matchCategory(p.category, p.categoryId, catTarget, p) ||
          matchCategory(p.category, p.categoryId, currentCategoryTab?.label, p) ||
          matchCategory(p.category, p.categoryId, activeCategory, p)
        );
      }
    }

    // 2. Subcategory Filter
    if (activeSubCategory) {
      result = result.filter((p) =>
        matchSubCategory(p.subCategory, p.subCategoryId, activeSubCategory)
      );
    }

    // 3. Luxury Store Filter (Strict Classic vs Luxury separation)
    if (isLuxuryOnly) {
      // Luxury storefront: strictly products where isLuxury is true or storeType is luxury, and approved
      result = result.filter((p) => {
        const isLux = Boolean(p.isLuxury === true || String(p.storeType || '').toLowerCase() === 'luxury');
        const isApproved = p.status ? String(p.status).toLowerCase() === 'approved' : true;
        return isLux && isApproved;
      });
    } else {
      // Classic storefront: strictly products that are NOT luxury, and approved
      result = result.filter((p) => {
        const isLux = Boolean(p.isLuxury === true || String(p.storeType || '').toLowerCase() === 'luxury');
        const isApproved = p.status ? String(p.status).toLowerCase() === 'approved' : true;
        return !isLux && isApproved;
      });
    }

    // 5. Price Filter
    const minVal = customMinPrice !== '' ? Number(customMinPrice) : null;
    const maxVal = customMaxPrice !== '' ? Number(customMaxPrice) : null;

    if (minVal !== null && !isNaN(minVal)) {
      result = result.filter((p) => (p.price ?? 0) >= minVal);
    }
    if (maxVal !== null && !isNaN(maxVal)) {
      result = result.filter((p) => (p.price ?? 0) <= maxVal);
    }

    if (selectedPricePreset !== 'all' && minVal === null && maxVal === null) {
      const preset = PRICE_PRESETS.find((pr) => pr.id === selectedPricePreset);
      if (preset) {
        result = result.filter((p) => {
          const pr = p.price ?? 0;
          return pr >= preset.min && pr <= preset.max;
        });
      }
    }

    // 6. Search Text Filter
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.brand.toLowerCase().includes(query) ||
          (p.description && p.description.toLowerCase().includes(query)) ||
          (p.category && p.category.toLowerCase().includes(query)) ||
          (p.subCategory && p.subCategory.toLowerCase().includes(query))
      );
    }

    // 7. Sorting Logic
    if (sortBy === 'low-to-high') {
      result.sort((a, b) => {
        if (!isBestsellerOnly) {
          if (a.isAdminProduct && !b.isAdminProduct) return -1;
          if (!a.isAdminProduct && b.isAdminProduct) return 1;
        }
        return (a.price ?? 0) - (b.price ?? 0);
      });
    } else if (sortBy === 'high-to-low') {
      result.sort((a, b) => {
        if (!isBestsellerOnly) {
          if (a.isAdminProduct && !b.isAdminProduct) return -1;
          if (!a.isAdminProduct && b.isAdminProduct) return 1;
        }
        return (b.price ?? 0) - (a.price ?? 0);
      });
    } else if (sortBy === 'bestseller') {
      const bestRankMap = new Map(
        bestSellerProducts.map((bp, idx) => [String(bp.id || bp._id), idx])
      );
      result.sort((a, b) => {
        const rA = bestRankMap.get(String(a.id || a._id));
        const rB = bestRankMap.get(String(b.id || b._id));
        if (rA !== undefined && rB !== undefined) return rA - rB;
        if (rA !== undefined) return -1;
        if (rB !== undefined) return 1;
        if (a.isAdminProduct && !b.isAdminProduct) return -1;
        if (!a.isAdminProduct && b.isAdminProduct) return 1;
        return (a.rank || 99) - (b.rank || 99);
      });
    } else if (!isBestsellerOnly) {
      // Default / Featured sort: Admin products strictly first, then rank (skip when Bestseller filter is on to preserve backend order)
      result.sort((a, b) => {
        if (a.isAdminProduct && !b.isAdminProduct) return -1;
        if (!a.isAdminProduct && b.isAdminProduct) return 1;
        return (a.rank || 99) - (b.rank || 99);
      });
    }

    return result;
  }, [
    allNormalizedProducts,
    bestSellerProducts,
    activeCategory,
    activeSubCategory,
    currentCategoryTab,
    isLuxuryOnly,
    isBestsellerOnly,
    selectedPricePreset,
    customMinPrice,
    customMaxPrice,
    searchQuery,
    sortBy,
  ]);

  // STABLE PAGINATION: Maintains Admin products first, vendor products continuing
  const PAGE_SIZE = 24;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    activeCategory,
    activeSubCategory,
    isLuxuryOnly,
    isBestsellerOnly,
    selectedPricePreset,
    customMinPrice,
    customMaxPrice,
    searchQuery,
    sortBy,
  ]);

  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, currentPage]);

  // Handlers for User Actions
  const handleCategoryChange = (catTab) => {
    const catId = typeof catTab === 'object' ? (catTab._id || catTab.id || 'all') : (catTab || 'all');
    const catName =
      typeof catTab === 'object'
        ? (catTab.label || catTab.name || catId)
        : String(catId);
    const isSameCategory =
      currentCategoryTab &&
      ((currentCategoryTab.id && String(currentCategoryTab.id) === String(catTab?.id ?? catId)) ||
        (currentCategoryTab._id && catTab?._id && String(currentCategoryTab._id) === String(catTab._id)));

    if (isSameCategory) {
      // Clicking the selected category again keeps it selected (and keeps subcategories visible if present)
      if (catId !== 'all') {
        setIsSubcategoryPanelOpen(true);
      }
      return;
    }

    setActiveCategory(catId);
    setActiveSubCategory(''); // Reset previous subcategory selection when category changes
    setIsSubcategoryPanelOpen(Boolean(catId && catId !== 'all'));
    updateParams({
      category: catId === 'all' ? '' : catName,
      categoryId: catId === 'all' ? '' : (typeof catTab === 'object' && catTab._id ? catTab._id : ''),
      vertical: '',
      subCategory: '',
      subCategoryId: '',
    });
  };

  const handleSubCategoryChange = (sub) => {
    const isClearing = !sub;
    const subIdVal = !isClearing && typeof sub === 'object' ? (sub._id || sub.id || '') : '';
    const subNameVal = !isClearing && typeof sub === 'object' ? (sub.name || sub.title || subIdVal) : String(sub || '');
    const targetVal = subIdVal || subNameVal;
    const isSame = activeSubCategory && String(activeSubCategory).toLowerCase() === String(targetVal).toLowerCase();
    const nextSub = isClearing || isSame ? '' : targetVal;
    setActiveSubCategory(nextSub);
    updateParams({
      subCategory: nextSub ? subNameVal : '',
      subCategoryId: nextSub ? subIdVal : '',
    });
  };

  const handleLuxuryToggle = () => {
    const nextVal = !isLuxuryOnly;
    setIsLuxuryOnly(nextVal);
    updateParams({ luxury: nextVal ? 'true' : '' });
  };

  const handleBestsellerToggle = () => {
    const nextVal = !isBestsellerOnly;
    setIsBestsellerOnly(nextVal);
    updateParams({ bestseller: nextVal ? 'true' : '' });
  };

  const handleSortChange = (e) => {
    const val = e.target.value;
    setSortBy(val);
    updateParams({ sort: val });
  };

  const handleResetFilters = () => {
    setActiveCategory('all');
    setActiveSubCategory('');
    setIsSubcategoryPanelOpen(false);
    setIsLuxuryOnly(false);
    setIsBestsellerOnly(false);
    setSelectedPricePreset('all');
    setCustomMinPrice('');
    setCustomMaxPrice('');
    setSearchQuery('');
    setSortBy('featured');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const handleBuyNow = (product, normalized) => {
    requireAuth(() => {
      const item = normalized || product;
      dispatch(
        addToCart({
          id: item.id || item._id,
          _id: item._id || item.id,
          productId: item.productId || item._id || item.id,
          variantId: item.variantId || item.defaultVariant?._id || item.defaultVariant?.id || item.variants?.[0]?._id,
          defaultVariant: item.defaultVariant,
          name: item.name,
          price: item.price ?? item.numericPrice ?? item.defaultVariant?.sellingPrice ?? 0,
          image: item.image,
          brand: item.brand,
          vendorId: item.vendorId || item.vendor?._id,
          vendorName: item.vendor?.companyName || item.vendorName,
        })
      );
      navigate('/customer/checkout');
    }, {
      message: 'Please log in to purchase this item.',
    });
  };

  // Determine active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (activeCategory !== 'all') count++;
    if (activeSubCategory) count++;
    if (isLuxuryOnly) count++;
    if (isBestsellerOnly) count++;
    if (selectedPricePreset !== 'all' || customMinPrice !== '' || customMaxPrice !== '') count++;
    if (searchQuery.trim() !== '') count++;
    return count;
  }, [
    activeCategory,
    activeSubCategory,
    isLuxuryOnly,
    isBestsellerOnly,
    selectedPricePreset,
    customMinPrice,
    customMaxPrice,
    searchQuery,
  ]);

  const hasActiveFilters = activeFiltersCount > 0;

  // Render Filter Sidebar
  const renderFilterSidebar = (isInsideGrid = true) => (
    <aside
      className={`${isInsideGrid
        ? 'col-span-2 sm:col-span-2 md:col-span-3 lg:col-span-1 lg:row-span-2 self-start w-full'
        : 'w-full lg:w-64 xl:w-72 shrink-0'
        } bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-xs space-y-6 animate-in fade-in duration-200`}
    >
      {/* Filter Sidebar Header */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-100">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#8C6226]" />
          <h3 className="font-sans font-bold text-sm text-[#2A160E] tracking-wide">
            Filter Selection
          </h3>
          {activeFiltersCount > 0 && (
            <span className="text-[10px] font-mono font-bold bg-[#FAF2E4] text-[#8C6226] px-2 py-0.5 rounded-full border border-[#E8D4B0]">
              {activeFiltersCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] font-mono text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFilterOpen(false)}
            aria-label="Hide Filter"
            className="min-w-[44px] min-h-[44px] text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 flex items-center justify-center cursor-pointer"
            title="Hide Filter"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 1. Category Filter Section */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-500">
            Categories ({categoryTabs.length})
          </h4>
        </div>
        <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
          {categoryTabs.map((cat) => {
            const isSelected =
              activeCategory === cat.id ||
              activeCategory === cat._id ||
              (currentCategoryTab && currentCategoryTab.id === cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-sans transition-all text-left cursor-pointer ${isSelected
                  ? 'bg-[#FF5A00] text-white font-semibold shadow-2xs'
                  : 'text-stone-700 hover:bg-stone-100 font-normal'
                  }`}
              >
                <span className="truncate flex items-center gap-1.5">
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Subcategory Section (If active category has subcategories) */}
      {currentSubcategories.length > 0 && (
        <div className="pt-4 border-t border-stone-100">
          <div className="flex items-center gap-1.5 mb-2">
            <Layers className="w-3.5 h-3.5 text-[#8C6226]" />
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-500">
              Sub-Categories ({currentSubcategories.length})
            </h4>
          </div>
          <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => handleSubCategoryChange('')}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-sans cursor-pointer ${!activeSubCategory
                ? 'bg-amber-50 text-amber-900 font-bold border border-amber-200'
                : 'text-stone-600 hover:bg-stone-50'
                }`}
            >
              <span>All Subcategories</span>
              {!activeSubCategory && <span className="text-[#8C6226] text-xs">✓</span>}
            </button>
            {currentSubcategories.map((sub) => {
              const subId = sub._id || sub.id || sub.name;
              const isSelected = activeSubCategory === subId || activeSubCategory === sub.name;
              return (
                <button
                  key={subId}
                  type="button"
                  onClick={() => handleSubCategoryChange(sub)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-sans cursor-pointer ${isSelected
                    ? 'bg-amber-50 text-amber-900 font-bold border border-amber-200'
                    : 'text-stone-600 hover:bg-stone-50'
                    }`}
                >
                  <span className="truncate">{sub.name || sub.title}</span>
                  {isSelected && <span className="text-[#8C6226] text-xs">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Highlights / Store Type */}
      <div className="pt-4 border-t border-stone-100">
        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-500 mb-2">
          Curated Collections
        </h4>
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleLuxuryToggle}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-sans transition-all cursor-pointer ${isLuxuryOnly
              ? 'bg-[#FAF2E4] text-[#8C6226] border border-[#E8D4B0] font-semibold'
              : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200/80'
              }`}
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C5A25D]" />
              ★ Luxury Store
            </span>
            <span className="font-mono text-[10px] font-bold">
              {isLuxuryOnly ? 'YES ✓' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleBestsellerToggle}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-sans transition-all cursor-pointer ${isBestsellerOnly
              ? 'bg-rose-50 text-rose-700 border border-rose-200 font-semibold'
              : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200/80'
              }`}
          >
            <span className="flex items-center gap-1.5">🔥 Bestsellers Only</span>
            <span className="font-mono text-[10px] font-bold">
              {isBestsellerOnly ? 'YES ✓' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* 4. Price Filter Section */}
      <div className="pt-4 border-t border-stone-100">
        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-500 mb-2">
          Price Range
        </h4>
        <div className="space-y-1 mb-3">
          {PRICE_PRESETS.map((p) => {
            const isSelected =
              selectedPricePreset === p.id && customMinPrice === '' && customMaxPrice === '';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPricePreset(p.id);
                  setCustomMinPrice('');
                  setCustomMaxPrice('');
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-sans transition-all cursor-pointer ${isSelected
                  ? 'bg-[#FF5A00] text-white font-medium shadow-2xs'
                  : 'text-stone-600 hover:bg-stone-100'
                  }`}
              >
                <span>{p.label}</span>
                {isSelected && <span className="text-[10px] font-mono text-[#C5A25D]">✓</span>}
              </button>
            );
          })}
        </div>

        {/* Custom Min / Max Price Inputs */}
        <div className="space-y-2 pt-2 border-t border-dashed border-stone-200">
          <span className="text-[10.5px] font-mono text-stone-400 uppercase">
            Custom Price Range (₹)
          </span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              placeholder="Min ₹"
              value={customMinPrice}
              onChange={(e) => {
                setCustomMinPrice(e.target.value);
                setSelectedPricePreset('all');
              }}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:bg-white focus:border-stone-400 outline-none"
            />
            <span className="text-stone-400 text-xs">-</span>
            <input
              type="number"
              placeholder="Max ₹"
              value={customMaxPrice}
              onChange={(e) => {
                setCustomMaxPrice(e.target.value);
                setSelectedPricePreset('all');
              }}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:bg-white focus:border-stone-400 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Reset Button */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={handleResetFilters}
          className="w-full py-2 px-3 rounded-xl border border-stone-300 text-xs font-mono font-bold text-stone-700 hover:text-stone-950 hover:bg-stone-50 transition-colors cursor-pointer"
        >
          Reset All Filters
        </button>
      )}
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-stone-900 pb-20 ">
      {/* Main Container */}
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-8 pt-3 sm:pt-4">
        {/* ================= PAGE HEADING ================= */}
        <div className="mb-4 pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200/60 pb-3">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#8C6226] bg-[#FAF2E4] px-2.5 py-0.5 rounded-full border border-[#E8D4B0] inline-block mb-1">
                CURATED COLLECTION
              </span>
              <h1 className="font-sans font-extrabold text-2xl sm:text-3xl text-[#2A160E] tracking-tight uppercase">
                {pageTitle}
              </h1>
            </div>
            <p className="text-xs font-mono text-stone-500">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'PIECE' : 'PIECES'} AVAILABLE
            </p>
          </div>
        </div>

        {/* ================= INLINE MARQUEE CSS STYLES ================= */}
        <style>{`
          @keyframes marquee-row1 {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          @keyframes marquee-row2 {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .animate-marquee-categories {
            display: flex;
            width: max-content;
            animation: marquee-row1 40s linear infinite;
          }
          .animate-marquee-subcategories {
            display: flex;
            width: max-content;
            animation: marquee-row2 30s linear infinite;
          }
          .animate-marquee-categories:hover,
          .animate-marquee-categories:focus-within,
          .animate-marquee-categories:active,
          .animate-marquee-subcategories:hover,
          .animate-marquee-subcategories:focus-within,
          .animate-marquee-subcategories:active {
            animation-play-state: paused;
          }
          .marquee-edge-mask {
            mask-image: linear-gradient(to right, transparent, black 32px, black calc(100% - 32px), transparent);
            -webkit-mask-image: linear-gradient(to right, transparent, black 32px, black calc(100% - 32px), transparent);
          }
          @keyframes subcat-slide-fade {
            from {
              opacity: 0;
              transform: translateY(-6px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          .animate-subcat-slide-fade {
            animation: subcat-slide-fade 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
          }
          @media (prefers-reduced-motion: reduce) {
            .animate-marquee-categories,
            .animate-marquee-subcategories {
              animation: none !important;
              transform: none !important;
            }
            .animate-subcat-slide-fade {
              animation: none !important;
            }
            .marquee-edge-mask {
              mask-image: none !important;
              -webkit-mask-image: none !important;
              overflow-x: auto !important;
            }
          }
        `}</style>

        {/* ================= CATEGORY ROW & SUBCATEGORY PANEL ================= */}
        <div className="mb-5 space-y-3">
          {/* CATEGORY ROW: All category pills stay visible in one horizontally scrollable row */}
          <div className="relative py-1">
            <div
              ref={categoryScrollRef}
              className="flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth px-0.5"
            >
              {categoryTabs.map((cat, idx) => {
                const isSelected = currentCategoryTab
                  ? currentCategoryTab.id === cat.id &&
                  (!currentCategoryTab._id || currentCategoryTab._id === cat._id)
                  : activeCategory === 'all' && cat.id === 'all';
                const thumbUrl = extractMediaUrl(cat.image);
                // Show chevron only on selected category when it actually has subcategories
                const hasSubcategories =
                  isSelected &&
                  cat.id !== 'all' &&
                  !subcategoriesLoading &&
                  currentSubcategories.length > 0;

                return (
                  <div
                    key={`cat-${cat.id || idx}`}
                    ref={isSelected ? selectedCatRef : null}
                    className={`shrink-0 rounded-full text-xs font-sans font-medium transition-all flex items-center shadow-2xs select-none ${isSelected
                      ? 'bg-[#FF5A00] text-white shadow-sm font-semibold border border-[#2A160E]'
                      : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/90'
                      }`}
                  >
                    {/* Main Category Chip Button */}
                    <button
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`flex items-center gap-2 pl-3.5 ${hasSubcategories ? 'pr-1.5' : 'pr-3.5'} py-1.5 cursor-pointer focus:outline-none`}
                    >
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={cat.label}
                          className="w-5 h-5 rounded-full object-cover shrink-0 border border-stone-200/60"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <span
                          className={`w-2 h-2 rounded-full ${isSelected ? 'bg-amber-400' : 'bg-stone-300'} shrink-0`}
                        />
                      )}
                      <span className="whitespace-nowrap">{cat.label}</span>
                    </button>

                    {/* Chevron Dropdown Toggle (Shown on selected category only when subcategories exist) */}
                    {hasSubcategories && (
                      <button
                        type="button"
                        aria-label="Toggle Subcategories"
                        aria-expanded={isSubcategoryPanelOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsSubcategoryPanelOpen((prev) => !prev);
                        }}
                        className="pr-2.5 pl-1 py-1.5 cursor-pointer focus:outline-none transition-all duration-200 text-stone-300 hover:text-white"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${isSubcategoryPanelOpen ? 'rotate-180 text-amber-300' : ''
                            }`}
                        />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* SUBCATEGORY PANEL: Light slide/fade container shown only when selected category has subcategories */}
          {activeCategory !== 'all' &&
            isSubcategoryPanelOpen &&
            !subcategoriesLoading &&
            currentSubcategories.length > 0 && (() => {
              const catLabel = currentCategoryTab?.label || '';
              const subItems = [
                {
                  _id: '',
                  id: 'all-sub',
                  name: 'All',
                  isAll: true,
                  image: currentCategoryTab?.image,
                },
                ...currentSubcategories,
              ];

              const shouldMarquee = subItems.length > 6;
              const itemsToRender = shouldMarquee ? makeInfiniteTrack(subItems, 12) : subItems;

              const renderItem = (sub, idx) => {
                const subId = sub._id || sub.id || sub.name;
                const isAll = sub.isAll || (!sub._id && (sub.id === 'all-sub' || sub.name === 'All'));
                const isSelected = isAll
                  ? !activeSubCategory
                  : (String(activeSubCategory) === String(subId) ||
                    String(activeSubCategory).toLowerCase() === String(sub.name || '').toLowerCase());
                const subThumb = extractMediaUrl(sub.image);
                const cleanName = isAll ? 'All' : getCleanSubcategoryName(sub.name || sub.title, catLabel);
                const firstLetter = (sub.name || 'S').charAt(0).toUpperCase();

                return (
                  <button
                    key={`sub-circ-${subId || idx}-${idx}`}
                    type="button"
                    onClick={() => handleSubCategoryChange(isAll ? '' : sub)}
                    className="group flex flex-col items-center gap-1.5 shrink-0 cursor-pointer focus:outline-none select-none max-w-[80px] sm:max-w-[90px]"
                  >
                    {/* Circular Avatar */}
                    <div
                      className={`w-16 h-16 sm:w-18 sm:h-18 rounded-full overflow-hidden flex items-center justify-center transition-all duration-200 ${isSelected
                        ? 'ring-2 ring-[#8C6226] ring-offset-2 border-2 border-[#8C6226] shadow-md bg-stone-100'
                        : 'border border-stone-200 bg-stone-50 hover:border-stone-400 group-hover:scale-105'
                        }`}
                    >
                      {subThumb ? (
                        <img
                          src={subThumb}
                          alt={cleanName}
                          className="w-full h-full object-cover shrink-0"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : isAll ? (
                        <div className="w-full h-full flex items-center justify-center bg-[#FAF2E4] text-[#8C6226] font-bold text-xs uppercase tracking-wider">
                          ALL
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-stone-200 text-stone-700 font-bold text-lg">
                          {firstLetter}
                        </div>
                      )}
                    </div>

                    {/* Subcategory Name */}
                    <span
                      title={sub.name || cleanName}
                      className={`text-[11px] sm:text-xs text-center truncate w-full px-0.5 tracking-tight ${isSelected ? 'font-bold text-[#8C6226]' : 'font-medium text-stone-700 group-hover:text-stone-950'
                        }`}
                    >
                      {cleanName}
                    </span>
                  </button>
                );
              };

              return (
                <div
                  key={`sub-panel-${currentCategoryTab?._id || activeCategory}`}
                  className="animate-subcat-slide-fade py-1"
                >
                  <div className="relative overflow-hidden marquee-edge-mask py-1">
                    {shouldMarquee ? (
                      <div className="animate-marquee-subcategories flex items-center gap-5">
                        {itemsToRender.map((sub, idx) => renderItem(sub, idx))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-5 overflow-x-auto no-scrollbar justify-start px-2">
                        {itemsToRender.map((sub, idx) => renderItem(sub, idx))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
        </div>

        {/* ================= TOP CONTROLS (Filters Toggle + Highlights + Sort) ================= */}
        <div className="mb-4">
          {/* Controls Bar: Pinned Filters on Left, Scrollable Pills in Center, Pinned Sort on Right */}
          <div className="flex items-center gap-2">
            {/* 1. FILTER BUTTON (Always permanently visible on the left - never scrolled off!) */}
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-2xs shrink-0 z-10 ${isFilterOpen
                ? 'bg-[#FF5A00] text-white border border-[#2A160E]'
                : 'bg-white hover:bg-stone-50 text-stone-800 border border-stone-200'
                }`}
              title="Toggle filter panel"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#C5A25D]" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#C5A25D] text-[#2A160E] font-black text-[10px] flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* 2. MIDDLE QUICK-PILLS (Scrollable horizontally without pushing Filters or Sort away) */}
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 min-w-0">
              {/* LUXURY STORE QUICK-PILL */}
              <button
                type="button"
                onClick={handleLuxuryToggle}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-2xs shrink-0 whitespace-nowrap ${isLuxuryOnly
                  ? 'bg-[#FAF2E4] text-[#8C6226] border border-[#E8D4B0]'
                  : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
                  }`}
              >
                <Sparkles className="w-3 h-3 text-[#C5A25D]" />
                <span>★ Luxury Store {isLuxuryOnly && '✓'}</span>
              </button>

              {/* BESTSELLER QUICK-PILL */}
              <button
                type="button"
                onClick={handleBestsellerToggle}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-2xs shrink-0 whitespace-nowrap ${isBestsellerOnly
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
                  }`}
              >
                <span>🔥 Bestseller {isBestsellerOnly && '✓'}</span>
              </button>
            </div>

            {/* 3. SORT DROPDOWN (Outside overflow container so dropdown is NEVER clipped) */}
            <div className="relative shrink-0 z-20">
              <button
                type="button"
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800 shadow-2xs transition-colors cursor-pointer shrink-0"
              >
                <span className="text-stone-400 font-normal hidden xs:inline">Sort:</span>
                <span className="font-semibold text-stone-900 truncate max-w-[85px] sm:max-w-none">
                  {SORT_OPTIONS.find((s) => s.value === sortBy)?.short || 'Featured'}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-stone-500 transition-transform duration-200 ${isSortOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Floating Menu with proper positioning */}
              {isSortOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsSortOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-1.5 z-50 w-44 bg-white/98 backdrop-blur-md rounded-2xl border border-stone-200/90 shadow-2xl py-1 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 border-b border-stone-100 text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400">
                      Sort Products
                    </div>
                    <div className="p-1 space-y-0.5">
                      {SORT_OPTIONS.map((opt) => {
                        const isSelected = sortBy === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.value);
                              updateParams({ sort: opt.value });
                              setIsSortOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs transition-colors text-left cursor-pointer ${isSelected
                              ? 'bg-[#FF5A00] text-white font-semibold'
                              : 'text-stone-700 hover:bg-stone-100 font-medium'
                              }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && (
                              <span className="text-[#C5A25D] text-xs font-bold">✓</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 4. RESET BUTTON */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs font-mono font-bold text-rose-700 hover:text-rose-900 bg-white hover:bg-rose-50 border border-rose-200 px-2 sm:px-2.5 py-2 rounded-xl transition-colors cursor-pointer shadow-2xs shrink-0"
                title="Reset all filters"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* ================= BODY LAYOUT: COLLAPSIBLE LEFT FILTER + PRODUCTS GRID ================= */}
        {(isBestsellerOnly && bestSellersLoading && filteredProducts.length === 0) ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-stone-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#8C6226]" />
            <span className="text-xs font-mono">Loading best sellers...</span>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 sm:gap-x-7 lg:gap-x-8 gap-y-7 sm:gap-y-8 [grid-auto-flow:dense]">
            {/* Desktop Filter Sidebar (hidden on mobile so products stay on top!) */}
            {isFilterOpen && (
              <div className="hidden lg:block lg:col-span-1 lg:row-span-2 self-start w-full">
                {renderFilterSidebar(false)}
              </div>
            )}

            {/* Product Cards (Admin products first, then Vendor products) */}
            {paginatedProducts.map((product, idx) => {
              const id = product.id ?? `prod-${idx}`;
              const uniqueKey = product.compositeKey || `${id}-${product.createdBy || product.owner || (product.isAdminProduct ? 'admin' : 'vendor')}`;
              const rank = (currentPage - 1) * PAGE_SIZE + idx + 1;
              return (
                <ProductCard
                  key={uniqueKey}
                  product={product}
                  rank={rank}
                  showRank={false}
                  showVipBadge={Boolean(product.isVipDrop || product.isLuxury)}
                  onBuyNow={handleBuyNow}
                  className="w-full"
                />
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="col-span-full flex items-center justify-center gap-2 pt-8 pb-4">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 200, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer shadow-2xs"
                >
                  ← Prev
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => {
                        setCurrentPage(pageNum);
                        window.scrollTo({ top: 200, behavior: 'smooth' });
                      }}
                      className={`w-9 h-9 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${currentPage === pageNum
                        ? 'bg-[#FF5A00] text-white shadow-sm'
                        : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                        }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 200, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer shadow-2xs"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
            {isFilterOpen && (
              <div className="hidden lg:block w-full lg:w-64 xl:w-72 shrink-0">
                {renderFilterSidebar(false)}
              </div>
            )}
            <div className="flex-1 bg-white rounded-2xl p-12 text-center border border-stone-200/90 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
                <Filter className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-sans font-bold text-base text-stone-900">
                  {isBestsellerOnly ? 'No best sellers yet' : 'No products found in this category'}
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1">
                  {isBestsellerOnly
                    ? 'No products with recorded sales match the current store and filters yet.'
                    : 'Try adjusting your category, price range, or clearing active filters to see all pieces.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF5A00] text-white text-xs font-mono font-bold tracking-wider uppercase hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MOBILE FILTER BOTTOM SHEET DRAWER (Slides up over products, tap outside to hide) */}
      {/* ========================================================================= */}
      {isFilterOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex flex-col justify-end lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsFilterOpen(false)}
        >
          <div
            className="bg-white rounded-t-3xl border-t border-stone-200 shadow-2xl max-h-[82vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab Handle */}
            <div className="w-12 h-1.5 rounded-full bg-stone-300 mx-auto my-2.5 shrink-0" />

            {/* Drawer Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100 shrink-0">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#8C6226]" />
                <h3 className="font-sans font-bold text-base text-[#2A160E] tracking-wide">
                  Filters
                </h3>
                {activeFiltersCount > 0 && (
                  <span className="text-[10px] font-mono font-bold bg-[#FAF2E4] text-[#8C6226] px-2 py-0.5 rounded-full border border-[#E8D4B0]">
                    {activeFiltersCount} active
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs font-mono text-rose-600 hover:text-rose-800 font-bold px-2 py-1 cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  aria-label="Close Filters"
                  className="min-w-[44px] min-h-[44px] rounded-full bg-stone-100 flex items-center justify-center text-stone-500 hover:text-stone-900 transition-colors cursor-pointer"
                  title="Close Filters"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Filter Body */}
            <div className="flex-1 overflow-y-auto p-5 no-scrollbar">
              {renderFilterSidebar(false)}
            </div>

            {/* Drawer Sticky Footer Button */}
            <div className="p-4 border-t border-stone-100 bg-stone-50/90 backdrop-blur-xs flex items-center gap-3 shrink-0">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="flex-1 py-3 rounded-xl border border-stone-300 bg-white text-xs font-mono font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="flex-[2] py-3 rounded-xl bg-[#FF5A00] text-white text-xs font-bold shadow-md hover:bg-black transition-colors cursor-pointer"
              >
                Show {filteredProducts.length} Products
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
