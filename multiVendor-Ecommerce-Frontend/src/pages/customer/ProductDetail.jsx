// src/pages/customer/ProductDetail.jsx
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  ShieldCheck,
  Star,
  Truck,
  Sparkles,
  TrendingDown,
  Flame,
  Camera,
  Upload,
  X,
  Play,
  Loader2,
  Minus,
  Plus,
} from 'lucide-react';
import { useEffect, useRef, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FaWhatsapp } from 'react-icons/fa6';
import { Link, useNavigate, useParams, useLocation, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import { useCartActions } from '../../hooks/useCartActions';
import ProductCartButton from '../../components/customer/ProductCartButton';
import SquashButton from '../../components/common/SquashButton';
import {
  getProductId as getCartProductId,
  getVariantId as getCartVariantId,
  isVariantOutOfStock as isCartVariantOutOfStock,
} from '../../utils/variantUtils';
import {
  toggleCustomerWishlist,
  setWishlistItemPresent,
  removeFromCustomerWishlist,
  fetchProductReviews,
  fetchProductDetail,
  fetchLuxuryProductDetail,
  fetchProductVariants,
  createProductReview,
} from '../../redux/customer/customerSlice';
import { trackInfluencerClick } from '../../redux/influencer/influencerApi';
import { useAuth } from '../../hooks/useAuth';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { formatCurrency } from '../../utils/formatters';
import RemoveWishlistModal from '../../components/customer/RemoveWishlistModal';
import { ALL_PRODUCTS } from '../../data/allProductsData';
import { getProductImage, getProductImages, getVariantImages, getOwnVariantImages } from '../../utils/productImage';
import { ProductVideo, getProductVideo } from '../../components/common/ProductVideo';
import ProductSwapGallery from '../../components/product-swap-gallery';
import ImageLightbox from '../../components/customer/ImageLightbox';
import SimilarProducts from '../../components/customer/SimilarProducts';
import { getWhatsAppShareUrl } from '../../utils/shareProduct';
import { buildDefaultSiteMetadata, buildProductMetadata } from '../../utils/productMetadata';
import { getWishlistProductId, isProductInWishlistList } from '../../utils/wishlistUtils';

/* ---------------------------------------------------------------------------
   Categories that do not need a size picker
   --------------------------------------------------------------------------- */
const NO_SIZE_CATEGORY = /watch|perfume|fragrance|beauty|makeup|jewel|accessor|bag|cosmetic|skincare|musk|cologne|scent/i;

const RATING_BARS = [
  { star: 5, count: 110 },
  { star: 4, count: 10 },
  { star: 3, count: 3 },
  { star: 2, count: 0 },
  { star: 1, count: 4 },
];

const SAMPLE_REVIEWS = [
  {
    name: 'Rohan M.',
    rating: 5,
    when: '2 weeks ago',
    text: 'Quality is exactly as shown. Packaging was premium and the authenticity card was included.',
  },
  {
    name: 'Ayesha K.',
    rating: 5,
    when: 'a month ago',
    text: 'Fit and finish are great. Delivery was quicker than the estimate.',
  },
];

// 9 views of ONE shoe (angle, side, back, front, top, sole...) shown as the gallery
// for footwear products. Files live in  public/images/shoes/  (served from /images/shoes/).
const SAMPLE_PHOTO_REVIEWS = [
  {
    id: 'ph-1',
    name: 'Aarav M.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80',
    caption: 'Pure craftsmanship, certificate verified',
    text: 'Delivered in mint condition with authenticity seal intact.',
    when: '1 week ago',
  },
  {
    id: 'ph-2',
    name: 'Pooja K.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80',
    caption: 'Gorgeous packaging & unboxing experience',
    text: 'The box and finish are pristine. Loved the attention to detail.',
    when: '3 weeks ago',
  },
  {
    id: 'ph-3',
    name: 'Vikram S.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1602751584552-8ba73aad10e1?auto=format&fit=crop&w=600&q=80',
    caption: 'Verified authentic, superb piece',
    text: 'Every detail checks out. Truly a collector item.',
    when: '1 month ago',
  },
];

const SHOE_GALLERY = Array.from(
  { length: 9 },
  (_, i) => `/images/shoes/shoe-view-${i + 1}.jpg`
);

const COLOR_HEX_MAP = {
  black: '#171717',
  brown: '#8B5A2B',
  white: '#FFFFFF',
  gold: '#D4AF37',
  silver: '#C0C0C0',
  tan: '#D2B48C',
  beige: '#F5F5DC',
  grey: '#808080',
  gray: '#808080',
  blue: '#2563EB',
  navy: '#1E3A8A',
  red: '#DC2626',
  burgundy: '#800020',
  green: '#16A34A',
  olive: '#556B2F',
  pink: '#EC4899',
  purple: '#9333EA',
  amber: '#D97706',
  cream: '#FFFDD0',
  leather: '#78350F',
};

const getColorHex = (name) => {
  if (!name) return '#8B5A2B';
  const clean = String(name).toLowerCase().trim();
  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (clean.includes(key)) return hex;
  }
  return '#8B5A2B';
};

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const Stars = ({ value = 5, className = 'w-4 h-4' }) => (
  <span className="inline-flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => (
      <Star
        key={n}
        className={`${className} ${n <= Math.round(value) ? 'fill-emerald-600 text-emerald-600' : 'text-gray-300'
          }`}
      />
    ))}
  </span>
);

