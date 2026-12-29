// src/pages/admin/products/AdminBestSellers.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { customerApi } from '../../../redux/customer/customerApi';
import {
  fetchAllBestSellersByType,
  getProductSoldCount,
  mapBestSellingProduct,
} from '../../../utils/bestSellingMapper';
import { formatCurrency } from '../../../utils/formatters';
import {
  Flame,
  Crown,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Star,
  ShoppingBag,
  TrendingUp,
  Box,
} from 'lucide-react';

export const AdminBestSellers = () => {
  const [activeTab, setActiveTab] = useState('classic'); // 'classic' | 'luxury'

  // Isolated state per tab to strictly avoid stale or cross-polluted data
  const [classicProducts, setClassicProducts] = useState([]);
  const [classicLoading, setClassicLoading] = useState(false);
  const [classicError, setClassicError] = useState(null);

  const [luxuryProducts, setLuxuryProducts] = useState([]);
  const [luxuryLoading, setLuxuryLoading] = useState(false);
  const [luxuryError, setLuxuryError] = useState(null);

  const loadClassicBestSellers = async () => {
    setClassicLoading(true);
    setClassicError(null);
    try {
      const list = await fetchAllBestSellersByType('classic', customerApi.getBestSellingProducts);
      const mapped = list
        .filter((item) => getProductSoldCount(item) > 0)
        .map((item) => mapBestSellingProduct(item, 'classic'))
        .filter(Boolean);
      setClassicProducts(mapped);
    } catch (err) {
      console.error('[AdminBestSellers] Failed to load classic best sellers:', err);
      setClassicError(err.message || 'Failed to load classic best selling products.');
    } finally {
      setClassicLoading(false);
    }
  };

  const loadLuxuryBestSellers = async () => {
    setLuxuryLoading(true);
    setLuxuryError(null);
    try {
      const list = await fetchAllBestSellersByType('luxury', customerApi.getBestSellingProducts);
      const mapped = list
        .filter((item) => getProductSoldCount(item) > 0)
        .map((item) => mapBestSellingProduct(item, 'luxury'))
        .filter(Boolean);
      setLuxuryProducts(mapped);
    } catch (err) {
      console.error('[AdminBestSellers] Failed to load luxury best sellers:', err);
      setLuxuryError(err.message || 'Failed to load luxury best selling products.');
    } finally {
      setLuxuryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'classic') {
      loadClassicBestSellers();
    } else {
      loadLuxuryBestSellers();
    }
  }, [activeTab]);

  const currentProducts = activeTab === 'classic' ? classicProducts : luxuryProducts;
  const currentLoading = activeTab === 'classic' ? classicLoading : luxuryLoading;
  const currentError = activeTab === 'classic' ? classicError : luxuryError;
  const handleRetry = activeTab === 'classic' ? loadClassicBestSellers : loadLuxuryBestSellers;

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-amber-600 font-medium uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 fill-current" />
              Automated Sales Ranking
            </span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight flex items-center gap-2">
            Best Sellers Performance
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Read-only audit feed of live best-selling merchandise automatically computed by backend order volume & ratings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRetry}
            disabled={currentLoading}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${currentLoading ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh Feed</span>
          </button>
          <Link
            to="/admin/products"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black transition-colors shadow-2xs inline-flex items-center gap-1.5"
          >
            <span>Product Master</span>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200">
        <button
          type="button"
          onClick={() => setActiveTab('classic')}
          className={`pb-3 px-4 text-xs font-bold transition-all relative flex items-center gap-2 cursor-pointer ${
            activeTab === 'classic'
              ? 'text-slate-900 border-b-2 border-[#0A1128]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Flame className="w-4 h-4 text-amber-500" />
          <span>Classic Storefront</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-stone-100 text-stone-700 font-mono">
            ?type=classic
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('luxury')}
          className={`pb-3 px-4 text-xs font-bold transition-all relative flex items-center gap-2 cursor-pointer ${
            activeTab === 'luxury'
              ? 'text-[#875E0A] border-b-2 border-[#D4AF37]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Crown className="w-4 h-4 text-[#B7950B] fill-[#B7950B]" />
          <span>Luxury Storefront</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#FAF3E0] text-[#875E0A] font-mono border border-[#D4AF37]/40">
            ?type=luxury
          </span>
        </button>
      </div>

      {/* Content Area */}
      {currentLoading ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-8 shadow-2xs">
          <div className="space-y-4 max-w-xl mx-auto">
            <div className="flex items-center justify-center gap-3">
              <RefreshCw className="w-5 h-5 text-amber-600 animate-spin" />
              <p className="text-xs font-semibold text-slate-600">
                Fetching {activeTab === 'classic' ? 'Classic' : 'Luxury'} best sellers feed...
              </p>
            </div>
            <div className="h-4 bg-stone-100 rounded animate-pulse" />
            <div className="h-4 bg-stone-100 rounded animate-pulse w-5/6" />
            <div className="h-4 bg-stone-100 rounded animate-pulse w-4/6" />
          </div>
        </div>
      ) : currentError ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-2xs space-y-3">
          <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-900">Failed to load best sellers</p>
          <p className="text-xs text-rose-600 max-w-md mx-auto">{currentError}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
          >
            Retry Request
          </button>
        </div>
      ) : currentProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-12 text-center shadow-2xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
            <Box className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-900">
            No {activeTab === 'classic' ? 'Classic' : 'Luxury'} Best Sellers Found
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            The endpoint returned 0 products for query parameter <code className="font-mono bg-stone-100 px-1 py-0.5 rounded">?type={activeTab}</code>. As customers place orders, the backend sales algorithm will rank bestsellers automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-xs font-sans">
              <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4 w-14 text-center">Rank</th>
                  <th className="py-3 px-4">Product Details</th>
                  <th className="py-3 px-4">Brand / Source</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-center">Sales Units</th>
                  <th className="py-3 px-4 text-center">Rating</th>
                  <th className="py-3 px-4 text-center">Feed Type</th>
                  <th className="py-3 px-4 text-center">Admin Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {currentProducts.map((p, index) => {
                  const rank = index + 1;
                  return (
                    <tr key={p.id || index} className="hover:bg-stone-50/60 transition-colors">
                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                            rank === 1
                              ? 'bg-amber-400 text-slate-950 font-black ring-2 ring-amber-300/50'
                              : rank === 2
                              ? 'bg-stone-300 text-slate-900 font-bold'
                              : rank === 3
                              ? 'bg-amber-700/20 text-amber-900 font-bold'
                              : 'bg-stone-100 text-slate-600'
                          }`}
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
                            }}
                            className="w-10 h-10 rounded-lg object-cover bg-stone-100 border border-stone-200 shrink-0"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{p.name || p.title}</p>
                            <p className="text-[11px] text-slate-400">
                              {p.categoryName || 'Catalog Product'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{p.brand}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatCurrency(p.price)}
                      </td>
                      <td className="py-3.5 px-4 text-center tabular-nums">
                        {p.sales !== null && p.sales !== undefined ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{p.sales}</span>
                          </span>
                        ) : (
                          <span className="text-slate-300 text-xs">Automated Rank</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center tabular-nums">
                        {p.rating !== null && p.rating !== undefined ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-[11px] border border-amber-200">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                            <span>{Number(p.rating).toFixed(1)}</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {activeTab === 'luxury' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF3E0] text-[#875E0A] border border-[#D4AF37]">
                            <Crown className="w-2.5 h-2.5 fill-[#B7950B] text-[#B7950B]" />
                            <span>Luxury</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                            <Flame className="w-2.5 h-2.5 text-amber-600" />
                            <span>Classic</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {p.id && /^[0-9a-fA-F]{24}$/.test(p.id) ? (
                          <Link
                            to={`/admin/products/${p.id}`}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 inline-flex items-center gap-1 transition-colors"
                            title="View product detail in admin"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span className="text-[11px] font-medium">Inspect</span>
                          </Link>
                        ) : (
                          <Link
                            to="/admin/products"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-black hover:bg-stone-100 inline-flex items-center gap-1 transition-colors"
                            title="Find in Product Master"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span className="text-[11px]">Catalog</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBestSellers;

