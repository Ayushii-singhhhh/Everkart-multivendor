// src/pages/influencer/ProductMarketplace.jsx
import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  ShoppingBag,
  Copy,
  Check,
  Star,
  Sparkles,
  Heart,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Tag,
  Clock,
  Eye,
  X,
  Send,
  Layers,
  ArrowRight,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchProducts, fetchCustomerCategories } from '../../redux/customer/customerSlice';
import {
  fetchInfluencerProducts,
  fetchInfluencerProductDetail,
  fetchInfluencerLink,
  fetchInfluencerKyc,
} from '../../redux/influencer/influencerApi';
import { formatCurrency } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { getInfluencerKycState } from '../../utils/influencerKyc';

const copyToClipboard = async (text) => {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

export const ProductMarketplace = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const searchInputRef = useRef(null);

  // Redux Store & Influencer state
  const reduxProducts = useAppSelector((state) => state.customer.products) || [];
  const reduxCategories = useAppSelector((state) => state.customer.categories) || [];
  const influencerProducts = useAppSelector((state) => state.influencer?.products) || [];
  const productsLoading = useAppSelector((state) => state.influencer?.productsLoading);
  const currentProductDetail = useAppSelector((state) => state.influencer?.currentProduct);
  const currentProductLoading = useAppSelector((state) => state.influencer?.currentProductLoading);
  const referralLinkData = useAppSelector((state) => state.influencer?.referralLink);
  const profile = useAppSelector((state) => state.influencer?.profile);
  const kyc = useAppSelector((state) => state.influencer?.kyc);
  const referralCode = referralLinkData?.referralCode || profile?.referralCode || '';

  const kycState = useMemo(() => getInfluencerKycState(kyc, profile), [kyc, profile]);
  const {
    isApproved: isKycApproved,
    isPending: isKycPending,
    isRejected: isKycRejected,
    isProfileApproved,
    isProfilePending,
    isProfileRejected,
    canParticipateInCollabs,
  } = kycState;

  // Fetch products, categories, referral link & KYC on mount
  useEffect(() => {
    dispatch(fetchInfluencerProducts({ page: 1, limit: 50, sort: 'top' }));
    dispatch(fetchInfluencerLink());
    dispatch(fetchInfluencerKyc());
    if (reduxProducts.length === 0) {
      dispatch(fetchProducts({ page: 1, limit: 50 }));
    }
    if (reduxCategories.length === 0) {
      dispatch(fetchCustomerCategories());
    }
  }, [dispatch, reduxProducts.length, reduxCategories.length]);

  // Build ID -> Name map from customer categories
  const categoryNameMap = useMemo(() => {
    const map = new Map();
    if (Array.isArray(reduxCategories)) {
      reduxCategories.forEach((cat) => {
        const id = String(cat?._id || cat?.id || '');
        const name = cat?.name || cat?.title || '';
        if (id && name) map.set(id, name);
      });
    }
    return map;
  }, [reduxCategories]);

  // Normalize products directly from backend payloads (defaultVariant, avgRating, categoryId, etc.)
  const allProducts = useMemo(() => {
    const rawList = influencerProducts.length > 0 ? influencerProducts : reduxProducts;
    if (!rawList || rawList.length === 0) return [];

    const seen = new Set();
    return rawList
      .map((p, idx) => {
        const variant = p.defaultVariant || (Array.isArray(p.variants) && p.variants[0]) || {};
        const price = Number(
          variant.sellingPrice ?? variant.salePrice ?? p.sellingPrice ?? p.salePrice ?? p.price ?? 0
        );
        const mrp = Number(variant.mrp ?? p.mrp ?? p.originalPrice ?? price);
        const originalPrice = mrp >= price ? mrp : price;
        const computedDiscount =
          originalPrice > price && originalPrice > 0
            ? Math.round(((originalPrice - price) / originalPrice) * 100)
            : Number(p.discountPercentage || 0);
        const discountPct = Math.max(0, computedDiscount);

        const rawBackendCommission =
          p.totalCommissionPercent ??
          p.influencerCommissionPercent ??
          p.commissionPercent ??
          p.commissionRate;
        const commissionRate = Number(
          rawBackendCommission !== undefined && rawBackendCommission !== null
            ? rawBackendCommission
            : p.isLuxury
            ? 25
            : p.isFeatured && discountPct >= 15
            ? 22
            : p.isFeatured
            ? 18
            : discountPct >= 20
            ? 15
            : discountPct >= 10
            ? 12
            : price >= 2500
            ? 10
            : 8
        );

        const categoryId = String(
          (typeof p.categoryId === 'object' ? p.categoryId?._id || p.categoryId?.id : p.categoryId) ||
            (typeof p.category === 'object' ? p.category?._id || p.category?.id : '') ||
            ''
        );
        const categoryName =
          p.categoryName ||
          (typeof p.categoryId === 'object' ? p.categoryId?.name : '') ||
          (typeof p.category === 'object' ? p.category?.name : p.category) ||
          (categoryId ? categoryNameMap.get(categoryId) : '') ||
          'General';

        const boughtCount = Number(p.boughtCount ?? p.salesCount ?? p.soldCount ?? 0);
        const rating = Number(p.avgRating ?? p.rating ?? 0);
        const stock = Number(variant.stock ?? p.stock ?? 0);
        const isInfluencerPick = Boolean(p.isFeatured || p.isInfluencerPick || p.isLuxury);
        const isRecentSale = Boolean(boughtCount > 0 || p.isTrending || discountPct >= 20 || (p.isFeatured && discountPct > 0));
        const isVerifiedVendor =
          typeof p.vendorId?.isVerified === 'boolean'
            ? p.vendorId.isVerified
            : typeof p.isVerified === 'boolean'
            ? p.isVerified
            : Boolean((p.brand || '').trim() && stock >= 20);

        return {
          id: String(p._id || p.id || `prod-${idx}`),
          sku: p.sku || `SKU-${String(p._id || idx).slice(-8).toUpperCase()}`,
          title: p.name || p.title || 'Store Product',
          shortDescription: p.shortDescription || '',
          description: p.description || p.shortDescription || '',
          type: p.type || '',
          category: categoryName,
          categoryId: categoryId || categoryName.toLowerCase(),
          vendor:
            p.brand ||
            (p.vendorId && typeof p.vendorId === 'object'
              ? p.vendorId.companyName || p.vendorId.name
              : '') ||
            (p.vendor && typeof p.vendor === 'object' ? p.vendor.name : p.vendor) ||
            'Vendora Store',
          price,
          originalPrice,
          discountPct,
          discount: discountPct > 0 ? `${discountPct}% off` : '',
          commissionRate,
          rating: Number(rating.toFixed(1)),
          boughtCount,
          stock,
          variantsCount: p.variants?.length || (p.defaultVariant ? 1 : 0),
          daysLeft: Number(p.daysLeft || 30),
          slotsClaimed: Number(p.slotsClaimed || 0),
          totalSlots: Number(p.totalSlots || 100),
          image:
            p.thumbnail ||
            p.image ||
            p.images?.[0]?.url ||
            p.images?.[0] ||
            p.photos?.[0] ||
            'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?q=80&w=700&auto=format&fit=crop',
          images: Array.isArray(p.images) ? p.images : [],
          isFeatured: Boolean(p.isFeatured),
          isLuxury: Boolean(p.isLuxury),
          isInfluencerPick,
          isSponsored: Boolean(p.isSponsored),
          isTrending: Boolean(p.isTrending || p.isFeatured),
          isRecentSale,
          isVerifiedVendor,
          badgeLabel: p.isFeatured
            ? 'Featured'
            : p.isLuxury
            ? 'Luxury'
            : discountPct >= 20
            ? `${discountPct}% Off`
            : 'Trending',
        };
      })
      .filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      });
  }, [influencerProducts, reduxProducts, categoryNameMap]);

  // Dynamic Categories sidebar built from loaded backend categories + products
  const dynamicCategories = useMemo(() => {
    const countsById = new Map();
    const fallbackCategories = new Map();

    allProducts.forEach((p) => {
      countsById.set(p.categoryId, (countsById.get(p.categoryId) || 0) + 1);
      if (!fallbackCategories.has(p.categoryId)) {
        fallbackCategories.set(p.categoryId, p.category);
      }
    });

    const catItems = [];
    const addedIds = new Set();

    if (Array.isArray(reduxCategories) && reduxCategories.length > 0) {
      reduxCategories.forEach((cat) => {
        const id = String(cat?._id || cat?.id || '');
        const label = cat?.name || cat?.title || '';
        if (!id || !label || addedIds.has(id)) return;
        const count = countsById.get(id) || 0;
        if (count > 0 || allProducts.length === 0) {
          addedIds.add(id);
          catItems.push({ id, label, count, icon: Tag });
        }
      });
    }

    fallbackCategories.forEach((label, id) => {
      if (!addedIds.has(id)) {
        addedIds.add(id);
        catItems.push({
          id,
          label,
          count: countsById.get(id) || 0,
          icon: Tag,
        });
      }
    });

    return [
      { id: 'all', label: 'All categories', count: allProducts.length, icon: Layers },
      ...catItems,
    ];
  }, [reduxCategories, allProducts]);

  // Filter States
  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns' | 'deals'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [qualityFilter, setQualityFilter] = useState('all'); // 'all' | 'verified' | 'recent' | 'influencer_pick'
  const [minPriceInput, setMinPriceInput] = useState('0');
  const [maxPriceInput, setMaxPriceInput] = useState('100000');
  const [minCommission, setMinCommission] = useState(0);
  const [sortBy, setSortBy] = useState('recent_sales');

  // Interactive States
  const [wishlist, setWishlist] = useState(new Set());
  const [copiedId, setCopiedId] = useState(null);
  const [requestedCollabIds, setRequestedCollabIds] = useState(new Set());
  const [selectedProductForCollab, setSelectedProductForCollab] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [collabForm, setCollabForm] = useState({
    deliverable: 'Instagram Reel (1x)',
    fee: '',
    timeline: '7 Days',
    message: '',
  });
  const [isSubmittingCollab, setIsSubmittingCollab] = useState(false);

  const buildAffiliateUrl = (product) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const codePart = referralCode ? `inf=${encodeURIComponent(referralCode)}&` : '';
    return `${origin}/product/${product.id}?${codePart}sku=${encodeURIComponent(product.sku)}`;
  };

  // Toggle Wishlist
  const toggleWishlist = (productId) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
        toast.info('Removed from saved products');
      } else {
        next.add(productId);
        toast.success('Saved to wishlist');
      }
      return next;
    });
  };

  // Quick Copy Affiliate Link with fallback clipboard support
  const handleCopyAffiliateLink = async (product) => {
    const affiliateUrl = buildAffiliateUrl(product);
    const copied = await copyToClipboard(affiliateUrl);
    if (copied) {
      setCopiedId(product.id);
      toast.success(
        `Affiliate link copied! Commission: ${product.commissionRate}% per sale${
          referralCode ? ` (Code: ${referralCode})` : ''
        }`,
        'Link Copied'
      );
      setTimeout(() => setCopiedId((prev) => (prev === product.id ? null : prev)), 2500);
    } else {
      toast.error('Unable to access clipboard. Please copy the link manually.', 'Copy Failed');
    }
  };

  // Open Quick View modal and fetch full backend product details
  const handleViewProduct = (product) => {
    setQuickViewProduct(product);
    dispatch(fetchInfluencerProductDetail(product.id));
  };

  // Merge live fetched product detail when Quick View is open
  const activeQuickView = useMemo(() => {
    if (!quickViewProduct) return null;
    if (
      currentProductDetail &&
      String(currentProductDetail._id || currentProductDetail.id) === quickViewProduct.id
    ) {
      const variant =
        currentProductDetail.defaultVariant ||
        (Array.isArray(currentProductDetail.variants) && currentProductDetail.variants[0]) ||
        {};
      const price = Number(
        variant.sellingPrice ?? currentProductDetail.sellingPrice ?? quickViewProduct.price
      );
      const mrp = Number(variant.mrp ?? currentProductDetail.mrp ?? quickViewProduct.originalPrice);
      const originalPrice = mrp >= price ? mrp : price;
      const discountPct =
        originalPrice > price && originalPrice > 0
          ? Math.round(((originalPrice - price) / originalPrice) * 100)
          : quickViewProduct.discountPct;

      return {
        ...quickViewProduct,
        description:
          currentProductDetail.description ||
          currentProductDetail.shortDescription ||
          quickViewProduct.description,
        shortDescription:
          currentProductDetail.shortDescription || quickViewProduct.shortDescription,
        price,
        originalPrice,
        discountPct,
        discount: discountPct > 0 ? `${discountPct}% off` : '',
        stock: Number(variant.stock ?? currentProductDetail.stock ?? quickViewProduct.stock),
        variants: Array.isArray(currentProductDetail.variants)
          ? currentProductDetail.variants
          : [],
        images: Array.isArray(currentProductDetail.images)
          ? currentProductDetail.images
          : quickViewProduct.images,
      };
    }
    return quickViewProduct;
  }, [quickViewProduct, currentProductDetail]);

  // Open Collaboration Proposal modal with dynamic creator profile defaults
  const handleRequestCollab = (product) => {
    // 1. Profile approval gate
    if (!isProfileApproved) {
      if (isProfileRejected) {
        toast.error(
          profile?.rejectionReason || 'Your creator profile was rejected. Brand collaborations are disabled.',
          'Profile Rejected'
        );
        return;
      }
      toast.warning(
        'Profile Approval Pending: Your influencer profile is undergoing admin verification. Brand deals unlock after profile approval and statutory KYC completion.',
        'Profile Approval Required'
      );
      navigate('/influencer/profile');
      return;
    }

    // 2. KYC approval gate
    if (!isKycApproved) {
      if (isKycRejected) {
        toast.error('Your KYC was rejected. Please update your KYC documents before requesting brand collabs.', 'KYC Action Required');
        navigate('/influencer/kyc?action=resubmit');
        return;
      }
      if (isKycPending) {
        toast.info('Your KYC documents are currently under review by Admin. Brand collabs will unlock once approved.', 'KYC Pending');
        navigate('/influencer/kyc');
        return;
      }
      toast.warning('Please complete and verify your KYC documents first to unlock brand collaborations.', 'KYC Required');
      navigate('/influencer/kyc?action=upload');
      return;
    }

    const defaultFee = Number(profile?.chargePerVideo) > 0 ? String(profile.chargePerVideo) : '5000';
    const followerCount = Number(profile?.totalFollowers) || 0;
    const audienceText =
      followerCount > 0 ? `${followerCount.toLocaleString('en-IN')} followers` : 'engaged audience';

    setCollabForm({
      deliverable: 'Instagram Reel (1x)',
      fee: defaultFee,
      timeline: '7 Days',
      message: `Hi ${product.vendor} team, I would love to collaborate on ${product.title} and create a high-converting reel for my ${audienceText}.`,
    });
    setSelectedProductForCollab(product);
  };

  // Handle Collaboration Proposal Submission
  const handleSubmitCollab = (e) => {
    e.preventDefault();
    if (!canParticipateInCollabs) {
      toast.error('Requesting collaborations requires both Profile Approval and Approved KYC.', 'Permission Denied');
      return;
    }
    if (!collabForm.fee || Number(collabForm.fee) <= 0) {
      toast.warning('Please enter a valid proposed fee.');
      return;
    }
    if (!collabForm.message.trim()) {
      toast.warning('Please include a short creative pitch message.');
      return;
    }
    setIsSubmittingCollab(true);
    const targetProduct = selectedProductForCollab;
    setTimeout(() => {
      setIsSubmittingCollab(false);
      setRequestedCollabIds((prev) => {
        const next = new Set(prev);
        next.add(targetProduct.id);
        return next;
      });
      toast.success(
        `Collaboration request prepared for ${targetProduct.vendor} (${targetProduct.title}).`,
        'Request Sent'
      );
      setSelectedProductForCollab(null);
    }, 450);
  };

  // Quality & Tab counts
  const dealsCount = useMemo(
    () => allProducts.filter((p) => p.discountPct > 0 || p.originalPrice > p.price).length,
    [allProducts]
  );

  const qualityCounts = useMemo(
    () => ({
      all: allProducts.length,
      verified: allProducts.filter((p) => p.isVerifiedVendor).length,
      recent: allProducts.filter((p) => p.isRecentSale).length,
      influencer_pick: allProducts.filter((p) => p.isInfluencerPick).length,
    }),
    [allProducts]
  );

  const numericMinPrice = minPriceInput === '' ? 0 : Math.max(0, Number(minPriceInput) || 0);
  const numericMaxPrice = maxPriceInput === '' ? Infinity : Math.max(0, Number(maxPriceInput) || 0);

  // Filtered and Sorted Products (every filter wired accurately)
  const filteredProducts = useMemo(() => {
    return allProducts
      .filter((p) => {
        // Tab Filter: Campaigns vs Deals (only discounted/savings items)
        if (activeTab === 'deals') {
          if (!(p.discountPct > 0 || p.originalPrice > p.price)) {
            return false;
          }
        }

        // Search Filter
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const matches =
            p.title.toLowerCase().includes(q) ||
            p.vendor.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.shortDescription.toLowerCase().includes(q) ||
            p.type.toLowerCase().includes(q);
          if (!matches) return false;
        }

        // Category Filter (matches real categoryId or category name)
        if (selectedCategory !== 'all') {
          if (
            p.categoryId !== selectedCategory &&
            p.category.toLowerCase() !== selectedCategory.toLowerCase()
          ) {
            return false;
          }
        }

        // Quality Filter
        if (qualityFilter === 'verified' && !p.isVerifiedVendor) return false;
        if (qualityFilter === 'recent' && !p.isRecentSale) return false;
        if (qualityFilter === 'influencer_pick' && !p.isInfluencerPick) return false;

        // Price Range Filter
        if (p.price < numericMinPrice || p.price > numericMaxPrice) return false;

        // Commission Filter
        if (p.commissionRate < minCommission) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'commission_high') {
          return b.commissionRate - a.commissionRate || b.price - a.price;
        }
        if (sortBy === 'rating') {
          return b.rating - a.rating || b.boughtCount - a.boughtCount;
        }
        if (activeTab === 'deals' && sortBy === 'recent_sales') {
          return b.discountPct - a.discountPct || b.boughtCount - a.boughtCount;
        }
        return (
          b.boughtCount - a.boughtCount ||
          Number(b.isFeatured) - Number(a.isFeatured) ||
          b.discountPct - a.discountPct
        );
      });
  }, [
    allProducts,
    activeTab,
    searchQuery,
    selectedCategory,
    qualityFilter,
    numericMinPrice,
    numericMaxPrice,
    minCommission,
    sortBy,
  ]);

  // Reset Filters
  const handleResetFilters = () => {
    setActiveTab('campaigns');
    setSearchQuery('');
    setSelectedCategory('all');
    setQualityFilter('all');
    setMinPriceInput('0');
    setMaxPriceInput('100000');
    setMinCommission(0);
    setSortBy('recent_sales');
    toast.info('Filters reset to default');
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* ==================================================================== */}
      {/* 1. TOP HEADER & SEARCH BAR                                           */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl py-3 px-4 sm:px-6 border border-[#ECEEF5] shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FA2D48] animate-pulse" />
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#FA2D48]">
                CreatorKit · Product Discovery &amp; Marketplace
              </span>
            </div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5 leading-snug">
              Explore Products
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-normal">
              Browse catalog and generate affiliate links.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-[#FFF1F3] text-[#FA2D48] font-bold text-[11px]">
              {filteredProducts.length} Products Available
            </span>
          </div>
        </div>

        {/* Search & Sort Row */}
        <div className="flex flex-col md:flex-row items-center gap-2.5 pt-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              searchInputRef.current?.blur();
            }}
            className="relative flex-1 w-full flex items-center"
          >
            <Search className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by title, brand, category, or SKU..."
              className="w-full pl-10 pr-24 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#FA2D48] focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-[72px] p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 px-3 py-1.5 bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs rounded-lg shadow-sm shadow-rose-500/25 transition-all cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 hidden sm:inline">
              Sort:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full md:w-44 py-2 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-[#FA2D48] cursor-pointer"
            >
              <option value="recent_sales">Recent Sales</option>
              <option value="commission_high">Highest Commission %</option>
              <option value="rating">Top Customer Rating</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* KYC Alert Banner when not approved */}
      {!isKycApproved && (
        <div
          className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs ${
            isKycRejected
              ? 'bg-rose-50 border border-rose-300 text-rose-950'
              : isKycPending
              ? 'bg-amber-50 border border-amber-300 text-amber-950'
              : 'bg-rose-50/70 border border-rose-200 text-slate-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isKycRejected
                  ? 'bg-rose-100 text-[#FA2D48]'
                  : isKycPending
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-rose-100 text-[#FA2D48]'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold">
                {isKycRejected
                  ? 'KYC Verification Rejected'
                  : isKycPending
                  ? 'KYC Verification Pending Approval'
                  : 'Complete KYC to Unlock Escrow Payouts'}
              </h4>
              <p className="text-[11px] opacity-80 mt-0.5">
                {isKycRejected
                  ? 'Your documents were rejected. Please update your documents for payout activation.'
                  : isKycPending
                  ? 'Your documents are under review. Once approved, escrow payouts activate automatically.'
                  : 'Submit PAN and government ID to activate escrow payouts.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate(
                isKycRejected
                  ? '/influencer/kyc?action=resubmit'
                  : isKycPending
                  ? '/influencer/kyc'
                  : '/influencer/kyc?action=upload'
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs ${
              isKycRejected
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : isKycPending
                ? 'bg-amber-700 hover:bg-amber-800 text-white'
                : 'bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:from-[#E01E38] hover:to-[#FA2D48] text-white shadow-rose-500/25'
            }`}
          >
            <span>{isKycPending ? 'View KYC Status' : 'Complete KYC'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 2. MAIN 2-COLUMN LAYOUT: FILTERS SIDEBAR (3 cols) + GRID (9 cols)    */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 space-y-5">
          {/* Top Toggle Pills: Campaigns / Deals */}
          <div className="bg-white rounded-2xl p-1.5 border border-[#ECEEF5] shadow-xs flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('campaigns')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'campaigns'
                  ? 'bg-[#FFF1F3] text-[#FA2D48] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Campaigns</span>
              <span className="text-[10px] font-mono opacity-75">({allProducts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('deals')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'deals'
                  ? 'bg-[#FFF1F3] text-[#FA2D48] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Deals</span>
              <span className="text-[10px] font-mono opacity-75">({dealsCount})</span>
            </button>
          </div>

          {/* Mobile quick matched indicator */}
          <div className="lg:hidden flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFF1F3]/70 border border-rose-200/60 text-[11px] font-bold text-[#FA2D48]">
            <span>Showing {filteredProducts.length} of {allProducts.length} matching products</span>
            {(activeTab !== 'campaigns' ||
              qualityFilter !== 'all' ||
              selectedCategory !== 'all' ||
              minCommission > 0 ||
              numericMinPrice > 0 ||
              numericMaxPrice < 100000 ||
              searchQuery.trim()) && (
              <button type="button" onClick={handleResetFilters} className="underline cursor-pointer">
                Reset
              </button>
            )}
          </div>

          {/* Price & Commission Filter Card */}
          <div className="bg-white rounded-3xl p-5 border border-[#ECEEF5] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-900 tracking-tight">
                Price &amp; Commission
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11px] font-bold text-[#FA2D48] hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* Price Range inputs */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Price (₹)</span>
                <span className="text-slate-800 font-mono">
                  {formatCurrency(numericMinPrice)} -{' '}
                  {numericMaxPrice === Infinity ? 'Any' : formatCurrency(numericMaxPrice)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <span className="absolute left-2.5 top-2.5 text-xs text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    min="0"
                    value={minPriceInput}
                    onChange={(e) => setMinPriceInput(e.target.value)}
                    className="w-full pl-6 pr-2 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                    placeholder="Min"
                  />
                </div>
                <div className="relative">
                  <span className="absolute left-2.5 top-2.5 text-xs text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    min="0"
                    value={maxPriceInput}
                    onChange={(e) => setMaxPriceInput(e.target.value)}
                    className="w-full pl-6 pr-2 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>

            {/* Commission % Slider */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Min Commission</span>
                <span className="text-[#FA2D48] font-bold font-mono">{minCommission}%+</span>
              </div>
              <input
                type="range"
                min="0"
                max="25"
                step="1"
                value={minCommission}
                onChange={(e) => setMinCommission(Number(e.target.value))}
                className="w-full h-1.5 bg-[#FFF1F3] rounded-lg appearance-none cursor-pointer accent-[#FA2D48]"
              />
              <div className="flex justify-between text-[10px] font-bold text-slate-400">
                <span>0%</span>
                <span>10%</span>
                <span>15%</span>
                <span>25%+</span>
              </div>
            </div>
          </div>

          {/* Product Quality Filter Buttons */}
          <div className="bg-white rounded-3xl p-5 border border-[#ECEEF5] shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-900 tracking-tight block pb-1 border-b border-slate-100">
              Product Quality
            </span>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setQualityFilter('all')}
                className={`w-full py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  qualityFilter === 'all'
                    ? 'bg-[#FFF1F3] text-[#FA2D48] shadow-xs font-black'
                    : 'bg-[#F8F9FD] text-slate-600 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" />
                  <span>All Products</span>
                </div>
                <span className="text-[10px] font-mono opacity-80">{qualityCounts.all}</span>
              </button>

              <button
                type="button"
                onClick={() => setQualityFilter('verified')}
                className={`w-full py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  qualityFilter === 'verified'
                    ? 'bg-[#FFF1F3] text-[#FA2D48] shadow-xs font-black'
                    : 'bg-[#F8F9FD] text-slate-600 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#FA2D48]" />
                  <span>Verified Store Vendors</span>
                </div>
                <span className="text-[10px] font-mono opacity-80">{qualityCounts.verified}</span>
              </button>

              <button
                type="button"
                onClick={() => setQualityFilter('recent')}
                className={`w-full py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  qualityFilter === 'recent'
                    ? 'bg-[#FFF1F3] text-[#FA2D48] shadow-xs font-black'
                    : 'bg-[#F8F9FD] text-slate-600 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-[#FA2D48]" />
                  <span>Recent High Sales</span>
                </div>
                <span className="text-[10px] font-mono opacity-80">{qualityCounts.recent}</span>
              </button>

              <button
                type="button"
                onClick={() => setQualityFilter('influencer_pick')}
                className={`w-full py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  qualityFilter === 'influencer_pick'
                    ? 'bg-[#FFF1F3] text-[#FA2D48] shadow-xs font-black'
                    : 'bg-[#F8F9FD] text-slate-600 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Influencer Pick</span>
                </div>
                <span className="text-[10px] font-mono text-amber-600 font-bold flex items-center gap-1">
                  <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                  <span>{qualityCounts.influencer_pick}</span>
                </span>
              </button>
            </div>
          </div>

          {/* Dynamic Categories Tree */}
          <div className="bg-white rounded-3xl p-5 border border-[#ECEEF5] shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-900 tracking-tight block pb-1 border-b border-slate-100">
              Categories
            </span>

            <div className="space-y-1">
              {dynamicCategories.map((cat) => {
                const IconComponent = cat.icon;
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
                        : 'text-slate-600 hover:bg-[#F8F9FD] hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <IconComponent
                        className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`}
                      />
                      <span className="truncate text-left">{cat.label}</span>
                    </div>
                    <span
                      className={`text-[10px] font-mono ml-1.5 shrink-0 ${
                        isActive ? 'text-white/90' : 'text-slate-400'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* ================================================================== */}
        {/* 2B. RIGHT GRID: PRODUCT CARDS (9 cols)                             */}
        {/* ================================================================== */}
        <main className="lg:col-span-9 space-y-5">
          {productsLoading && allProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#ECEEF5] shadow-xs flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#FA2D48]" />
              <p className="text-xs font-semibold text-slate-500">Loading creator catalog...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#ECEEF5] shadow-xs space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#FFF1F3] text-[#FA2D48] mx-auto flex items-center justify-center">
                <Search className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900">No products matched your filters</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try widening your price range, switching categories, or clearing search keywords.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white text-xs font-bold shadow-md shadow-rose-500/25 hover:from-[#E01E38] hover:to-[#FA2D48] transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {filteredProducts.map((product) => {
                const estimatedEarnings = Math.round((product.price * product.commissionRate) / 100);
                const isSaved = wishlist.has(product.id);
                const isCopied = copiedId === product.id;
                const isRequested = requestedCollabIds.has(product.id);
                const displayClaimed = product.slotsClaimed + (isRequested ? 1 : 0);
                const claimPercentage = Math.min(
                  100,
                  Math.round((displayClaimed / product.totalSlots) * 100)
                );

                return (
                  <div
                    key={product.id}
                    className="group bg-white rounded-3xl border border-[#ECEEF5] shadow-2xs hover:shadow-md transition-all duration-300 p-4 sm:p-5 flex flex-col justify-between"
                  >
                    {/* Top Row: Thumbnail + Info */}
                    <div className="flex gap-3.5 sm:gap-4 items-start">
                      <button
                        type="button"
                        onClick={() => handleViewProduct(product)}
                        className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100 cursor-pointer"
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-[#FA2D48] border border-rose-200/60">
                            {product.badgeLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                              isSaved ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
                            }`}
                            title="Save to Wishlist"
                          >
                            <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500' : ''}`} />
                          </button>
                        </div>

                        <p className="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wide truncate">
                          {product.vendor} · {product.sku}
                        </p>

                        <h3 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug line-clamp-2 group-hover:text-[#FA2D48] transition-colors">
                          {product.title}
                        </h3>

                        <div className="flex items-baseline gap-1.5 flex-wrap pt-0.5">
                          <span className="text-sm sm:text-base font-extrabold text-slate-900">
                            {formatCurrency(product.price)}
                          </span>
                          {product.originalPrice > product.price && (
                            <span className="text-xs text-slate-400 line-through">
                              {formatCurrency(product.originalPrice)}
                            </span>
                          )}
                          {product.discount && (
                            <span className="text-[10.5px] font-bold text-[#FA2D48] bg-rose-50 px-1.5 py-0.2 rounded">
                              {product.discount}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-slate-600 pt-0.5">
                          <span className="flex items-center gap-0.5 font-bold text-slate-900">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{product.rating}</span>
                          </span>
                          <span className="text-slate-400 text-[11px]">({product.boughtCount} bought)</span>
                        </div>
                      </div>
                    </div>

                    {/* Middle Section: Commission vs Earnings */}
                    <div className="pt-3.5 sm:pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 mt-3">
                      <div>
                        <span className="text-[10.5px] sm:text-[11px] font-medium text-slate-400 block leading-tight">
                          Commission Rate
                        </span>
                        <span className="text-sm sm:text-base font-black text-slate-900 mt-0.5 block">
                          {product.commissionRate}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[10.5px] sm:text-[11px] font-medium text-slate-400 block leading-tight">
                          Your Earning / Sale
                        </span>
                        <span className="text-sm sm:text-base font-black text-[#FA2D48] mt-0.5 block">
                          {formatCurrency(estimatedEarnings)}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Section: Collaboration Slots + Buttons */}
                    <div className="space-y-2.5 pt-3 mt-2 border-t border-slate-100">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                          <span>Collaboration slots</span>
                          <span className="font-mono text-slate-800 font-bold">
                            {displayClaimed} / {product.totalSlots}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#FA2D48] to-[#FA2D48] rounded-full transition-all duration-500"
                            style={{ width: `${claimPercentage}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleViewProduct(product)}
                          className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs hover:text-slate-900"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>View Product</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRequestCollab(product)}
                          className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
                            isRequested
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white shadow-md shadow-rose-500/25'
                          }`}
                        >
                          {isRequested ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Requested</span>
                            </>
                          ) : (
                            <span>Request Collab</span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyAffiliateLink(product)}
                          title="Copy Affiliate Link"
                          aria-label="Copy Affiliate Link"
                          className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                            isCopied
                              ? 'bg-gradient-to-r from-[#FA2D48] to-[#FF546F] text-white border-transparent shadow-xs'
                              : 'bg-rose-50 hover:bg-rose-100 text-[#FA2D48] border-rose-200/80'
                          }`}
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* ==================================================================== */}
      {/* 3. MODAL: REQUEST COLLABORATION PROPOSAL                             */}
      {/* ==================================================================== */}
      {selectedProductForCollab && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-[#ECEEF5] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#FA2D48] uppercase tracking-wider">
                  Brand Collaboration Request
                </span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
                  Propose Collab with {selectedProductForCollab.vendor}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductForCollab(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#F8F7FF] border border-[#ECEBFE]">
              <img
                src={selectedProductForCollab.image}
                alt={selectedProductForCollab.title}
                className="w-14 h-14 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-[#FA2D48]">
                  {selectedProductForCollab.vendor}
                </span>
                <h4 className="text-xs font-bold text-slate-900 truncate">
                  {selectedProductForCollab.title}
                </h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-extrabold text-slate-900">
                    {formatCurrency(selectedProductForCollab.price)}
                  </span>
                  <span className="text-[10px] font-bold text-[#FA2D48] bg-rose-50 px-2 py-0.5 rounded-md">
                    +{selectedProductForCollab.commissionRate}% Commission (
                    {formatCurrency(
                      Math.round(
                        (selectedProductForCollab.price * selectedProductForCollab.commissionRate) / 100
                      )
                    )}
                    /sale)
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitCollab} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Deliverable Format
                </label>
                <select
                  value={collabForm.deliverable}
                  onChange={(e) => setCollabForm({ ...collabForm, deliverable: e.target.value })}
                  className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                >
                  <option value="Instagram Reel (1x)">Instagram Reel (1x 60s High Energy)</option>
                  <option value="Instagram Reel + 3 Stories">
                    Instagram Reel + 3x Stories with Link Sticker
                  </option>
                  <option value="YouTube Shorts / Dedicated Video">
                    YouTube Shorts / In-depth Video Review
                  </option>
                  <option value="Multi-Platform Bundle">Multi-Platform (IG + YT + Facebook)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Proposed Creator Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={collabForm.fee}
                    onChange={(e) => setCollabForm({ ...collabForm, fee: e.target.value })}
                    placeholder="e.g. 5000"
                    className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                  />
                  <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                    Plus {selectedProductForCollab.commissionRate}% sales commission
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Estimated Delivery Timeline
                  </label>
                  <select
                    value={collabForm.timeline}
                    onChange={(e) => setCollabForm({ ...collabForm, timeline: e.target.value })}
                    className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                  >
                    <option value="3-5 Days">3-5 Days from sample delivery</option>
                    <option value="7 Days">7 Days</option>
                    <option value="10-14 Days">10-14 Days</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Creative Pitch / Note to Brand
                </label>
                <textarea
                  rows="3"
                  value={collabForm.message}
                  onChange={(e) => setCollabForm({ ...collabForm, message: e.target.value })}
                  placeholder="Tell the brand about your audience niche, engagement rate, and concept..."
                  className="w-full p-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
              </div>

              {!isKycApproved && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-950 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Escrow payouts require KYC approval once accepted.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductForCollab(null);
                      navigate('/influencer/kyc');
                    }}
                    className="text-[11px] font-bold text-amber-800 underline shrink-0 cursor-pointer"
                  >
                    View KYC
                  </button>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedProductForCollab(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#ECEEF5] text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCollab}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-500/25 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingCollab ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Collab Pitch</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 4. MODAL: PRODUCT QUICK VIEW                                         */}
      {/* ==================================================================== */}
      {activeQuickView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 border border-[#ECEEF5] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-[#FA2D48] uppercase tracking-wider">
                  Product Overview · {activeQuickView.category}
                </span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
                  {activeQuickView.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-100">
                <img
                  src={activeQuickView.image}
                  alt={activeQuickView.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 gap-2">
                    <span className="truncate">
                      Brand: <strong className="text-slate-900">{activeQuickView.vendor}</strong>
                    </span>
                    <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600 shrink-0">
                      {activeQuickView.sku}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl font-black text-slate-900">
                      {formatCurrency(activeQuickView.price)}
                    </span>
                    {activeQuickView.originalPrice > activeQuickView.price && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatCurrency(activeQuickView.originalPrice)}
                      </span>
                    )}
                    {activeQuickView.discount && (
                      <span className="text-xs font-bold text-[#FA2D48]">
                        {activeQuickView.discount}
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-[#ECEBFE] space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 font-medium">Affiliate Commission:</span>
                      <span className="font-black text-[#FA2D48]">
                        {activeQuickView.commissionRate}% per sale
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 font-medium">Earnings per Sale:</span>
                      <span className="font-black text-[#FA2D48]">
                        {formatCurrency(
                          Math.round((activeQuickView.price * activeQuickView.commissionRate) / 100)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 font-medium">Available Stock:</span>
                      <span className="font-bold text-slate-800">
                        {activeQuickView.stock > 0 ? `${activeQuickView.stock} units` : 'Check storefront'}
                      </span>
                    </div>
                  </div>

                  {currentProductLoading ? (
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FA2D48]" />
                      <span>Loading full product specifications...</span>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-4">
                      {activeQuickView.description ||
                        activeQuickView.shortDescription ||
                        'Eligible for instant affiliate link generation and brand collaboration pitches.'}
                    </p>
                  )}
                </div>

                <div className="pt-2 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyAffiliateLink(activeQuickView)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#FFF1F3] hover:bg-[#FECDD3] text-[#FA2D48] font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const prod = activeQuickView;
                        setQuickViewProduct(null);
                        handleRequestCollab(prod);
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-rose-500/25 active:scale-95 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Request Collab</span>
                    </button>
                  </div>

                  <a
                    href={buildAffiliateUrl(activeQuickView)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Storefront Product Page</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductMarketplace;
