// src/pages/customer/GiftGuide.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Gift,
  Sparkles,
  ShoppingBag,
  Filter,
  CheckCircle2,
  Heart,
  ArrowRight,
  Package,
  Layers,
  ChevronRight,
  Flame,
  Crown,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchProducts, fetchLuxuryProducts } from '../../redux/customer/customerSlice';
import { customerApi } from '../../redux/customer/customerApi';
import ProductCard from '../../components/customer/ProductCard';
import { getProductImage } from '../../utils/productImage';
import { formatCurrency } from '../../utils/formatters';

const OCCASIONS = [
  { id: 'all', label: 'All Curations' },
  { id: 'anniversary', label: 'Anniversary' },
  { id: 'birthday', label: 'Birthdays' },
  { id: 'wedding', label: 'Weddings' },
  { id: 'luxury', label: 'Haute Luxury' },
  { id: 'under5k', label: 'Under ₹5,000' },
];

export default function GiftGuide() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  const reduxProducts = useAppSelector((state) => state.customer.products) || [];
  const reduxLuxuryProducts = useAppSelector((state) => state.customer.luxuryProducts) || [];
  const loading = useAppSelector((state) => state.customer.loading);

  const [activeOccasion, setActiveOccasion] = useState('all');
  const [backendGiftProducts, setBackendGiftProducts] = useState([]);
  const [isFetchingGifts, setIsFetchingGifts] = useState(false);

  // Load products on mount
  useEffect(() => {
    dispatch(fetchProducts());
    dispatch(fetchLuxuryProducts());

    // Call backend gift guide API if implemented
    let isMounted = true;
    setIsFetchingGifts(true);
    customerApi
      .getGiftProducts()
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data?.products)
          ? res.data.products
          : Array.isArray(res?.data)
          ? res.data
          : [];
        setBackendGiftProducts(list);
      })
      .catch(() => {
        // Backend API not yet created or returns 404 - safe fallback
      })
      .finally(() => {
        if (isMounted) setIsFetchingGifts(false);
      });

    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  // Read local overrides from Admin toggles so changes reflect immediately
  const localGiftOverrides = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('admin_gift_overrides') || '{}');
    } catch {
      return {};
    }
  }, []);

  // Filter products that have the gift option enabled
  const giftProducts = useMemo(() => {
    // Combine all potential real product arrays
    const combined = [
      ...backendGiftProducts,
      ...reduxProducts,
      ...reduxLuxuryProducts,
    ];

    // Deduplicate by ID
    const seen = new Set();
    const unique = [];
    for (const p of combined) {
      const id = String(p?._id || p?.id || '');
      if (!id || seen.has(id)) continue;
      seen.add(id);

      const override = localGiftOverrides[id];
      const isGift =
        override !== undefined
          ? Boolean(override)
          : Boolean(
              p.isGift ||
                p.isGiftProduct ||
                p.giftEligible ||
                p.isGiftEligible ||
                p.giftGuide ||
                p.inGiftGuide
            );

      if (isGift) {
        unique.push({
          ...p,
          id: p._id || p.id,
          name: p.name || p.title || 'Curated Gift Item',
          price: p.price ?? p.sellingPrice ?? p.mrp ?? 0,
          originalPrice: p.originalPrice ?? p.mrp ?? null,
          image: getProductImage(p),
          isLuxury: Boolean(p.isLuxury || p.storeType === 'LUXURY'),
          isGift: true,
        });
      }
    }

    // Filter by active occasion tab
    if (activeOccasion === 'luxury') {
      return unique.filter((p) => p.isLuxury);
    }
    if (activeOccasion === 'under5k') {
      return unique.filter((p) => (p.price ?? 0) <= 5000);
    }

    return unique;
  }, [backendGiftProducts, reduxProducts, reduxLuxuryProducts, localGiftOverrides, activeOccasion]);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-slate-800 pb-20">
      {/* Editorial Luxury Header */}
      <section className="relative bg-[#1A120B] text-white pt-16 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.18),transparent_60%)] pointer-events-none" />
        <div className="max-w-6xl mx-auto relative z-10 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-mono uppercase tracking-[0.2em] backdrop-blur-sm">
            <Gift className="w-3.5 h-3.5" />
            <span>The Art of Gifting</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif tracking-tight text-amber-50">
            Curated Gift Guide
          </h1>
          <p className="max-w-xl mx-auto text-stone-300 text-xs sm:text-sm font-sans leading-relaxed">
            From milestones and celebrations to intimate expressions of appreciation, discover pieces hand-selected for unforgettable moments.
          </p>

          {/* Occasion Filter Pills */}
          <div className="flex items-center justify-center flex-wrap gap-2 pt-6">
            {OCCASIONS.map((tab) => {
              const isActive = activeOccasion === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveOccasion(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-400 text-stone-950 font-bold shadow-md scale-105'
                      : 'bg-white/10 hover:bg-white/15 text-stone-300 border border-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Breadcrumb & Results Meta */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4 flex items-center justify-between border-b border-stone-200/80">
        <div className="flex items-center gap-2 text-xs font-mono text-stone-500">
          <Link to="/" className="hover:text-amber-700 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <Link to="/luxury-store" className="hover:text-amber-700 transition-colors">
            Luxury
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <span className="text-stone-900 font-semibold">Gift Guide</span>
        </div>
        <div className="text-xs font-mono text-stone-500">
          Showing <span className="font-bold text-stone-900">{giftProducts.length}</span> curated gifts
        </div>
      </div>

      {/* Products Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {loading && giftProducts.length === 0 ? (
          <div className="py-24 text-center space-y-4">
            <div className="w-12 h-12 rounded-full border-2 border-amber-600 border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-mono text-stone-500 uppercase tracking-widest">
              Curating Gift Selection...
            </p>
          </div>
        ) : giftProducts.length === 0 ? (
          <div className="py-20 text-center max-w-md mx-auto space-y-4 bg-white rounded-3xl p-8 border border-stone-200/80 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-700">
              <Gift className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl font-bold text-stone-900">
              No Gift Products Selected Yet
            </h3>
            <p className="text-xs text-stone-500 leading-relaxed font-sans">
              Admin can toggle products on/off for the Gift Guide anytime from the{' '}
              <span className="font-semibold text-stone-700">Admin Products Terminal</span>. Once toggled on, they will appear here instantly.
            </p>
            <div className="pt-2">
              <Link
                to="/categories"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1A120B] text-white text-xs font-mono uppercase tracking-wider font-bold hover:bg-stone-900 transition-colors"
              >
                <span>Browse All Products</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {giftProducts.map((prod) => (
              <ProductCard
                key={prod.id || prod._id}
                product={prod}
                showRank={false}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
