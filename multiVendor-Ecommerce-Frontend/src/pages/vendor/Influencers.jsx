// src/pages/vendor/Influencers.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Users,
  Search,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  Send,
  MapPin,
} from 'lucide-react';
import { toast } from '../../context/ToastContext';
import { InfluencerCard } from '../../components/influencer/InfluencerCard';
import { SendTenderModal } from '../../components/vendor/SendTenderModal';
import { HireByAdminModal } from '../../components/vendor/HireByAdminModal';
import { vendorApi } from '../../redux/vendor/vendorApi';

export const Influencers = () => {
  const [influencers, setInfluencers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState(''); // '' | 'instagram' | 'youtube' | 'facebook'
  const [selectedSort, setSelectedSort] = useState('followers_desc'); // followers_desc | followers_asc | charge_asc | charge_desc | newest
  const [currentPage, setCurrentPage] = useState(1);

  // Modals state
  const [tenderInfluencer, setTenderInfluencer] = useState(null);
  const [showHireByAdmin, setShowHireByAdmin] = useState(false);

  // Track initial mount to avoid firing debouncedSearch effect on initial render
  const isFirstSearchDebounce = useRef(true);

  // Debounce search query 400ms (only reset page when search actually changes after mount)
  useEffect(() => {
    if (isFirstSearchDebounce.current) {
      isFirstSearchDebounce.current = false;
      return;
    }
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load influencers from GET /api/vendor/hire-influencers
  const loadInfluencers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Build clean query params: ONLY page, limit, and sort by default.
      // Do NOT send empty string, 0, undefined, or "all"
      const params = {
        page: currentPage || 1,
        limit: 12,
      };

      const validSorts = ['followers_desc', 'followers_asc', 'charge_asc', 'charge_desc', 'newest'];
      if (selectedSort && validSorts.includes(selectedSort)) {
        params.sort = selectedSort;
      }

      if (debouncedSearch && debouncedSearch.trim() !== '') {
        params.search = debouncedSearch.trim();
      }

      if (selectedPlatform && selectedPlatform.trim() !== '' && selectedPlatform.toLowerCase() !== 'all') {
        params.platform = selectedPlatform.trim().toLowerCase();
      }

      console.log('📡 [GET /api/vendor/hire-influencers Request Params]:', params);

      const res = await vendorApi.getHireInfluencers(params);
      
      // Parse backend format: { success, message, data: { items: [], pagination: {page, limit, total, pages} } }
      // Axios may wrap it in res.data, so payload can be res.data.data or res.data
      const rawPayload = res?.data;
      const innerData = rawPayload?.data !== undefined ? rawPayload.data : rawPayload;

      console.log('🔍 [Vendor Hire-Influencers RAW Response]:', rawPayload);

      let items = [];
      if (Array.isArray(innerData?.items)) {
        items = innerData.items;
      } else if (Array.isArray(innerData)) {
        items = innerData;
      } else if (Array.isArray(rawPayload?.items)) {
        items = rawPayload.items;
      }

      const pag = innerData?.pagination || rawPayload?.pagination || {
        page: currentPage,
        limit: 12,
        total: items.length,
        pages: Math.ceil(items.length / 12) || 1,
      };

      // STEP 3: Frontend filter hatao - koi bhi KYC filter mat lagao, backend data as-is render karo
      console.log(`📊 [Hire-Influencers Items]: Total received from API: ${items.length}, Filtered by frontend: 0 (No frontend filter applied). Final displayed: ${items.length}`);

      setInfluencers(items);
      setPagination(pag);
    } catch (err) {
      console.error('Error fetching hire-influencers:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to load creators list.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, selectedPlatform, selectedSort]);

  useEffect(() => {
    loadInfluencers();
  }, [loadInfluencers]);

  const handleOpenTenderModal = (inf) => {
    setTenderInfluencer(inf);
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto pb-10 font-sans">
      {/* 1. Header Bar: Title, Subtitle, and Primary Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E9F0] shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E6F7F6] text-[#0F766E] flex items-center justify-center border border-[#0EA5A4]/30 shadow-2xs">
              <Users className="w-5 h-5 text-[#0EA5A4]" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
                Influencers
              </h1>
              <p className="text-xs text-[#64748B] mt-0.5">
                Discover &amp; collaborate with verified creators to amplify your brand's reach.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadInfluencers}
            disabled={loading}
            className="p-2 sm:px-3 sm:py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            title="Refresh creators"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0F766E]' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHireByAdmin(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#0EA5A4] hover:from-[#115E59] hover:to-[#0F766E] text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 text-amber-200" />
            <span>Hire by Admin</span>
          </button>
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#E5E9F0] shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full md:max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search influencers by name, city or niche..."
            className="w-full pl-9 pr-9 py-2 text-xs rounded-xl bg-stone-50/80 border border-[#E5E9F0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0EA5A4]/30 focus:border-[#0EA5A4] transition-all text-[#0F172A] placeholder-[#94A3B8]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#0F172A] rounded-md transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end">
          <select
            value={selectedPlatform}
            onChange={(e) => {
              setSelectedPlatform(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="">All Platforms</option>
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
            <option value="facebook">Facebook</option>
          </select>

          <select
            value={selectedSort}
            onChange={(e) => {
              setSelectedSort(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="followers_desc">Top Followers</option>
            <option value="followers_asc">Followers: Low to High</option>
            <option value="charge_asc">Budget: Low to High</option>
            <option value="charge_desc">Budget: High to Low</option>
            <option value="newest">Recently Joined</option>
          </select>

          <div className="text-xs text-[#64748B] font-medium hidden lg:block whitespace-nowrap pl-2">
            Showing <strong className="text-slate-900">{influencers.length}</strong> of{' '}
            <strong className="text-slate-900">{pagination.total || influencers.length}</strong>
          </div>
        </div>
      </div>

      {/* 3. Main Influencer Card Grid / Loading / Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="aspect-square bg-white rounded-2xl border border-stone-200/80 p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="flex justify-between items-center">
                <div className="w-13 h-13 rounded-full bg-stone-200" />
                <div className="w-16 h-5 rounded-full bg-stone-100" />
              </div>
              <div className="space-y-2">
                <div className="w-3/4 h-4 bg-stone-200 rounded" />
                <div className="w-1/2 h-3 bg-stone-100 rounded" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="h-10 bg-stone-100 rounded-xl" />
                <div className="h-10 bg-stone-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-12 text-center shadow-2xs">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-900">{error}</h3>
          <button
            type="button"
            onClick={loadInfluencers}
            className="mt-3 px-4 py-2 bg-[#FF5A00] text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      ) : influencers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center shadow-2xs">
          <Users className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            No approved creators available.
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
            The creator account must be verified, active, and approved by the platform administrator.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {influencers.map((inf) => {
            const iid = inf._id || inf.id;
            return (
              <InfluencerCard
                key={iid}
                influencer={{
                  ...inf,
                  id: iid,
                  location: [inf.city, inf.state, inf.country].filter(Boolean).join(', ') || 'India',
                  chargePerVideo: inf.chargePerVideo || 0,
                  profileImage: inf.avatar || inf.profileImage,
                }}
                mode="vendor"
                onConnect={() => handleOpenTenderModal(inf)}
              />
            );
          })}
        </div>
      )}

      {/* 4. Pagination */}
      {!loading && pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-slate-500 font-medium">
            Page <strong className="text-slate-800">{pagination.page}</strong> of{' '}
            <strong className="text-slate-800">{pagination.pages}</strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4 text-slate-700" />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setCurrentPage((p) => Math.min(pagination.pages, p + 1))}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors shadow-2xs"
            >
              <ChevronRight className="w-4 h-4 text-slate-700" />
            </button>
          </div>
        </div>
      )}

      {/* Send Tender Request Modal */}
      {tenderInfluencer && (
        <SendTenderModal
          influencer={tenderInfluencer}
          onClose={() => setTenderInfluencer(null)}
          onSuccess={() => {
            toast.success('Your tender offer was successfully sent to the creator.');
          }}
        />
      )}

      {/* Managed Hire-by-Admin Modal */}
      {showHireByAdmin && (
        <HireByAdminModal onClose={() => setShowHireByAdmin(false)} />
      )}
    </div>
  );
};

export default Influencers;
