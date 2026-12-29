// src/pages/vendor/VendorTenders.jsx
import {
  AlertTriangle,
  Ban, CheckCircle2, Clock,
  ExternalLink,
  Eye,
  FileText, MessageSquare,
  Package,
  Play,
  RefreshCw,
  Search, X,
  XCircle
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from '../../context/ToastContext';
import { useAppDispatch } from '../../hooks/reduxHooks';
import {
  cancelVendorTender, reviewVendorTender,
  vendorApi
} from '../../redux/vendor/vendorApi';

const TABS = [
  { id: 'ALL', label: 'All Tenders' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'REVIEW', label: 'Review Reel' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CLOSED', label: 'Closed' },
];

export const VendorTenders = () => {
  const dispatch = useAppDispatch();

  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Selected tender for detail modal
  const [selectedTender, setSelectedTender] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Action modals
  const [cancelModalTender, setCancelModalTender] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const [reviewModalTender, setReviewModalTender] = useState(null); // { tender, action: 'complete' | 'changes' }
  const [changesNote, setChangesNote] = useState('');
  const [isReviewing, setIsReviewing] = useState(false);

  // Load tenders from GET /api/vendor/tenders
  const loadTenders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await vendorApi.getTenders({ page: 1, limit: 100 });
      const data = res?.data || res;
      const items = data?.items || data?.tenders || (Array.isArray(data) ? data : []);
      setTenders(items);
    } catch (err) {
      console.warn('Failed to load vendor tenders:', err);
      if (!silent) toast.error('Failed to load tenders');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial load + 60s background polling
  useEffect(() => {
    loadTenders();
    const interval = setInterval(() => {
      loadTenders(true);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTenders]);

  // Window focus refetch
  useEffect(() => {
    const onFocus = () => loadTenders(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadTenders]);

  // Handle open details modal
  const handleOpenDetail = async (tender) => {
    setSelectedTender(tender);
    setDetailLoading(true);
    try {
      const tid = tender._id || tender.id;
      const res = await vendorApi.getTenderDetail(tid);
      const fullData = res?.data || res;
      setSelectedTender(fullData);
    } catch (err) {
      console.warn('Could not fetch tender detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  // Filter tenders based on tab and search
  const filteredTenders = useMemo(() => {
    return tenders.filter((t) => {
      const infName = t.influencer?.name || t.influencerName || '';
      const matchesSearch =
        infName.toLowerCase().includes(search.toLowerCase()) ||
        String(t._id || '').toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      const st = String(t.status || '').toLowerCase();
      if (activeTab === 'ALL') return true;
      if (activeTab === 'PENDING') return st === 'pending';
      if (activeTab === 'IN_PROGRESS') return st === 'accepted' || st === 'changes_requested';
      if (activeTab === 'REVIEW') return st === 'reel_submitted';
      if (activeTab === 'COMPLETED') return st === 'completed';
      if (activeTab === 'CLOSED') return st === 'rejected' || st === 'cancelled';
      return true;
    });
  }, [tenders, activeTab, search]);

  const reviewBadgeCount = useMemo(() => {
    return tenders.filter((t) => String(t.status || '').toLowerCase() === 'reel_submitted').length;
  }, [tenders]);

  // Handle Cancel Tender
  const handleConfirmCancel = async () => {
    if (!cancelModalTender) return;
    setIsCancelling(true);
    try {
      const tid = cancelModalTender._id || cancelModalTender.id;
      await dispatch(cancelVendorTender({ id: tid, reason: cancelReason.trim() })).unwrap();
      toast.success('Tender cancelled successfully');
      setCancelModalTender(null);
      setCancelReason('');
      loadTenders(true);
      if (selectedTender?._id === tid) setSelectedTender(null);
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to cancel tender');
    } finally {
      setIsCancelling(false);
    }
  };

  // Handle Review Tender (Approve & Pay vs Request Changes)
  const handleConfirmReview = async () => {
    if (!reviewModalTender) return;
    const { tender, action } = reviewModalTender;
    if (action === 'changes' && (!changesNote.trim() || changesNote.trim().length < 3)) {
      toast.warning('Please provide a note (min 3 chars) explaining requested changes.');
      return;
    }

    setIsReviewing(true);
    try {
      const tid = tender._id || tender.id;
      await dispatch(
        reviewVendorTender({
          id: tid,
          action,
          note: action === 'changes' ? changesNote.trim() : undefined,
        })
      ).unwrap();

      if (action === 'complete') {
        toast.success(`Reel approved! Payment of ₹${tender.amount} credited to influencer.`);
      } else {
        toast.success('Change request sent to the influencer.');
      }

      setReviewModalTender(null);
      setChangesNote('');
      loadTenders(true);
      if (selectedTender?._id === tid) setSelectedTender(null);
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to review tender');
    } finally {
      setIsReviewing(false);
    }
  };

  // ESC key handler to close the topmost active modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (reviewModalTender) {
          if (!isReviewing) {
            setReviewModalTender(null);
            setChangesNote('');
          }
        } else if (cancelModalTender) {
          if (!isCancelling) {
            setCancelModalTender(null);
            setCancelReason('');
          }
        } else if (selectedTender) {
          setSelectedTender(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reviewModalTender, cancelModalTender, selectedTender, isReviewing, isCancelling]);

  // Lock body scroll whenever any modal is open
  useEffect(() => {
    const hasOpenModal = Boolean(selectedTender || cancelModalTender || reviewModalTender);
    if (hasOpenModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [selectedTender, cancelModalTender, reviewModalTender]);

  const getStatusBadge = (tender) => {
    const rawSt = String(tender.status || '').toLowerCase();
    const isExpired = rawSt === 'pending' && tender.expiresAt && new Date(tender.expiresAt) < new Date();

    if (isExpired) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
          <Clock className="w-3 h-3 text-stone-400" />
          <span>Expired</span>
        </span>
      );
    }

    switch (rawSt) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" />
            <span>Pending Response</span>
          </span>
        );
      case 'accepted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3 text-blue-600" />
            <span>Accepted • In Production</span>
          </span>
        );
      case 'reel_submitted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-purple-50 text-purple-700 border border-purple-200 animate-pulse">
            <Play className="w-3 h-3 text-purple-600" />
            <span>Reel Submitted • Review</span>
          </span>
        );
      case 'changes_requested':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
            <AlertTriangle className="w-3 h-3 text-orange-600" />
            <span>Changes Requested</span>
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Completed &amp; Paid</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" />
            <span>Rejected by Creator</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
            <Ban className="w-3 h-3 text-stone-400" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-stone-100 text-stone-600">
            {tender.status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto pb-10 font-sans">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E9F0] shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E6F7F6] text-[#0F766E] flex items-center justify-center border border-[#0EA5A4]/30 shadow-2xs">
              <FileText className="w-5 h-5 text-[#0EA5A4]" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
                Campaign Tenders
              </h1>
              <p className="text-xs text-[#64748B] mt-0.5">
                Track creator tenders, review submitted reels, manage changes, and release escrow payments.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadTenders(false)}
          disabled={loading}
          className="p-2 sm:px-3 sm:py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0F766E]' : 'text-slate-400'}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Tabs and Search Bar */}
      <div className="bg-white p-2.5 sm:p-3.5 rounded-2xl border border-[#E5E9F0] shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const isReviewTab = tab.id === 'REVIEW';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#FF5A00] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-stone-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isReviewTab && reviewBadgeCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-white text-[#0F766E]' : 'bg-[#FA2D48] text-white'
                      }`}
                    >
                      {reviewBadgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search creator name..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0EA5A4]"
            />
          </div>
        </div>
      </div> 

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-[#0F766E]" />
          <p className="text-xs font-semibold">Loading campaign tenders...</p>
        </div>
      ) : filteredTenders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-slate-400 shadow-2xs">
          <FileText className="w-10 h-10 mx-auto mb-2 text-stone-300" />
          <h3 className="font-bold text-slate-800 text-sm">No Tenders Found</h3>
          <p className="text-xs text-slate-400 mt-1">
            {search || activeTab !== 'ALL'
              ? 'No tenders matched the selected status filter.'
              : 'You have not sent any influencer tenders yet. Visit Influencers to hire creators.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans min-w-[850px]">
              <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Influencer Details</th>
                  <th className="py-3 px-4">Products Included</th>
                  <th className="py-3 px-4 text-right">Offer Amount</th>
                  <th className="py-3 px-4">Campaign Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredTenders.map((tender) => {
                  const tid = tender._id || tender.id;
                  const inf = tender.influencer || {};
                  const st = String(tender.status || '').toLowerCase();
                  const products = tender.products || tender.productIds || [];
                  const isAccepted = st === 'accepted' || st === 'changes_requested';
                  const isReelDuePassed = tender.reelDueAt && new Date(tender.reelDueAt) < new Date();
                  const isReelSubmitted = st === 'reel_submitted';

                  return (
                    <tr key={tid} className="hover:bg-stone-50/60 transition-colors">
                      {/* Creator */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={
                              inf.avatar ||
                              inf.profileImage ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(inf.name || 'Creator')}&background=0A1128&color=F1D779&bold=true`
                            }
                            alt={inf.name}
                            className="w-9 h-9 rounded-full object-cover border border-stone-200 shadow-2xs shrink-0"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{inf.name || 'Content Creator'}</p>
                            <p className="text-[11px] text-slate-400">
                              {inf.city && inf.state ? `${inf.city}, ${inf.state}` : 'Verified Creator'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Products */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          {products.slice(0, 3).map((p, idx) => {
                            const pImg = p?.images?.[0]?.url || p?.images?.[0] || p?.thumbnail || p?.image;
                            return (
                              <div
                                key={p?._id || idx}
                                className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-100 overflow-hidden shrink-0"
                                title={p?.name || 'Campaign Product'}
                              >
                                {pImg ? (
                                  <img src={pImg} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <Package className="w-3.5 h-3.5 m-auto mt-1.5 text-stone-400" />
                                )}
                              </div>
                            );
                          })}
                          {products.length > 3 && (
                            <span className="text-[10px] font-bold text-slate-500 bg-stone-100 px-1.5 py-0.5 rounded">
                              +{products.length - 3}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-600 ml-1">
                            {products.length} {products.length === 1 ? 'Product' : 'Products'}
                          </span>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        ₹{Number(tender.amount || 0).toLocaleString('en-IN')}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">{getStatusBadge(tender)}</td>

                      {/* Date */}
                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {tender.createdAt ? new Date(tender.createdAt).toLocaleDateString() : '—'}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(tender)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
                            title="View Full Tender Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* If Reel is submitted: quick Review button */}
                          {isReelSubmitted && (
                            <button
                              type="button"
                              onClick={() => setReviewModalTender({ tender, action: 'complete' })}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                              title="Review & Approve Reel"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                          )}

                          {/* Cancel button: enabled when pending or when accepted & past due date */}
                          {st === 'pending' && (
                            <button
                              type="button"
                              onClick={() => setCancelModalTender(tender)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Cancel Pending Tender"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAccepted && (
                            <button
                              type="button"
                              disabled={!isReelDuePassed}
                              onClick={() => setCancelModalTender(tender)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                isReelDuePassed
                                  ? 'text-rose-600 hover:bg-rose-50 cursor-pointer'
                                  : 'text-stone-300 cursor-not-allowed'
                              }`}
                              title={
                                isReelDuePassed
                                  ? 'Cancel tender (past due date)'
                                  : 'Cannot cancel until reelDueAt deadline has passed'
                              }
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* Tender Detail Modal                                                   */}
      {/* ==================================================================== */}
      {selectedTender && !reviewModalTender && !cancelModalTender && typeof document !== 'undefined' && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTender(null);
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-sans"
        >
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden relative z-[110]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 pb-3.5 bg-white shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E6F7F6] text-[#0F766E] border border-[#0EA5A4]/30 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#0EA5A4]" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                    <span>Tender #{String(selectedTender._id || '').slice(-6)}</span>
                    {getStatusBadge(selectedTender)}
                  </h3>
                  <p className="text-slate-500 text-xs">
                    Campaign collaboration with {selectedTender.influencer?.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTender(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Creator & Commercial Terms */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Offer Amount (Held in Escrow)
                  </span>
                  <span className="font-bold text-slate-900 text-base">
                    ₹{Number(selectedTender.amount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Production Timeline
                  </span>
                  <span className="font-bold text-slate-800 text-sm">
                    {selectedTender.deliveryDays || 7} Days
                  </span>
                </div>
                {selectedTender.expiresAt && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Expires At
                    </span>
                    <span className="text-slate-700 font-semibold">
                      {new Date(selectedTender.expiresAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {selectedTender.reelDueAt && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Reel Deadline
                    </span>
                    <span className="text-slate-700 font-semibold">
                      {new Date(selectedTender.reelDueAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Submitted Reel Section if present */}
              {(selectedTender.reel?.url || selectedTender.reelUrl) && (
                <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900 flex items-center gap-1.5 text-xs">
                      <Play className="w-4 h-4 text-purple-600" />
                      <span>Creator's Published Campaign Reel</span>
                    </span>
                    <a
                      href={selectedTender.reel?.url || selectedTender.reelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold text-[11px] inline-flex items-center gap-1 hover:bg-purple-700"
                    >
                      <span>Open Reel</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  {selectedTender.reel?.note && (
                    <p className="text-[11.5px] text-purple-900 italic">
                      Note from creator: "{selectedTender.reel.note}"
                    </p>
                  )}
                </div>
              )}

              {/* Products included */}
              <div>
                <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Campaign Products ({selectedTender.products?.length || 0})</span>
                </h4>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {(selectedTender.products || []).map((p, idx) => {
                    const img = p?.images?.[0]?.url || p?.images?.[0] || p?.thumbnail;
                    return (
                      <div
                        key={p?._id || idx}
                        className="p-2 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                            {img ? (
                              <img src={img} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Package className="w-4 h-4 m-auto mt-2 text-stone-400" />
                            )}
                          </div>
                          <span className="font-bold text-slate-900 truncate">{p?.name || 'Product'}</span>
                        </div>
                        {p?.link && (
                          <a
                            href={p.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-semibold text-[#0EA5A4] hover:underline shrink-0 flex items-center gap-1"
                          >
                            <span>Share Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Campaign Message / Brief */}
              {selectedTender.message && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                    <span>Vendor Campaign Brief</span>
                  </h4>
                  <p className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-slate-700 leading-relaxed">
                    {selectedTender.message}
                  </p>
                </div>
              )}

              {/* Status Specific Notes (Rejection or Cancel Reason) */}
              {selectedTender.rejectionReason && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
                  <span className="font-bold block">Creator Rejection Reason:</span>
                  <span>{selectedTender.rejectionReason}</span>
                </div>
              )}

              {selectedTender.cancelReason && (
                <div className="p-3 bg-stone-100 border border-stone-200 rounded-xl text-slate-700">
                  <span className="font-bold block">Cancellation Note:</span>
                  <span>{selectedTender.cancelReason}</span>
                </div>
              )}

              {selectedTender.reviewNote && (
                <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl text-orange-900">
                  <span className="font-bold block">Change Request Note:</span>
                  <span>{selectedTender.reviewNote}</span>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="p-4 sm:px-6 sm:py-3.5 border-t border-stone-100 flex items-center justify-between bg-[#FAF9F7] shrink-0">
              <button
                type="button"
                onClick={() => setSelectedTender(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-stone-200 hover:bg-stone-50 cursor-pointer shadow-2xs"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                {String(selectedTender.status).toLowerCase() === 'reel_submitted' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewModalTender({ tender: selectedTender, action: 'changes' });
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 cursor-pointer shadow-2xs transition-colors"
                    >
                      Request Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewModalTender({ tender: selectedTender, action: 'complete' });
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs transition-colors"
                    >
                      Approve &amp; Pay
                    </button>
                  </>
                )}

                {String(selectedTender.status).toLowerCase() === 'pending' && (
                  <button
                    type="button"
                    onClick={() => setCancelModalTender(selectedTender)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer shadow-2xs transition-colors"
                  >
                    Cancel Tender
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================================== */}
      {/* Cancel Tender Modal                                                  */}
      {/* ==================================================================== */}
      {cancelModalTender && typeof document !== 'undefined' && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !isCancelling) {
              setCancelModalTender(null);
              setCancelReason('');
            }
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-sans"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl border border-stone-200 text-xs space-y-3 relative z-[110]">
            <div className="flex items-center gap-2 text-rose-600">
              <Ban className="w-4 h-4" />
              <h4 className="font-bold text-slate-900 text-sm">Cancel Tender Offer</h4>
            </div>
            <p className="text-slate-500">
              Are you sure you want to cancel this tender for{' '}
              <strong className="text-slate-900">{cancelModalTender.influencer?.name}</strong>?
            </p>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Reason (Optional)</label>
              <textarea
                value={cancelReason}
                maxLength={300}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation..."
                rows={2}
                className="w-full p-2 rounded-xl border border-stone-200 text-slate-900 outline-none focus:border-[#0EA5A4]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setCancelModalTender(null)}
                className="px-3.5 py-2 rounded-xl font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================================== */}
      {/* Review Modal: Approve & Pay vs Request Changes                       */}
      {/* ==================================================================== */}
      {reviewModalTender && typeof document !== 'undefined' && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !isReviewing) {
              setReviewModalTender(null);
              setChangesNote('');
            }
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-sans"
        >
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl border border-stone-200 text-xs space-y-3 relative z-[110]">
            {reviewModalTender.action === 'complete' ? (
              <>
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                    Approve Reel &amp; Release Payment
                  </h4>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-xs leading-relaxed">
                  Are you sure you want to approve this reel?{' '}
                  <strong className="text-emerald-950 font-bold">
                    ₹{Number(reviewModalTender.tender.amount).toLocaleString('en-IN')}
                  </strong>{' '}
                  held in escrow will be released and credited to{' '}
                  <strong>{reviewModalTender.tender.influencer?.name}</strong>'s wallet.
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-orange-600">
                  <AlertTriangle className="w-5 h-5" />
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                    Request Reel Modifications
                  </h4>
                </div>
                <p className="text-slate-600">
                  Explain the modifications needed from{' '}
                  <strong>{reviewModalTender.tender.influencer?.name}</strong> before approving the release of payment:
                </p>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                    <span>Change Notes* (3 to 300 chars)</span>
                    <span>{changesNote.length}/300</span>
                  </div>
                  <textarea
                    value={changesNote}
                    maxLength={300}
                    onChange={(e) => setChangesNote(e.target.value)}
                    placeholder="e.g. Please show the brand logo more prominently in the first 3 seconds..."
                    rows={3}
                    className="w-full p-2.5 rounded-xl border border-stone-200 text-slate-900 outline-none focus:border-[#0EA5A4]"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => {
                  setReviewModalTender(null);
                  setChangesNote('');
                }}
                className="px-3.5 py-2 rounded-xl font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isReviewing}
                onClick={handleConfirmReview}
                className={`px-4 py-2 rounded-xl font-bold text-white cursor-pointer shadow-xs disabled:opacity-50 ${
                  reviewModalTender.action === 'complete'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-orange-600 hover:bg-orange-700'
                }`}
              >
                {isReviewing
                  ? 'Processing...'
                  : reviewModalTender.action === 'complete'
                  ? `Pay ₹${Number(reviewModalTender.tender.amount).toLocaleString('en-IN')}`
                  : 'Send Request'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default VendorTenders;
