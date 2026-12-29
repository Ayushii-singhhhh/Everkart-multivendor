// src/pages/customer/Wishlist.jsx
import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2, ArrowRight, Sparkles, Zap, CheckCircle2, Share2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchCustomerWishlist,
  removeFromCustomerWishlist,
  localToggleWishlist,
} from '../../redux/customer/customerSlice';
import { addToCart } from '../../redux/cart/cartSlice';
import { formatCurrency } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useCartActions } from '../../hooks/useCartActions';
import ProductCartButton from '../../components/customer/ProductCartButton';
import SquashButton from '../../components/common/SquashButton';
import { ALL_PRODUCTS } from '../../data/allProductsData';
import RemoveWishlistModal from '../../components/customer/RemoveWishlistModal';
import { getProductImage } from '../../utils/productImage';
import { shareProduct } from '../../utils/shareProduct';
import {
  normalizeValidId,
  getWishlistProductId,
  getWishlistRecordId,
  sanitizeWishlistEntries,
} from '../../utils/wishlistUtils';

const resolveWishlistProduct = (item, catalog = []) => {
  if (!item) return { id: '', name: 'Luxury Article', brand: 'Exclusive Atelier', price: 18000, image: '' };

  // 1. Unwrap nested product if present
  const innerProduct =
    (item.product && typeof item.product === 'object' ? item.product : null) ||
    (item.productId && typeof item.productId === 'object' ? item.productId : null) ||
    (item.variant && typeof item.variant === 'object' ? item.variant : null) ||
    (item.variantId && typeof item.variantId === 'object' ? item.variantId : null) ||
    item;

  const targetId = getWishlistProductId(item);

  // 2. Strict exact ID lookup in catalog (never substring/partial match)
  const catalogMatch = targetId
    ? catalog.find((p) => getWishlistProductId(p) === targetId) ||
      ALL_PRODUCTS.find((p) => getWishlistProductId(p) === targetId)
    : null;

  const merged = {
    ...(catalogMatch || {}),
    ...innerProduct,
  };

  const name =
    merged.name ||
    merged.title ||
    innerProduct.name ||
    innerProduct.title ||
    catalogMatch?.name ||
    catalogMatch?.title ||
    item.name ||
    item.title ||
    'Luxury Piece';

  const brand =
    merged.brand ||
    innerProduct.brand ||
    catalogMatch?.brand ||
    item.brand ||
    'Luxe Atelier';

  const parseNum = (val) => {
    if (typeof val === 'number' && !isNaN(val) && val > 0) return val;
    if (typeof val === 'string') {
      const clean = Number(val.replace(/[^0-9.-]+/g, ''));
      if (!isNaN(clean) && clean > 0) return clean;
    }
    return null;
  };

  const price =
    parseNum(innerProduct.sellingPrice) ??
    parseNum(innerProduct.mrp) ??
    parseNum(innerProduct.price) ??
    parseNum(merged.sellingPrice) ??
    parseNum(merged.mrp) ??
    parseNum(merged.price) ??
    parseNum(merged.basePrice) ??
    parseNum(merged.defaultVariant?.sellingPrice) ??
    parseNum(merged.defaultVariant?.mrp) ??
    parseNum(merged.defaultVariant?.price) ??
    parseNum(merged.variants?.[0]?.sellingPrice) ??
    parseNum(merged.variants?.[0]?.mrp) ??
    parseNum(merged.variants?.[0]?.price) ??
    parseNum(item.sellingPrice) ??
    parseNum(item.mrp) ??
    parseNum(item.price) ??
    parseNum(catalogMatch?.sellingPrice) ??
    parseNum(catalogMatch?.mrp) ??
    parseNum(catalogMatch?.price) ??
    18000;

  const extractImg = (obj) => {
    if (!obj) return null;
    if (typeof obj === 'string' && obj.trim()) return obj.trim();
    if (typeof obj === 'object') {
      return obj.url || obj.secure_url || obj.src || obj.path || (Array.isArray(obj.images) ? extractImg(obj.images[0]) : null);
    }
    return null;
  };

  const image =
    getProductImage(merged) ||
    getProductImage(innerProduct) ||
    getProductImage(catalogMatch) ||
    getProductImage(item) ||
    extractImg(merged.image) ||
    extractImg(merged.thumbnail) ||
    extractImg(merged.images?.[0]) ||
    extractImg(innerProduct.image) ||
    extractImg(innerProduct.thumbnail) ||
    extractImg(innerProduct.images?.[0]) ||
    extractImg(item.image) ||
    extractImg(item.thumbnail) ||
    extractImg(item.images?.[0]) ||
    extractImg(catalogMatch?.image) ||
    extractImg(catalogMatch?.thumbnail) ||
    extractImg(catalogMatch?.images?.[0]) ||
    'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80';

  const isLuxury = Boolean(
    merged.isLuxury ||
    innerProduct.isLuxury ||
    item.isLuxury ||
    catalogMatch?.isLuxury ||
    merged.type === 'luxury' ||
    innerProduct.type === 'luxury' ||
    (typeof targetId === 'string' && targetId.startsWith('luxe-'))
  );

  return {
    id: targetId || normalizeValidId(catalogMatch?._id || catalogMatch?.id) || '',
    name,
    brand,
    price,
    image,
    isLuxury,
    rawProduct: merged,
  };
};

