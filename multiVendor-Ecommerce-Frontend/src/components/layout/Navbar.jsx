// src/components/layout/Navbar.jsx
import {
  ArrowRight, Bell, ChevronDown, ChevronLeft, ChevronRight, Globe,
  Heart, Layers, LogOut, Menu,
  Package,
  RefreshCw,
  Search, ShoppingCart, Sparkles, Ticket, Trash2,
  User,
  X
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import { useRoleNotifications } from '../../hooks/useRoleNotifications';
import AutoTranslate from '../../utils/language/AutoTranslate';
import { addToCart } from '../../redux/cart/cartSlice';
import { useCartUi } from '../../context/CartUiContext';
import {
  fetchCategorySubcategories,
  fetchCustomerCategories,
  fetchCustomerWishlist,
  localToggleWishlist,
  removeFromCustomerWishlist,
} from '../../redux/customer/customerSlice';
import { USER_ROLES } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';
import { fetchPincodeDetails } from '../../utils/pincodeService';
import RemoveWishlistModal from '../customer/RemoveWishlistModal';
import SquashButton from '../common/SquashButton';
import StoreModeToggle from './StoreModeToggle';
import EverkartLogo from '../common/EverkartLogo';
import { getWishlistProductId, getWishlistRecordId, sanitizeWishlistEntries } from '../../utils/wishlistUtils';

import {
  CATEGORY_ITEMS,
  MEGA_MENU_DATA,
  getCategoryLocalFallbackImage,
  getFallbackSubcategories,
  resolveCategoryImageUrl,
} from '../../utils/navbarData';

const POPULAR_CITIES = [
  { city: 'Mumbai', pincode: '400001', state: 'Maharashtra' },
  { city: 'Delhi NCR', pincode: '110001', state: 'Delhi' },
  { city: 'Bengaluru', pincode: '560001', state: 'Karnataka' },
  { city: 'Hyderabad', pincode: '500001', state: 'Telangana' },
  { city: 'Kolkata', pincode: '700001', state: 'West Bengal' },
  { city: 'Chennai', pincode: '600001', state: 'Tamil Nadu' },
  { city: 'Pune', pincode: '411001', state: 'Maharashtra' },
];

// Clean vector SVG country flags (no emoji)
const CountryFlag = ({ code, className = 'w-4 h-3 rounded-[2px] shadow-2xs border border-black/10 shrink-0 inline-block overflow-hidden align-middle' }) => {
  switch (code) {
    case 'IN':
      return (
        <svg viewBox="0 0 640 480" className={className} aria-label="India">
          <path fill="#FF9933" d="M0 0h640v160H0z" />
          <path fill="#FFFFFF" d="M0 160h640v160H0z" />
          <path fill="#128807" d="M0 320h640v160H0z" />
          <circle cx="320" cy="240" r="40" fill="#000080" />
          <circle cx="320" cy="240" r="32" fill="#FFFFFF" />
          <circle cx="320" cy="240" r="8" fill="#000080" />
        </svg>
      );
    case 'AE':
      return (
        <svg viewBox="0 0 640 480" className={className} aria-label="UAE">
          <path fill="#00732F" d="M0 0h640v160H0z" />
          <path fill="#FFFFFF" d="M0 160h640v160H0z" />
          <path fill="#000000" d="M0 320h640v160H0z" />
          <path fill="#FF0000" d="M0 0h160v480H0z" />
        </svg>
      );
    case 'US':
      return (
        <svg viewBox="0 0 640 480" className={className} aria-label="United States">
          <path fill="#BD3D44" d="M0 0h640v480H0z" />
          <path stroke="#FFFFFF" strokeWidth="37" d="M0 55h640M0 129h640M0 203h640M0 277h640M0 351h640M0 425h640" />
          <path fill="#192F5D" d="M0 0h260v258H0z" />
          <circle cx="130" cy="129" r="28" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );
    case 'UK':
      return (
        <svg viewBox="0 0 640 480" className={className} aria-label="United Kingdom">
          <path fill="#012169" d="M0 0h640v480H0z" />
          <path stroke="#FFFFFF" strokeWidth="60" d="m0 0 640 480M640 0 0 480" />
          <path stroke="#C8102E" strokeWidth="40" d="m0 0 640 480M640 0 0 480" />
          <path stroke="#FFFFFF" strokeWidth="100" d="M320 0v480M0 240h640" />
          <path stroke="#C8102E" strokeWidth="60" d="M320 0v480M0 240h640" />
        </svg>
      );
    default:
      return <Globe className="w-3.5 h-3.5 text-slate-600" />;
  }
};

const CURRENCIES = [
  { code: 'IN', label: 'INR (₹)' },
  { code: 'AE', label: 'AED (د.إ)' },
  { code: 'US', label: 'USD ($)' },
  { code: 'UK', label: 'GBP (£)' },
];

// Sleek high-precision location pin with transparent center cutout
const LocationPinIcon = ({ className = 'w-3.5 h-3.5 text-prime-blue', ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C7.58172 2 4 5.58172 4 10C4 15.355 11.238 21.464 11.547 21.723C11.808 21.942 12.192 21.942 12.453 21.723C12.762 21.464 20 15.355 20 10C20 5.58172 16.4183 2 12 2ZM12 13C13.6569 13 15 11.6569 15 10C15 8.34315 13.6569 7 12 7C10.3431 7 9 8.34315 9 10C9 11.6569 10.3431 13 12 13Z"
    />
  </svg>
);

export const Navbar = () => {
  const dispatch = useAppDispatch();
  const { openCartDrawer } = useCartUi();
  const { role, user, customerUser: authCustomerUser, isAuthenticated, logout, openLoginModal } = useAuth();
  const customerSession = useAppSelector((state) => state.auth?.sessions?.customer);
  const cartItems = useAppSelector((state) => state.cart.items);
  const wishlist = useAppSelector((state) => state.customer.wishlist || []);
  const totalCartCount = cartItems.reduce((acc, i) => acc + i.quantity, 0);
  const navigate = useNavigate();

  // Reactive Customer Authentication Check for Customer Storefront Navbar
  const customerToken =
    customerSession?.token ||
    (typeof window !== 'undefined' ? localStorage.getItem('customer_token') : null);
  const customerUser = customerSession?.user || authCustomerUser || (role === USER_ROLES.CUSTOMER ? user : null);
  const rawRole = (customerUser?.role || '').toUpperCase();
  const isCustomerLoggedIn = Boolean(
    customerToken &&
    customerUser &&
    (rawRole === 'CUSTOMER' || rawRole === '' || rawRole === 'USER')
  );

  const getCustomerDisplayName = () => {
    if (!customerUser) return 'Member';
    const name = (customerUser.name || customerUser.displayName || customerUser.firstName || '').trim();
    if (name && name.toUpperCase() !== 'N/A' && name.toLowerCase() !== 'admin') {
      return name.split(/\s+/)[0];
    }
    if (customerUser.email && customerUser.email.toUpperCase() !== 'N/A') {
      const emailPrefix = customerUser.email.split('@')[0];
      return emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
    }
    return 'VIP Member';
  };

  const displayName = getCustomerDisplayName();
  const firstName = displayName;
  const avatarLetter = (displayName || 'M').charAt(0).toUpperCase();

  const fullCustomerName = useMemo(() => {
    if (!customerUser) return '';
    const name = (customerUser.name || customerUser.displayName || `${customerUser.firstName || ''} ${customerUser.lastName || ''}`).trim();
    if (name && name.toUpperCase() !== 'N/A') return name;
    return displayName;
  }, [customerUser, displayName]);

  const customerEmail = useMemo(() => {
    const email = customerUser?.email;
    return email && email.toUpperCase() !== 'N/A' ? email : null;
  }, [customerUser]);

  const customerPhone = useMemo(() => {
    const phone = customerUser?.phone || customerUser?.phoneNumber || customerUser?.mobile;
    return phone && phone.toUpperCase() !== 'N/A' ? phone : null;
  }, [customerUser]);

  const customerAddress = useMemo(() => {
    if (!customerUser) return null;
    const parts = [];
    if (customerUser.city && customerUser.city.toUpperCase() !== 'N/A') parts.push(customerUser.city);
    if (customerUser.state && customerUser.state.toUpperCase() !== 'N/A') parts.push(customerUser.state);
    const loc = parts.join(', ');
    const pin = customerUser.pincode && customerUser.pincode.toUpperCase() !== 'N/A' ? ` (${customerUser.pincode})` : '';
    if (loc) return `${loc}${pin}`;
    if (customerUser.address && customerUser.address.toUpperCase() !== 'N/A') return customerUser.address;
    return null;
  }, [customerUser]);
  const location = useLocation();
  const isLuxuryPage =
    location.pathname === '/luxury-store' ||
    location.pathname === '/customer/luxury-store' ||
    location.pathname.startsWith('/luxury');

  // Top Page Scroll Reading Progress Indicator
  const [scrollProgress, setScrollProgress] = useState(0);

  // Staged scroll visibility states:
  // 1. Blue ticker heading removes FIRST on initial scroll down
  // 2. White category navigation options hide AFTER as scroll continues
  const [showCategoryNav, setShowCategoryNav] = useState(true);
  const [showBlueTicker, setShowBlueTicker] = useState(true);

  const showCategoryNavRef = useRef(true);
  const showBlueTickerRef = useRef(true);
  const lastScrollYRef = useRef(0);
  const isTransitioningRef = useRef(false);

  // Smooth horizontal navbar category scroll (wheel, click-and-drag, touch, fade arrows)
  const catScrollRef = useRef(null);
  const [canScrollCatLeft, setCanScrollCatLeft] = useState(false);
  const [canScrollCatRight, setCanScrollCatRight] = useState(false);
  const isDraggingCatRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragScrollLeftRef = useRef(0);
  const hasDraggedCatRef = useRef(false);

  const updateCatScrollState = () => {
    const el = catScrollRef.current;
    if (!el) return;
    setCanScrollCatLeft(el.scrollLeft > 2);
    setCanScrollCatRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };

  // Synchronize refs with state
  useEffect(() => {
    showCategoryNavRef.current = showCategoryNav;
    showBlueTickerRef.current = showBlueTicker;
  }, [showCategoryNav, showBlueTicker]);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Dynamic typewriter placeholder effect for luxury search bar
  const SEARCH_PLACEHOLDERS = [
    'Search for Cartier Love Bracelet...',
    'Search for Baccarat Rouge 540...',
    'Search for Van Cleef Alhambra...',
    'Search for Dior Rouge Couture...',
    'Search for Tom Ford Lost Cherry...',
    'Search for Rolex Daytona Oystersteel...',
    'Search for La Mer Crème de la Mer...',
    'Search for Tiffany & Co. Soleste Ring...',
  ];

  const [placeholderText, setPlaceholderText] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isDeletingPlaceholder, setIsDeletingPlaceholder] = useState(false);

  useEffect(() => {
    const currentPhrase = SEARCH_PLACEHOLDERS[placeholderIndex % SEARCH_PLACEHOLDERS.length];
    let timer;

    if (!isDeletingPlaceholder) {
      if (placeholderText.length < currentPhrase.length) {
        timer = setTimeout(() => {
          setPlaceholderText(currentPhrase.slice(0, placeholderText.length + 1));
        }, 50);
      } else {
        timer = setTimeout(() => {
          setIsDeletingPlaceholder(true);
        }, 1600);
      }
    } else {
      if (placeholderText.length > 0) {
        timer = setTimeout(() => {
          setPlaceholderText(placeholderText.slice(0, -1));
        }, 25);
      } else {
        setIsDeletingPlaceholder(false);
        setPlaceholderIndex((prev) => (prev + 1) % SEARCH_PLACEHOLDERS.length);
      }
    }

    return () => clearTimeout(timer);
  }, [placeholderText, isDeletingPlaceholder, placeholderIndex]);

  // Location selector state
  const [selectedLocation, setSelectedLocation] = useState(
    () => localStorage.getItem('saved_delivery_location') || 'Select Delivery Location'
  );
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [customPincode, setCustomPincode] = useState('');
  const [isPincodeLoading, setIsPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState('');

  // Currency selector state
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(CURRENCIES[0]);

  // User & Wishlist dropdown menu states
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [wishlistDropdownOpen, setWishlistDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const userMenuRef = useRef(null);
  const wishlistDropdownRef = useRef(null);
  const notificationsRef = useRef(null);

  const {
    notifications: customerNotifications,
    unreadCount: customerUnreadNotifications,
    markAsRead: markCustomerNotificationRead,
    markAllAsRead: markAllCustomerNotificationsRead,
    deleteNotification: deleteCustomerNotification,
  } = useRoleNotifications({ enabled: isCustomerLoggedIn, limit: 15 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpandedCategory, setMobileExpandedCategory] = useState(null);

  // Dynamic categories from Redux & API (both customer and admin stores)
  const customerCategories = useAppSelector((state) => state.customer.categories) || [];
  const adminCategories = useAppSelector((state) => state.admin?.categories) || [];
  const adminSubcategories = useAppSelector((state) => state.admin?.subcategories) || [];
  const subcategoriesByCategory = useAppSelector((state) => state.customer.subcategoriesByCategory) || {};

  useEffect(() => {
    dispatch(fetchCustomerCategories());
  }, [dispatch]);

  const dynamicCategories = useMemo(() => {
    const rawList = [
      ...(Array.isArray(customerCategories) ? customerCategories : []),
      ...(Array.isArray(adminCategories) ? adminCategories : []),
    ];
    const seen = new Set();
    const result = [];
    for (const c of rawList) {
      if (!c) continue;
      const id = String(c._id || c.id || '');
      const name = String(c.name || '').trim();
      if (!name) continue;
      // Skip legacy dummy placeholders if any
      if (id.startsWith('cat-jewellery-default') || id.startsWith('cat-perfumes-default')) {
        continue;
      }
      // Strict separation: classic store shows classic categories; luxury store shows luxury categories
      const cType = String(c.type || (c.isLuxury ? 'luxury' : '')).toLowerCase().trim();
      if (!isLuxuryPage && (cType === 'luxury' || c.isLuxury === true)) {
        continue;
      }
      if (isLuxuryPage && cType === 'classic') {
        continue;
      }
      const dedupeKey = id || name.toLowerCase();
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        result.push(c);
      }
    }
    return result;
  }, [customerCategories, adminCategories, isLuxuryPage]);

  // Keep dynamic API categories first; fall back to static vertical items until API data arrives
  const staticFallbackCategories = useMemo(
    () => CATEGORY_ITEMS.filter((c) => c.id !== 'all' && !c.isSale),
    []
  );
  const allCategories = dynamicCategories.length > 0 ? dynamicCategories : staticFallbackCategories;

  // ALL mega dropdown state
  const [isAllMenuOpen, setIsAllMenuOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [subcatLoadingId, setSubcatLoadingId] = useState(null);
  const allMenuRef = useRef(null);
  const allMenuTimeoutRef = useRef(null);

  const cancelCloseAllMenu = () => {
    if (allMenuTimeoutRef.current) {
      clearTimeout(allMenuTimeoutRef.current);
      allMenuTimeoutRef.current = null;
    }
  };

  const closeAllMenuWithDelay = () => {
    cancelCloseAllMenu();
    allMenuTimeoutRef.current = setTimeout(() => {
      setIsAllMenuOpen(false);
      setHoveredCategory(null);
    }, 220);
  };

  const handleAllMouseEnter = () => {
    cancelCloseAllMenu();
    setActiveMegaCategory(null);
    setIsAllMenuOpen(true);
    // Initially only show category list; subcategory appears when cursor enters a category
    setHoveredCategory(null);
  };

  const handleCategoryHover = (cat) => {
    setHoveredCategory(cat);
    const catId = cat?._id || cat?.id;
    if (catId) {
      setSubcatLoadingId(catId);
      dispatch(fetchCategorySubcategories(catId)).finally(() => {
        setSubcatLoadingId(null);
      });
    }
  };

  const getCategorySubcategories = (cat) => {
    if (!cat) return [];
    const catId = String(cat._id || cat.id || '');

    // 1. Check customer subcategories cache
    const fromApi = subcategoriesByCategory[catId];
    if (Array.isArray(fromApi) && fromApi.length > 0) {
      return fromApi;
    }

    // 2. Check cat.subcategories array directly on category object
    if (Array.isArray(cat.subcategories) && cat.subcategories.length > 0) {
      return cat.subcategories;
    }

    // 3. Check admin subcategories in Redux
    if (Array.isArray(adminSubcategories) && adminSubcategories.length > 0) {
      const matched = adminSubcategories.filter((s) => {
        if (!s) return false;
        const sCatId = String(
          s.categoryId?._id ||
          s.categoryId?.id ||
          s.categoryId ||
          s.category?._id ||
          s.category?.id ||
          s.category ||
          ''
        );
        return sCatId && (sCatId === catId || sCatId === String(cat.slug) || sCatId === String(cat.name));
      });
      if (matched.length > 0) {
        return matched;
      }
    }

    // 4. Fallback to curated static subcategories when API returns empty items
    return getFallbackSubcategories(cat.name || cat.slug || '');
  };

  const buildCategoryUrl = (cat, sub) => {
    const cId = cat?._id || cat?.id;
    const catName = encodeURIComponent(cat?.name || '');
    const catParam = cId ? `categoryId=${cId}&category=${catName}` : `category=${catName}`;
    if (!sub) return `/customer/categories?${catParam}`;
    if (sub.isStaticFallback) {
      return `/customer/categories?${catParam}&q=${encodeURIComponent(sub.name)}`;
    }
    return `/customer/categories?${catParam}&subCategoryId=${sub._id || sub.id}&subCategory=${encodeURIComponent(sub.name)}`;
  };

  const currentSubcategories = useMemo(() => {
    return getCategorySubcategories(hoveredCategory);
  }, [hoveredCategory, subcategoriesByCategory, adminSubcategories]);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wishlistDropdownRef.current && !wishlistDropdownRef.current.contains(event.target)) {
        setWishlistDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (allMenuRef.current && !allMenuRef.current.contains(event.target)) {
        setIsAllMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus on page navigation
  useEffect(() => {
    setWishlistDropdownOpen(false);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    setIsAllMenuOpen(false);
  }, [location.pathname]);

  const handleWishlistAddToCart = (item) => {
    const id = getWishlistProductId(item);
    if (!id) return;
    const inner =
      (item?.product && typeof item.product === 'object' ? item.product : null) ||
      (item?.productId && typeof item.productId === 'object' ? item.productId : null) ||
      item;
    const name = inner?.name || inner?.title || item?.name || item?.title || 'Luxury Product';
    const rawPrice = inner?.sellingPrice ?? inner?.price ?? item?.price ?? item?.numericPrice ?? 0;
    const price = typeof rawPrice === 'number' ? rawPrice : Number(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;
    const image =
      inner?.image ??
      inner?.img ??
      inner?.thumbnail ??
      inner?.images?.[0] ??
      item?.image ??
      item?.img ??
      item?.thumbnail ??
      item?.images?.[0] ??
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';

    dispatch(
      addToCart({
        id,
        productId: id,
        ...(inner?.variantId || item?.variantId ? { variantId: inner?.variantId || item?.variantId } : {}),
        name,
        price,
        image,
        brand: inner?.brand || item?.brand || 'Exclusive Atelier',
        quantity: 1,
      })
    );
  };

  const [itemToRemove, setItemToRemove] = useState(null);

  const handleWishlistRemove = (item) => {
    setItemToRemove(item);
  };

  const handleConfirmWishlistRemove = () => {
    if (!itemToRemove) return;
    const item = itemToRemove;
    const prodId = getWishlistProductId(item);
    const rawRecordId = getWishlistRecordId(item);
    const wishlistId = rawRecordId && rawRecordId !== prodId ? rawRecordId : null;

    if (!prodId && !wishlistId) {
      setItemToRemove(null);
      return;
    }

    dispatch(localToggleWishlist(item));
    if (isCustomerLoggedIn) {
      dispatch(removeFromCustomerWishlist({ wishlistId, productId: prodId, item }));
    }
    setItemToRemove(null);
  };

  // Deduplicated Wishlist for Display (ignores legacy ID-less entries without wiping valid ones)
  const uniqueWishlist = React.useMemo(() => sanitizeWishlistEntries(wishlist), [wishlist]);

  // Active Mega-Menu Category (hover controlled)
  const [activeMegaCategory, setActiveMegaCategory] = useState(null);

  const isProductPage =
    location.pathname.includes('/categories') ||
    location.pathname.includes('/products') ||
    location.pathname.includes('/product/');

  const isProductDetailPage =
    location.pathname.startsWith('/customer/product/') ||
    location.pathname.startsWith('/product/');

  const isCustomerContext =
    location.pathname.startsWith('/customer') ||
    location.pathname === '/' ||
    location.pathname === '/luxury-store' ||
    location.pathname === '/luxury-bags' ||
    location.pathname === '/gift-guide' ||
    location.pathname === '/founders-drop' ||
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/payment') ||
    role === USER_ROLES.CUSTOMER;

  useEffect(() => {
    const el = catScrollRef.current;
    if (!el) return undefined;

    updateCatScrollState();
    const ro = new ResizeObserver(updateCatScrollState);
    ro.observe(el);
    window.addEventListener('resize', updateCatScrollState);

    const handleWheel = (e) => {
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (!delta) return;
      const atLeft = el.scrollLeft <= 1;
      const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      if ((delta < 0 && atLeft) || (delta > 0 && atRight)) {
        return; // At either end: allow normal vertical page scroll
      }
      e.preventDefault();
      el.scrollLeft += delta;
      updateCatScrollState();
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateCatScrollState);
      el.removeEventListener('wheel', handleWheel);
    };
  }, [allCategories.length, isCustomerContext, isProductDetailPage]);

  // Reset category ribbon visibility when switching routes (e.g. Classic <-> Luxury)
  useEffect(() => {
    setShowCategoryNav(true);
    showCategoryNavRef.current = true;
    isTransitioningRef.current = false;
    lastScrollYRef.current = Math.max(0, typeof window !== 'undefined' ? window.scrollY : 0);
  }, [location.pathname, location.search]);

  // Track window scroll progress with staged sequential hiding (blue ticker first, white category after)
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;

      window.requestAnimationFrame(() => {
        const currentScrollY = Math.max(0, window.scrollY);
        const totalHeight =
          document.documentElement.scrollHeight - document.documentElement.clientHeight;

        // Top horizontal reading progress bar
        if (totalHeight > 0) {
          const progress = (currentScrollY / totalHeight) * 100;
          setScrollProgress(Math.min(100, Math.max(0, progress)));
        }

        // At the top of the page (<= 30px): Always show BOTH category nav and blue ticker
        if (currentScrollY <= 30) {
          if (!showCategoryNavRef.current) {
            setShowCategoryNav(true);
            showCategoryNavRef.current = true;
          }
          if (!showBlueTickerRef.current) {
            setShowBlueTicker(true);
            showBlueTickerRef.current = true;
          }
          lastScrollYRef.current = currentScrollY;
          ticking = false;
          return;
        }

        // If currently in animation transition lock, ignore scroll events to prevent layout-shift oscillation
        if (isTransitioningRef.current) {
          lastScrollYRef.current = currentScrollY;
          ticking = false;
          return;
        }

        const scrollDiff = currentScrollY - lastScrollYRef.current;

        // SCROLLING DOWN
        if (scrollDiff > 8) {
          if (showBlueTickerRef.current) {
            setShowBlueTicker(false);
            showBlueTickerRef.current = false;
          }
          if (showCategoryNavRef.current && currentScrollY > 60) {
            setShowCategoryNav(false);
            showCategoryNavRef.current = false;
            setActiveMegaCategory(null);
            setIsAllMenuOpen(false);
            isTransitioningRef.current = true;
            setTimeout(() => {
              isTransitioningRef.current = false;
              lastScrollYRef.current = Math.max(0, window.scrollY);
            }, 240);
          } else {
            lastScrollYRef.current = currentScrollY;
          }
        }
        // SCROLLING UP
        else if (scrollDiff < -10) {
          // Re-reveal the white category navigation first when scrolling up
          if (!showCategoryNavRef.current) {
            setShowCategoryNav(true);
            showCategoryNavRef.current = true;
            isTransitioningRef.current = true;
            setTimeout(() => {
              isTransitioningRef.current = false;
              lastScrollYRef.current = Math.max(0, window.scrollY);
            }, 260);
          } else if (!showBlueTickerRef.current && currentScrollY < 80) {
            // Near the top, re-reveal the blue ticker
            setShowBlueTicker(true);
            showBlueTickerRef.current = true;
            isTransitioningRef.current = true;
            setTimeout(() => {
              isTransitioningRef.current = false;
              lastScrollYRef.current = Math.max(0, window.scrollY);
            }, 240);
          }
        } else if (Math.abs(scrollDiff) > 8) {
          lastScrollYRef.current = currentScrollY;
        }

        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setMobileMenuOpen(false);
      navigate(`/customer/categories?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleSelectCity = (cityObj) => {
    const loc = `${cityObj.city}, ${cityObj.pincode}`;
    setSelectedLocation(loc);
    localStorage.setItem('saved_delivery_location', loc);
    setLocationModalOpen(false);
    setPincodeError('');
  };

  const handleApplyCustomPincode = async (e) => {
    e.preventDefault();
    const clean = customPincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setIsPincodeLoading(true);
    setPincodeError('');
    try {
      const details = await fetchPincodeDetails(clean);
      if (details) {
        const place = details.city || details.area || 'Deliver to';
        const loc = `${place}, ${clean}`;
        setSelectedLocation(loc);
        localStorage.setItem('saved_delivery_location', loc);
        setLocationModalOpen(false);
        setCustomPincode('');
      } else {
        setPincodeError('Invalid PIN code. Please enter a valid Indian postal PIN.');
      }
    } catch {
      setPincodeError('Could not verify PIN code. Please try again.');
    } finally {
      setIsPincodeLoading(false);
    }
  };

  const handleLogout = () => {
    logout(USER_ROLES.CUSTOMER);
    setUserMenuOpen(false);
    navigate('/');
  };

  const activeRibbonCategory = useMemo(() => {
    if (!activeMegaCategory) return null;
    return (
      allCategories.find((c) => {
        const id = String(c._id || c.id || '');
        const slug = String(c.slug || '').toLowerCase();
        const name = String(c.name || '').toLowerCase();
        const target = String(activeMegaCategory).toLowerCase();
        return id === target || slug === target || name === target;
      }) || null
    );
  }, [activeMegaCategory, allCategories]);

  const activeRibbonSubcats = useMemo(() => {
    return getCategorySubcategories(activeRibbonCategory);
  }, [activeRibbonCategory, subcategoriesByCategory, adminSubcategories]);

  const activeMenuContent = activeMegaCategory ? MEGA_MENU_DATA[activeMegaCategory] : null;

  const isMegaMenuOpen = Boolean(activeMenuContent || activeRibbonCategory);

  const getProfileLink = () => {
    switch (role) {
      case USER_ROLES.CUSTOMER:
        return '/customer/profile';
      case USER_ROLES.VENDOR:
        return '/vendor/profile-compliance';
      case USER_ROLES.PROMOTER:
        return '/promoter/dashboard';
      case USER_ROLES.INFLUENCER:
        return '/influencer/profile';
      case USER_ROLES.ADMIN:
        return '/admin/dashboard';
      default:
        return '/customer/profile';
    }
  };


  // Do not render navbar on Luxury Bags page as requested
  if (location.pathname === '/luxury-bags' || location.pathname === '/customer/luxury-bags') {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-black/[0.08] w-full  shadow-[0_2px_12px_rgba(10,17,40,0.04)]">
      <div className="w-full bg-[#f1f1f1] h-[3px] overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-prime-gold via-prime-blue to-prime-gold transition-all duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <div className="w-full px-3 py-2 sm:px-5 sm:py-1.5 lg:px-10 flex items-center justify-between gap-2 sm:gap-3 lg:gap-5 bg-white max-w-full box-border">
        {/* Left: Brand Logo + Delivery Location */}
        <div className="flex flex-col items-start justify-center min-w-0 sm:flex-shrink-0">
          <Link to="/" aria-label="Everkart Home" className="inline-flex flex-col group leading-none max-w-full">
            <EverkartLogo variant="dark" size="sm" subtitle="Marketplace" className="!h-[28px] sm:!h-[36px] w-auto" />
          </Link>

          {/* Delivery Location Selector (aligned under "Everkart" starting at "E") */}
          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="flex items-center gap-1 ml-[38px] sm:ml-[50px] -mt-[2px] sm:-mt-[4px] max-w-[calc(100%-38px)] sm:max-w-[calc(100%-50px)] text-[10px] sm:text-[11px] leading-tight font-medium text-text-secondary hover:text-prime-blue transition-colors group text-left cursor-pointer"
            title="Choose delivery location"
            aria-label={`Delivery location: ${selectedLocation}`}
          >
            <LocationPinIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-prime-blue group-hover:text-prime-gold transition-colors flex-shrink-0" />
            <span className="truncate font-semibold transition-colors text-text-primary group-hover:text-prime-blue">
              {selectedLocation}
            </span>
            <ChevronDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-text-secondary group-hover:text-prime-blue transition-transform group-hover:translate-y-0.5 flex-shrink-0" />
          </button>
        </div>

        {/* Center: Compact Desktop Search Bar */}
        <div className="flex-1 min-w-[150px] max-w-xs lg:max-w-sm xl:max-w-md hidden md:flex items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1" role="search">
            <div className={`flex items-center w-full h-[44px] bg-[#F1F5F9] hover:bg-[#E8EDF5] focus-within:bg-white focus-within:ring-2 focus-within:ring-prime-blue/20 border border-black/[0.06] focus-within:border-prime-blue text-text-primary rounded-[10px] py-2 px-3.5 transition-all shadow-sm`}>
              <Search className={`w-4 h-4 text-prime-blue/60 flex-shrink-0 mr-2.5`} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={placeholderText || "Search for Red Jordans under 10k..."}
                aria-label="Search products"
                className={`w-full bg-transparent text-xs sm:text-sm outline-none font-normal text-text-primary placeholder:text-gray-400`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="text-text-secondary hover:text-text-primary ml-1.5 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right Side: Classic/Luxury Toggle, Language, Notifications, Wishlist, Cart (Drawer), Account, Mobile Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Classic / Luxury Store Mode Toggle (commented out) */}
          {/* <StoreModeToggle isLuxuryPage={isLuxuryPage} /> */}

          {/* Platform Language Switcher (Right side of toggle) */}
          <div className="hidden sm:block shrink-0">
            <AutoTranslate variant="navbar" />
          </div>

          {/* Customer Notifications Bell (Visible when logged in) */}
          {isCustomerLoggedIn && (
            <div className="relative shrink-0 hidden sm:block" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setWishlistDropdownOpen(false);
                  setUserMenuOpen(false);
                  setCurrencyDropdownOpen(false);
                }}
                className="w-10 h-10 rounded-[10px] transition-all relative shadow-sm flex items-center justify-center shrink-0 active:scale-95 border border-gray-200/90 hover:border-black/30 bg-white hover:bg-gray-50/80 text-gray-700 hover:text-black cursor-pointer"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[1.8]" />
                {customerUnreadNotifications > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 text-[9.5px] font-poppins font-bold rounded-full flex items-center justify-center shadow-sm bg-rose-600 text-white">
                    {customerUnreadNotifications > 9 ? '9+' : customerUnreadNotifications}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-200/90 rounded-[14px] shadow-2xl p-3 z-50 animate-fade-in space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-black/[0.06]">
                    <div className="flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-[#131A2E]" />
                      <span className="text-xs font-bold font-sans text-gray-900">
                        Notifications
                      </span>
                      {customerUnreadNotifications > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                          {customerUnreadNotifications}
                        </span>
                      )}
                    </div>
                    {customerUnreadNotifications > 0 && (
                      <button
                        type="button"
                        onClick={markAllCustomerNotificationsRead}
                        className="text-[11px] font-semibold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {customerNotifications.length === 0 ? (
                    <div className="py-6 text-center space-y-1.5">
                      <Bell className="w-6 h-6 text-stone-300 mx-auto" />
                      <p className="text-xs font-medium text-stone-500">No notifications yet</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto">
                      {customerNotifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markCustomerNotificationRead(n.id);
                            if (n.actionLink) {
                              setNotificationsOpen(false);
                              navigate(n.actionLink);
                            }
                          }}
                          className={`py-2.5 px-2 rounded-lg transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                            n.unread ? 'bg-[#FAF8F4] hover:bg-stone-100' : 'hover:bg-stone-50'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className={`text-xs truncate ${n.unread ? 'font-bold text-stone-900' : 'font-medium text-stone-600'}`}>
                              {n.title}
                            </p>
                            {n.message && (
                              <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">{n.message}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteCustomerNotification(n.id);
                            }}
                            className="p-1 text-stone-300 hover:text-rose-600 shrink-0 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Wishlist Heart Icon with Dropdown Mini Cards (Always visible on mobile & desktop) */}
          <div className="relative shrink-0 block" ref={wishlistDropdownRef}>
            <button
              type="button"
              onClick={() => {
                if (!isCustomerLoggedIn) {
                  openLoginModal();
                  return;
                }
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  navigate('/customer/wishlist');
                  return;
                }
                const nextState = !wishlistDropdownOpen;
                setWishlistDropdownOpen(nextState);
                if (nextState) {
                  dispatch(fetchCustomerWishlist());
                }
                setUserMenuOpen(false);
                setCurrencyDropdownOpen(false);
              }}
              className="w-9 h-9 sm:w-auto sm:h-auto sm:min-w-[44px] sm:min-h-[44px] rounded-[10px] transition-all relative shadow-sm flex items-center justify-center shrink-0 active:scale-95 border border-gray-200/90 hover:border-black/30 bg-white hover:bg-gray-50/80 text-gray-700 hover:text-rose-600 cursor-pointer"
              title="My Favorites / Wishlist"
              aria-label={`Wishlist, ${isCustomerLoggedIn ? uniqueWishlist.length : 0} items`}
            >
              <Heart
                className={`w-[18px] h-[18px] sm:w-4 sm:h-4 stroke-[1.8] ${isCustomerLoggedIn && uniqueWishlist.length > 0 ? 'text-rose-600 fill-rose-500' : 'text-gray-700'
                  }`}
              />
              {isCustomerLoggedIn && uniqueWishlist.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 text-[9.5px] font-poppins font-bold rounded-full flex items-center justify-center shadow-sm bg-rose-600 text-white animate-scale-in">
                  {uniqueWishlist.length}
                </span>
              )}
            </button>

            {/* Wishlist Dropdown Popover (Mini Cards) */}
            {wishlistDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-88 bg-white border border-gray-200/90 rounded-[14px] shadow-2xl p-3 z-50 animate-fade-in space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-black/[0.06]">
                  <div className="flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-rose-600 fill-rose-500" />
                    <span className="text-xs font-bold font-sans text-gray-900">
                      My Wishlist ({uniqueWishlist.length})
                    </span>
                  </div>
                  <Link
                    to="/customer/wishlist"
                    onClick={() => setWishlistDropdownOpen(false)}
                    className="text-[11px] font-semibold text-[#2A160E] hover:underline"
                  >
                    View All Vault ›
                  </Link>
                </div>

                {uniqueWishlist.length === 0 ? (
                  <div className="py-6 px-3 text-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-500 border border-rose-100 flex items-center justify-center mx-auto">
                      <Heart className="w-5 h-5 stroke-[1.8]" />
                    </div>
                    <p className="text-xs font-bold text-gray-900 font-sans">Your wishlist is empty</p>
                    <p className="text-[11px] text-gray-500 leading-tight">
                      Tap the heart icon on any piece to save it here.
                    </p>
                    <Link
                      to="/categories"
                      onClick={() => setWishlistDropdownOpen(false)}
                      className="inline-block mt-1 text-[11px] font-bold text-[#2A160E] underline"
                    >
                      Explore Collections
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="max-h-72 overflow-y-auto space-y-2 pr-1 divide-y divide-black/[0.04]">
                      {uniqueWishlist.map((rawItem) => {
                        const inner = (rawItem.product && typeof rawItem.product === 'object' ? rawItem.product : null) ||
                                      (rawItem.productId && typeof rawItem.productId === 'object' ? rawItem.productId : null) ||
                                      rawItem;
                        const itemId = getWishlistProductId(rawItem);
                        if (!itemId) return null;
                        const itemImg =
                          inner.image ||
                          inner.thumbnail ||
                          inner.img ||
                          (Array.isArray(inner.images) ? inner.images[0] : null) ||
                          rawItem.image ||
                          rawItem.thumbnail ||
                          'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80';
                        const itemPrice = inner.sellingPrice || inner.mrp || inner.price || rawItem.price || 18000;
                        const itemName = inner.name || inner.title || rawItem.name || 'Luxury Product';
                        const itemBrand = inner.brand || rawItem.brand || 'Luxury Atelier';
                        return (
                          <div
                            key={itemId}
                            className="pt-2 first:pt-0 flex items-center gap-2.5 group"
                          >
                            <Link
                              to={`/customer/product/${itemId}`}
                              onClick={() => setWishlistDropdownOpen(false)}
                              className="w-12 h-12 rounded-[8px] overflow-hidden bg-gray-100 border border-black/[0.06] shrink-0"
                            >
                              <img
                                src={itemImg}
                                alt={itemName}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            </Link>

                            <div className="flex-1 min-w-0">
                              <p className="text-[9.5px] font-mono uppercase tracking-wider text-gray-400 truncate">
                                {itemBrand}
                              </p>
                              <Link
                                to={`/customer/product/${itemId}`}
                                onClick={() => setWishlistDropdownOpen(false)}
                                className="text-xs font-semibold text-gray-900 truncate block hover:text-[#2A160E]"
                              >
                                {itemName}
                              </Link>
                              <p className="text-xs font-bold text-gray-900 mt-0.5">
                                {formatCurrency(itemPrice)}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <SquashButton
                                onClick={() => handleWishlistAddToCart(inner || rawItem)}
                                className="rounded-[6px] min-h-[44px]"
                                surfaceClassName="min-h-[44px] px-2.5 py-1 rounded-[6px] text-[10.5px] font-bold bg-[#2A160E] hover:bg-[#3A2418] text-[#FAF6F0] flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                                title="Move to Cart"
                              >
                                <ShoppingCart className="w-3 h-3" />
                                <span>Add</span>
                              </SquashButton>
                              <button
                                type="button"
                                onClick={() => handleWishlistRemove(rawItem)}
                                aria-label={`Remove ${itemName} from wishlist`}
                                className="min-w-[44px] min-h-[44px] text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                                title="Remove from Wishlist"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-black/[0.06]">
                      <Link
                        to="/customer/wishlist"
                        onClick={() => setWishlistDropdownOpen(false)}
                        className="w-full py-2 px-3 text-center block text-xs font-bold rounded-[8px] bg-[#FAF9F6] hover:bg-stone-200/70 text-gray-900 border border-stone-200 transition-colors"
                      >
                        Go to Wishlist ({uniqueWishlist.length})
                      </Link>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Cart Icon (Always visible on mobile & desktop, >=44px tap target on mobile) */}
          <button
            type="button"
            onClick={() => {
              setWishlistDropdownOpen(false);
              setUserMenuOpen(false);
              setNotificationsOpen(false);
              if (location.pathname.includes('/cart')) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                openCartDrawer();
              }
            }}
            className="flex w-9 h-9 sm:w-auto sm:h-auto sm:min-w-[44px] sm:min-h-[44px] rounded-[10px] transition-all relative shadow-sm items-center justify-center shrink-0 active:scale-95 border border-gray-200/90 hover:border-black/30 bg-white hover:bg-gray-50/80 text-gray-700 hover:text-black cursor-pointer"
            title="Open Shopping Cart"
            aria-label={`Shopping cart, ${totalCartCount} ${totalCartCount === 1 ? 'item' : 'items'}`}
          >
            <ShoppingCart className="w-[18px] h-[18px] sm:w-4 sm:h-4 stroke-[1.8]" aria-hidden="true" />
            {totalCartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 text-[10px] font-poppins font-bold rounded-full flex items-center justify-center shadow-sm bg-black text-white">
                {totalCartCount}
              </span>
            )}
          </button>

          {/* User Profile / Account Button */}
          <div className="relative shrink-0" ref={userMenuRef}>
            {isCustomerLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(!userMenuOpen);
                  setWishlistDropdownOpen(false);
                  setCurrencyDropdownOpen(false);
                }}
                className="hidden md:flex h-[44px] min-h-[44px] px-2.5 rounded-[10px] transition-all items-center gap-1.5 text-xs font-poppins font-semibold shadow-sm active:scale-95 cursor-pointer shrink-0 border border-gray-200/90 hover:border-black/30 bg-white hover:bg-gray-50/80 text-gray-900"
                title={`Account: ${displayName}`}
                aria-label={`Account menu for ${displayName}`}
              >
                <div className="w-6 h-6 rounded-full font-bold text-xs flex items-center justify-center bg-prime-blue text-prime-gold">
                  {avatarLetter}
                </div>
                <span className="hidden lg:inline max-w-[120px] truncate font-medium text-xs">
                  {displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal('signin')}
                className="flex w-9 h-9 sm:w-auto sm:h-[44px] sm:min-h-[44px] justify-center px-0 sm:px-3.5 rounded-[10px] transition-all items-center gap-1.5 text-xs font-semibold shadow-sm active:scale-95 cursor-pointer shrink-0 bg-[#FF5A00] hover:bg-[#E04F00] text-white"
                title="Sign In"
                aria-label="Account sign in"
              >
                <User className="w-[18px] h-[18px] sm:w-4 sm:h-4 stroke-[2] text-white" aria-hidden="true" />
                <span className="hidden sm:inline whitespace-nowrap">Sign In</span>
              </button>
            )}

            {/* Authenticated Customer Menu Dropdown */}
            {isCustomerLoggedIn && userMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-200/90 rounded-[12px] shadow-2xl p-2 z-50 animate-fade-in space-y-1">
                {/* CUSTOMER PROFILE HEADER */}
                <div className="px-3 py-2.5 border-b border-black/[0.06] bg-gray-50/80 rounded-lg mb-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="text-xs font-bold text-gray-900 truncate">
                      {fullCustomerName}
                    </p>
                    <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-gray-200 text-gray-800">
                      Customer
                    </span>
                  </div>
                  {customerEmail && (
                    <p className="text-[10.5px] text-gray-500 truncate">{customerEmail}</p>
                  )}
                  {customerPhone && (
                    <p className="text-[10px] text-gray-500 truncate mt-0.5">📞 {customerPhone}</p>
                  )}
                  {customerAddress && (
                    <p className="text-[10px] text-gray-500 truncate mt-0.5">📍 {customerAddress}</p>
                  )}
                </div>

                {/* CUSTOMER LINKS ONLY */}
                <Link
                  to="/customer/profile"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:text-prime-blue hover:bg-gray-50 rounded-[8px] font-medium transition-colors"
                >
                  <User className="w-4 h-4 text-gray-400" />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/customer/orders"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:text-prime-blue hover:bg-gray-50 rounded-[8px] font-medium transition-colors"
                >
                  <Package className="w-4 h-4 text-gray-400" />
                  <span>Orders</span>
                </Link>
                <Link
                  to="/customer/profile?tab=addresses"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:text-prime-blue hover:bg-gray-50 rounded-[8px] font-medium transition-colors"
                >
                  <LocationPinIcon className="w-4 h-4 text-gray-400" />
                  <span>Saved Addresses</span>
                </Link>
                <Link
                  to="/customer/wishlist"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2 text-xs text-gray-700 hover:text-prime-blue hover:bg-gray-50 rounded-[8px] font-medium transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-gray-400" />
                    <span>Wishlist</span>
                  </div>
                  {wishlist.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                      {wishlist.length}
                    </span>
                  )}
                </Link>
                <Link
                  to="/customer/coupons"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:text-prime-blue hover:bg-gray-50 rounded-[8px] font-medium transition-colors"
                >
                  <Ticket className="w-4 h-4 text-gray-400" />
                  <span>My Coupons</span>
                </Link>
                {Boolean(customerUser?.isPromoter) && (
                  <Link
                    to="/customer/promoter-coupons"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs text-amber-800 hover:text-amber-900 hover:bg-amber-50 rounded-[8px] font-semibold transition-colors"
                  >
                    <Ticket className="w-4 h-4 text-amber-600" />
                    <span>Promoter Coupons</span>
                  </Link>
                )}

                <div className="border-t border-black/[0.06] my-1 pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-[8px] font-semibold flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle Button (>=44px tap target) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="w-9 h-9 sm:min-w-[44px] sm:min-h-[44px] border border-gray-200/90 hover:border-black/30 rounded-[10px] md:hidden text-gray-700 hover:text-black flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
            title="Open Menu"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="w-[18px] h-[18px] sm:w-5 sm:h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Persistent Search Bar (Always visible on mobile beneath header controls) */}
      {isCustomerContext && (
        <div className="md:hidden px-3 pb-2 sm:pb-2.5 bg-white">
          <form onSubmit={handleSearchSubmit} className="relative" role="search">
            <div className="flex items-center w-full h-[40px] sm:min-h-[44px] bg-[#F1F5F9] focus-within:bg-white focus-within:ring-2 focus-within:ring-prime-blue/20 border border-black/[0.06] focus-within:border-prime-blue rounded-xl px-3 transition-all">
              <Search className="w-4 h-4 text-prime-blue/60 mr-2 shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={placeholderText || "Search products, brands..."}
                aria-label="Search products"
                className="w-full py-1.5 text-sm text-text-primary placeholder:text-gray-400 outline-none bg-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* ================= Mobile Sidebar Drawer (Off-Canvas Menu with Accordion) ================= */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden animate-fade-in">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Slide-in Sidebar Panel */}
          <div className="fixed inset-y-0 left-0 w-[86%] max-w-sm bg-white shadow-2xl flex flex-col z-10 transform transition-transform duration-300 ease-out overflow-hidden">
            {/* Sidebar Top Header */}
            <div className="px-4 py-2.5 border-b border-black/[0.08] flex items-center justify-between bg-surface/80">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex flex-col"
              >
                <EverkartLogo variant="dark" size="sm" subtitle="Marketplace" className="!h-[32px] w-auto" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:text-black hover:bg-gray-100 cursor-pointer active:scale-95"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Drawer Content */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {/* Primary Navigation Shortcuts (3 equal buttons, 40px height) */}
              <nav aria-label="Mobile storefront navigation" className="grid grid-cols-3 gap-2">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`h-[40px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center transition-colors ${
                    location.pathname === '/'
                      ? 'bg-prime-blue text-white border-prime-blue'
                      : 'bg-white text-stone-800 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  Home
                </Link>
                <Link
                  to="/customer/categories"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`h-[40px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center transition-colors ${
                    location.pathname.includes('/categories') && !location.search.includes('vertical=sale')
                      ? 'bg-prime-blue text-white border-prime-blue'
                      : 'bg-white text-stone-800 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  Shop All
                </Link>
                {/* Luxury link commented out
                <Link
                  to="/luxury-store"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`h-[40px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    isLuxuryPage
                      ? 'bg-[#131A2E] text-white border-[#D4AF37]'
                      : 'bg-[#F5F7FB] text-[#131A2E] border-[#D4AF37]/60 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Luxury</span>
                </Link>
                */}
                <Link
                  to="/customer/categories?vertical=sale"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`h-[40px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center transition-colors ${
                    location.search.includes('vertical=sale')
                      ? 'bg-prime-red text-white border-prime-red'
                      : 'bg-rose-50/70 text-prime-red border-rose-200 hover:bg-rose-50'
                  }`}
                >
                  Sale
                </Link>
              </nav>

              {/* Delivery Location inside mobile drawer */}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setLocationModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-stone-200 bg-stone-50/70 flex items-center justify-between text-xs text-stone-700"
              >
                <span className="flex items-center gap-2 truncate">
                  <LocationPinIcon className="w-4 h-4 text-prime-blue shrink-0" />
                  <span className="truncate font-semibold">{selectedLocation}</span>
                </span>
                <span className="text-[11px] font-bold text-prime-blue shrink-0">Change</span>
              </button>

              {/* Single Auth Action in Mobile Drawer */}
              {!isCustomerLoggedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openLoginModal('signin');
                  }}
                  className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <User className="w-4 h-4 text-white" />
                  <span>Sign In / Register</span>
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#131A2E]">{displayName}</p>
                        <span className="px-1 py-0.2 text-[8.5px] font-bold uppercase rounded bg-gray-200 text-gray-800">
                          Customer
                        </span>
                      </div>
                      {customerEmail && (
                        <p className="text-[10px] text-text-secondary truncate max-w-[200px]">{customerEmail}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleLogout();
                      }}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-black/[0.06]">
                    <Link
                      to="/customer/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-1 rounded-lg bg-white border border-stone-200 text-stone-700 hover:text-black flex flex-col items-center justify-center gap-1"
                    >
                      <User className="w-4 h-4 text-stone-600" />
                      <span className="text-[12px] font-medium leading-tight truncate max-w-full">Profile</span>
                    </Link>
                    <Link
                      to="/customer/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-1 rounded-lg bg-white border border-stone-200 text-stone-700 hover:text-black flex flex-col items-center justify-center gap-1"
                    >
                      <Package className="w-4 h-4 text-stone-600" />
                      <span className="text-[12px] font-medium leading-tight truncate max-w-full">Orders</span>
                    </Link>
                    <Link
                      to="/customer/wishlist"
                      onClick={() => setMobileMenuOpen(false)}
                      className="relative py-2 px-1 rounded-lg bg-white border border-stone-200 text-stone-700 hover:text-black flex flex-col items-center justify-center gap-1"
                    >
                      <div className="relative">
                        <Heart className="w-4 h-4 text-stone-600" />
                        {uniqueWishlist.length > 0 && (
                          <span className="absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8.5px] font-bold bg-rose-500 text-white flex items-center justify-center">
                            {uniqueWishlist.length}
                          </span>
                        )}
                      </div>
                      <span className="text-[12px] font-medium leading-tight truncate max-w-full">Favs</span>
                    </Link>
                    <Link
                      to="/customer/coupons"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-1 rounded-lg bg-white border border-stone-200 text-stone-700 hover:text-black flex flex-col items-center justify-center gap-1"
                    >
                      <Ticket className="w-4 h-4 text-stone-600" />
                      <span className="text-[12px] font-medium leading-tight truncate max-w-full">Coupons</span>
                    </Link>
                    {Boolean(customerUser?.isPromoter) && (
                      <Link
                        to="/customer/promoter-coupons"
                        onClick={() => setMobileMenuOpen(false)}
                        className="col-span-4 min-h-[40px] py-2 px-2 rounded-lg bg-amber-50 border border-amber-200 text-center text-xs font-semibold text-amber-900 hover:bg-amber-100 flex items-center justify-center truncate"
                      >
                        Promoter Coupons
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Categories Navigation with Accordion Submenu */}
              <div className="pt-2 border-t border-black/[0.06]">
                <div className="text-xs font-semibold text-text-secondary mb-2 px-1">
                  Shop by category
                </div>
                <div className="divide-y divide-black/[0.06] border-y border-black/[0.06]">
                  {allCategories.map((cat, cIdx) => {
                    const catId = cat._id || cat.id || `cat-${cIdx}`;
                    const isExpanded = mobileExpandedCategory === catId;
                    const subcats = getCategorySubcategories(cat);

                    return (
                      <div
                        key={catId}
                        className="bg-white transition-colors"
                      >
                        {/* Category Accordion Header */}
                        <button
                          type="button"
                          onClick={() => {
                            setMobileExpandedCategory(isExpanded ? null : catId);
                            if (!isExpanded && catId) {
                              dispatch(fetchCategorySubcategories(catId));
                            }
                          }}
                          className={`w-full h-[44px] flex items-center justify-between px-2 text-[14px] font-medium transition-colors cursor-pointer ${
                            isExpanded
                              ? 'bg-prime-blue text-white'
                              : 'text-text-primary hover:bg-[#F1F5F9]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="notranslate truncate">{cat.name}</span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180 text-white' : 'text-gray-400'
                            }`}
                          />
                        </button>

                        {/* Accordion Submenu */}
                        {isExpanded && (
                          <div className="p-3 bg-gray-50/70 border-t border-black/[0.04] space-y-2.5 animate-fade-in text-xs max-h-[300px] overflow-y-auto">
                            <Link
                              to={`/customer/categories?categoryId=${catId}&category=${encodeURIComponent(cat.name)}`}
                              onClick={() => setMobileMenuOpen(false)}
                              className="font-bold text-[11px] uppercase tracking-wider text-prime-blue flex items-center gap-1 hover:underline pb-1 border-b border-black/[0.05]"
                            >
                              <span>View All in {cat.name}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>

                            {subcats.length > 0 ? (
                              <div className="grid grid-cols-1 gap-1.5">
                                {subcats.map((sub, sIdx) => (
                                  <Link
                                    key={sub._id || sub.id || sIdx}
                                    to={buildCategoryUrl(cat, sub)}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="text-xs px-2.5 py-1.5 bg-white border border-black/[0.08] rounded-lg text-gray-700 hover:text-prime-blue flex items-center justify-between shadow-2xs"
                                  >
                                    <span className="truncate">{sub.name}</span>
                                    <ChevronRight className="w-3 h-3 text-gray-400 shrink-0" />
                                  </Link>
                                ))}
                              </div>
                            ) : (
                              <div className="py-2 text-center text-gray-500">
                                <p className="text-[11px]">No subcategories listed yet.</p>
                                <Link
                                  to={`/customer/categories?categoryId=${catId}&category=${encodeURIComponent(cat.name)}`}
                                  onClick={() => setMobileMenuOpen(false)}
                                  className="text-[11px] text-prime-blue font-semibold hover:underline mt-1 inline-block"
                                >
                                  Explore {cat.name} products →
                                </Link>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TIER 2: CLEAR PERSISTENT TEXT NAVIGATION (Desktop, hidden on product details pages, collapses on scroll down) */}
      {isCustomerContext && !isProductDetailPage && (
        <div
          className={`hidden md:grid w-full transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
            showCategoryNav
              ? 'opacity-100 visible pointer-events-auto'
              : 'opacity-0 invisible pointer-events-none'
          }`}
          style={{
            gridTemplateRows: showCategoryNav ? '1fr' : '0fr',
            transition: 'grid-template-rows 240ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms ease-in-out',
          }}
        >
          <div className={`min-h-0 min-w-0 w-full ${showCategoryNav && (activeMegaCategory || isAllMenuOpen) ? 'overflow-visible' : 'overflow-hidden'}`}>
            {/* Category Navigation Ribbon */}
            <div
              className="relative w-full min-w-0 border-t border-black/[0.08] bg-white"
              onMouseLeave={() => {
                setActiveMegaCategory(null);
                closeAllMenuWithDelay();
              }}
            >
              <div className="max-w-8xl mx-auto px-2 sm:px-3 lg:px-6 min-w-0">
                <nav aria-label="Main storefront navigation" className="flex flex-nowrap items-center min-w-0 w-full py-1 gap-2 sm:gap-3 text-[14px] font-sans text-[#131A2E] whitespace-nowrap">
                  {/* Pinned Left: Home & All (Never Scroll) */}
                  <div className="shrink-0 flex items-center gap-2 sm:gap-3">
                    <NavLink
                      to="/"
                      end
                      onClick={() => {
                        setActiveMegaCategory(null);
                        setIsAllMenuOpen(false);
                      }}
                      className={({ isActive }) =>
                        `transition-all duration-200 block px-2 py-1 rounded-md ${
                          isActive
                            ? 'text-[#131A2E] font-semibold border-b-2 border-[#FF5A00] -mb-[2px]'
                            : 'text-[#131A2E]/75 hover:text-[#1F5FD6] hover:border-b-2 hover:border-[#FF5A00] -mb-[2px] font-medium'
                        }`
                      }
                    >
                      Home
                    </NavLink>

                    <span className="text-black/10 font-light text-[11px]" aria-hidden="true">|</span>

                    {/* Category ALL Trigger with 2-Column Cascading Mega Menu */}
                    <div
                      onMouseEnter={handleAllMouseEnter}
                      onMouseLeave={closeAllMenuWithDelay}
                      className="relative py-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsAllMenuOpen((prev) => !prev);
                          setActiveMegaCategory(null);
                        }}
                        aria-expanded={isAllMenuOpen}
                        className={`transition-all duration-200 flex items-center gap-1.5 px-2 py-1 rounded-md cursor-pointer ${
                          isAllMenuOpen || (location.pathname.includes('/categories') && !location.search.includes('categoryId=') && !location.search.includes('category=') && !location.search.includes('vertical=sale'))
                            ? 'text-[#131A2E] font-semibold border-b-2 border-[#FF5A00] -mb-[2px]'
                            : 'text-[#131A2E]/75 hover:text-[#1F5FD6] hover:border-b-2 hover:border-[#FF5A00] -mb-[2px] font-medium'
                        }`}
                      >
                        <span>All</span>
                        <ChevronDown
                          className={`w-3 h-3 transition-transform duration-200 ${
                            isAllMenuOpen ? 'rotate-180 text-[#FF5A00]' : 'text-slate-400'
                          }`}
                        />
                      </button>
                    </div>

                    <span className="text-black/10 font-light text-[11px]" aria-hidden="true">|</span>
                  </div>

                  {/* Scrollable Middle: Dynamic Categories with soft white fades & arrows */}
                  <div className="flex-1 min-w-0 relative flex items-center">
                    {canScrollCatLeft && (
                      <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-r from-white via-white/90 to-transparent pr-4 pointer-events-none">
                        <button
                          type="button"
                          onClick={() => catScrollRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
                          aria-label="Scroll categories left"
                          className="pointer-events-auto w-6 h-6 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-xs flex items-center justify-center text-[#131A2E] cursor-pointer transition-transform active:scale-95"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div
                      ref={catScrollRef}
                      onScroll={updateCatScrollState}
                      onMouseDown={(e) => {
                        const el = catScrollRef.current;
                        if (!el) return;
                        isDraggingCatRef.current = true;
                        hasDraggedCatRef.current = false;
                        dragStartXRef.current = e.pageX;
                        dragScrollLeftRef.current = el.scrollLeft;
                      }}
                      onMouseMove={(e) => {
                        if (!isDraggingCatRef.current || !catScrollRef.current) return;
                        const dx = e.pageX - dragStartXRef.current;
                        if (Math.abs(dx) > 4) {
                          hasDraggedCatRef.current = true;
                        }
                        catScrollRef.current.scrollLeft = dragScrollLeftRef.current - dx;
                      }}
                      onMouseUp={() => {
                        isDraggingCatRef.current = false;
                      }}
                      onMouseLeave={() => {
                        isDraggingCatRef.current = false;
                      }}
                      onClickCapture={(e) => {
                        if (hasDraggedCatRef.current) {
                          e.preventDefault();
                          e.stopPropagation();
                          hasDraggedCatRef.current = false;
                        }
                      }}
                      className="flex-1 min-w-0 flex flex-nowrap items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar select-none cursor-grab active:cursor-grabbing"
                    >
                  {allCategories.slice(0, 14).map((cat, index) => {
                    const catId = cat._id || cat.id || cat.slug || cat.name;
                    const searchParams = new URLSearchParams(location.search);
                    const urlCatId = searchParams.get('categoryId') || '';
                    const urlCatName = (searchParams.get('category') || '').toLowerCase();
                    const isUrlMatch =
                      location.pathname.includes('/categories') &&
                      ((urlCatId && String(urlCatId) === String(cat._id || cat.id)) ||
                        (urlCatName && cat.name && urlCatName === String(cat.name).toLowerCase()));
                    const isCatActive =
                      isUrlMatch ||
                      (activeMegaCategory &&
                        (activeMegaCategory === catId ||
                          activeMegaCategory === cat._id ||
                          activeMegaCategory === cat.id ||
                          (cat.name && String(activeMegaCategory).toLowerCase() === String(cat.name).toLowerCase()) ||
                          (cat.slug && String(activeMegaCategory).toLowerCase() === String(cat.slug).toLowerCase())));

                    return (
                      <React.Fragment key={catId || index}>
                        <div
                          onMouseEnter={() => {
                            cancelCloseAllMenu();
                            setIsAllMenuOpen(false);
                            setActiveMegaCategory(catId);
                            const rawId = cat._id || cat.id;
                            if (rawId && !subcategoriesByCategory[rawId]) {
                              dispatch(fetchCategorySubcategories(rawId));
                            }
                          }}
                          className="relative py-0.5 shrink-0"
                        >
                          <NavLink
                            to={`/customer/categories?categoryId=${cat._id || cat.id}&category=${encodeURIComponent(cat.name)}`}
                            aria-current={isUrlMatch ? 'page' : undefined}
                            draggable={false}
                            onClick={() => {
                              setActiveMegaCategory(null);
                              setIsAllMenuOpen(false);
                            }}
                            className={() =>
                              `transition-all duration-200 block px-1.5 py-1 ${
                                isCatActive
                                  ? 'text-[#131A2E] font-semibold border-b-2 border-[#FF5A00] -mb-[2px]'
                                  : 'text-[#131A2E]/75 hover:text-[#1F5FD6] hover:border-b-2 hover:border-[#FF5A00] -mb-[2px] font-medium'
                              }`
                            }
                          >
                            <span className="notranslate">{cat.name}</span>
                          </NavLink>
                        </div>
                        {index < allCategories.slice(0, 14).length - 1 && (
                          <span className="text-black/10 font-light text-[11px] shrink-0" aria-hidden="true">|</span>
                        )}
                      </React.Fragment>
                    );
                  })}
                    </div>

                    {canScrollCatRight && (
                      <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-l from-white via-white/90 to-transparent pl-4 pointer-events-none">
                        <button
                          type="button"
                          onClick={() => catScrollRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
                          aria-label="Scroll categories right"
                          className="pointer-events-auto w-6 h-6 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-xs flex items-center justify-center text-[#131A2E] cursor-pointer transition-transform active:scale-95"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Pinned Right: SALE Badge Link */}
                  <div className="shrink-0 flex items-center gap-2 relative py-0.5">
                    <span className="text-black/10 font-light text-[11px]" aria-hidden="true">|</span>
                    <NavLink
                      to="/customer/categories?vertical=sale"
                      aria-current={location.search.includes('vertical=sale') ? 'page' : undefined}
                      onClick={() => {
                        setActiveMegaCategory(null);
                        setIsAllMenuOpen(false);
                      }}
                      className={`text-[#FF5A00] font-semibold flex items-center gap-1 px-2 py-1 hover:opacity-80 transition-opacity ${
                        location.search.includes('vertical=sale') ? 'border-b-2 border-[#FF5A00] -mb-[2px]' : ''
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FF5A00] inline-block" aria-hidden="true" />
                      <span>Sale</span>
                    </NavLink>
                  </div>
                </nav>
              </div>

              {/* 
                ========================================================================
                ALL CATEGORIES & SUBCATEGORIES FLYOUT MENU
                - Left: ALL Categories list (strictly scrollable)
                - Right: Appears ONLY when cursor moves over a category (hoveredCategory)
                - Subcategory style matches category style (compact list, no bulky cards)
                - Purely dynamic API data (zero dummy data)
                ========================================================================
              */}
              {isAllMenuOpen && (
                <div
                  ref={allMenuRef}
                  onMouseEnter={cancelCloseAllMenu}
                  onMouseLeave={closeAllMenuWithDelay}
                  className="absolute left-2 sm:left-6 lg:left-12 top-full mt-1 z-50 flex items-start animate-fade-in"
                >
                  {/* Column 1: Categories Dropdown List (Scrollable) */}
                  <div className="w-56 sm:w-64 bg-white rounded-xl border border-stone-200/90 shadow-[0_15px_40px_rgba(10,17,40,0.12)] overflow-hidden flex flex-col">
                    <div className="px-3.5 py-2.5 bg-stone-50 border-b border-stone-200/80 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-prime-blue" />
                        <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-stone-800">
                          Categories ({allCategories.length})
                        </span>
                      </div>
                      {allCategories.length > 6 && (
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-stone-200/70 font-mono text-stone-500">
                          Scroll
                        </span>
                      )}
                    </div>

                    <div className="max-h-[360px] sm:max-h-[400px] overflow-y-auto overscroll-contain py-1 divide-y divide-stone-100 scrollbar-thin scrollbar-thumb-stone-200 hover:scrollbar-thumb-stone-300">
                      {allCategories.length === 0 ? (
                        <div className="px-4 py-6 text-center text-stone-400 space-y-1">
                          <Package className="w-6 h-6 mx-auto text-stone-300" />
                          <p className="text-xs font-medium text-stone-600">No categories found</p>
                          <p className="text-[10px] text-stone-400">Add categories in Admin</p>
                        </div>
                      ) : (
                        allCategories.map((cat, idx) => {
                          const catId = cat._id || cat.id || idx;
                          const isHovered =
                            hoveredCategory &&
                            ((cat._id && hoveredCategory._id === cat._id) ||
                              (cat.id && hoveredCategory.id === cat.id) ||
                              cat.name === hoveredCategory.name);

                          return (
                            <div
                              key={catId}
                              onMouseEnter={() => handleCategoryHover(cat)}
                              onClick={() => {
                                setIsAllMenuOpen(false);
                                setHoveredCategory(null);
                                navigate(
                                  `/customer/categories?categoryId=${cat._id || cat.id}&category=${encodeURIComponent(cat.name)}`
                                );
                              }}
                              className={`group flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer border-l-2 ${
                                isHovered
                                  ? 'bg-amber-50/80 text-prime-blue font-bold border-prime-gold'
                                  : 'text-stone-700 hover:bg-stone-50 border-transparent hover:text-stone-900 font-medium'
                              }`}
                            >
                              <span className="truncate uppercase text-[11.5px] tracking-wide font-medium">
                                {cat.name}
                              </span>
                              <ChevronRight
                                className={`w-3.5 h-3.5 transition-transform duration-150 shrink-0 ${
                                  isHovered
                                    ? 'text-prime-blue translate-x-0.5'
                                    : 'text-stone-300 group-hover:text-stone-500'
                                }`}
                              />
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Column 2: Subcategory Flyout Panel (Appears right beside category on hover, matches category style) */}
                  {hoveredCategory && (
                    <div className="ml-1.5 w-56 sm:w-64 bg-white rounded-xl border border-stone-200/90 shadow-[0_15px_40px_rgba(10,17,40,0.12)] overflow-hidden flex flex-col animate-fade-in shrink-0">
                      <div className="px-3.5 py-2.5 bg-stone-50 border-b border-stone-200/80 flex items-center justify-between shrink-0">
                        <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-stone-800 truncate pr-1">
                          {hoveredCategory.name}
                        </span>
                        <Link
                          to={`/customer/categories?categoryId=${hoveredCategory._id || hoveredCategory.id}&category=${encodeURIComponent(hoveredCategory.name)}`}
                          onClick={() => {
                            setIsAllMenuOpen(false);
                            setHoveredCategory(null);
                          }}
                          className="text-[10px] font-semibold text-prime-blue hover:text-amber-800 hover:underline shrink-0 flex items-center gap-0.5"
                        >
                          <span>All</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </Link>
                      </div>

                      <div className="max-h-[360px] sm:max-h-[400px] overflow-y-auto overscroll-contain py-1 divide-y divide-stone-100 scrollbar-thin scrollbar-thumb-stone-200 hover:scrollbar-thumb-stone-300">
                        {subcatLoadingId === (hoveredCategory._id || hoveredCategory.id) ? (
                          <div className="px-3.5 py-5 flex items-center justify-center gap-2 text-stone-400">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-prime-blue" />
                            <span className="text-xs font-medium">Loading subcategories...</span>
                          </div>
                        ) : currentSubcategories.length > 0 ? (
                          currentSubcategories.map((sub, sIdx) => {
                            const subId = sub._id || sub.id || sIdx;
                            return (
                              <div
                                key={subId}
                                onClick={() => {
                                  setIsAllMenuOpen(false);
                                  setHoveredCategory(null);
                                  navigate(buildCategoryUrl(hoveredCategory, sub));
                                }}
                                className="group flex items-center justify-between px-3.5 py-2 text-xs text-stone-700 hover:bg-amber-50/80 hover:text-prime-blue font-medium cursor-pointer transition-colors"
                              >
                                <span className="truncate text-xs font-medium">{sub.name}</span>
                                <ChevronRight className="w-3 h-3 text-stone-300 group-hover:text-prime-blue group-hover:translate-x-0.5 transition-all shrink-0" />
                              </div>
                            );
                          })
                        ) : (
                          <div className="px-3.5 py-5 text-center text-stone-400 space-y-1">
                            <p className="text-[11px] font-medium text-stone-600">No subcategories yet</p>
                            <Link
                              to={`/customer/categories?categoryId=${hoveredCategory._id || hoveredCategory.id}&category=${encodeURIComponent(hoveredCategory.name)}`}
                              onClick={() => {
                                setIsAllMenuOpen(false);
                                setHoveredCategory(null);
                              }}
                              className="text-[10px] text-prime-blue font-semibold hover:underline inline-block mt-0.5"
                            >
                              View all products →
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 
            ========================================================================
            LUXURY MEGA-MENU DROPDOWN (AUTOMATIC HOVER-OPEN & CURSOR-LEAVE CLOSE)
            - 4 Categorized Columns: Featured, Discover, Curated, Top Brands
            - Right Column: Big Colorful Promo Banner (e.g. Kodak Charmera)
            - Bottom Pill: "View All Footwear / Watches / Apparel"
            - Uses theme colors: primeBlue, primeGold, surface, textPrimary
            ========================================================================
          */}
              <div
                className={`absolute left-0 right-0 top-full w-full bg-white border-b border-black/[0.08] shadow-[0_25px_60px_rgba(10,17,40,0.12)] transition-all duration-300 ease-out origin-top z-50 ${isMegaMenuOpen
                    ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto visible'
                    : 'opacity-0 -translate-y-2 scale-[0.99] pointer-events-none invisible'
                  }`}
              >
                {activeMenuContent ? (
                  <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-6 lg:gap-8 items-start">
                      {/* Column 1: Featured */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-prime-blue pb-1 border-b border-black/[0.04]">
                          Featured
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary font-normal">
                          {activeMenuContent.featured.map((item, idx) => (
                            <li key={idx}>
                              <Link
                                to={`${activeMenuContent.viewAllLink}&sub=${encodeURIComponent(item)}`}
                                onClick={() => setActiveMegaCategory(null)}
                                className="hover:text-prime-blue hover:font-semibold transition-colors block"
                              >
                                {item}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Column 2: Discover */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-prime-blue pb-1 border-b border-black/[0.04]">
                          Discover
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary font-normal max-h-[300px] overflow-y-auto no-scrollbar">
                          {activeMenuContent.discover.map((item, idx) => (
                            <li key={idx}>
                              <Link
                                to={`${activeMenuContent.viewAllLink}&sub=${encodeURIComponent(item)}`}
                                onClick={() => setActiveMegaCategory(null)}
                                className="hover:text-prime-blue hover:font-semibold transition-colors block"
                              >
                                {item}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Column 3: Curated Collaborations & Drops */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-prime-blue pb-1 border-b border-black/[0.04]">
                          Curated
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary font-normal max-h-[300px] overflow-y-auto no-scrollbar">
                          {activeMenuContent.curated.map((item, idx) => (
                            <li key={idx}>
                              <Link
                                to={`${activeMenuContent.viewAllLink}&curated=${encodeURIComponent(item)}`}
                                onClick={() => setActiveMegaCategory(null)}
                                className="hover:text-prime-blue hover:font-semibold transition-colors block"
                              >
                                {item}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Column 4: Top Brands */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-prime-blue pb-1 border-b border-black/[0.04]">
                          Top Brands
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary font-normal max-h-[300px] overflow-y-auto no-scrollbar">
                          {activeMenuContent.topBrands.map((brand, idx) => (
                            <li key={idx}>
                              <Link
                                to={`/customer/categories?vertical=brands&brand=${encodeURIComponent(brand)}`}
                                onClick={() => setActiveMegaCategory(null)}
                                className="hover:text-prime-blue hover:font-semibold transition-colors block"
                              >
                                {brand}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Column 5: Right Visual Promotional Banner Card */}
                      <div className="md:col-span-1">
                        <Link
                          to={activeMenuContent.promo.link}
                          onClick={() => setActiveMegaCategory(null)}
                          className="group block relative rounded-2xl overflow-hidden aspect-[4/3] bg-surface shadow-sm border border-prime-gold/30 hover:border-prime-gold transition-all"
                        >
                          <img
                            key={`mega-promo-${activeMegaCategory}`}
                            src={activeMenuContent.promo.image || getCategoryLocalFallbackImage(activeMegaCategory)}
                            alt={activeMenuContent.promo.title}
                            onError={(e) => {
                              if (!e.currentTarget.dataset.fallbackApplied) {
                                e.currentTarget.dataset.fallbackApplied = '1';
                                e.currentTarget.src = getCategoryLocalFallbackImage(activeMegaCategory);
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-prime-blue/95 via-prime-blue/40 to-transparent flex flex-col justify-end p-4 text-white">
                            <span className="text-[9px] font-mono font-bold tracking-widest text-prime-gold uppercase block mb-1">
                              {activeMenuContent.promo.tag}
                            </span>
                            <h5 className="font-sans font-bold text-base leading-tight group-hover:text-prime-gold transition-colors">
                              {activeMenuContent.promo.title}
                            </h5>
                            <p className="text-[10px] text-slate-200 mt-0.5 line-clamp-1">
                              {activeMenuContent.promo.subtitle}
                            </p>
                            <div className="mt-2.5">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-prime-blue text-[10px] font-bold uppercase tracking-wider group-hover:bg-prime-gold group-hover:text-prime-blue transition-colors shadow-sm">
                                <span>{activeMenuContent.promo.cta}</span>
                                <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      </div>
                    </div>

                    {/* Bottom Center Pill Action Button */}
                    <div className="pt-6 mt-6 border-t border-black/[0.04] flex items-center justify-center">
                      <Link
                        to={activeMenuContent.viewAllLink}
                        onClick={() => setActiveMegaCategory(null)}
                        className="px-6 py-2 rounded-full bg-surface hover:bg-prime-blue text-text-primary hover:text-white border border-black/[0.08] hover:border-prime-blue text-xs font-semibold tracking-wider transition-all duration-200 shadow-sm"
                      >
                        {activeMenuContent.viewAllText}
                      </Link>
                    </div>
                  </div>
                ) : activeRibbonCategory ? (
                  <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-6 lg:gap-8 items-start">
                      {/* Column 1: Dynamic Subcategories from API/Admin */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-teal-700 pb-1 border-b border-black/[0.06]">
                          {activeRibbonCategory.name} Styles
                        </h4>
                        {activeRibbonSubcats.length > 0 ? (
                          <ul className="space-y-2 text-xs text-text-secondary font-normal max-h-[300px] overflow-y-auto no-scrollbar">
                            {activeRibbonSubcats.map((sub, idx) => {
                              const subId = sub._id || sub.id || idx;
                              return (
                                <li key={subId}>
                                  <Link
                                    to={buildCategoryUrl(activeRibbonCategory, sub)}
                                    onClick={() => setActiveMegaCategory(null)}
                                    className="hover:text-prime-blue hover:font-semibold transition-colors block text-stone-700"
                                  >
                                    {sub.name}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <div className="text-xs text-stone-400 py-2">
                            <p>No subcategories added yet.</p>
                            <Link
                              to={`/customer/categories?categoryId=${activeRibbonCategory._id || activeRibbonCategory.id}&category=${encodeURIComponent(activeRibbonCategory.name)}`}
                              onClick={() => setActiveMegaCategory(null)}
                              className="text-prime-blue text-[11px] font-semibold hover:underline block mt-1"
                            >
                              Explore all {activeRibbonCategory.name} →
                            </Link>
                          </div>
                        )}
                      </div>

                      {/* Column 2: Trending & Best Sellers */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-teal-700 pb-1 border-b border-black/[0.06]">
                          Trending Now
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary font-normal">
                          {[
                            `New Arrivals in ${activeRibbonCategory.name}`,
                            `Best Selling ${activeRibbonCategory.name}`,
                            'Top Rated Atelier Editions',
                            'Celebrity & Influencer Picks',
                            'Exclusive Festive Drops',
                          ].map((item, idx) => (
                            <li key={idx}>
                              <Link
                                to={`/customer/categories?categoryId=${activeRibbonCategory._id || activeRibbonCategory.id}&category=${encodeURIComponent(activeRibbonCategory.name)}`}
                                onClick={() => setActiveMegaCategory(null)}
                                className="hover:text-prime-blue hover:font-semibold transition-colors block text-stone-700"
                              >
                                {item}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Column 3: Shop by Price (Myntra reference screenshot style) */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-teal-700 pb-1 border-b border-black/[0.06]">
                          Shop by Price
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary font-normal">
                          {[
                            { label: `${activeRibbonCategory.name} Under ₹499`, maxPrice: 499 },
                            { label: `${activeRibbonCategory.name} Under ₹999`, maxPrice: 999 },
                            { label: `${activeRibbonCategory.name} Under ₹1,499`, maxPrice: 1499 },
                            { label: `${activeRibbonCategory.name} Under ₹2,499`, maxPrice: 2499 },
                            { label: `${activeRibbonCategory.name} Under ₹4,999`, maxPrice: 4999 },
                            { label: 'Luxury & Premium Atelier', minPrice: 5000 },
                          ].map((p, idx) => (
                            <li key={idx}>
                              <Link
                                to={`/customer/categories?categoryId=${activeRibbonCategory._id || activeRibbonCategory.id}&category=${encodeURIComponent(activeRibbonCategory.name)}${p.maxPrice ? `&maxPrice=${p.maxPrice}` : ''}${p.minPrice ? `&minPrice=${p.minPrice}` : ''}`}
                                onClick={() => setActiveMegaCategory(null)}
                                className="hover:text-prime-blue hover:font-semibold transition-colors block text-stone-700"
                              >
                                {p.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Column 4: Assurance & Perks */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-teal-700 pb-1 border-b border-black/[0.06]">
                          Atelier Assurance
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary font-normal">
                          {[
                            '100% Genuine & Authentic',
                            'Direct From Verified Vendors',
                            'Easy 7-Day Free Returns',
                            'Complimentary Express Shipping',
                            'Quality Inspected Guarantee',
                          ].map((perk, idx) => (
                            <li key={idx} className="flex items-center gap-1.5 text-stone-600">
                              <span className="w-1.5 h-1.5 rounded-full bg-prime-gold shrink-0" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Column 5: Right Visual Promotional Banner Card */}
                      <div className="md:col-span-1">
                        <Link
                          to={`/customer/categories?categoryId=${activeRibbonCategory._id || activeRibbonCategory.id}&category=${encodeURIComponent(activeRibbonCategory.name)}`}
                          onClick={() => setActiveMegaCategory(null)}
                          className="group block relative rounded-2xl overflow-hidden aspect-[4/3] bg-surface shadow-sm border border-prime-gold/30 hover:border-prime-gold transition-all"
                        >
                          <img
                            key={`ribbon-promo-${activeRibbonCategory._id || activeRibbonCategory.id || activeRibbonCategory.name}`}
                            src={resolveCategoryImageUrl(activeRibbonCategory)}
                            alt={activeRibbonCategory.name}
                            onError={(e) => {
                              if (!e.currentTarget.dataset.fallbackApplied) {
                                e.currentTarget.dataset.fallbackApplied = '1';
                                e.currentTarget.src = getCategoryLocalFallbackImage(activeRibbonCategory.name);
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-prime-blue/95 via-prime-blue/40 to-transparent flex flex-col justify-end p-4 text-white">
                            <span className="text-[9px] font-mono font-bold tracking-widest text-prime-gold uppercase block mb-1">
                              EXCLUSIVE COLLECTION
                            </span>
                            <h5 className="font-sans font-bold text-base leading-tight group-hover:text-prime-gold transition-colors line-clamp-1">
                              {activeRibbonCategory.name}
                            </h5>
                            <p className="text-[10px] text-slate-200 mt-0.5 line-clamp-1">
                              Explore handcrafted originals & bestsellers.
                            </p>
                            <div className="mt-2.5">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-prime-blue text-[10px] font-bold uppercase tracking-wider group-hover:bg-prime-gold group-hover:text-prime-blue transition-colors shadow-sm">
                                <span>SHOP NOW</span>
                                <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      </div>
                    </div>

                    {/* Bottom Center Pill Action Button */}
                    <div className="pt-6 mt-6 border-t border-black/[0.04] flex items-center justify-center">
                      <Link
                        to={`/customer/categories?categoryId=${activeRibbonCategory._id || activeRibbonCategory.id}&category=${encodeURIComponent(activeRibbonCategory.name)}`}
                        onClick={() => setActiveMegaCategory(null)}
                        className="px-6 py-2 rounded-full bg-surface hover:bg-prime-blue text-text-primary hover:text-white border border-black/[0.08] hover:border-prime-blue text-xs font-semibold tracking-wider transition-all duration-200 shadow-sm"
                      >
                        View All in {activeRibbonCategory.name}
                      </Link>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 
      TIER 3: BLUE SUB-TICKER RIBBON
      - Scrollable continuous infinite auto-marquee ticker
      - Also horizontally draggable / touch-scrollable for user interaction
      - Collapses FIRST when scrolling down
      - Re-reveals when scrolling up near the top of the page
    */}
      {isCustomerContext && (
        <div
          className={`grid w-full transition-[grid-template-rows,opacity] duration-300 ease-in-out ${showBlueTicker
              ? 'grid-rows-[1fr] opacity-100 visible pointer-events-auto'
              : 'grid-rows-[0fr] opacity-0 invisible pointer-events-none'
            }`}
          style={{
            gridTemplateRows: showBlueTicker ? '1fr' : '0fr',
            transition: 'grid-template-rows 240ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms ease-in-out',
          }}
        >
          {/* <div className="min-h-0 overflow-hidden">
          <div className={`${isLuxuryPage ? "bg-[#1E0D05]" : "bg-prime-blue"} text-white text-[9.5px] sm:text-[10px] font-mono font-bold py-1.5 px-3 tracking-[0.18em] uppercase overflow-x-auto no-scrollbar border-t ${isLuxuryPage ? "border-[#C5A25D]/20" : "border-white/10"}  cursor-grab active:cursor-grabbing`}>
            <div className="animate-ticker-marquee flex items-center gap-6 whitespace-nowrap">
              {[...Array(2)].map((_, loopIdx) => (
                <div key={loopIdx} className="flex items-center gap-6 whitespace-nowrap pr-6">
                  <span className="hover:text-prime-gold transition-colors">NEW ARRIVALS</span>
                  <span className="text-prime-gold">•</span>
                  <span className="hover:text-prime-gold transition-colors">WELCOME TO LUXE MARKETPLACE</span>
                  <span className="text-prime-gold">•</span>
                  <span className="hover:text-prime-gold transition-colors">15-DAY ESCROW GUARANTEE</span>
                  <span className="text-prime-gold">•</span>
                  <span className="hover:text-prime-gold transition-colors">100% VERIFIED AUTHENTICITY</span>
                  <span className="text-prime-gold">•</span>
                  <span className="hover:text-prime-gold transition-colors">NEW ARRIVALS</span>
                  <span className="text-prime-gold">•</span>
                  <span className="hover:text-prime-gold transition-colors">USE CODE LUXE2000 FOR FLAT ₹2,000 OFF</span>
                  <span className="text-prime-gold">•</span>
                  <span className="hover:text-prime-gold transition-colors">FREE WHITE-GLOVE INSURED DELIVERY</span>
                  <span className="text-prime-gold">•</span>
                  <span className="hover:text-prime-gold transition-colors">DECENTRALIZED ESCROW COVENANTS</span>
                  <span className="text-prime-gold">•</span>
                </div>
              ))}
            </div>
          </div>
        </div> */}
        </div>
      )}

      {/* 
        MODAL 1: SELECT DELIVERY LOCATION MODAL 
      */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-black/[0.08] p-6 space-y-5 animate-fade-in">
            <button
              onClick={() => setLocationModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-text-secondary hover:text-prime-blue hover:bg-surface"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-prime-blue/5 border border-prime-blue/10 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                <LocationPinIcon className="w-5 h-5 text-prime-blue" />
              </div>
              <div className="space-y-1">
                <h3 className="font-sans font-bold text-lg text-prime-blue leading-tight">
                  Select Delivery Location
                </h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Enter your postal PIN code to see verified atelier availability and white-glove transit speeds.
                </p>
              </div>
            </div>

            {/* Custom PIN Form */}
            <form onSubmit={handleApplyCustomPincode} className="space-y-1.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customPincode}
                  onChange={(e) => {
                    setCustomPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (pincodeError) setPincodeError('');
                  }}
                  placeholder="Enter 6-digit PIN code"
                  maxLength={6}
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:border-prime-blue focus:ring-1 focus:ring-prime-blue outline-none font-mono"
                />
                <button
                  type="submit"
                  disabled={isPincodeLoading}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-prime-blue text-white rounded-xl hover:bg-black transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isPincodeLoading ? 'Checking...' : 'Apply'}
                </button>
              </div>
              {pincodeError && (
                <p className="text-[11px] font-mono text-rose-600 font-semibold">{pincodeError}</p>
              )}
            </form>

            {/* Popular City Shortcuts */}
            <div className="space-y-2 pt-2 border-t border-black/[0.04]">
              <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary block">
                Popular Metro Delivery Hubs
              </span>
              <div className="grid grid-cols-2 gap-2">
                {POPULAR_CITIES.map((c) => (
                  <button
                    key={c.city}
                    type="button"
                    onClick={() => handleSelectCity(c)}
                    className="p-2 text-left rounded-xl border border-black/[0.08] hover:border-prime-blue hover:bg-surface transition-all text-xs flex flex-col"
                  >
                    <span className="font-bold text-prime-blue">{c.city}</span>
                    <span className="text-[10px] text-text-secondary font-mono">{c.pincode} • Express</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remove Wishlist Confirmation Modal */}
      <RemoveWishlistModal
        isOpen={Boolean(itemToRemove)}
        onClose={() => setItemToRemove(null)}
        onConfirm={handleConfirmWishlistRemove}
        product={
          itemToRemove
            ? itemToRemove.product && typeof itemToRemove.product === 'object'
              ? itemToRemove.product
              : itemToRemove.productId && typeof itemToRemove.productId === 'object'
              ? itemToRemove.productId
              : itemToRemove
            : null
        }
      />
    </header>
  );
};

export default Navbar;
