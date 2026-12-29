// src/pages/admin/influencers/AllInfluencers.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { fetchAdminInfluencers, fetchAdminInfluencerById, reviewAdminInfluencer, deleteAdminInfluencer } from '../../../redux/admin/adminApi';
import { formatCurrency } from '../../../utils/formatters';
import { toast } from '../../../context/ToastContext';
import { InfluencerCard } from '../../../components/influencer/InfluencerCard';
import { InfluencerKycModal } from '../../../components/admin/influencers/InfluencerKycModal';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Globe,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  Video,
  X,
  XCircle,
  Trash2,
  List,
  LayoutGrid,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export const AllInfluencers = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const rawInfluencers = useAppSelector((state) => state.admin?.influencers || []);

  const [search, setSearch] = useState('');
  const [accountStatusFilter, setAccountStatusFilter] = useState('ALL'); // ALL | PENDING | APPROVED | REJECTED
  const [activeFilter, setActiveFilter] = useState('ALL'); // ALL | ACTIVE | INACTIVE
  const [selectedInfluencer, setSelectedInfluencer] = useState(null);
  const [detailedInfluencer, setDetailedInfluencer] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Approval / Rejection action state
  const [approvalDialog, setApprovalDialog] = useState(null); // { influencer, action: 'approved' | 'rejected' }
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);

  // Toggle active / blocked state
  const [actionConfirm, setActionConfirm] = useState(null);

  // Delete influencer state
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  // View state: 'list' | 'card' persisted in localStorage (key: "adminInfluencerView")
  const [viewMode, setViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem('adminInfluencerView');
      return saved === 'card' ? 'card' : 'list';
    } catch {
      return 'list';
    }
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('adminInfluencerView', mode);
    } catch (e) {
      console.warn('Could not save adminInfluencerView to localStorage:', e);
    }
  };

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      await dispatch(fetchAdminInfluencers()).unwrap();
    } catch (err) {
      console.warn('Could not load influencers:', err);
      if (err?.response?.status === 401 || err?.includes?.('401') || err?.includes?.('Unauthorized')) {
        navigate('/admin/login', { replace: true });
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  const displayInfluencers = useMemo(() => {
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

        // 1. Account Approval Status (approvalStatus: "pending" | "approved" | "rejected")
        const rawApprovalStatus = String(inf.approvalStatus || inf.status || 'pending').toLowerCase();
        let approvalStatus = 'pending';
        if (rawApprovalStatus === 'approved') approvalStatus = 'approved';
        else if (rawApprovalStatus === 'rejected') approvalStatus = 'rejected';

        // 2. Active / Inactive Status (isActive: true/false)
        const isActive = inf.isActive !== false;

        // 3. KYC Status (kyc.status: "pending" | "approved" | "rejected")
        const rawKycStatus = String(inf.kyc?.status || inf.kycStatus || (inf.isKycVerified ? 'approved' : 'pending')).toLowerCase();
        let kycStatus = 'pending';
        if (rawKycStatus === 'approved' || rawKycStatus === 'verified' || inf.isKycVerified === true) {
          kycStatus = 'approved';
        } else if (rawKycStatus === 'rejected') {
          kycStatus = 'rejected';
        }

        const rejectionReason = inf.rejectionReason || inf.kyc?.rejectionReason || '';

        const avatar =
          (typeof inf.avatar === 'string' && inf.avatar) ||
          (typeof inf.profileImage === 'string' && inf.profileImage) ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0A1128&color=F1D779&bold=true`;

        return {
          ...inf,
          id,
          name,
          email,
          location,
          city: typeof inf.city === 'string' ? inf.city : '',
          state: typeof inf.state === 'string' ? inf.state : '',
          country: typeof inf.country === 'string' ? inf.country : '',
          chargePerVideo,
          socialLinks,
          approvalStatus,
          isActive,
          kycStatus,
          rejectionReason,
          avatar,
        };
      });
  }, [rawInfluencers]);

  // Separate Filter Logic
  const filtered = useMemo(() => {
    return displayInfluencers.filter((inf) => {
      const matchesSearch =
        inf.name.toLowerCase().includes(search.toLowerCase()) ||
        inf.email.toLowerCase().includes(search.toLowerCase()) ||
        inf.location.toLowerCase().includes(search.toLowerCase());

      const matchesAccountStatus =
        accountStatusFilter === 'ALL' ||
        inf.approvalStatus === accountStatusFilter.toLowerCase();

      const matchesActive =
        activeFilter === 'ALL' ||
        (activeFilter === 'ACTIVE' && inf.isActive) ||
        (activeFilter === 'INACTIVE' && !inf.isActive);

      return matchesSearch && matchesAccountStatus && matchesActive;
    });
  }, [displayInfluencers, search, accountStatusFilter, activeFilter]);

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

  // Submit Account Approval or Rejection
  const handleReviewAccountStatus = async () => {
    if (!approvalDialog || isSubmittingApproval) return;
    const { influencer, action } = approvalDialog;
    const isReject = action === 'rejected';

    if (isReject && !rejectReasonInput.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }

    setIsSubmittingApproval(true);
    try {
      const payload = {
        id: influencer.id,
        status: action,
        ...(isReject ? { reason: rejectReasonInput.trim() } : {}),
      };

      const res = await dispatch(reviewAdminInfluencer(payload)).unwrap();
      const successMessage =
        res?.data?.message ||
        res?.message ||
        (action === 'approved'
          ? `Creator ${influencer.name} account approved successfully. They are now visible on the Vendor Hire list.`
          : `Creator ${influencer.name} account rejected.`);

      toast.success(successMessage);
      setApprovalDialog(null);
      setRejectReasonInput('');
      loadData();
    } catch (err) {
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        (typeof err === 'string' ? err : 'Failed to update influencer account status.');

      if (err?.response?.status === 401 || String(err).includes('401')) {
        toast.error('Session expired. Redirecting to admin login...');
        navigate('/admin/login', { replace: true });
        return;
      }
      toast.error(errorMsg);
    } finally {
      setIsSubmittingApproval(false);
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Creator Roster</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            All Influencers
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Review registered creators, pricing per video, account authorization, and active status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 bg-stone-100 rounded-xl border border-stone-200">
            <button
              type="button"
              onClick={() => handleViewModeChange('list')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${viewMode === 'list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
                }`}
              title="List View"
              aria-label="List View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('card')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${viewMode === 'card'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
                }`}
              title="Card / Grid View"
              aria-label="Card / Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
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

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Account Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 hidden md:inline">Account:</span>
            <select
              value={accountStatusFilter}
              onChange={(e) => setAccountStatusFilter(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Account Statuses</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Account Approved</option>
              <option value="REJECTED">Account Rejected</option>
            </select>
          </div>

          {/* Active / Inactive Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 hidden md:inline">Visibility:</span>
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Visibility</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive / Blocked</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content: Table or Card Grid */}
      {viewMode === 'card' ? (
        filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs p-12 text-center text-slate-400">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
            <p className="font-semibold text-slate-600">No influencers found</p>
            <p className="text-[11px] text-slate-400 mt-1">
              {search || accountStatusFilter !== 'ALL' || activeFilter !== 'ALL'
                ? 'Try adjusting your search query or status filter.'
                : 'Creators register via the influencer onboarding portal.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {filtered.map((inf) => (
              <InfluencerCard
                key={inf.id}
                influencer={{
                  ...inf,
                  status: inf.isActive ? 'Active' : 'Blocked',
                }}
                mode="admin"
                onView={handleOpenDossier}
                onStatusChange={(targetInf, newStatus) =>
                  setActionConfirm({ influencer: targetInf, newStatus })
                }
                onDelete={(targetInf) => setDeleteConfirm(targetInf)}
                onAccountApproval={(targetInf, action) =>
                  setApprovalDialog({ influencer: targetInf, action })
                }
              />
            ))}
          </div>
        )
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-xs font-sans">
              <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Influencer Details</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Social Platforms</th>
                  <th className="py-3 px-4 text-right">Rate / Video</th>
                  <th className="py-3 px-4">Status & Compliance</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                      <p className="font-semibold text-slate-600">No influencers found</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Try adjusting your filters or search terms.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((inf) => {
                    const isPending = inf.approvalStatus === 'pending';
                    const isApproved = inf.approvalStatus === 'approved';
                    const isRejected = inf.approvalStatus === 'rejected';

                    return (
                      <tr key={inf.id} className="hover:bg-stone-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={inf.avatar}
                              alt={inf.name}
                              className="w-10 h-10 rounded-full object-cover border border-stone-200 shrink-0"
                              onError={(e) => {
                                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(inf.name)}&background=0A1128&color=F1D779&bold=true`;
                              }}
                            />
                            <div>
                              <p className="font-bold text-slate-900">{inf.name}</p>
                              <p className="text-[11px] text-slate-400">{inf.email || 'No email'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{inf.location}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            {typeof inf.socialLinks?.instagram === 'string' && inf.socialLinks.instagram.trim() && (
                              <a
                                href={inf.socialLinks.instagram}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-pink-600 hover:underline inline-flex items-center gap-0.5 text-[11px] font-semibold"
                              >
                                <span>Instagram</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                            {typeof inf.socialLinks?.youtube === 'string' && inf.socialLinks.youtube.trim() && (
                              <a
                                href={inf.socialLinks.youtube}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-red-600 hover:underline inline-flex items-center gap-0.5 text-[11px] font-semibold"
                              >
                                <span>YouTube</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                            {typeof inf.socialLinks?.facebook === 'string' && inf.socialLinks.facebook.trim() && (
                              <a
                                href={inf.socialLinks.facebook}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline inline-flex items-center gap-0.5 text-[11px] font-semibold"
                              >
                                <span>Facebook</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                            {!(typeof inf.socialLinks?.instagram === 'string' && inf.socialLinks.instagram.trim()) &&
                              !(typeof inf.socialLinks?.youtube === 'string' && inf.socialLinks.youtube.trim()) &&
                              !(typeof inf.socialLinks?.facebook === 'string' && inf.socialLinks.facebook.trim()) && (
                                <span className="text-slate-400 text-[11px]">None linked</span>
                              )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                          {inf.chargePerVideo > 0 ? formatCurrency(inf.chargePerVideo) : 'Custom'}
                        </td>
                        <td className="py-3.5 px-4">
                          {/* 3 distinct badges: Account Status, Active/Inactive, and KYC */}
                          <div className="flex flex-col gap-1.5 items-start">
                            {/* 1. Account Approval Badge */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400 font-medium">Account:</span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isApproved
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : isRejected
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {isApproved ? (
                                  <>
                                    <Check className="w-2.5 h-2.5" /> Approved
                                  </>
                                ) : isRejected ? (
                                  <>
                                    <X className="w-2.5 h-2.5" /> Rejected
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-2.5 h-2.5" /> Pending Approval
                                  </>
                                )}
                              </span>
                            </div>

                            {/* 2. Active / Inactive Badge & 3. KYC Status Badge */}
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  inf.isActive
                                    ? 'bg-slate-100 text-slate-700'
                                    : 'bg-stone-200 text-stone-600'
                                }`}
                              >
                                {inf.isActive ? 'Active' : 'Inactive'}
                              </span>

                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  inf.kycStatus === 'approved'
                                    ? 'bg-teal-50 text-teal-700'
                                    : inf.kycStatus === 'rejected'
                                    ? 'bg-rose-50 text-rose-600'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                                title={`KYC: ${inf.kycStatus}`}
                              >
                                <ShieldCheck className="w-2.5 h-2.5" /> KYC {inf.kycStatus === 'approved' ? 'Verified' : inf.kycStatus === 'rejected' ? 'Rejected' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* If pending approval, show Approve & Reject action buttons directly in row */}
                            {isPending && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setApprovalDialog({ influencer: inf, action: 'approved' })}
                                  className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-2xs transition-colors inline-flex items-center gap-1"
                                  title="Approve Creator Account"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setApprovalDialog({ influencer: inf, action: 'rejected' })}
                                  className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer shadow-2xs transition-colors inline-flex items-center gap-1"
                                  title="Reject Creator Account"
                                >
                                  <X className="w-3 h-3" />
                                  <span>Reject</span>
                                </button>
                              </>
                            )}

                            {/* View / Inspect details modal */}
                            <button
                              type="button"
                              onClick={() => handleOpenDossier(inf)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors cursor-pointer"
                              title="Inspect Creator Details & Documents"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Delete Creator */}
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(inf)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Creator"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Influencer KYC Dossier Modal */}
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
          onAccountStatusChange={(action) => {
            setApprovalDialog({ influencer: selectedInfluencer, action });
          }}
        />
      )}

      {/* Account Approval / Rejection Confirmation Dialog */}
      {approvalDialog && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-stone-200 text-xs">
            <div className="flex items-center gap-2.5 mb-2">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  approvalDialog.action === 'approved'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {approvalDialog.action === 'approved' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                )}
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  {approvalDialog.action === 'approved' ? 'Approve Creator Account' : 'Reject Creator Account'}
                </h4>
                <p className="text-[11px] text-slate-400">
                  {approvalDialog.influencer.name} ({approvalDialog.influencer.email})
                </p>
              </div>
            </div>

            {approvalDialog.action === 'approved' ? (
              <div className="p-3 my-3 bg-emerald-50/60 border border-emerald-200/70 rounded-xl text-emerald-900 leading-relaxed text-[11.5px]">
                <strong>Approve karne par ye creator vendors ko hire list me dikhega.</strong>
                <p className="text-[11px] text-emerald-700 mt-1">
                  Once approved, the creator will be discoverable on <code>/vendor/influencers</code> for brand tenders and collaboration proposals.
                </p>
              </div>
            ) : (
              <div className="space-y-2 my-3">
                <label className="block font-bold text-slate-700">
                  Reason for Account Rejection*
                </label>
                <textarea
                  value={rejectReasonInput}
                  onChange={(e) => setRejectReasonInput(e.target.value)}
                  placeholder="Explain why this account is being rejected (e.g. Incomplete profile details, policy violation)..."
                  rows={3}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-400"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                disabled={isSubmittingApproval}
                onClick={() => {
                  setApprovalDialog(null);
                  setRejectReasonInput('');
                }}
                className="px-3.5 py-2 rounded-xl font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingApproval || (approvalDialog.action === 'rejected' && !rejectReasonInput.trim())}
                onClick={handleReviewAccountStatus}
                className={`px-4 py-2 rounded-xl font-bold text-white cursor-pointer shadow-xs transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 ${
                  approvalDialog.action === 'approved'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isSubmittingApproval && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {approvalDialog.action === 'approved' ? 'Confirm Approval' : 'Confirm Rejection'}
                </span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-stone-200 text-xs">
            <div className="flex items-center gap-2.5 text-rose-600 mb-2">
              <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Remove Creator</h4>
            </div>
            <p className="text-slate-500 mb-4">
              Are you sure you want to permanently remove <strong className="text-slate-900">{deleteConfirm.name}</strong> ({deleteConfirm.email}) from the system?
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
        </div>,
        document.body
      )}
    </div>
  );
};

export default AllInfluencers;