export const Wishlist = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { handleCardCartClick, isProductInCart, isAddingProduct, wasJustAdded, getCartError } = useCartActions();
  const { wishlist, loading } = useAppSelector((state) => state.customer);
  const catalogProducts = useAppSelector((state) => state.customer.products) || [];

  useEffect(() => {
    // Only call customer wishlist API if the user has a customer session
    if (isAuthenticated && (user?.role === 'CUSTOMER' || localStorage.getItem('customer_token'))) {
      dispatch(fetchCustomerWishlist());
    }
  }, [dispatch, isAuthenticated, user]);

  const [itemToRemove, setItemToRemove] = useState(null);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'CLASSIC' | 'LUXURY'

  // Deduplicated Wishlist for Display (ignores legacy entries lacking a valid ID)
  const uniqueWishlist = React.useMemo(() => sanitizeWishlistEntries(wishlist), [wishlist]);

  const resolvedItems = useMemo(() => {
    return uniqueWishlist
      .map((item) => {
        const p = resolveWishlistProduct(item, catalogProducts);
        const key = p.id || getWishlistProductId(item);
        if (!key) return null;
        return { ...p, originalItem: item, uniqueKey: key };
      })
      .filter(Boolean);
  }, [uniqueWishlist, catalogProducts]);

  const classicCount = useMemo(() => resolvedItems.filter((p) => !p.isLuxury).length, [resolvedItems]);
  const luxuryCount = useMemo(() => resolvedItems.filter((p) => p.isLuxury).length, [resolvedItems]);

  const displayedItems = useMemo(() => {
    if (activeTab === 'CLASSIC') return resolvedItems.filter((p) => !p.isLuxury);
    if (activeTab === 'LUXURY') return resolvedItems.filter((p) => p.isLuxury);
    return resolvedItems;
  }, [resolvedItems, activeTab]);

  const handleRemove = (item) => {
    setItemToRemove(item);
  };

  const handleConfirmRemove = () => {
    if (!itemToRemove) return;
    const item = itemToRemove;
    const p = resolveWishlistProduct(item, catalogProducts);
    const prodId = p.id || getWishlistProductId(item);
    const rawRecordId = getWishlistRecordId(item);
    const wishlistId = rawRecordId && rawRecordId !== prodId ? rawRecordId : null;

    if (!prodId && !wishlistId) {
      setItemToRemove(null);
      return;
    }

    dispatch(localToggleWishlist(item));
    if (isAuthenticated) {
      dispatch(removeFromCustomerWishlist({ wishlistId, productId: prodId, item }));
    }
    setItemToRemove(null);
  };

  const handleBuyNow = (item) => {
    requireAuth(() => {
      const p = resolveWishlistProduct(item, catalogProducts);
      dispatch(
        addToCart({
          id: p.id,
          name: p.name,
          price: p.price,
          image: p.image,
          brand: p.brand,
          quantity: 1,
        })
      );
      navigate('/customer/checkout');
    }, {
      message: 'Please log in to purchase this item.',
    });
  };

  return (
    <div className="w-full bg-[#FAF9F6] min-h-screen py-6 sm:py-10  font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-500 font-sans">
          <Link to="/" className="hover:text-black transition-colors">Home</Link>
          <span>›</span>
          <Link to="/customer/profile" className="hover:text-black transition-colors">My Account</Link>
          <span>›</span>
          <span className="text-[#2A160E] font-semibold">My Wishlist</span>
        </div>

        {/* Page Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
              My Wishlist
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              {uniqueWishlist.length} {uniqueWishlist.length === 1 ? 'curated piece' : 'curated pieces'} saved in your personal vault
            </p>
          </div>

          <Link
            to="/categories"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#2A160E] hover:underline"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Storefront Filter Tabs */}
        {resolvedItems.length > 0 && (
          <div className="flex items-center gap-2 border-b border-stone-200 pb-3 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('ALL')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'ALL'
                  ? 'bg-[#FF5A00] text-white shadow-sm'
                  : 'bg-white text-stone-600 hover:text-black border border-stone-200 hover:border-stone-300'
              }`}
            >
              <span>All Favorites</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'}`}>
                {resolvedItems.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('CLASSIC')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'CLASSIC'
                  ? 'bg-[#1E293B] text-white shadow-sm'
                  : 'bg-white text-stone-600 hover:text-black border border-stone-200 hover:border-stone-300'
              }`}
            >
              <span>Classic Store</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === 'CLASSIC' ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'}`}>
                {classicCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('LUXURY')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'LUXURY'
                  ? 'bg-[#FF5A00] text-[#C5A25D] border border-[#C5A25D]/50 shadow-sm'
                  : 'bg-white text-stone-600 hover:text-black border border-stone-200 hover:border-stone-300'
              }`}
            >
              <Sparkles className="w-3 h-3 text-[#C5A25D]" />
              <span>Luxury Vault</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === 'LUXURY' ? 'bg-[#C5A25D]/20 text-[#C5A25D]' : 'bg-stone-100 text-stone-600'}`}>
                {luxuryCount}
              </span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {displayedItems.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200/80 p-8 sm:p-14 text-center max-w-lg mx-auto space-y-4 shadow-sm my-8">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 border border-rose-100 flex items-center justify-center mx-auto shadow-xs">
              <Heart className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {resolvedItems.length === 0
                ? 'Your Wishlist is Empty'
                : `No ${activeTab === 'LUXURY' ? 'Luxury' : 'Classic'} items saved`}
            </h2>
            <p className="text-xs text-stone-500 leading-relaxed">
              Explore our verified collections and tap the heart icon on any piece to save it for later.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/categories"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
              >
                <span>Classic Store</span>
                <ArrowRight className="w-4 h-4 text-amber-300" />
              </Link>
              <Link
                to="/luxury-store"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-black text-[#C5A25D] border border-[#C5A25D]/50 text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C5A25D]" />
                <span>Luxury Store</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Wishlist Grid */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayedItems.map((p) => {
              const id = p.id;
              const name = p.name;
              const brand = p.brand;
              const price = p.price;
              const image = p.image;
              const item = p.originalItem;
              const productUrl = `/customer/product/${id}${p.isLuxury ? '?luxury=true' : ''}`;

              return (
                <div
                  key={p.uniqueKey}
                  className="bg-white rounded-2xl border border-stone-200/90 hover:border-stone-400 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="relative aspect-square overflow-hidden bg-stone-50 p-3 flex items-center justify-center">
                    {/* Luxury Atelier Tag */}
                    {p.isLuxury && (
                      <span className="absolute top-2.5 left-2.5 z-10 text-[8.5px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FF5A00]/85 text-[#C5A25D] border border-[#C5A25D]/40 backdrop-blur-xs flex items-center gap-1 shadow-xs">
                        <Sparkles className="w-2.5 h-2.5 text-[#C5A25D]" />
                        <span>LUXURY</span>
                      </span>
                    )}

                    <Link to={productUrl} className="w-full h-full block">
                      <img
                        src={image}
                        alt={name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80';
                        }}
                        className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-300"
                      />
                    </Link>

                    {/* Top Action Buttons: Share & Remove (>=44x44px stacked hit targets, zero overlap) */}
                    <div className="absolute top-1.5 right-1.5 flex flex-col gap-2 z-10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          shareProduct(p.rawProduct || item, {
                            title: name,
                            text: `Check out ${name} on Vendora!`,
                            isLuxury: Boolean(p.isLuxury),
                          });
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer"
                        title="Share product"
                        aria-label="Share product"
                      >
                        <span className="w-7 h-7 rounded-full bg-white/95 hover:bg-stone-100 text-stone-600 hover:text-stone-900 shadow-sm border border-stone-200/80 flex items-center justify-center">
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer"
                        title="Remove from wishlist"
                        aria-label="Remove from wishlist"
                      >
                        <span className="w-7 h-7 rounded-full bg-white/95 hover:bg-rose-50 text-stone-500 hover:text-rose-600 shadow-sm border border-stone-200/80 flex items-center justify-center">
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10.5px] font-medium font-sans uppercase tracking-wider text-stone-400 block truncate">
                        {brand}
                      </span>
                      <Link to={productUrl} className="block">
                        <h3 className="font-sans font-medium text-xs sm:text-sm text-gray-950 group-hover:text-black line-clamp-1 leading-snug mt-0.5">
                          {name}
                        </h3>
                      </Link>
                      <p className="text-xs sm:text-sm font-bold text-stone-950 mt-1 font-sans">
                        {formatCurrency(price)}
                      </p>
                    </div>

                    {/* Action Buttons: Add to Cart & Buy Now (>=44px hit height) */}
                    <div className="flex items-center gap-2 pt-2 border-t border-stone-200/70 mt-2">
                      <ProductCartButton
                        variant="classic-card"
                        inCart={isProductInCart(p.rawProduct || p)}
                        justAdded={wasJustAdded(p.rawProduct || p)}
                        loading={isAddingProduct(p.rawProduct || p)}
                        onClick={() => handleCardCartClick(p.rawProduct || p)}
                        className="min-h-[44px]"
                      />

                      <SquashButton
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleBuyNow(p.rawProduct || item);
                        }}
                        className="flex-1 min-w-[44px] min-h-[44px] rounded-lg"
                        surfaceClassName="min-h-[44px] py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer bg-[#FF5A00] hover:bg-[#E04F00] text-white shadow-xs hover:shadow-md"
                        title="Buy Now"
                      >
                        <Zap className="w-3 h-3 shrink-0 text-amber-300 fill-amber-300" />
                        <span className="truncate">Buy Now</span>
                      </SquashButton>
                    </div>
                    {getCartError(p.rawProduct || p) && (
                      <p role="alert" className="text-[11px] font-medium text-rose-600 pt-1 leading-tight">
                        {getCartError(p.rawProduct || p)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Remove Wishlist Confirmation Modal */}
      <RemoveWishlistModal
        isOpen={Boolean(itemToRemove)}
        onClose={() => setItemToRemove(null)}
        onConfirm={handleConfirmRemove}
        product={itemToRemove ? resolveWishlistProduct(itemToRemove, catalogProducts) : null}
      />
    </div>
  );
};

export default Wishlist;

