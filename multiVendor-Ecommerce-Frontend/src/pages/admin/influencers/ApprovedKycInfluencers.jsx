// src/pages/admin/influencers/ApprovedKycInfluencers.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminInfluencers,
  fetchAdminInfluencerById,
  fetchAdminInfluencerKycRequests,
  deleteAdminInfluencer,
} from '../../../redux/admin/adminApi';
import { formatCurrency } from '../../../utils/formatters';
import { InfluencerCard } from '../../../components/influencer/InfluencerCard';
import { InfluencerKycModal } from '../../../components/admin/influencers/InfluencerKycModal';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Clock,
  List,
  LayoutGrid,
  Trash2,
} from 'lucide-react';
import { toast } from '../../../context/ToastContext';

export const ApprovedKycInfluencers = () => {
  const dispatch = useAppDispatch();
  const rawInfluencers = useAppSelector((state) => state.admin?.influencers || []);

  const [search, setSearch] = useState('');
  const [kycFilter, setKycFilter] = useState('ALL'); // 'ALL' | 'APPROVED' | 'PENDING'
  const [selectedInfluencer, setSelectedInfluencer] = useState(null);
  const [detailedInfluencer, setDetailedInfluencer] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  const [pendingKycCount, setPendingKycCount] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteInfluencer = async () => {
    if (!deleteConfirm) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteAdminInfluencer(deleteConfirm.id)).unwrap();
      toast.success(`Creator ${deleteConfirm.name} removed successfully.`);
      setDeleteConfirm(null);
      loadData();
    } catch (err) {
      toast.error(err || 'Failed to remove influencer.');
    } finally {
      setIsDeleting(false);
    }
  };

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        dispatch(fetchAdminInfluencers()).unwrap(),
        dispatch(fetchAdminInfluencerKycRequests()).unwrap().then((res) => {
          const list = Array.isArray(res) ? res : res?.items || res?.requests || [];
          setPendingKycCount(list.length);
        }),
      ]);
    } catch (err) {
      console.warn('Could not load influencers or KYC requests:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Transform raw influencers from backend
  const normalizedInfluencers = useMemo(() => {
    let list = [];
    if (Array.isArray(rawInfluencers)) {
      list = rawInfluencers;
    } else if (rawInfluencers?.items && Array.isArray(rawInfluencers.items)) {
      list = rawInfluencers.items;
    } else if (rawInfluencers?.data && Array.isArray(rawInfluencers.data)) {
      list = rawInfluencers.data;
    }

    return list
      .filter((inf) => inf && typeof inf === 'object')
      .map((inf) => {
        const id = typeof inf._id === 'string' ? inf._id : typeof inf.id === 'string' ? inf.id : '';
        const name = typeof inf.name === 'string' && inf.name.trim() ? inf.name.trim() : 'Creator';
        const email = typeof inf.email === 'string' ? inf.email.trim() : '';
        const location = [inf.city, inf.state, inf.country].filter((v) => typeof v === 'string' && v.trim()).join(', ') || 'Global';
        const chargePerVideo = Number(inf.chargePerVideo || 0);
        const socialLinks = (inf.socialLinks && typeof inf.socialLinks === 'object' && !Array.isArray(inf.socialLinks)) ? inf.socialLinks : {};
        const avatar =
          (typeof inf.avatar === 'string' && inf.avatar) ||
          (typeof inf.profileImage === 'string' && inf.profileImage) ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0A1128&color=F1D779&bold=true`;

        // Determine KYC status strictly
        const rawStatus = String(inf.status || inf.approvalStatus || '').toLowerCase();
        const kycStatus = String(inf.kycStatus || inf.kycApprovalStatus || inf.kyc?.status || '').toLowerCase();

        const isApproved = inf.isKycVerified === true || kycStatus === 'approved' || kycStatus === 'verified';
        const isPending = !isApproved && (kycStatus === 'pending' || kycStatus === 'submitted' || kycStatus === 'under_review' || Boolean(inf.kyc?.panNumber || inf.pan || inf.panNumber));

        return {
          ...inf,
          id,
          name,
          email,
          location,
          chargePerVideo,
          socialLinks,
          avatar,
          isActive: inf.isActive !== false,
          isApproved,
          isPending,
          kycStatus: isApproved ? 'approved' : isPending ? 'pending' : (kycStatus || 'not_submitted'),
        };
      });
  }, [rawInfluencers]);

  // Filter based on KYC approval, pending, and search
  const filtered = useMemo(() => {
    return normalizedInfluencers.filter((inf) => {
      const matchesSearch =
        inf.name.toLowerCase().includes(search.toLowerCase()) ||
        inf.email.toLowerCase().includes(search.toLowerCase()) ||
        inf.location.toLowerCase().includes(search.toLowerCase());

      const matchesKyc =
        kycFilter === 'ALL'
          ? (inf.isApproved || inf.isPending)
          : kycFilter === 'APPROVED'
          ? inf.isApproved
          : inf.isPending;

      return matchesSearch && matchesKyc;
    });
  }, [normalizedInfluencers, search, kycFilter]);

  const approvedCount = useMemo(() => {
    return normalizedInfluencers.filter((inf) => inf.isApproved).length;
  }, [normalizedInfluencers]);

  const computedPendingCount = useMemo(() => {
    return Math.max(
      pendingKycCount,
      normalizedInfluencers.filter((inf) => inf.isPending).length
    );
  }, [pendingKycCount, normalizedInfluencers]);

  const handleOpenDossier = async (inf) => {
    setSelectedInfluencer(inf);
    setLoadingDetails(true);
    setDetailedInfluencer(null);
    try {
      const res = await dispatch(fetchAdminInfluencerById(inf.id)).unwrap();
      const data = res?.data || res;
      setDetailedInfluencer(data);
    } catch (e) {
      console.warn('Could not load detailed influencer dossier:', e);
    } finally {
      setLoadingDetails(false);
    }
  };

  return (
    <div className="space-y-5 max-w-[1480px] mx-auto pb-10 font-sans animate-fade-in">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              to="/admin/influencers"
              className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Influencers</span>
            </Link>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-sans text-stone-950 tracking-tight flex items-center gap-2.5">
            <span>KYC Approved Influencers</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              Verified Compliance
            </span>
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Certified creators with approved KYC identity, PAN verification, and active payout contracts.
          </p>
        </div>

        {/* View Toggle & Refresh */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
              }`}
              title="Table view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'card' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
              }`}
              title="Card view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-stone-700 hover:text-stone-950 border border-stone-200 hover:border-stone-300 rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Row: Middle card replaced with KYC Pending as requested */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Card 1: Verified Creators */}
        <div
          onClick={() => setKycFilter('APPROVED')}
          className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
            kycFilter === 'APPROVED' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-stone-200/80 hover:border-stone-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 font-medium">Verified Creators</p>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-stone-950 mt-1 font-sans">{approvedCount}</p>
          <span className="text-[11px] text-emerald-600 font-medium mt-0.5 inline-block">100% Identity Cleared</span>
        </div>

        {/* Card 2: KYC Pending (replaced Avg Charge Per Video) */}
        <div
          onClick={() => setKycFilter(kycFilter === 'PENDING' ? 'ALL' : 'PENDING')}
          className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
            kycFilter === 'PENDING' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-stone-200/80 hover:border-stone-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 font-medium">KYC Pending Review</p>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-700 mt-1 font-sans">{computedPendingCount}</p>
          <span className="text-[11px] text-amber-600 font-medium mt-0.5 inline-block">
            {computedPendingCount > 0 ? 'Action Required • Click to filter' : 'All applications reviewed'}
          </span>
        </div>

        {/* Card 3: KYC Clearance Status */}
        <div
          onClick={() => setKycFilter('ALL')}
          className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
            kycFilter === 'ALL' ? 'border-[#0A1128] ring-2 ring-[#0A1128]/10' : 'border-stone-200/80 hover:border-stone-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 font-medium">KYC Clearance Status</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-1 font-sans">Active</p>
          <span className="text-[11px] text-stone-500 font-medium mt-0.5 inline-block">Escrow & Payout Enabled</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by creator name, email or city..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={kycFilter}
            onChange={(e) => setKycFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All KYC Applications</option>
            <option value="APPROVED">KYC Approved Only</option>
            <option value="PENDING">KYC Pending Review</option>
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center shadow-2xs">
          <ShieldCheck className="w-10 h-10 text-stone-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-stone-900">No KYC Influencers Found</h3>
          <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
            {search ? 'No creators matched your search query.' : 'There are currently no influencers matching this compliance filter.'}
          </p>
        </div>
      ) : viewMode === 'card' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {filtered.map((inf) => (
            <InfluencerCard
              key={inf.id}
              influencer={inf}
              mode="admin"
              onView={handleOpenDossier}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans min-w-[850px]">
              <thead className="bg-[#FAF9F7] border-b border-stone-200 text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                <tr>
                  <th className="py-3 px-4">Creator Identity</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Rate / Video</th>
                  <th className="py-3 px-4">Social Platforms</th>
                  <th className="py-3 px-4">KYC Compliance</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((inf) => (
                  <tr key={inf.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={inf.avatar}
                          alt={inf.name}
                          className="w-10 h-10 rounded-full object-cover border border-stone-200 shadow-2xs shrink-0"
                          onError={(e) => {
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(inf.name)}&background=0A1128&color=F1D779&bold=true`;
                          }}
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{inf.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{inf.email || 'No email registered'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{inf.location}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                      {inf.chargePerVideo > 0 ? formatCurrency(inf.chargePerVideo) : 'Custom'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {typeof inf.socialLinks?.instagram === 'string' && inf.socialLinks.instagram.trim() && (
                          <span className="text-pink-600 font-semibold text-[11px]">Instagram</span>
                        )}
                        {typeof inf.socialLinks?.youtube === 'string' && inf.socialLinks.youtube.trim() && (
                          <span className="text-red-600 font-semibold text-[11px]">YouTube</span>
                        )}
                        {typeof inf.socialLinks?.facebook === 'string' && inf.socialLinks.facebook.trim() && (
                          <span className="text-blue-600 font-semibold text-[11px]">Facebook</span>
                        )}
                        {!(typeof inf.socialLinks?.instagram === 'string' && inf.socialLinks.instagram.trim()) &&
                          !(typeof inf.socialLinks?.youtube === 'string' && inf.socialLinks.youtube.trim()) &&
                          !(typeof inf.socialLinks?.facebook === 'string' && inf.socialLinks.facebook.trim()) && (
                            <span className="text-slate-400 text-[11px]">Direct Channel</span>
                          )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {inf.isApproved ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" />
                          Pending Review
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenDossier(inf)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg text-slate-700 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
                          title="Review KYC Details & Documents"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(inf)}
                          className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete / Remove Creator"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* KYC Review Dossier Modal */}
      {selectedInfluencer && (
        <InfluencerKycModal
          influencer={selectedInfluencer}
          detailedData={detailedInfluencer}
          onClose={() => {
            setSelectedInfluencer(null);
            setDetailedInfluencer(null);
          }}
          onStatusUpdated={() => {
            loadData();
          }}
        />
      )}
      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-stone-200 text-xs">
            <div className="flex items-center gap-2.5 text-rose-600 mb-2">
              <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Remove Creator</h4>
            </div>
            <p className="text-slate-500 mb-4">
              Are you sure you want to permanently remove <strong className="text-slate-900">{deleteConfirm.name}</strong> ({deleteConfirm.email}) from the platform?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteConfirm(null)}
                className="px-3.5 py-2 rounded-xl font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteInfluencer}
                className="px-4 py-2 rounded-xl font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isDeleting ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApprovedKycInfluencers;