export const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const { user, customerUser: authCustomerUser, isAuthenticated, openLoginModal } = useAuth();
  const { requireAuth } = useRequireAuth();
  const selectedProduct = useAppSelector((state) => state.customer.selectedProduct);
  const luxuryProductDetail = useAppSelector((state) => state.customer.luxuryProductDetail);
  const reduxProducts = useAppSelector((state) => state.customer.products) || [];
  const reduxLuxuryProducts = useAppSelector((state) => state.customer.luxuryProducts) || [];
  const reduxLuxuryFeatured = useAppSelector((state) => state.customer.luxuryFeaturedProducts) || [];
  const loading = useAppSelector((state) => state.customer.loading);
  const wishlist = useAppSelector((state) => state.customer.wishlist) || [];

  const isMongoId = /^[0-9a-fA-F]{24}$/.test(String(id || '').trim());

  // Real product pool from Redux
  const realProducts = useMemo(() => {
    const list = [
      ...(Array.isArray(reduxProducts) ? reduxProducts : []),
      ...(Array.isArray(reduxLuxuryProducts) ? reduxLuxuryProducts : []),
      ...(Array.isArray(reduxLuxuryFeatured) ? reduxLuxuryFeatured : []),
    ];
    return list;
  }, [reduxProducts, reduxLuxuryProducts, reduxLuxuryFeatured]);

  const product = useMemo(() => {
    // 1. Direct match on selectedProduct
    if (selectedProduct && (String(selectedProduct._id) === String(id) || String(selectedProduct.id) === String(id))) {
      return selectedProduct;
    }
    // 2. Direct match on luxuryProductDetail
    if (luxuryProductDetail && (String(luxuryProductDetail._id) === String(id) || String(luxuryProductDetail.id) === String(id))) {
      return luxuryProductDetail;
    }
    // 3. Match from live Redux catalog
    const matched = realProducts.find((p) => p && (String(p._id || p.id) === String(id)));
    if (matched) return matched;

    // 4. For non-MongoDB demo IDs, check local ALL_PRODUCTS
    if (!isMongoId) {
      const staticMatch = ALL_PRODUCTS.find((p) => String(p.id) === String(id) || String(p._id) === String(id));
      if (staticMatch) return staticMatch;
    }

    // NEVER fallback to products[0] (which forces dummy data on missing/loading products)
    return null;
  }, [id, isMongoId, selectedProduct, luxuryProductDetail, realProducts]);

  const category = (typeof product?.category === 'object' ? product?.category?.name : product?.category) || product?.categoryName || 'Luxury Articles';

  const [activeImg, setActiveImg] = useState(0);
  const [isVideoActive, setIsVideoActive] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [size, setSize] = useState('');
  const [fulfilment, setFulfilment] = useState('priority');
  const [quantity, setQuantity] = useState(1);
  const isCustomerLoggedIn = Boolean(
    isAuthenticated && (authCustomerUser || user || (typeof window !== 'undefined' && localStorage.getItem('customer_token')))
  );

  const canonicalProductId = getWishlistProductId(product) || getWishlistProductId(id);
  const isLiked = isCustomerLoggedIn && isProductInWishlistList(wishlist, canonicalProductId);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [wishlistError, setWishlistError] = useState(null);
  const [heartPop, setHeartPop] = useState(false);
  const prevLikedRef = useRef(isLiked);

  useEffect(() => {
    if (isLiked && !prevLikedRef.current) {
      setHeartPop(true);
      const t = setTimeout(() => setHeartPop(false), 300);
      prevLikedRef.current = isLiked;
      return () => clearTimeout(t);
    }
    prevLikedRef.current = isLiked;
    return undefined;
  }, [isLiked]);

  const getEnrichedProduct = () => ({
    ...product,
    id: canonicalProductId || id,
    _id: canonicalProductId || id,
    productId: canonicalProductId || id,
    name: product?.name || title || 'Luxury Product',
    brand: product?.brand || 'Luxe Atelier',
    price: selectedPrice || standardPrice || 18000,
    mrp: mrp || standardPrice || 18000,
    image: currentDisplayImage,
  });

  const handleToggleWishlist = () => {
    requireAuth(async () => {
      if (!canonicalProductId) return;
      if (isLiked) {
        setShowRemoveModal(true);
        return;
      }

      if (product) {
        setWishlistError(null);
        const enrichedProduct = getEnrichedProduct();
        dispatch(setWishlistItemPresent({ product: enrichedProduct, present: true }));
        try {
          await dispatch(
            toggleCustomerWishlist({
              productId: canonicalProductId,
              product: enrichedProduct,
              mode: 'add',
              skipToast: true,
            })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: enrichedProduct, present: false }));
          setWishlistError(typeof err === 'string' ? err : err?.message || 'Could not update wishlist');
        }
      }
    }, {
      message: 'Please log in to add products to your wishlist.',
    });
  };

  const handleConfirmRemove = async () => {
    setShowRemoveModal(false);
    if (!canonicalProductId) return;
    if (product) {
      setWishlistError(null);
      const enrichedProduct = getEnrichedProduct();
      dispatch(setWishlistItemPresent({ product: enrichedProduct, present: false }));
      if (isAuthenticated) {
        try {
          await dispatch(
            removeFromCustomerWishlist({
              productId: canonicalProductId,
              product: enrichedProduct,
              skipToast: true,
            })
          ).unwrap();
        } catch (err) {
          dispatch(setWishlistItemPresent({ product: enrichedProduct, present: true }));
          setWishlistError(typeof err === 'string' ? err : err?.message || 'Could not update wishlist');
        }
      }
    }
  };
  const {
    addToCart: addVariantToCart,
    isVariantInCart,
    isAddingProduct,
    wasJustAdded,
    getCartError,
    goToCart,
  } = useCartActions();
  // Reviews & Customer Photo Gallery states connected to Redux API
  const reduxReviewsMap = useAppSelector((state) => state.customer.productReviews) || {};
  const serverReviews =
    reduxReviewsMap[id] ||
    reduxReviewsMap[product?._id] ||
    reduxReviewsMap[product?.id] ||
    [];

  const location = useLocation();
  const isLuxuryQuery = new URLSearchParams(location.search).get('luxury') === 'true' || location.pathname.includes('/luxury');
  const knownOwner = location.state?.owner || location.state?.product?.owner || location.state?.product?.createdBy;
  const isLuxuryProduct = Boolean(
    isLuxuryQuery ||
    location.state?.isLuxury ||
    location.state?.product?.isLuxury ||
    location.state?.product?.storeType === 'luxury' ||
    reduxLuxuryProducts.some((p) => String(p._id || p.id) === String(id)) ||
    reduxLuxuryFeatured.some((p) => String(p._id || p.id) === String(id))
  );

  // Fetch product detail, live variants, and reviews on mount / id change
  useEffect(() => {
    if (id) {
      if (/^[0-9a-fA-F]{24}$/.test(String(id))) {
        dispatch(fetchProductDetail({ id, owner: knownOwner, isLuxury: isLuxuryProduct }));
        if (isLuxuryProduct) {
          dispatch(fetchLuxuryProductDetail(id));
        } else {
          dispatch(fetchProductVariants(id));
        }
      }
      dispatch(fetchProductReviews({ productId: id }));
    }
  }, [id, knownOwner, isLuxuryProduct, dispatch]);

  // Track Influencer Referral Click (oinfluence.md Section 7.3 & INFLUENCER_COMMISSION_API_CHANGES.md)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const infCode = params.get('inf');
    if (infCode && id) {
      dispatch(trackInfluencerClick({ code: infCode.toUpperCase(), productId: id }));
      try {
        const stored = JSON.parse(localStorage.getItem('vendora_influencer_refs') || '[]');
        const updated = Array.isArray(stored) ? stored.filter((r) => r.productId !== id) : [];
        updated.push({ productId: id, code: infCode.toUpperCase() });
        localStorage.setItem('vendora_influencer_refs', JSON.stringify(updated));
      } catch {
        // Safe fallback
      }
    }
  }, [location.search, id, dispatch]);

  const [reviewsList, setReviewsList] = useState(SAMPLE_REVIEWS);
  const [photoReviews, setPhotoReviews] = useState(SAMPLE_PHOTO_REVIEWS);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [reviewPhotoIdx, setReviewPhotoIdx] = useState(0);
  const [isNarrowReviewPhoto, setIsNarrowReviewPhoto] = useState(false);

  const selectedPhotoImages = useMemo(() => {
    if (!selectedPhoto) return [];
    const raw =
      Array.isArray(selectedPhoto.images) && selectedPhoto.images.length > 0
        ? selectedPhoto.images
        : Array.isArray(selectedPhoto.photos) && selectedPhoto.photos.length > 0
          ? selectedPhoto.photos
          : [selectedPhoto.image];
    return raw
      .map((item) => (typeof item === 'string' ? item : item?.url || item?.secure_url || item?.image || ''))
      .filter(Boolean);
  }, [selectedPhoto]);

  useEffect(() => {
    setReviewPhotoIdx(0);
    setIsNarrowReviewPhoto(false);
  }, [selectedPhoto]);

  // Lock body scroll & handle Esc / Arrow navigation while customer review photo modal is open
  useEffect(() => {
    if (!selectedPhoto || typeof document === 'undefined') return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const count = selectedPhotoImages.length;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedPhoto(null);
      } else if (e.key === 'ArrowRight' && count > 1) {
        e.preventDefault();
        setReviewPhotoIdx((prev) => (prev + 1) % count);
      } else if (e.key === 'ArrowLeft' && count > 1) {
        e.preventDefault();
        setReviewPhotoIdx((prev) => (prev - 1 + count) % count);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPhoto, selectedPhotoImages.length]);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Lock body scroll & close on Escape while Write Review modal is open
  useEffect(() => {
    if (!isReviewModalOpen || typeof document === 'undefined') return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsReviewModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isReviewModalOpen]);
  const handleOpenReviewModal = () => {
    if (!isAuthenticated) {
      openLoginModal();
      return;
    }
    setIsReviewModalOpen(true);
  };

  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    name: user?.name || '',
    rating: 5,
    text: '',
    image: '',
    caption: '',
  });
  const [isDragging, setIsDragging] = useState(false);

  const handleImageFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      setReviewForm((prev) => ({
        ...prev,
        image: dataUrl,
        caption: prev.caption || file.name.replace(/\.[^/.]+$/, ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleImageFile(e.target.files[0]);
    }
  };

  const handleRemoveImage = () => {
    setReviewForm((prev) => ({ ...prev, image: '', caption: '' }));
  };

  useEffect(() => {
    if (user?.name && !reviewForm.name) {
      setReviewForm((prev) => ({ ...prev, name: user.name }));
    }
  }, [user]);

  // Merge server reviews with sample/local reviews
  const displayedReviews = [
    ...serverReviews,
    ...reviewsList.filter(
      (lr) => !serverReviews.some((sr) => (sr.id || sr._id) === (lr.id || lr._id))
    ),
  ];

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.name || !reviewForm.text) return;
    setIsSubmittingReview(true);

    const targetProductId = product?._id || product?.id || id;
    const newReview = {
      id: `rev-${Date.now()}`,
      name: reviewForm.name,
      rating: Number(reviewForm.rating),
      text: reviewForm.text,
      comment: reviewForm.text,
      when: 'Just now',
      image: reviewForm.image || null,
      caption: reviewForm.caption || null,
      images: reviewForm.image ? [reviewForm.image] : [],
    };

    try {
      await dispatch(
        createProductReview({
          productId: targetProductId,
          data: {
            rating: Number(reviewForm.rating),
            comment: reviewForm.text,
            review: reviewForm.text,
          },
        })
      ).unwrap();

      dispatch(fetchProductReviews({ productId: targetProductId }));
      if (id && id !== targetProductId) {
        dispatch(fetchProductReviews({ productId: id }));
      }

      if (reviewForm.image) {
        setPhotoReviews((prev) => [newReview, ...prev]);
      }

      setReviewForm({ name: user?.name || '', rating: 5, text: '', image: '', caption: '' });
      setIsReviewModalOpen(false);
    } catch (err) {
      console.warn('Backend review create response:', err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Opening product: handle smooth scroll to #reviews if navigated from Orders
  useEffect(() => {
    setActiveImg(0);
    setSize('S');
    if (location.hash === '#reviews') {
      setTimeout(() => {
        const el = document.getElementById('reviews');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          setIsReviewModalOpen(true);
        }
      }, 350);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [id, location.hash]);

  const isFootwear = /sneaker|shoe|footwear|jordan|runner/i.test(
    `${category || ''} ${product?.name || ''}`
  );
  const resolveImage = (img) => {
    if (!img) return null;
    if (typeof img === 'string') return img.trim();
    if (img instanceof File || img instanceof Blob) {
      try {
        return URL.createObjectURL(img);
      } catch (_) {
        return null;
      }
    }
    if (Array.isArray(img) && img.length > 0) return resolveImage(img[0]);
    if (typeof img === 'object') {
      return (
        img.url ||
        img.secure_url ||
        img.src ||
        img.path ||
        img.preview ||
        (img.image ? resolveImage(img.image) : null) ||
        (Array.isArray(img.images) ? resolveImage(img.images) : null) ||
        null
      );
    }
    return null;
  };

  const extractVariantImage = (v) => {
    if (!v) return null;
    return (
      resolveImage(v.image) ||
      resolveImage(v.images) ||
      resolveImage(v.thumbnail) ||
      resolveImage(v.photo) ||
      resolveImage(v.img) ||
      (v.imageFile ? resolveImage(v.imageFile) : null) ||
      null
    );
  };

  const parseNumPrice = (val) => {
    if (typeof val === 'number' && !isNaN(val) && val > 0) return val;
    if (typeof val === 'string') {
      const parsed = Number(val.replace(/[^0-9.-]+/g, ''));
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    return null;
  };

  const getVariantPrice = (v) => {
    if (!v) return null;
    return (
      parseNumPrice(v.sellingPrice) ??
      parseNumPrice(v.mrp) ??
      parseNumPrice(v.price) ??
      parseNumPrice(v.basePrice) ??
      null
    );
  };

  const getVariantMrp = (v) => {
    if (!v) return null;
    return (
      parseNumPrice(v.mrp) ??
      parseNumPrice(v.originalPrice) ??
      parseNumPrice(v.price) ??
      null
    );
  };

  // Pull live variants from customer state, admin state, and embedded product.variants
  const customerVariants = useAppSelector((state) =>
    state.customer?.productVariants?.[id] ||
    state.customer?.productVariants?.[product?._id] ||
    state.customer?.productVariants?.[product?.id]
  ) || [];
  const adminVariants = useAppSelector((state) => state.admin?.productVariants) || [];
  const relatedAdminVariants = adminVariants.filter((v) => {
    const vPid = String(v.productId?._id || v.productId || v.product || '');
    return vPid && (vPid === String(id) || vPid === String(product?._id) || vPid === String(product?.id));
  });

  const embeddedVariants = Array.isArray(product?.variants) && product.variants.length > 0 ? product.variants : [];
  const defaultVar = product?.defaultVariant ? [product.defaultVariant] : [];
  const realVariants = [
    ...customerVariants,
    ...relatedAdminVariants,
    ...embeddedVariants,
    ...defaultVar,
  ].filter((v, i, arr) => {
    const vId = v._id || v.id || v.sku || `${v.size || v.attributes?.size}-${v.color || v.attributes?.color}`;
    return arr.findIndex((x) => (x._id || x.id || x.sku || `${x.size || x.attributes?.size}-${x.color || x.attributes?.color}`) === vId) === i;
  });

  // Extract all distinct colors from variants and product attributes
  const variantColors = realVariants
    .map((v) => v.attributes?.color || v.color || v.attributes?.colour || v.colour)
    .filter(Boolean);
  const directColors = [
    ...(Array.isArray(product?.colors) ? product.colors : []),
    ...(Array.isArray(product?.availableColors) ? product.availableColors : []),
    ...(product?.color ? [product.color] : []),
    ...(product?.attributes?.color ? [product.attributes?.color] : []),
  ].filter(Boolean);

  const detectedColorFromName = /brown/i.test(product?.name || '') ? 'Brown'
    : /black/i.test(product?.name || '') ? 'Black'
      : /white/i.test(product?.name || '') ? 'White'
        : null;

  const rawColorsList = [...variantColors, ...directColors, ...(detectedColorFromName ? [detectedColorFromName] : [])];
  const availableColors = Array.from(
    new Set(rawColorsList.map((c) => String(c).trim()))
  ).filter((c) => c && c.toLowerCase() !== 'standard');

  const [selectedColor, setSelectedColor] = useState(availableColors[0] || '');
  const [leadColorImageUrl, setLeadColorImageUrl] = useState('');
  const [preferredVariantId, setPreferredVariantId] = useState(() => searchParams.get('variant') || '');
  const hydratedVariantKeyRef = useRef('');
  const urlVariantId = searchParams.get('variant') || '';

  // Hydrate initial color/size from ?variant=<id> in URL once variants load
  useEffect(() => {
    const key = `${id}:${urlVariantId}`;
    if (!urlVariantId) {
      hydratedVariantKeyRef.current = key;
      setPreferredVariantId('');
      return;
    }
    if (realVariants.length === 0 || hydratedVariantKeyRef.current === key) return;

    const matched = realVariants.find((v) => String(v._id || v.id || '') === String(urlVariantId));
    hydratedVariantKeyRef.current = key;
    if (matched) {
      setPreferredVariantId(String(matched._id || matched.id || ''));
      const vColor = matched.attributes?.color || matched.color || matched.attributes?.colour || matched.colour;
      if (vColor && String(vColor).toLowerCase() !== 'standard') {
        setSelectedColor(String(vColor).trim());
      }
      const vSizeRaw =
        matched.attributes?.size ||
        matched.size ||
        (matched.value ? `${matched.value}${matched.weightUnit || ''}` : '');
      const vSize = String(vSizeRaw || '').trim();
      if (vSize && !['standard', 'default'].includes(vSize.toLowerCase())) {
        setSize(vSize);
      }
    }
  }, [id, urlVariantId, realVariants]);

  useEffect(() => {
    if (availableColors.length > 0 && (!selectedColor || !availableColors.includes(selectedColor))) {
      setSelectedColor(availableColors[0]);
    }
  }, [availableColors, selectedColor]);

  // Filter sizes for the selected color
  const colorFilteredVariants = selectedColor
    ? realVariants.filter((v) => {
      const vColor = v.attributes?.color || v.color;
      return String(vColor).toLowerCase() === String(selectedColor).toLowerCase();
    })
    : realVariants;

  const cleanSizeVal = (v) => {
    const s = v?.attributes?.size || v?.size || (v?.value ? `${v?.value}${v?.weightUnit || ''}` : '');
    const str = String(s || '').trim();
    if (str && str.length <= 10 && !['standard', 'default'].includes(str.toLowerCase())) {
      return str;
    }
    return null;
  };

  const sizesForColor = colorFilteredVariants
    .map(cleanSizeVal)
    .filter(Boolean);

  const variantSizes = realVariants.map(cleanSizeVal).filter(Boolean);
  const directSizes = [
    ...(Array.isArray(product?.sizes) ? product.sizes : []),
    ...(Array.isArray(product?.availableSizes) ? product.availableSizes : []),
  ].map((s) => (typeof s === 'string' ? s.trim() : (s?.size || s?.value ? `${s?.value || ''}${s?.weightUnit || ''}` : '')))
    .filter((s) => s && s.length <= 10 && !['standard', 'default'].includes(s.toLowerCase()));

  const combinedSizes = Array.from(new Set([...variantSizes, ...directSizes]));
  const isNoSize = NO_SIZE_CATEGORY.test(category) || NO_SIZE_CATEGORY.test(product?.name || '');
  const availableSizes = isNoSize
    ? []
    : sizesForColor.length > 0
      ? Array.from(new Set(sizesForColor))
      : combinedSizes;
  const hasSizes = !isNoSize && availableSizes.length > 0;

  useEffect(() => {
    if (availableSizes.length > 0 && !availableSizes.includes(size)) {
      setSize(availableSizes[0]);
    } else if (availableSizes.length === 0 && size) {
      setSize('');
    }
  }, [availableSizes, size]);

  // 0. Exact match from ?variant=<id> if still active (before user overrides via color/size click)
  let matchingVariant = preferredVariantId
    ? realVariants.find((v) => String(v._id || v.id || '') === String(preferredVariantId))
    : null;

  // 1. Exact match for both selectedColor and size
  if (!matchingVariant) {
    matchingVariant = realVariants.find((v) => {
      const vSize = cleanSizeVal(v);
      const vColor = v.attributes?.color || v.color || v.attributes?.colour || v.colour;
      const colorMatches = selectedColor && String(vColor).toLowerCase() === String(selectedColor).toLowerCase();
      const sizeMatches = size && vSize && String(vSize).toLowerCase() === String(size).toLowerCase();
      return colorMatches && sizeMatches;
    });
  }

  // 2. Match selectedColor first (so white variant image and price are picked up immediately!)
  if (!matchingVariant && selectedColor) {
    matchingVariant = realVariants.find((v) => {
      const vColor = v.attributes?.color || v.color || v.attributes?.colour || v.colour;
      return String(vColor).toLowerCase() === String(selectedColor).toLowerCase();
    });
  }

  // 3. Fallback to size
  if (!matchingVariant && size) {
    matchingVariant = realVariants.find((v) => {
      const vSize = cleanSizeVal(v);
      return vSize && String(vSize).toLowerCase() === String(size).toLowerCase();
    });
  }

  // 4. Fallback to first real variant
  if (!matchingVariant && realVariants.length > 0) {
    matchingVariant = realVariants[0];
  }

  const matchingVariantId = String(matchingVariant?._id || matchingVariant?.id || '');

  // Keep ?variant=<id> synced in URL (preserving existing params such as luxury=true)
  useEffect(() => {
    if (realVariants.length === 0 || !matchingVariantId) return;
    const key = `${id}:${urlVariantId}`;
    if (urlVariantId && hydratedVariantKeyRef.current !== key) return;
    if (searchParams.get('variant') === matchingVariantId) return;
    const next = new URLSearchParams(searchParams);
    next.set('variant', matchingVariantId);
    setSearchParams(next, { replace: true });
  }, [id, matchingVariantId, realVariants.length, urlVariantId, searchParams, setSearchParams]);

  // Reset gallery slide index whenever selected variant changes
  useEffect(() => {
    setActiveImg(0);
    setIsVideoActive(false);
    setLightboxIndex(null);
    setQuantity(1);
  }, [matchingVariantId, selectedColor, size]);

  // Build Flipkart-style thumbnail swatches for colors / sizes that own variant images
  const colorSwatchMap = useMemo(() => {
    const map = {};
    availableColors.forEach((c) => {
      const lower = String(c).toLowerCase();
      const match = realVariants.find((v) => {
        const vColor = v.attributes?.color || v.color || v.attributes?.colour || v.colour;
        return String(vColor || '').toLowerCase() === lower && getOwnVariantImages(v).length > 0;
      });
      if (match) {
        map[lower] = getOwnVariantImages(match)[0];
      }
    });
    return map;
  }, [availableColors, realVariants]);

  const sizeSwatchMap = useMemo(() => {
    if (availableColors.length > 1) return {};
    const map = {};
    availableSizes.forEach((s) => {
      const lower = String(s).toLowerCase();
      const match = realVariants.find((v) => {
        const vSize = cleanSizeVal(v);
        return vSize && String(vSize).toLowerCase() === lower && getOwnVariantImages(v).length > 0;
      });
      if (match) {
        map[lower] = getOwnVariantImages(match)[0];
      }
    });
    return map;
  }, [availableColors.length, availableSizes, realVariants]);

  const handleSelectColor = (colorName, leadImgUrl = '') => {
    setLeadColorImageUrl(leadImgUrl);
    setPreferredVariantId('');
    setSelectedColor(colorName);
    setActiveImg(0);
    setIsVideoActive(false);
    const variantsForColor = realVariants.filter((v) => {
      const vColor = v.attributes?.color || v.color || v.attributes?.colour || v.colour;
      return String(vColor).toLowerCase() === String(colorName).toLowerCase();
    });

    if (variantsForColor.length > 0) {
      // Find variant matching current size, or take first variant of this color
      const matching = variantsForColor.find((v) => {
        const vSize = v.attributes?.size || v.size || (v.value ? `${v.value}${v.weightUnit || ''}` : '') || v.name;
        return String(vSize).toLowerCase() === String(size).toLowerCase();
      }) || variantsForColor[0];

      const vSize = matching.attributes?.size || matching.size || (matching.value ? `${matching.value}${matching.weightUnit || ''}` : '') || matching.name;
      if (vSize) {
        setSize(vSize);
      }
    }
  };

  const handleSelectSize = (s) => {
    setLeadColorImageUrl('');
    setPreferredVariantId('');
    setSize(s);
    setActiveImg(0);
    setIsVideoActive(false);
    const sVariant = realVariants.find((v) => {
      const vColor = v.attributes?.color || v.color || v.attributes?.colour || v.colour;
      const vSize = v.attributes?.size || v.size || (v.value ? `${v.value}${v.weightUnit || ''}` : '') || v.name;
      const colorMatches = !selectedColor || String(vColor).toLowerCase() === String(selectedColor).toLowerCase();
      return colorMatches && String(vSize).toLowerCase() === String(s).toLowerCase();
    }) || realVariants.find((v) => {
      const vSize = v.attributes?.size || v.size || (v.value ? `${v.value}${v.weightUnit || ''}` : '') || v.name;
      return String(vSize).toLowerCase() === String(s).toLowerCase();
    });

    if (sVariant) {
      const vColor = sVariant.attributes?.color || sVariant.color || sVariant.attributes?.colour || sVariant.colour;
      if (vColor && availableColors.some((c) => String(c).toLowerCase() === String(vColor).toLowerCase())) {
        setSelectedColor(vColor);
      }
    }
  };

  const variantImage = extractVariantImage(matchingVariant);

  const variantImages = realVariants
    .map(extractVariantImage)
    .filter(Boolean);

  const rawImages = Array.isArray(product?.images) && product.images.length > 0
    ? product.images.map(resolveImage).filter(Boolean)
    : [];

  const mainImage =
    (product ? getProductImage(product) : null) ||
    resolveImage(product?.thumbnail) ||
    resolveImage(product?.image) ||
    resolveImage(product?.img) ||
    rawImages[0] ||
    variantImages[0] ||
    (isFootwear ? SHOE_GALLERY[0] : 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80');

  // Gallery across all colours (selected colour first), tracking which colour each thumbnail belongs to
  const { images, galleryImageColorMap } = useMemo(() => {
    const fallbackGallery = product ? getVariantImages(matchingVariant, product) : [];
    const activeColorName = selectedColor || availableColors[0] || '';
    const activeColorLower = String(activeColorName).toLowerCase();

    const colorImagesMap = new Map();
    const colorDisplayMap = new Map();

    availableColors.forEach((c) => {
      const lower = String(c).toLowerCase();
      if (!colorImagesMap.has(lower)) {
        colorImagesMap.set(lower, []);
        colorDisplayMap.set(lower, c);
      }
    });

    realVariants.forEach((v) => {
      const rawColor = String(
        v?.attributes?.color || v?.color || v?.attributes?.colour || v?.colour || ''
      ).trim();
      const lower = rawColor.toLowerCase();
      if (!lower || lower === 'standard') return;
      if (!colorImagesMap.has(lower)) {
        colorImagesMap.set(lower, []);
        colorDisplayMap.set(lower, rawColor);
      }
      const list = colorImagesMap.get(lower);
      getOwnVariantImages(v).forEach((url) => {
        if (url && !list.includes(url)) {
          list.push(url);
        }
      });
    });

    const combined = [];
    const urlToColor = {};

    const pushImagesForColor = (urls, colorLabel, preferLeadUrl = '') => {
      const ordered =
        preferLeadUrl && urls.includes(preferLeadUrl)
          ? [preferLeadUrl, ...urls.filter((u) => u !== preferLeadUrl)]
          : urls;
      ordered.forEach((url) => {
        if (!url) return;
        if (!combined.includes(url)) {
          combined.push(url);
        }
        if (colorLabel && !urlToColor[url]) {
          urlToColor[url] = colorLabel;
        }
      });
    };

    const ownActiveUrls = [];
    getOwnVariantImages(matchingVariant).forEach((url) => {
      if (url && !ownActiveUrls.includes(url)) ownActiveUrls.push(url);
    });
    if (activeColorLower && colorImagesMap.has(activeColorLower)) {
      colorImagesMap.get(activeColorLower).forEach((url) => {
        if (url && !ownActiveUrls.includes(url)) ownActiveUrls.push(url);
      });
    }

    const activeFallbackUrls =
      ownActiveUrls.length > 0
        ? ownActiveUrls
        : fallbackGallery.length > 0
          ? fallbackGallery
          : isFootwear
            ? SHOE_GALLERY
            : [mainImage].filter(Boolean);

    pushImagesForColor(
      activeFallbackUrls,
      colorDisplayMap.get(activeColorLower) || activeColorName,
      leadColorImageUrl
    );

    availableColors.forEach((c) => {
      const lower = String(c).toLowerCase();
      if (lower === activeColorLower) return;
      const otherUrls = colorImagesMap.get(lower) || [];
      pushImagesForColor(otherUrls, colorDisplayMap.get(lower) || c);
    });

    return {
      images: combined,
      galleryImageColorMap: urlToColor,
    };
  }, [
    product,
    matchingVariant,
    selectedColor,
    availableColors,
    realVariants,
    isFootwear,
    mainImage,
    leadColorImageUrl,
  ]);

  const productVideoUrl = useMemo(() => {
    return product ? getProductVideo(product) : '';
  }, [product]);

  // Preload ONLY the selected variant's first image
  const firstSelectedVariantImg = images[0] || '';
  useEffect(() => {
    if (!firstSelectedVariantImg || typeof document === 'undefined') return undefined;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = firstSelectedVariantImg;
    link.dataset.variantPreload = 'true';
    document.head.appendChild(link);
    return () => {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
    };
  }, [firstSelectedVariantImg]);

  const currentDisplayImage = images[activeImg] || images[0] || mainImage;

  // Determine store mode for Similar Products and cart actions
  const isCurrentLuxury = Boolean(
    product?.isLuxury === true ||
    String(product?.storeType || '').toLowerCase() === 'luxury' ||
    isLuxuryProduct
  );

  const rawPrice =
    getVariantPrice(matchingVariant) ??
    getVariantPrice(product?.defaultVariant) ??
    getVariantPrice(product?.variants?.[0]) ??
    parseNumPrice(product?.price) ??
    parseNumPrice(product?.numericPrice) ??
    18000;
  const standardPrice = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
  const priorityPrice = Math.round(standardPrice * 1.07);
  const selectedPrice = fulfilment === 'priority' ? priorityPrice : standardPrice;
  const rawMrp =
    getVariantMrp(matchingVariant) ??
    getVariantMrp(product?.defaultVariant) ??
    getVariantMrp(product?.variants?.[0]) ??
    parseNumPrice(product?.originalPrice) ??
    parseNumPrice(product?.mrp) ??
    Math.round(standardPrice * 1.15);
  const mrp = typeof rawMrp === 'number' ? rawMrp : Number(String(rawMrp).replace(/[^0-9.-]+/g, '')) || standardPrice;
  const discount = Math.max(0, Math.round(((mrp - selectedPrice) / mrp) * 100));
  const badgeType = product?.badgeType || (product?.isVipDrop ? 'EXCLUSIVE' : null);
  const cashback = Math.round(selectedPrice * 0.1);
  const emi = Math.round(selectedPrice / 12);

  const totalReviews = RATING_BARS.reduce((sum, r) => sum + r.count, 0);
  const maxBar = Math.max(...RATING_BARS.map((r) => r.count));

  const selectedVariantId =
    getCartVariantId(matchingVariant) ||
    getCartVariantId(product?.defaultVariant) ||
    getCartVariantId(product?.variants?.[0]);
  const selectedVariantOutOfStock = matchingVariant
    ? isCartVariantOutOfStock(matchingVariant)
    : false;
  const rawVariantStock = matchingVariant?.stock ?? product?.stock;

  // Keep document title, canonical link, and Open Graph / Twitter tags in sync on client navigation
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const applyHeadMetadata = (meta) => {
      if (!meta) return;
      document.title = meta.title;

      const setMetaTag = (attrName, attrValue, content) => {
        if (!content) return;
        let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
        if (!el) {
          el = document.createElement('meta');
          el.setAttribute(attrName, attrValue);
          document.head.appendChild(el);
        }
        el.setAttribute('content', content);
      };

      setMetaTag('name', 'description', meta.description);
      setMetaTag('property', 'og:site_name', meta.siteName);
      setMetaTag('property', 'og:type', meta.type);
      setMetaTag('property', 'og:url', meta.url);
      setMetaTag('property', 'og:title', meta.ogTitle);
      setMetaTag('property', 'og:description', meta.description);
      setMetaTag('property', 'og:image', meta.image);
      setMetaTag('property', 'og:image:secure_url', meta.image);
      setMetaTag('property', 'og:image:type', meta.imageType);
      setMetaTag('property', 'og:image:alt', meta.imageAlt);
      if (meta.priceAmount) {
        setMetaTag('property', 'product:price:amount', meta.priceAmount);
        setMetaTag('property', 'product:price:currency', meta.priceCurrency || 'INR');
      }
      setMetaTag('name', 'twitter:card', 'summary_large_image');
      setMetaTag('name', 'twitter:title', meta.ogTitle);
      setMetaTag('name', 'twitter:description', meta.description);
      setMetaTag('name', 'twitter:image', meta.image);

      let canonical = document.head.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', meta.url);
    };

    const siteOrigin = import.meta.env?.VITE_APP_BASE_URL || window.location.origin;
    if (product) {
      applyHeadMetadata(
        buildProductMetadata(product, {
          productId: canonicalProductId || id,
          variantId: selectedVariantId || '',
          isLuxury: isCurrentLuxury,
          siteOrigin,
        })
      );
    }

    return () => {
      document.head.querySelectorAll('meta[property^="product:"]').forEach((el) => el.remove());
      applyHeadMetadata(buildDefaultSiteMetadata({ siteOrigin }));
    };
  }, [product, canonicalProductId, id, selectedVariantId, isCurrentLuxury]);

  const whatsappShareUrl = useMemo(() => {
    if (!product) return '';
    return getWhatsAppShareUrl(
      {
        ...product,
        id: canonicalProductId || id,
        sellingPrice: standardPrice || product.sellingPrice,
      },
      {
        isLuxury: isCurrentLuxury,
        variantId: selectedVariantId || '',
      }
    );
  }, [product, canonicalProductId, id, standardPrice, isCurrentLuxury, selectedVariantId]);
  const maxOrderQty =
    typeof rawVariantStock === 'number' && rawVariantStock > 0
      ? Math.min(99, rawVariantStock)
      : 99;
  const isSelectedVariantInCart = Boolean(
    selectedVariantId && isVariantInCart(selectedVariantId)
  );

  const addCurrentToCart = () => {
    if (!product) return;
    const vId = selectedVariantId;
    const rawVendorId =
      product.vendorId ||
      product.vendor?._id ||
      product.vendor?.id ||
      (typeof product.vendor === 'string' && /^[0-9a-fA-F]{24}$/.test(product.vendor) ? product.vendor : null) ||
      (product.createdBy && /^[0-9a-fA-F]{24}$/.test(String(product.createdBy)) ? String(product.createdBy) : null);

    const rawVendorName =
      product.vendor?.companyName ||
      product.vendorName ||
      (typeof product.vendor === 'string' && !/^[0-9a-fA-F]{24}$/.test(product.vendor) ? product.vendor : null) ||
      product.brand ||
      '';

    const isAdmin = Boolean(
      product.isAdminProduct ||
      product.owner === 'admin' ||
      product.createdBy === 'admin' ||
      rawVendorId === 'admin' ||
      String(rawVendorName).toLowerCase().includes('admin')
    );

    const vendorName = isAdmin ? 'Vendora Official (Admin Direct)' : (rawVendorName || 'Exclusive Atelier');
    const vendorId = isAdmin ? 'admin' : (rawVendorId || null);

    dispatch(
      addToCart({
        id: product.id || product._id,
        _id: product._id || product.id,
        productId: product._id || product.id,
        name: product.name,
        price: selectedPrice,
        image: currentDisplayImage,
        brand: product.brand || vendorName,
        size: size,
        color: selectedColor || matchingVariant?.attributes?.color || matchingVariant?.color || 'Standard',
        variantId: vId,
        vendorId: vendorId,
        sellerId: vendorId,
        vendor: product.vendor || (vendorName ? { companyName: vendorName } : null),
        vendorName: vendorName,
        sellerName: vendorName,
        isAdminProduct: isAdmin,
        owner: isAdmin ? 'admin' : 'vendor',
        quantity,
      })
    );
  };

  const handleAdd = () => {
    requireAuth(() => {
      if (selectedVariantOutOfStock) return;
      addVariantToCart({
        variantId: selectedVariantId,
        productId: getCartProductId(product),
        quantity,
      });
    }, {
      message: 'Please log in to add items to your cart.',
    });
  };

  const handleBuyNow = () => {
    requireAuth(() => {
      addCurrentToCart();
      navigate('/customer/cart');
    }, {
      message: 'Please log in to purchase this item.',
    });
  };

  if (!product) {
    if (loading) {
      return (
        <div className="max-w-3xl mx-auto px-6 py-28 text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#2A160E]" />
          <p className="text-sm font-mono text-stone-500">Loading product details...</p>
        </div>
      );
    }
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-5">
        <h1 className="font-sans text-2xl font-bold text-gray-950">Product not found</h1>
        <p className="text-sm text-text-secondary">
          This product is not available right now.
        </p>
        <div className="flex items-center justify-center pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-stone-800 text-white text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#f7f7f7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-8 sm:pb-12">
        {/* Back link */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-600 hover:text-black mb-3 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* ============ LEFT: gallery ============ */}
          <div className="lg:col-span-7 lg:sticky lg:top-28 self-start">
            <ProductSwapGallery
              images={images}
              alt={product.name}
              isVideoActive={isVideoActive}
              onCloseVideo={() => setIsVideoActive(false)}
              onImageChange={(idx) => {
                const targetUrl = images[idx];
                const targetColor = targetUrl ? galleryImageColorMap[targetUrl] : null;
                const currentLower = String(selectedColor || availableColors[0] || '').toLowerCase();
                if (targetColor && String(targetColor).toLowerCase() !== currentLower) {
                  handleSelectColor(targetColor, targetUrl);
                  return;
                }
                setActiveImg(idx);
              }}
              onMainImageClick={(idx) => setLightboxIndex(idx)}
              videoContent={
                productVideoUrl ? (
                  <ProductVideo
                    src={productVideoUrl}
                    poster={currentDisplayImage}
                    mode="detail"
                    className="max-h-[300px] lg:max-h-[430px] rounded-2xl shadow-sm"
                  />
                ) : null
              }
              topLeft={
                <div className="flex flex-wrap items-center gap-2">
                  {badgeType && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold tracking-wider uppercase shadow-md ${badgeType === 'EXCLUSIVE'
                        ? 'bg-black text-amber-300 border border-amber-400/40 backdrop-blur-sm'
                        : badgeType === 'PRICE DROP'
                          ? 'bg-rose-600 text-white'
                          : badgeType === 'BEST SELLER'
                            ? 'bg-amber-500 text-gray-950 font-extrabold'
                            : 'bg-black text-white'
                        }`}
                    >
                      {badgeType === 'EXCLUSIVE' && <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                      {badgeType === 'PRICE DROP' && <TrendingDown className="w-3.5 h-3.5 text-white" />}
                      {badgeType === 'BEST SELLER' && <Flame className="w-3.5 h-3.5 fill-current" />}
                      {badgeType}
                    </span>
                  )}
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-medium text-gray-900 border border-emerald-100 shadow-sm">
                    <BadgeCheck className="w-4 h-4 text-emerald-600" />
                    <span className="hidden sm:inline">Authenticity Certified</span>
                    <span className="sm:hidden">Certified</span>
                  </div>
                </div>
              }
              topRight={
                <div className="flex items-center gap-0.5 sm:gap-1.5 text-gray-800">
                  <button
                    type="button"
                    aria-label="Wishlist"
                    onClick={handleToggleWishlist}
                    className="min-w-[44px] min-h-[44px] px-2 rounded-full hover:bg-stone-100/80 flex items-center justify-center gap-1.5 cursor-pointer group transition-colors"
                  >
                    <Heart
                      className={`w-6 h-6 transition-all active:scale-125 ${heartPop ? 'animate-heart-pop ' : ''}${isLiked ? 'fill-red-500 text-red-500' : 'text-stone-700 group-hover:text-black'}`}
                    />
                    <span className="text-xs font-medium font-sans">{isLiked ? 'Saved' : '82.1k'}</span>
                  </button>
                  {wishlistError && (
                    <span role="alert" className="text-[11px] font-medium text-rose-600">
                      {wishlistError}
                    </span>
                  )}
                  {whatsappShareUrl && (
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on WhatsApp"
                      title="Share on WhatsApp"
                      className="min-w-[44px] min-h-[44px] rounded-full hover:bg-emerald-50 text-[#128C7E] hover:text-[#075E54] flex items-center justify-center transition-colors cursor-pointer active:scale-95"
                    >
                      <FaWhatsapp className="w-5 h-5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              }
              bottomRight={
                <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2 text-sm font-medium">
                  <Star className="w-4 h-4 fill-emerald-600 text-emerald-600" />
                  4.7
                  <span className="h-4 w-px bg-gray-300" />
                  <span className="text-gray-500">{totalReviews}+</span>
                </div>
              }

              railExtra={
                <>
                  {/* Video Thumbnail (if product has video) */}
                  {Boolean(productVideoUrl) && (
                    <button
                      type="button"
                      onClick={() => setIsVideoActive(true)}
                      className={`shrink-0 w-20 h-20 lg:w-24 lg:h-24 rounded-2xl bg-stone-900 p-1.5 transition-all relative overflow-hidden group cursor-pointer ${isVideoActive ? 'border-2 border-amber-400 ring-2 ring-amber-400/30 shadow-xs' : 'border border-stone-700 hover:border-stone-500'
                        }`}
                      aria-label="View product video"
                    >
                      {images[0] ? (
                        <img
                          src={images[0]}
                          alt="Product video preview"
                          className="w-full h-full object-cover rounded-xl opacity-60 group-hover:opacity-75 transition-opacity"
                        />
                      ) : (
                        <div className="w-full h-full bg-stone-800 rounded-xl" />
                      )}
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white">
                        <span className="w-7 h-7 rounded-full bg-black/70 backdrop-blur-xs flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                          <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
                        </span>
                        <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-amber-200">
                          Video
                        </span>
                      </div>
                    </button>
                  )}

                  <div className="shrink-0 w-24 !h-auto rounded-2xl bg-white p-3 text-center hidden lg:flex flex-col items-center gap-2 border border-gray-200">
                    <span className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-emerald-700" />
                    </span>
                    <span className="text-[11px] leading-tight text-gray-700">
                      Certificate of authenticity
                    </span>
                  </div>
                </>
              }
            />
          </div>

          {/* ============ RIGHT: details ============ */}
          <div className="lg:col-span-5 space-y-4">
            {/* Title card */}
            <div className="bg-white rounded-3xl p-6 space-y-3">
              <p className="text-xs text-text-secondary">
                {category} <span className="mx-1">·</span> {product.brand || 'Featured'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-950 leading-snug">
                {product.name}
              </h1>
              <div className="flex flex-wrap items-baseline gap-2.5 pt-0.5">
                <span className="font-sans text-2xl sm:text-[26px] font-bold text-gray-950">
                  {formatCurrency(selectedPrice)}
                </span>
                {mrp > selectedPrice && (
                  <span className="text-sm line-through text-gray-400 font-medium">
                    {formatCurrency(mrp)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-mono font-bold text-emerald-800">
                    {discount}% OFF
                  </span>
                )}
              </div>
              {product.description && (
                <p className="text-xs sm:text-[13px] text-text-secondary leading-relaxed">{product.description}</p>
              )}
            </div>

            {/* Size, Color + fulfilment + price card */}
            <div className="bg-white rounded-3xl p-6 space-y-5">
              {/* Color Selection (Flipkart style: clean, minimal pill with light grey border) */}
              {availableColors.length > 0 && (
                <div className="space-y-2.5 pb-2 border-b border-stone-100">
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      Selected Color: <b className="capitalize text-slate-900">{selectedColor || availableColors[0]}</b>
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {availableColors.length} {availableColors.length === 1 ? 'Color' : 'Colors'} Available
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-2.5">
                    {availableColors.map((c) => {
                      const isSelected = String(selectedColor || availableColors[0]).toLowerCase() === String(c).toLowerCase();
                      const swatchUrl = colorSwatchMap[String(c).toLowerCase()];
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleSelectColor(c)}
                          className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${swatchUrl ? 'p-1.5 pr-3' : 'px-4 py-2'
                            } ${isSelected
                              ? 'border-2 border-slate-500 bg-slate-50 text-slate-900 shadow-xs'
                              : 'border border-gray-200 hover:border-gray-300 bg-white text-slate-700'
                            }`}
                        >
                          {swatchUrl && (
                            <img
                              src={swatchUrl}
                              alt={c}
                              loading="lazy"
                              className="w-7 h-7 rounded-lg object-cover border border-stone-200 shrink-0"
                            />
                          )}
                          <span className="capitalize">{c}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Selection (Light grey borders, no harsh black borders) */}
              {hasSizes && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      Selected Size: <b>{size}</b>
                    </span>
                    <span className="font-medium underline cursor-pointer">Size Guide</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {availableSizes.map((s) => {
                      const sVariant = realVariants.find((v) => {
                        const vColor = v.attributes?.color || v.color || v.attributes?.colour || v.colour;
                        const vSize = cleanSizeVal(v);
                        const colorMatches = !selectedColor || String(vColor).toLowerCase() === String(selectedColor).toLowerCase();
                        return colorMatches && vSize && String(vSize).toLowerCase() === String(s).toLowerCase();
                      }) || realVariants.find((v) => {
                        const vSize = cleanSizeVal(v);
                        return vSize && String(vSize).toLowerCase() === String(s).toLowerCase();
                      });
                      const sPrice = getVariantPrice(sVariant) || standardPrice;
                      const sizeSwatch = sizeSwatchMap[String(s).toLowerCase()];
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleSelectSize(s)}
                          className={`min-h-[44px] rounded-xl py-2 px-1.5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${size === s
                            ? 'border-2 border-slate-500 bg-slate-50 shadow-xs text-slate-900'
                            : 'border border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                            }`}
                        >
                          {sizeSwatch && (
                            <img
                              src={sizeSwatch}
                              alt={s}
                              loading="lazy"
                              className="w-6 h-6 rounded object-cover border border-stone-200 mb-0.5"
                            />
                          )}
                          <span className="block text-sm font-semibold">{s}</span>
                          <span className="block text-[10px] text-gray-500 font-medium">
                            {formatCurrency(sPrice)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Fulfilment options */}
              <div className="space-y-3">
                {[
                  {
                    key: 'standard',
                    label: 'Standard',
                    eta: `Sourced by ${daysFromNow(8)}`,
                    price: standardPrice,
                    note: 'Lowest price',
                    icon: Truck,
                  },
                  {
                    key: 'priority',
                    label: 'Fast Delivery',
                    eta: `Sourced by ${daysFromNow(3)}`,
                    price: priorityPrice,
                    note: 'Recommended price',
                    icon: Truck,
                  },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setFulfilment(opt.key)}
                    className={`w-full rounded-xl border p-3 flex items-center gap-3 text-left transition-all ${fulfilment === opt.key
                      ? 'border-slate-400 bg-slate-50/60 shadow-xs'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${fulfilment === opt.key ? 'border-slate-600' : 'border-gray-300'
                        }`}
                    >
                      {fulfilment === opt.key && <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-600">
                        {opt.label}
                      </span>
                      <span className="block text-sm text-gray-950">{opt.eta}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-base font-bold text-gray-950">
                        {formatCurrency(opt.price)}
                      </span>
                      <span className="block text-[11px] text-gray-500">{opt.note}</span>
                    </span>
                  </button>
                ))}
              </div>

              {/* Price block: Real price cut + Offer price + Badges */}
              <div className="space-y-2.5 p-3.5 sm:p-4 rounded-xl bg-gray-50/90 border border-gray-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5 font-mono">
                    <BadgeCheck className="w-4 h-4" /> Your Price
                  </span>
                  {badgeType && (
                    <span
                      className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${badgeType === 'EXCLUSIVE'
                        ? 'bg-black text-amber-300 border border-amber-400/30'
                        : badgeType === 'PRICE DROP'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-500 text-gray-950 font-extrabold'
                        }`}
                    >
                      {badgeType}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-baseline gap-3 sm:gap-4">
                  {mrp > selectedPrice && (
                    <div className="flex items-baseline gap-1.5 text-gray-400">
                      <span className="text-[11px] uppercase font-mono tracking-wider font-semibold">MRP:</span>
                      <span className="text-base sm:text-lg line-through font-medium text-gray-400">
                        {formatCurrency(mrp)}
                      </span>
                    </div>
                  )}
                  <span className="font-sans text-2xl sm:text-3xl font-bold text-gray-950">
                    {formatCurrency(selectedPrice)}
                  </span>
                  {discount > 0 && (
                    <span className="rounded-full bg-emerald-100 border border-emerald-200 px-3 py-1 text-xs font-mono font-bold text-emerald-800">
                      {discount}% OFF (Save {formatCurrency(mrp - selectedPrice)})
                    </span>
                  )}
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  Free insured delivery + <b className="text-gray-950">{formatCurrency(cashback)}</b> cashback as a gift card.
                </p>
              </div>

              {/* Quantity selector */}
              <div className="flex items-center justify-between gap-4 pt-1">
                <div>
                  <span className="block text-sm font-semibold text-gray-950">Quantity</span>
                  <span className="block text-[11px] text-gray-500">
                    {selectedVariantOutOfStock
                      ? 'Currently out of stock'
                      : typeof rawVariantStock === 'number' && rawVariantStock > 0 && rawVariantStock <= 10
                        ? `Only ${rawVariantStock} left in stock`
                        : 'Select quantity'}
                  </span>
                </div>
                <div className="inline-flex items-center rounded-xl border border-gray-200 bg-gray-50/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || selectedVariantOutOfStock}
                    aria-label="Decrease quantity"
                    className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-gray-800 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span
                    className="min-w-[36px] text-center font-mono text-sm font-bold text-gray-950"
                    aria-live="polite"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxOrderQty, q + 1))}
                    disabled={quantity >= maxOrderQty || selectedVariantOutOfStock}
                    aria-label="Increase quantity"
                    className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-gray-800 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Actions directly below Price & Quantity: full-width on mobile, >=48px tall */}
              <div className="flex flex-col sm:grid sm:grid-cols-5 gap-3 pt-1">
                <SquashButton
                  onClick={handleBuyNow}
                  className="order-2 sm:order-1 sm:col-span-2 w-full min-h-[48px] rounded-xl"
                  surfaceClassName="w-full min-h-[48px] rounded-xl bg-gray-200 hover:bg-gray-300 py-3 px-4 text-xs sm:text-sm font-bold text-gray-950 transition-colors flex items-center justify-center cursor-pointer"
                >
                  Buy Now
                </SquashButton>
                <ProductCartButton
                  variant="detail"
                  inCart={isSelectedVariantInCart}
                  justAdded={wasJustAdded(getCartProductId(product) || selectedVariantId)}
                  loading={isAddingProduct(getCartProductId(product) || selectedVariantId)}
                  outOfStock={selectedVariantOutOfStock}
                  onClick={handleAdd}
                  idleLabel="Add to Cart"
                  className="order-1 sm:order-2 sm:col-span-3 w-full min-h-[48px]"
                  surfaceClassName="w-full min-h-[48px] py-3 text-sm sm:text-[15px] shadow-md"
                />
              </div>
              {getCartError(getCartProductId(product) || selectedVariantId) && (
                <p role="alert" className="text-xs font-medium text-rose-600 pt-1">
                  {getCartError(getCartProductId(product) || selectedVariantId)}
                </p>
              )}
            </div>

            {/* EMI */}
            <div className="bg-white rounded-3xl p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-950">
                  EMI from {formatCurrency(emi)}
                  <span className="text-gray-400 font-normal">/month</span>
                </p>
                <p className="text-xs text-gray-500 mt-0.5">0% on UPI · select bank offers available</p>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-500" />
            </div>

            {/* Offer + trust */}
            <div className="rounded-3xl bg-amber-50 border border-amber-200/70 p-5 flex items-center gap-4">
              <span className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow-sm shrink-0">
                <Gift className="w-7 h-7 text-amber-700" />
              </span>
              <div className="flex-1">
                <p className="text-lg font-bold text-gray-950">Download app &amp; get ₹2000 off</p>
                <p className="text-xs text-gray-600">Instant cashback gift card on your first app order</p>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-500" />
            </div>

            <div className="rounded-3xl bg-white border-2 border-indigo-200 divide-y divide-indigo-100">
              {[
                { icon: ShieldCheck, text: '100% Buyer Protection & Exchanges' },
                { icon: Gift, text: `Get Flat ${formatCurrency(cashback)} Cashback As A Gift Card` },
                { icon: Banknote, text: 'Cash On Delivery Available' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-3 px-5 py-4">
                  <Icon className="w-5 h-5 text-indigo-700 shrink-0" />
                  <span className="flex-1 text-sm font-medium text-gray-900">{text}</span>
                  <ChevronRight className="w-4 h-4 text-gray-500" />
                </div>
              ))}
            </div>

            {/* Delivery & authentication */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 px-1">
                Delivery and authentication
              </p>
              <div className="bg-white rounded-3xl divide-y divide-gray-100">
                <div className="flex items-center gap-3 p-5">
                  <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-950">Fulfilled by our verified partner</p>
                    <p className="text-xs text-gray-500">Verified seller</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-5">
                  <BadgeCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-950">Includes authentication certificate</p>
                    <p className="text-xs text-gray-500">Checked against global standards</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============ Reviews Section ============ */}
        <div id="reviews" className="mt-8 bg-white rounded-3xl p-6 sm:p-8 space-y-6 scroll-mt-24">

          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8A6A2B] font-mono">
                Verified Customer Feedback
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-950 mt-0.5 font-sans">
                From the customers
              </h2>
            </div>

            {/* Right: Write Review Button + Rating Summary directly on its right with compact height */}
            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={handleOpenReviewModal}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-mono font-bold tracking-wider uppercase transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
              >
                <Camera className="w-3.5 h-3.5 text-[#C5A25D]" />
                <span>Write a Review</span>
              </button>

              {/* Rating Bar (Placed to the right of Write a Review, compact height) */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-stone-50 border border-stone-200/80 shadow-2xs">
                <div className="flex items-center gap-1.5 pr-2.5 border-r border-stone-200/90 shrink-0">
                  <span className="text-base sm:text-lg font-bold text-gray-950 leading-none">4.7</span>
                  <span className="text-[10px] font-bold text-stone-400">/5</span>
                  <div className="flex ml-0.5">
                    <Stars value={4.7} className="w-2.5 h-2.5" />
                  </div>
                </div>

                <div className="w-20 sm:w-24 space-y-0.5 shrink-0">
                  {RATING_BARS.map((r) => (
                    <div key={r.star} className="flex items-center gap-1 text-[8.5px] leading-none">
                      <span className="w-2 text-stone-400 font-mono text-[8px]">{r.star}</span>
                      <div className="flex-1 h-1 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-stone-900"
                          style={{ width: `${maxBar ? (r.count / maxBar) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="w-3 text-right text-stone-400 font-mono text-[7.5px]">{r.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ============ 2-COLUMN SPLIT: LEFT = SCROLLABLE REVIEWS (Aadha) | RIGHT = PHOTO REVIEWS (Aadha) ============ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">

            {/* LEFT HALF: SCROLLABLE CUSTOMER REVIEWS (Max height with smooth scroll) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-stone-100">
                <h3 className="font-sans font-bold text-base text-stone-900">
                  Customer Reviews ({displayedReviews.length})
                </h3>
                <span className="text-[11px] font-mono text-stone-400">Scrollable list</span>
              </div>

              {/* Scrollable Container for 10+ reviews */}
              <div className="max-h-[440px] overflow-y-auto space-y-3 pr-2 scrollbar-thin">
                {displayedReviews.map((rv) => {
                  const reviewerName = rv.name || rv.user?.name || rv.userName || 'Verified Buyer';
                  const reviewText = rv.text || rv.comment || rv.review;
                  const reviewDate = rv.when || (rv.createdAt ? new Date(rv.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent');
                  const reviewPhoto = rv.image || (Array.isArray(rv.images) && rv.images[0]) || null;

                  return (
                    <div
                      key={rv.id || rv._id || reviewerName + reviewDate}
                      className="rounded-xl bg-stone-50/70 hover:bg-stone-50 border border-stone-200/60 p-3 sm:p-3.5 space-y-1.5 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-[#FF5A00] text-white text-[11px] font-medium flex items-center justify-center shadow-2xs">
                            {reviewerName[0]}
                          </span>
                          <div>
                            <span className="text-[12px] font-semibold text-gray-900 block leading-tight">{reviewerName}</span>
                            <span className="text-[10px] text-emerald-700 font-mono flex items-center gap-1">
                              <BadgeCheck className="w-3 h-3 text-emerald-600 inline" /> Verified Buyer
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] text-stone-400 font-mono">{reviewDate}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Stars value={rv.rating || 5} className="w-3 h-3" />
                      </div>

                      <p className="text-xs sm:text-[12.5px] text-stone-600 font-normal leading-relaxed font-sans">{reviewText}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT HALF: CUSTOMER PHOTO REVIEWS GALLERY */}
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-stone-100">
                <h3 className="font-sans font-bold text-base text-stone-900 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#8A6A2B]" />
                  <span>Customer Photos &amp; Unboxing ({photoReviews.length})</span>
                </h3>
                <span className="text-[11px] font-mono text-stone-400">Click to expand</span>
              </div>

              {/* Photo Grid with max height */}
              <div className="max-h-[440px] overflow-y-auto pr-1">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {photoReviews.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      onClick={() => setSelectedPhoto(item)}
                      className="group relative aspect-square rounded-2xl overflow-hidden bg-stone-100 border border-stone-200/90 shadow-2xs hover:shadow-md transition-all cursor-pointer"
                    >
                      <img
                        src={item.image}
                        alt={item.caption || item.name}
                        className="w-full h-full object-cover group-hover:scale-106 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

                      {/* Caption & Reviewer Overlay */}
                      <div className="absolute bottom-2 left-2 right-2 text-white">
                        <p className="text-[10.5px] font-bold truncate leading-tight drop-shadow-sm">
                          {item.name}
                        </p>
                        <p className="text-[9.5px] text-stone-200 line-clamp-1 opacity-90 drop-shadow-xs">
                          {item.caption || item.text}
                        </p>
                      </div>

                      {/* Star Badge in Top Right */}
                      <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md rounded-full px-1.5 py-0.5 flex items-center gap-0.5 text-[9px] text-white font-mono">
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                        <span>{item.rating || 5}</span>
                      </div>
                    </div>
                  ))}

                  {/* Add Your Photo Box */}
                  <div
                    onClick={handleOpenReviewModal}
                    className="aspect-square rounded-2xl border-2 border-dashed border-stone-300 hover:border-stone-500 bg-stone-50/60 hover:bg-stone-100 flex flex-col items-center justify-center p-3 text-center cursor-pointer transition-all group"
                  >
                    <span className="w-8 h-8 rounded-full bg-white group-hover:bg-stone-900 group-hover:text-white text-stone-700 flex items-center justify-center shadow-2xs transition-colors mb-1.5">
                      <Camera className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-stone-700 group-hover:text-stone-950">
                      + Add Photo
                    </span>
                    <span className="text-[9.5px] text-stone-400 mt-0.5">
                      Share your unboxing
                    </span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Product Gallery Lightbox Preview Modal */}
          <ImageLightbox
            isOpen={lightboxIndex !== null}
            images={images}
            initialIndex={lightboxIndex ?? 0}
            alt={product.name}
            onClose={() => setLightboxIndex(null)}
          />

          {/* Lightbox / Zoom Photo Preview Modal */}
          {selectedPhoto && selectedPhotoImages.length > 0 && typeof document !== 'undefined' && createPortal(
            <div
              onClick={() => setSelectedPhoto(null)}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedPhoto.name} review photo`}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={`relative inline-flex flex-col w-fit ${isNarrowReviewPhoto ? 'min-w-[320px]' : ''} max-w-[90vw] max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl border border-stone-200`}
              >
                <div className={`relative flex items-center justify-center ${isNarrowReviewPhoto ? 'bg-neutral-100 w-full' : ''}`}>
                  <img
                    src={selectedPhotoImages[reviewPhotoIdx] || selectedPhoto.image}
                    alt={selectedPhoto.name}
                    draggable={false}
                    onLoad={(e) => {
                      const renderedW = e.currentTarget.getBoundingClientRect().width;
                      setIsNarrowReviewPhoto(renderedW > 0 && renderedW < 320);
                    }}
                    className="block max-h-[65vh] max-w-full w-auto h-auto object-contain"
                  />

                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(null)}
                    aria-label="Close photo preview"
                    className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {selectedPhotoImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setReviewPhotoIdx((prev) => (prev - 1 + selectedPhotoImages.length) % selectedPhotoImages.length)}
                        aria-label="Previous review photo"
                        className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center cursor-pointer transition-all backdrop-blur-xs"
                      >
                        <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewPhotoIdx((prev) => (prev + 1) % selectedPhotoImages.length)}
                        aria-label="Next review photo"
                        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center cursor-pointer transition-all backdrop-blur-xs"
                      >
                        <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-medium tabular-nums backdrop-blur-xs pointer-events-none">
                        {reviewPhotoIdx + 1} / {selectedPhotoImages.length}
                      </div>
                    </>
                  )}
                </div>

                <div className="w-0 min-w-full p-4 space-y-1.5 overflow-y-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-stone-950 truncate">{selectedPhoto.name}</span>
                    <Stars value={selectedPhoto.rating || 5} />
                  </div>
                  {selectedPhoto.caption && (
                    <p className="text-xs font-semibold text-stone-800 break-words">
                      {selectedPhoto.caption}
                    </p>
                  )}
                  <p className="text-xs text-stone-600 font-sans leading-relaxed break-words">
                    "{selectedPhoto.text}"
                  </p>
                </div>
              </div>
            </div>,
            document.body
          )}

          {/* Write Review & Upload Photo Interactive Modal */}
          {isReviewModalOpen && typeof document !== 'undefined' && createPortal(
            <div
              onClick={() => setIsReviewModalOpen(false)}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Write a Customer Review"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-stone-200"
              >
                {/* Fixed Header */}
                <div className="shrink-0 flex items-center justify-between border-b border-stone-200/80 px-5 py-3.5 bg-white">
                  <div>
                    <h3 className="font-sans font-bold text-base sm:text-lg text-gray-950 leading-tight">
                      Write a Customer Review
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">Share your experience &amp; unboxing photos</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReviewModalOpen(false)}
                    aria-label="Close review modal"
                    className="min-w-[40px] min-h-[40px] rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleReviewSubmit} className="flex flex-col flex-1 min-h-0">
                  {/* Scrollable Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto px-5 py-3.5 space-y-3">
                    <div>
                      <label className="block text-xs font-mono font-bold uppercase tracking-wider text-stone-600 mb-1">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Alisha S."
                        value={reviewForm.name}
                        onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-stone-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-bold uppercase tracking-wider text-stone-600 mb-1">
                        Rating
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                            className="p-0.5 text-amber-400 hover:scale-110 transition-transform cursor-pointer"
                          >
                            <Star
                              className={`w-6 h-6 ${star <= reviewForm.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-stone-300'
                                }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-bold uppercase tracking-wider text-stone-600 mb-1">
                        Review Feedback
                      </label>
                      <textarea
                        required
                        rows={2}
                        placeholder="Write your thoughts on craftsmanship, delivery, and authenticity..."
                        value={reviewForm.text}
                        onChange={(e) => setReviewForm({ ...reviewForm, text: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-stone-500 outline-none resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-bold uppercase tracking-wider text-stone-600 mb-1 flex items-center justify-between">
                        <span>Add Unboxing / Product Photo (Optional)</span>
                        <span className="text-[10.5px] text-stone-400 font-sans font-normal">JPG, PNG, WEBP</span>
                      </label>

                      {!reviewForm.image ? (
                        <label
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={handleDrop}
                          className={`w-full border-2 border-dashed rounded-2xl p-3 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1 ${isDragging
                            ? 'border-[#C5A25D] bg-[#FAF8F5]'
                            : 'border-stone-300 hover:border-stone-400 bg-stone-50/70 hover:bg-stone-50'
                            }`}
                        >
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileSelect}
                            className="hidden"
                          />
                          <div className="w-8 h-8 rounded-full bg-white shadow-xs border border-stone-200 flex items-center justify-center text-stone-600">
                            <Upload className="w-4 h-4 text-[#8C6226]" />
                          </div>
                          <p className="text-xs font-semibold text-stone-800">
                            Click to upload <span className="font-normal text-stone-500">or drag & drop</span>
                          </p>
                          <p className="text-[10px] text-stone-400">
                            Share unboxing pictures or real looks (up to 5 MB)
                          </p>
                        </label>
                      ) : (
                        <div className="relative rounded-2xl overflow-hidden border border-stone-200 bg-stone-50 p-2 flex items-center gap-3">
                          <img
                            src={reviewForm.image}
                            alt="Review attachment preview"
                            className="w-14 h-14 rounded-xl object-cover border border-stone-200 shadow-2xs shrink-0 bg-white"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-stone-900 truncate flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              Photo attached
                            </p>
                            <p className="text-[11px] text-stone-500 truncate mt-0.5">
                              {reviewForm.caption || 'Product unboxing picture'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            aria-label="Remove attached photo"
                            className="min-w-[40px] min-h-[40px] rounded-full hover:bg-stone-200 text-stone-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                            title="Remove photo"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {reviewForm.image && (
                      <div>
                        <label className="block text-xs font-mono font-bold uppercase tracking-wider text-stone-600 mb-1">
                          Photo Caption
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Unboxing with certificate"
                          value={reviewForm.caption}
                          onChange={(e) => setReviewForm({ ...reviewForm, caption: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-stone-500 outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Fixed Footer */}
                  <div className="shrink-0 border-t border-stone-200/80 px-5 py-3 bg-stone-50/70 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsReviewModalOpen(false)}
                      className="flex-1 py-2.5 rounded-xl border border-stone-300 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingReview}
                      className="flex-1 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs flex items-center justify-center gap-2"
                    >
                      {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

        </div>

        {/* ============ Similar products (shared for Classic & Luxury) ============ */}
        <SimilarProducts
          product={product}
          store={isCurrentLuxury ? 'luxury' : 'classic'}
          isProductLoading={loading && !product}
        />
      </div>

      {/* Remove Wishlist Confirmation Modal */}
      <RemoveWishlistModal
        isOpen={showRemoveModal}
        onClose={() => setShowRemoveModal(false)}
        onConfirm={handleConfirmRemove}
        product={getEnrichedProduct()}
      />
    </div>
  );
};

export default ProductDetail;