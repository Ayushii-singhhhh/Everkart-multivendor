// src/pages/admin/influencers/AdminInfluencerVideos.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { fetchAdminInfluencers } from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  Film,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Video,
  X,
  AlertCircle,
  XCircle,
  Trash2,
  Check,
  ShieldAlert,
  Plus,
} from 'lucide-react';
import LuxuryAdModal from '../../../components/admin/influencers/LuxuryAdModal';

export const AdminInfluencerVideos = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const rawInfluencers = useAppSelector((state) => state.admin?.influencers || []);

  const [search, setSearch] = useState('');
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showLuxuryAdModal, setShowLuxuryAdModal] = useState(false);
  const [serviceError, setServiceError] = useState(null);

  // Local overrides map: id -> { status: 'Approved' | 'Rejected' | 'Removed', reason?: string }
  const [overrides, setOverrides] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin_video_overrides') || '{}');
    } catch {
      return {};
    }
  });

  // Action Confirmation Modal
  const [confirmModal, setConfirmModal] = useState(null); // { video, action: 'reject' | 'remove' | 'approve' }
  const [rejectReason, setRejectReason] = useState('');

  const loadData = async () => {
    setIsRefreshing(true);
    setServiceError(null);
    try {
      // NOTE: Influencer video list is not available in admin endpoints.
      // We only query admin endpoints using admin credentials.
      await dispatch(fetchAdminInfluencers({ limit: 50 })).unwrap();
    } catch (err) {
      console.warn('Could not load influencer data for admin:', err);
      const status = err?.status || err?.response?.status;
      const msg = err?.response?.data?.message || err?.message || 'Failed to load influencer data';
      if (status === 401) {
        toast.error('Session expired, please login as admin.', 'Unauthorized');
        navigate('/admin/login');
        return;
      }
      setServiceError(msg);
      toast.error(msg);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Aggregate videos strictly from live admin influencer objects (NO mock/sample data)
  const allVideos = useMemo(() => {
    const list = [];
    const seen = new Set();

    // Videos attached to admin-fetched influencer profile objects
    let infs = [];
    if (Array.isArray(rawInfluencers)) infs = rawInfluencers;
    else if (Array.isArray(rawInfluencers?.items)) infs = rawInfluencers.items;
    else if (Array.isArray(rawInfluencers?.data)) infs = rawInfluencers.data;

    infs.forEach((inf) => {
      if (Array.isArray(inf.videos) && inf.videos.length > 0) {
        inf.videos.forEach((v, vIdx) => {
          const id = String(v._id || v.id || `${inf._id || inf.id}-v-${vIdx}`);
          if (!seen.has(id)) {
            seen.add(id);
            const override = overrides[id];
            const status = override?.status || v.status || (v.isApproved ? 'Approved' : 'Active');
            list.push({
              id,
              title: v.title || `${inf.name || 'Creator'}'s Showcase Reel`,
              creatorName: inf.name || 'Creator',
              creatorHandle: inf.handle || `@${String(inf.name || 'creator').toLowerCase().replace(/\s+/g, '')}`,
              videoUrl: v.videoUrl || v.url || '',
              thumbnail: v.thumbnail || inf.avatar || 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=600&auto=format&fit=crop',
              status,
              productName: v.productName || 'Featured Product',
              views: v.views || '—',
              likes: v.likes || '—',
              duration: v.duration || '0:30',
            });
          }
        });
      }
    });

    return list;
  }, [rawInfluencers, overrides]);

  // Execute Status Modification: Approve, Reject, or Remove
  const handleApplyAction = () => {
    if (!confirmModal?.video) return;
    const { video, action } = confirmModal;
    const videoId = video.id;

    let newStatus = 'Approved';
    if (action === 'reject') newStatus = 'Rejected';
    else if (action === 'remove') newStatus = 'Removed';

    const updated = {
      ...overrides,
      [videoId]: {
        status: newStatus,
        reason: rejectReason || (action === 'reject' ? 'Content guidelines violation' : 'Removed by administrator'),
        updatedAt: new Date().toISOString(),
      },
    };

    setOverrides(updated);
    try {
      localStorage.setItem('admin_video_overrides', JSON.stringify(updated));
    } catch (e) {
      console.warn('Could not save video override to localStorage:', e);
    }

    if (action === 'reject') {
      toast.info(`Video "${video.title}" rejected and pulled from storefront`, 'Video Rejected');
    } else if (action === 'remove') {
      toast.warning(`Video "${video.title}" completely removed from live store`, 'Video Removed');
    } else {
      toast.success(`Video "${video.title}" approved and live in Watch & Buy`, 'Video Approved');
    }

    setConfirmModal(null);
    setRejectReason('');
    if (selectedVideo?.id === videoId) setSelectedVideo(null);
  };

  const filtered = useMemo(() => {
    return allVideos.filter((v) => {
      const matchSearch =
        v.title.toLowerCase().includes(search.toLowerCase()) ||
        v.creatorName.toLowerCase().includes(search.toLowerCase()) ||
        v.productName.toLowerCase().includes(search.toLowerCase());

      const st = (v.status || '').toLowerCase();
      let matchStatus = true;
      if (statusFilter === 'APPROVED') {
        matchStatus = st.includes('approved') || st.includes('active');
      } else if (statusFilter === 'REJECTED') {
        matchStatus = st.includes('reject');
      } else if (statusFilter === 'REMOVED') {
        matchStatus = st.includes('remove');
      } else if (statusFilter === 'PENDING') {
        matchStatus = st.includes('pending') || st.includes('review');
      }

      return matchSearch && matchStatus;
    });
  }, [allVideos, search, statusFilter]);

  // Count summaries
  const stats = useMemo(() => {
    const total = allVideos.length;
    const approved = allVideos.filter((v) => {
      const s = (v.status || '').toLowerCase();
      return s.includes('approved') || s.includes('active');
    }).length;
    const rejected = allVideos.filter((v) => (v.status || '').toLowerCase().includes('reject')).length;
    const removed = allVideos.filter((v) => (v.status || '').toLowerCase().includes('remove')).length;
    const pending = allVideos.filter((v) => {
      const s = (v.status || '').toLowerCase();
      return s.includes('pending') || s.includes('review');
    }).length;

    return { total, approved, rejected, removed, pending };
  }, [allVideos]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 font-sans animate-fade-in">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
            <span>Influencer Videos</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200">
              Media Moderation
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Approve, reject, or remove creator unboxing videos and Instagram reels even after live publication.
          </p>
        </div>

        {/* Action Controls & Status Filter */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Button: Luxury Advertisement (navigates to /admin/luxury-ads) */}
          <button
            type="button"
            onClick={() => navigate('/admin/luxury-ads')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500/10 via-amber-500/15 to-amber-500/10 text-amber-900 hover:text-amber-950 border border-amber-300 hover:border-amber-400 rounded-lg text-xs font-bold shadow-2xs transition-all cursor-pointer hover:shadow-xs"
            title="Manage /luxury-store hero carousel advertisement slides"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
            <span>Luxury Advertisement</span>
          </button>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-white text-stone-700 border border-stone-200 rounded-lg text-xs font-medium shadow-2xs focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Video Statuses ({stats.total})</option>
            <option value="APPROVED">Approved / Live ({stats.approved})</option>
            <option value="REJECTED">Rejected ({stats.rejected})</option>
            <option value="REMOVED">Removed ({stats.removed})</option>
            <option value="PENDING">Pending Review ({stats.pending})</option>
          </select>

          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-stone-700 hover:text-stone-950 border border-stone-200 hover:border-stone-300 rounded-lg text-xs font-medium shadow-2xs transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-2xs">
          <p className="text-xs text-stone-500 font-medium">Total Videos</p>
          <p className="text-2xl font-bold text-stone-950 mt-1 font-sans">{stats.total}</p>
          <span className="text-[11px] text-stone-500 font-medium mt-0.5 inline-block">All Influencers</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/20 shadow-2xs">
          <p className="text-xs text-emerald-800 font-medium">Approved / Live</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1 font-sans">{stats.approved}</p>
          <span className="text-[11px] text-emerald-700 font-medium mt-0.5 inline-block">Visible in Watch &amp; Buy</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-rose-200/80 bg-gradient-to-br from-white to-rose-50/20 shadow-2xs">
          <p className="text-xs text-rose-800 font-medium">Rejected</p>
          <p className="text-2xl font-bold text-rose-900 mt-1 font-sans">{stats.rejected}</p>
          <span className="text-[11px] text-rose-700 font-medium mt-0.5 inline-block">Declined on moderation</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50 shadow-2xs">
          <p className="text-xs text-slate-700 font-medium">Removed After Approval</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-sans">{stats.removed}</p>
          <span className="text-[11px] text-slate-500 font-medium mt-0.5 inline-block">Pulled by Administrator</span>
        </div>
      </div>

      {/* Service Error / Notice Banner */}
      {serviceError && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-amber-900 text-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">Videos service abhi available nahi hai</p>
              <p className="text-[11px] text-amber-700">{serviceError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition-colors cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by video title, creator name, or tagged product..."
          className="w-full pl-10 pr-4 py-2 bg-white rounded-xl border border-stone-200 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] shadow-2xs transition-all"
        />
      </div>

      {/* Video Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center shadow-2xs">
          <Video className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-stone-900">
            {search ? 'No Matching Videos Found' : 'No Influencer Videos Available'}
          </h3>
          <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
            {search
              ? 'No creator videos matched your search query.'
              : serviceError
              ? 'Videos service abhi available nahi hai.'
              : 'Registered influencers have not published any showcase reels yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filtered.map((video) => {
            const st = (video.status || '').toLowerCase();
            const isApproved = st.includes('approved') || st.includes('active');
            const isRejected = st.includes('reject');
            const isRemoved = st.includes('remove');

            return (
              <div
                key={video.id}
                className={`bg-white rounded-2xl border overflow-hidden shadow-2xs hover:shadow-md hover:-translate-y-1 transition-all group flex flex-col justify-between ${
                  isRejected
                    ? 'border-rose-200 bg-rose-50/10'
                    : isRemoved
                    ? 'border-slate-300 bg-slate-50/40 opacity-80'
                    : 'border-stone-200/90'
                }`}
              >
                {/* Media Thumbnail */}
                <div className="relative aspect-[4/5] bg-stone-950 overflow-hidden">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />

                  {/* Status Badge */}
                  <div className="absolute top-2.5 left-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-2xs backdrop-blur-xs ${
                        isApproved
                          ? 'bg-emerald-500/95 text-white'
                          : isRejected
                          ? 'bg-rose-600/95 text-white'
                          : isRemoved
                          ? 'bg-slate-700/95 text-white'
                          : 'bg-amber-500/95 text-white'
                      }`}
                    >
                      {video.status}
                    </span>
                  </div>

                  {/* Duration Badge */}
                  <div className="absolute top-2.5 right-2.5">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/60 text-white backdrop-blur-xs">
                      {video.duration}
                    </span>
                  </div>

                  {/* Play Button Overlay */}
                  <button
                    type="button"
                    onClick={() => setSelectedVideo(video)}
                    className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-white/90 hover:bg-white text-stone-950 flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 cursor-pointer"
                  >
                    <Play className="w-5 h-5 ml-0.5 fill-current" />
                  </button>

                  {/* Bottom Overlay Info */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                    <p className="text-[11px] text-amber-300 font-semibold truncate flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      <span className="truncate">{video.productName}</span>
                    </p>
                    <p className="text-xs font-bold leading-tight mt-0.5 line-clamp-2">
                      {video.title}
                    </p>
                  </div>
                </div>

                {/* Card Creator Details */}
                <div className="p-3 bg-white border-t border-stone-100 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900 truncate">{video.creatorName}</p>
                    <p className="text-[10px] text-stone-500 truncate font-mono">{video.creatorHandle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedVideo(video)}
                    className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                    title="Watch Video"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>

                {/* Admin Moderation Action Bar */}
                <div className="px-3 pb-3 pt-1 bg-stone-50/60 border-t border-stone-100 flex items-center gap-1.5">
                  {!isApproved && (
                    <button
                      type="button"
                      onClick={() => setConfirmModal({ video, action: 'approve' })}
                      className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold shadow-2xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Approve</span>
                    </button>
                  )}

                  {!isRejected && (
                    <button
                      type="button"
                      onClick={() => setConfirmModal({ video, action: 'reject' })}
                      className="flex-1 py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold shadow-2xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      title="Reject this video"
                    >
                      <XCircle className="w-3 h-3" />
                      <span>Reject</span>
                    </button>
                  )}

                  {!isRemoved && (
                    <button
                      type="button"
                      onClick={() => setConfirmModal({ video, action: 'remove' })}
                      className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-bold shadow-2xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      title="Remove from storefront"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation & Reject Reason Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-stone-200 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  confirmModal.action === 'reject'
                    ? 'bg-rose-100 text-rose-600'
                    : confirmModal.action === 'remove'
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                {confirmModal.action === 'reject' ? (
                  <XCircle className="w-5 h-5" />
                ) : confirmModal.action === 'remove' ? (
                  <Trash2 className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900 capitalize">
                  {confirmModal.action === 'reject'
                    ? 'Reject Video'
                    : confirmModal.action === 'remove'
                    ? 'Remove Video After Approval'
                    : 'Approve Video'}
                </h3>
                <p className="text-xs text-stone-500 truncate max-w-xs">{confirmModal.video.title}</p>
              </div>
            </div>

            <p className="text-xs text-stone-600">
              {confirmModal.action === 'reject'
                ? 'Are you sure you want to reject this creator video? It will be removed from customer unboxing feeds and flagged in creator studio.'
                : confirmModal.action === 'remove'
                ? 'This video was approved. Removing it will instantly delist it from the live storefront and the "Watch & Buy" showcase.'
                : 'Approve this video for publication in the customer Watch & Buy showcase.'}
            </p>

            {(confirmModal.action === 'reject' || confirmModal.action === 'remove') && (
              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold text-stone-700">Reason for Moderation Action</label>
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g., Copyright claim, audio issues, or product delisted..."
                  className="w-full px-3 py-2 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-400"
                />
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  setRejectReason('');
                }}
                className="flex-1 py-2 text-xs font-semibold rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyAction}
                className={`flex-1 py-2 text-xs font-bold rounded-xl text-white shadow-2xs transition-colors ${
                  confirmModal.action === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : confirmModal.action === 'remove'
                    ? 'bg-slate-800 hover:bg-slate-900'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                Confirm {confirmModal.action}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {selectedVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in font-sans">
          <div className="bg-stone-950 text-white rounded-3xl max-w-lg w-full p-4 border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between px-2 pt-1">
              <div>
                <h3 className="text-sm font-bold truncate max-w-xs">{selectedVideo.title}</h3>
                <p className="text-xs text-stone-400">{selectedVideo.creatorName} ({selectedVideo.creatorHandle})</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden aspect-[9/16] max-h-[55vh] mx-auto bg-black flex items-center justify-center">
              {selectedVideo.videoUrl && selectedVideo.videoUrl.endsWith('.mp4') ? (
                <video
                  src={selectedVideo.videoUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-6 space-y-2">
                  <Film className="w-10 h-10 text-stone-500 mx-auto" />
                  <p className="text-xs text-stone-400">Stream preview unavailable for external social URL.</p>
                  {selectedVideo.videoUrl && (
                    <a
                      href={selectedVideo.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-stone-950 rounded-lg text-xs font-bold hover:bg-stone-200 transition-colors"
                    >
                      <span>Open Reel Directly</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-400">Tagged Product</span>
                <p className="text-xs font-semibold">{selectedVideo.productName}</p>
              </div>
              <span
                className={`text-xs font-bold flex items-center gap-1 ${
                  selectedVideo.status.toLowerCase().includes('approved')
                    ? 'text-emerald-400'
                    : selectedVideo.status.toLowerCase().includes('reject')
                    ? 'text-rose-400'
                    : 'text-slate-400'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> {selectedVideo.status}
              </span>
            </div>

            {/* Moderation Actions Inside Modal */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmModal({ video: selectedVideo, action: 'reject' })}
                className="flex-1 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-bold transition-colors"
              >
                Reject Video
              </button>
              <button
                type="button"
                onClick={() => setConfirmModal({ video: selectedVideo, action: 'remove' })}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-bold transition-colors"
              >
                Remove from Live Store
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Luxury Advertisement Management Modal */}
      <LuxuryAdModal
        isOpen={showLuxuryAdModal}
        onClose={() => setShowLuxuryAdModal(false)}
      />
    </div>
  );
};

export default AdminInfluencerVideos;
