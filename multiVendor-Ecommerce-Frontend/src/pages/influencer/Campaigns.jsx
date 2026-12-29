// src/pages/influencer/Campaigns.jsx
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Loader2,
  MapPin,
  Megaphone,
  MessageSquare,
  Package,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { getInfluencerKycState } from '../../utils/influencerKyc';
import {
  fetchInfluencerTenderDetail,
  fetchInfluencerTenders,
  respondInfluencerTender,
  submitInfluencerTenderReel,
  fetchInfluencerKyc,
} from '../../redux/influencer/influencerApi';
import { formatCurrency } from '../../utils/formatters';

// All 7 Official Tender Statuses per tender_api_only.md
export const TENDER_STATUSES = [
  { id: 'all', label: 'All Statuses', color: 'bg-slate-100 text-slate-800 border-slate-200' },
  { id: 'pending', label: 'Pending Response', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'accepted', label: 'Accepted (In Production)', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'reel_submitted', label: 'Reel Submitted (In Review)', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'changes_requested', label: 'Changes Requested', color: 'bg-rose-50 text-[#FA2D48] border-rose-200' },
  { id: 'completed', label: 'Completed & Paid', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'rejected', label: 'Declined / Rejected', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  { id: 'cancelled', label: 'Cancelled by Brand', color: 'bg-gray-100 text-gray-500 border-gray-200' },
];

export const Campaigns = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  const reduxTenders = useAppSelector((state) => state.influencer?.tenders) || [];
  const tendersLoading = useAppSelector((state) => state.influencer?.tendersLoading);
  const currentTenderDetail = useAppSelector((state) => state.influencer?.currentTender);
  const kyc = useAppSelector((state) => state.influencer?.kyc);
  const profile = useAppSelector((state) => state.influencer?.profile);

  const {
    isApproved: isKycApproved,
    isRejected: isKycRejected,
    isPending: isKycPending,
    isNotSubmitted: isKycNotSubmitted,
    isProfileApproved,
    isProfilePending,
    isProfileRejected,
    canParticipateInCollabs,
  } = useMemo(() => getInfluencerKycState(kyc, profile), [kyc, profile]);

  // Filter States
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef(null);

  // Active Card Action Dropdown State (maps tenderId -> boolean)
  const [activeActionDropdownId, setActiveActionDropdownId] = useState(null);
  const actionDropdownRef = useRef(null);

  // Submission Modal State (tender_api_only.md Section 4)
  const [selectedCampaignForSubmit, setSelectedCampaignForSubmit] = useState(null);
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [linkAddedChecked, setLinkAddedChecked] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Rejection Modal State (tender_api_only.md Section 3)
  const [selectedCampaignForReject, setSelectedCampaignForReject] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  // Details Modal State (tender_api_only.md Section 2)
  const [selectedCampaignForDetails, setSelectedCampaignForDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  // Responding loading ID
  const [isRespondingId, setIsRespondingId] = useState(null);

  // Fetch tenders on mount or when statusFilter changes
  const loadTenders = (status = statusFilter) => {
    const params = status && status !== 'all' ? { status } : {};
    dispatch(fetchInfluencerTenders(params));
  };

  useEffect(() => {
    loadTenders(statusFilter);
    dispatch(fetchInfluencerKyc());
  }, [dispatch, statusFilter]);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target)) {
        setIsFilterDropdownOpen(false);
      }
      if (actionDropdownRef.current && !actionDropdownRef.current.contains(e.target)) {
        setActiveActionDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Normalize and map tenders from backend
  const allTenders = useMemo(() => {
    if (!reduxTenders || !Array.isArray(reduxTenders)) return [];

    return reduxTenders.map((t, idx) => {
      const rawStatus = String(t.status || 'pending').toLowerCase();
      const vendorObj = t.vendor || t.vendorId || {};
      const companyName = vendorObj.companyName || vendorObj.name || t.brandName || t.brand || 'Partner Brand';
      const vendorCity = vendorObj.city || t.city || '';
      const vendorState = vendorObj.state || t.state || '';
      const vendorLocation = vendorCity && vendorState ? `${vendorCity}, ${vendorState}` : (vendorCity || vendorState || 'Verified Atelier');

      // Map products array from backend tender payload
      const productsList = Array.isArray(t.products)
        ? t.products.map((p) => ({
            id: p.productId || p._id || p.id,
            name: p.name || p.title || 'Promoted Product',
            thumbnail: p.thumbnail || p.image || p.imageUrl || p.url || '',
          }))
        : [];
      const primaryProduct = productsList[0] || null;

      const briefMessage =
        t.message ||
        t.requirements ||
        t.brief ||
        'Create engaging lifestyle reel showcasing product aesthetics and tag official storefront.';

      const tenderAmount = Number(
        t.payment?.influencerAmount ??
        t.amount ??
        t.budget ??
        20000
      );

      const deliveryDays = t.deliveryDays || null;
      const formattedExpiresAt = t.expiresAt
        ? new Date(t.expiresAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : null;

      return {
        id: String(t._id || t.id || `tender-${idx}`),
        rawId: t._id || t.id,
        brand: companyName,
        vendorLocation,
        vendorObj,
        title: t.title || (primaryProduct ? `Sponsored Reel: ${primaryProduct.name}` : 'Sponsored Reel Deliverable'),
        category: t.category || 'Luxury & Lifestyle',
        deliverable: t.deliverables || t.deliverable || (deliveryDays ? `1x Dedicated Instagram Reel (${deliveryDays} Days Turnaround)` : '1x Dedicated Instagram Reel (30–60s)'),
        budget: tenderAmount,
        deliveryDays,
        products: productsList,
        primaryProduct,
        expiresAtFormatted: formattedExpiresAt,
        deadline: formattedExpiresAt || (t.deadline
          ? new Date(t.deadline).toISOString().split('T')[0]
          : t.expiresAt
          ? new Date(t.expiresAt).toISOString().split('T')[0]
          : '2026-12-04'),
        status: rawStatus,
        appliedDate: t.createdAt ? new Date(t.createdAt).toISOString().split('T')[0] : null,
        brief: briefMessage,
        guidelines: Array.isArray(t.guidelines) && t.guidelines.length > 0
          ? t.guidelines
          : ['Tag brand in post caption', 'Add direct ?inf= referral link sticker', 'Maintain 4K or 1080p high bitrate resolution'],
        submittedUrl: t.reelUrl || t.url || '',
        submissionNotes: t.note || t.notes || '',
        rejectionReason: t.rejectionReason || t.reason || '',
        changesRequestedNotes: t.changesRequestedNotes || t.feedback || '',
        productLinks: t.productLinks || t.shareLinks || [],
        payment: t.payment || {},
        raw: t,
      };
    });
  }, [reduxTenders]);

  // Filtered tenders based on search and status
  const filteredTenders = useMemo(() => {
    return allTenders.filter((t) => {
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesSearch =
        searchQuery === '' ||
        t.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.deliverable.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [allTenders, statusFilter, searchQuery]);

  // Metrics summary
  const metrics = useMemo(() => {
    const total = allTenders.length;
    const pending = allTenders.filter((t) => t.status === 'pending').length;
    const accepted = allTenders.filter((t) => t.status === 'accepted').length;
    const inReview = allTenders.filter((t) => t.status === 'reel_submitted' || t.status === 'changes_requested').length;
    const completed = allTenders.filter((t) => t.status === 'completed').length;
    const totalEarnings = allTenders
      .filter((t) => t.status === 'completed')
      .reduce((sum, t) => sum + (t.budget || 0), 0);

    return { total, pending, accepted, inReview, completed, totalEarnings };
  }, [allTenders]);

  // ============================================================================
  // TENDER ACTIONS (tender_api_only.md Sections 2, 3, 4)
  // ============================================================================

  // 1. Accept Tender (PATCH /api/influencer/tenders/:id/respond)
  const handleAccept = async (tender) => {
    if (!isProfileApproved) {
      if (isProfileRejected) {
        toast.error(
          profile?.rejectionReason || 'Your creator profile was rejected. Brand collaborations are disabled.',
          'Profile Rejected'
        );
        return;
      }
      toast.warning(
        'Profile Approval Pending: Your influencer profile is undergoing admin review. Brand deals unlock after profile and KYC approvals.',
        'Profile Approval Required'
      );
      navigate('/influencer/profile');
      return;
    }

    if (!isKycApproved) {
      if (isKycRejected) {
        toast.error('Your KYC was rejected. Please update your KYC documents before accepting brand collabs.', 'KYC Action Required');
        navigate('/influencer/kyc?action=resubmit');
        return;
      }
      if (isKycPending) {
        toast.info('Your KYC documents are currently under review by Admin. Brand collabs will unlock once approved.', 'KYC Pending');
        navigate('/influencer/kyc');
        return;
      }
      toast.warning('Please upload your KYC documents first to unlock brand collaborations.', 'KYC Required');
      navigate('/influencer/kyc?action=upload');
      return;
    }

    setIsRespondingId(tender.id);
    setActiveActionDropdownId(null);
    try {
      if (tender.rawId) {
        await dispatch(respondInfluencerTender({ tenderId: tender.rawId, action: 'accept' })).unwrap();
        toast.success(`Proposal for "${tender.title}" accepted! Escrow funds held in production.`, 'Collab Accepted');
        loadTenders();
      } else {
        toast.success(`Proposal for "${tender.title}" accepted!`, 'Accepted');
      }
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to accept collaboration proposal.');
    } finally {
      setIsRespondingId(null);
    }
  };

  // 2. Open Reject Modal
  const handleOpenRejectModal = (tender) => {
    setActiveActionDropdownId(null);
    setSelectedCampaignForReject(tender);
    setRejectionReason('');
  };

  // 3. Confirm Rejection (PATCH /api/influencer/tenders/:id/respond with reason)
  const handleConfirmReject = async (e) => {
    e.preventDefault();
    const reasonClean = rejectionReason.trim();

    if (reasonClean.length < 3) {
      toast.warning('Please provide a rejection reason (minimum 3 characters)', 'Reason Required');
      return;
    }
    if (reasonClean.length > 300) {
      toast.warning('Rejection reason cannot exceed 300 characters', 'Too Long');
      return;
    }

    setIsRejecting(true);
    try {
      if (selectedCampaignForReject?.rawId) {
        await dispatch(
          respondInfluencerTender({
            tenderId: selectedCampaignForReject.rawId,
            action: 'reject',
            reason: reasonClean,
          })
        ).unwrap();
        toast.info(`Tender proposal declined. Vendor notified.`, 'Proposal Declined');
        loadTenders();
      } else {
        toast.info('Proposal declined.', 'Declined');
      }
      setSelectedCampaignForReject(null);
      setRejectionReason('');
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to decline proposal.');
    } finally {
      setIsRejecting(false);
    }
  };

  // 4. Open Submit Reel Modal
  const handleOpenSubmitModal = (tender) => {
    if (!isProfileApproved) {
      if (isProfileRejected) {
        toast.error('Your creator profile was rejected. Deliverable submission is disabled.', 'Profile Rejected');
        return;
      }
      toast.warning('Profile approval pending: Deliverable submissions unlock after profile and KYC approvals.', 'Profile Approval Required');
      navigate('/influencer/profile');
      return;
    }

    if (!isKycApproved) {
      if (isKycRejected) {
        toast.error('Your KYC was rejected. Please update your KYC documents before submitting deliverables.', 'KYC Action Required');
        navigate('/influencer/kyc?action=resubmit');
        return;
      }
      if (isKycPending) {
        toast.info('Your KYC documents are currently under review by Admin. Brand collabs will unlock once approved.', 'KYC Pending');
        navigate('/influencer/kyc');
        return;
      }
      toast.warning('Please upload your KYC documents first to unlock brand deliverables.', 'KYC Required');
      navigate('/influencer/kyc?action=upload');
      return;
    }
    setActiveActionDropdownId(null);
    setSelectedCampaignForSubmit(tender);
    setSubmissionUrl(tender.submittedUrl || '');
    setSubmissionNotes(tender.submissionNotes || '');
    setLinkAddedChecked(true);
  };

  // 5. Submit Reel Deliverable (POST /api/influencer/tenders/:id/reel)
  const handleSubmitContent = async (e) => {
    e.preventDefault();
    if (!canParticipateInCollabs) {
      toast.error('Submitting campaign deliverables requires both Profile Approval and Approved KYC.', 'Permission Denied');
      return;
    }
    const cleanUrl = submissionUrl.trim();

    if (!cleanUrl) {
      toast.warning('Please provide your published content link (e.g. Instagram Reel or YouTube URL)', 'Link Required');
      return;
    }

    if (!/^https?:\/\//i.test(cleanUrl)) {
      toast.warning('Please enter a valid URL starting with http:// or https://', 'Invalid URL Format');
      return;
    }

    if (!linkAddedChecked) {
      toast.warning('Please confirm that the product link was added to your post caption/sticker.', 'Confirmation Required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (selectedCampaignForSubmit?.rawId) {
        await dispatch(
          submitInfluencerTenderReel({
            tenderId: selectedCampaignForSubmit.rawId,
            url: cleanUrl,
            reelUrl: cleanUrl,
            linkAdded: true,
            note: submissionNotes.trim(),
            notes: submissionNotes.trim(),
          })
        ).unwrap();
        toast.success('Reel deliverable submitted successfully! Escrow payout scheduled upon vendor verification.', 'Deliverable Submitted');
        loadTenders();
      } else {
        toast.success('Content submitted for brand approval & escrow release!', 'Submitted');
      }
      setSelectedCampaignForSubmit(null);
      setSubmissionUrl('');
      setSubmissionNotes('');
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to submit reel deliverable.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 6. View Details Modal (GET /api/influencer/tenders/:id)
  const handleViewDetails = async (tender) => {
    setActiveActionDropdownId(null);
    setSelectedCampaignForDetails(tender);
    if (tender.rawId) {
      setIsLoadingDetails(true);
      try {
        await dispatch(fetchInfluencerTenderDetail(tender.rawId)).unwrap();
      } catch {
        // Safe fallback
      } finally {
        setIsLoadingDetails(false);
      }
    }
  };

  // Helper for badge rendering
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-wide bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            <span>Pending Response</span>
          </span>
        );
      case 'accepted':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-wide bg-blue-50 text-blue-700 border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span>In Production</span>
          </span>
        );
      case 'reel_submitted':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-wide bg-purple-50 text-purple-700 border border-purple-200">
            <Clock className="w-3 h-3 text-purple-500" />
            <span>Reel Submitted</span>
          </span>
        );
      case 'changes_requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-wide bg-rose-50 text-[#FA2D48] border border-rose-200">
            <AlertTriangle className="w-3 h-3 text-[#FA2D48]" />
            <span>Changes Requested</span>
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Completed & Paid</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-wide bg-slate-100 text-slate-600 border border-slate-200">
            <X className="w-3 h-3 text-slate-500" />
            <span>Declined</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-wide bg-gray-100 text-gray-500 border border-gray-200">
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const currentStatusObj = TENDER_STATUSES.find((s) => s.id === statusFilter) || TENDER_STATUSES[0];

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* ==================================================================== */}
      {/* 1. TOP HEADER & METRICS BAR (Compact luxury aesthetic)               */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl py-3.5 px-5 sm:px-6 border border-[#ECEEF5] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FA2D48] animate-pulse" />
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#FA2D48]">
                Vendor Reel Requests · Tenders
              </span>
            </div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5 leading-snug">
              Brand Campaigns & Sponsored Collaborations
            </h1>
            <p className="text-[11px] text-slate-500 font-medium leading-normal">
              Accept paid vendor tenders, manage production status, submit reel links, and track escrow settlements.
            </p>
          </div>

          {/* Quick Refresh Button */}
          <button
            type="button"
            onClick={() => loadTenders()}
            disabled={tendersLoading}
            className="self-start sm:self-center px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold border border-[#ECEEF5] flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            title="Refresh tenders from API"
          >
            <RotateCcw className={`w-3.5 h-3.5 text-slate-500 ${tendersLoading ? 'animate-spin' : ''}`} />
            <span>{tendersLoading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>

        {/* 5 KPI Summary Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
          <div className="p-2.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5] flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Tenders</span>
            <span className="text-base font-black text-slate-900 font-mono mt-0.5">{metrics.total}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/60 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Pending Action</span>
            <span className="text-base font-black text-amber-800 font-mono mt-0.5">{metrics.pending}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200/60 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">In Production</span>
            <span className="text-base font-black text-blue-800 font-mono mt-0.5">{metrics.accepted}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-200/60 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">In Review / Edit</span>
            <span className="text-base font-black text-purple-800 font-mono mt-0.5">{metrics.inReview}</span>
          </div>
          <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/60 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Completed &amp; Paid</span>
            <span className="text-base font-black text-emerald-800 font-mono mt-0.5">{formatCurrency(metrics.totalEarnings)}</span>
          </div>
        </div>
      </div>

      {/* Step 1: Profile Approval Banner */}
      {!isProfileApproved ? (
        <div className="p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs bg-amber-50 border border-amber-300 text-amber-950">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-amber-900">
                Profile Approval Pending (Step 1 of 2)
              </h4>
              <p className="text-[11.5px] text-amber-800 leading-relaxed mt-0.5">
                Your influencer profile is undergoing admin verification. Brand deals and proposal responses will unlock after profile approval and statutory KYC completion.
              </p>
            </div>
          </div>
          <Link
            to="/influencer/profile"
            className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-2xs bg-amber-600 hover:bg-amber-700 text-white transition-all"
          >
            <span>View Profile Status</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : !isKycApproved ? (
        /* Step 2: KYC Alert Banner when profile is approved but KYC is not approved */
        <div className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs ${
          isKycRejected
            ? 'bg-rose-50 border border-rose-300 text-rose-950'
            : isKycPending
            ? 'bg-amber-50 border border-amber-300 text-amber-950'
            : 'bg-rose-50/70 border border-rose-200 text-slate-900'
        }`}>
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isKycRejected ? 'bg-rose-600 text-white' : isKycPending ? 'bg-amber-500 text-white' : 'bg-[#FA2D48] text-white'
            }`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold">
                {isKycRejected
                  ? 'KYC Verification Rejected'
                  : isKycPending
                  ? 'KYC Verification Pending Admin Approval'
                  : 'KYC Document Upload Required for Brand Collabs'}
              </h4>
              <p className="text-[11.5px] leading-relaxed mt-0.5 opacity-90">
                {isKycRejected
                  ? 'Profile is approved! Please update your rejected KYC documents to accept brand deals.'
                  : isKycPending
                  ? 'Profile is approved! Your KYC documents are under review. Brand collaborations unlock upon approval.'
                  : 'Profile is approved! Upload PAN and bank details before accepting sponsor tenders.'}
              </p>
            </div>
          </div>
          <Link
            to={
              isKycRejected
                ? '/influencer/kyc?action=resubmit'
                : isKycPending
                ? '/influencer/kyc'
                : '/influencer/kyc?action=upload'
            }
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-2xs transition-all ${
              isKycRejected
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : isKycPending
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:from-[#E01E38] hover:to-[#FA2D48] text-white'
            }`}
          >
            <span>
              {isKycRejected
                ? 'Fix KYC Now'
                : isKycPending
                ? 'View KYC Status'
                : 'Upload KYC Documents'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* 2. FILTERS & STATUS DROPDOWN TOOLBAR                                  */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl py-3 px-4 sm:px-6 border border-[#ECEEF5] shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by brand, campaign title, deliverable, or category..."
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5] text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FA2D48] outline-none transition-all shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Dropdown Selector */}
        <div className="relative shrink-0" ref={filterDropdownRef}>
          <button
            type="button"
            onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#F8F9FD] hover:bg-slate-100 border border-[#ECEEF5] text-xs font-bold text-slate-800 flex items-center justify-between gap-2.5 shadow-2xs cursor-pointer transition-all"
          >
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-[#FA2D48]" />
              <span className="text-slate-500 font-normal">Status:</span>
              <span className="font-bold text-slate-900">{currentStatusObj.label}</span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isFilterDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isFilterDropdownOpen && (
            <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-2xl border border-[#ECEEF5] shadow-xl p-1.5 z-30 space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
                Filter Tenders by Status
              </div>
              {TENDER_STATUSES.map((st) => {
                const count = st.id === 'all'
                  ? allTenders.length
                  : allTenders.filter((t) => t.status === st.id).length;
                const isSelected = statusFilter === st.id;

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(st.id);
                      setIsFilterDropdownOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-rose-50 text-[#FA2D48]'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${
                        st.id === 'pending'
                          ? 'bg-amber-500'
                          : st.id === 'accepted'
                          ? 'bg-blue-500'
                          : st.id === 'completed'
                          ? 'bg-emerald-500'
                          : st.id === 'changes_requested'
                          ? 'bg-[#FA2D48]'
                          : st.id === 'reel_submitted'
                          ? 'bg-purple-500'
                          : 'bg-slate-400'
                      }`} />
                      <span>{st.label}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-600">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. TENDERS GRID & EMPTY STATE                                        */}
      {/* ==================================================================== */}
      {filteredTenders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#ECEEF5] shadow-xs space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-[#FA2D48] mx-auto flex items-center justify-center shadow-2xs">
            <Megaphone className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {statusFilter === 'all' ? 'No Collaboration Tenders Found' : `No Tenders in "${currentStatusObj.label}"`}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            {statusFilter === 'all'
              ? 'When verified brand partners and luxury atelier vendors assign you sponsored reel requests, they will appear here with briefs, deliverables, and locked escrow.'
              : `There are currently no active tenders matching the "${currentStatusObj.label}" filter. Try selecting "All Statuses" or clearing your search.`}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                Show All Statuses
              </button>
            )}
            <Link
              to="/influencer/marketplace"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white text-xs font-bold shadow-md shadow-rose-500/25 active:scale-95 transition-all"
            >
              <span>Explore Products to Promote</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {filteredTenders.map((tender) => {
            const isActionMenuOpen = activeActionDropdownId === tender.id;

            return (
              <div
                key={tender.id}
                className="rounded-2xl p-3.5 sm:p-4 bg-white border border-[#ECEEF5] hover:border-[#FA2D48]/30 shadow-xs hover:shadow-sm transition-all space-y-2.5 flex flex-col justify-between relative"
              >
                <div className="space-y-2">
                  {/* Card Header: Brand, Category, Status Badge & Status Changer Menu */}
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#ECEEF5]">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-xl bg-rose-50 text-[#FA2D48] shrink-0">
                        <Megaphone className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9.5px] font-mono text-slate-400 uppercase tracking-wider">
                            {tender.id.slice(-8)} • {tender.category}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 leading-tight">
                          {tender.brand}
                        </h3>
                        {tender.vendorLocation && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-400 font-medium">
                            <MapPin className="w-2.5 h-2.5 text-slate-400" />
                            <span>{tender.vendorLocation}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Status Badge & Status Action Menu Trigger */}
                    <div className="flex items-center gap-1 relative">
                      {renderStatusBadge(tender.status)}

                      {/* Dropdown Menu Trigger for Status Changes */}
                      <button
                        type="button"
                        onClick={() =>
                          setActiveActionDropdownId(isActionMenuOpen ? null : tender.id)
                        }
                        className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
                        title="Change Status / Actions"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>

                      {/* Status Actions Dropdown */}
                      {isActionMenuOpen && (
                        <div
                          ref={actionDropdownRef}
                          className="absolute right-0 top-7 w-48 bg-white rounded-xl border border-[#ECEEF5] shadow-xl p-1 z-20 space-y-0.5 animate-in fade-in zoom-in-95 duration-150"
                        >
                          <div className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-0.5">
                            Status Actions
                          </div>

                          {tender.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleAccept(tender)}
                                className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer transition-colors"
                              >
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Accept Proposal</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenRejectModal(tender)}
                                className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer transition-colors"
                              >
                                <X className="w-3 h-3 text-rose-600" />
                                <span>Decline / Reject</span>
                              </button>
                            </>
                          )}

                          {(tender.status === 'accepted' || tender.status === 'changes_requested') && (
                            <button
                              type="button"
                              onClick={() => handleOpenSubmitModal(tender)}
                              className="w-full px-3 py-1.5 rounded-xl text-xs font-bold text-[#FA2D48] hover:bg-rose-50 flex items-center gap-2 cursor-pointer transition-colors"
                            >
                              <Upload className="w-3.5 h-3.5 text-[#FA2D48]" />
                              <span>Submit Reel Link</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleViewDetails(tender)}
                            className="w-full px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>View Full Details</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Title & Deliverables */}
                  <div>
                    <h4 className="text-[13px] font-bold text-slate-900 leading-snug">{tender.title}</h4>
                    <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                      Deliverable: <span className="text-[#FA2D48] font-bold">{tender.deliverable}</span>
                    </p>
                  </div>

                  {/* Target Product to Feature */}
                  {tender.primaryProduct && (
                    <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                      {tender.primaryProduct.thumbnail ? (
                        <img
                          src={tender.primaryProduct.thumbnail}
                          alt={tender.primaryProduct.name}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-slate-200 flex items-center justify-center shrink-0">
                          <Package className="w-4 h-4 text-slate-400" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8.5px] font-bold uppercase tracking-wider text-[#FA2D48] bg-rose-50 px-1 py-0.2 rounded border border-rose-200/60">
                            Target Product
                          </span>
                          {tender.products?.length > 1 && (
                            <span className="text-[9px] font-bold text-slate-400">
                              +{tender.products.length - 1} more
                            </span>
                          )}
                        </div>
                        <h5 className="text-[11.5px] font-bold text-slate-900 truncate mt-0.5">
                          {tender.primaryProduct.name}
                        </h5>
                      </div>
                    </div>
                  )}

                  {/* Vendor Message / Brief */}
                  <div className="p-2 sm:p-2.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5] text-[11px] text-slate-600 space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 flex items-center gap-1 text-[11px]">
                        <MessageSquare className="w-3 h-3 text-[#FA2D48]" />
                        <span>Vendor Message / Brief:</span>
                      </span>
                      {tender.deliveryDays && (
                        <span className="text-[9.5px] font-bold text-slate-600 bg-white px-1.5 py-0.5 rounded-full border border-slate-200 shrink-0">
                          ⏱ {tender.deliveryDays} Days Turnaround
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-2 leading-snug text-slate-800 font-medium italic text-[11px]">
                      &ldquo;{tender.brief}&rdquo;
                    </p>
                  </div>

                  {/* Specific Status Callouts */}
                  {tender.status === 'changes_requested' && tender.changesRequestedNotes && (
                    <div className="p-2 rounded-xl bg-rose-50/80 border border-rose-200 text-[11px] text-rose-900 space-y-0.5">
                      <div className="flex items-center gap-1.5 font-bold text-[#FA2D48]">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Vendor Change Notes:</span>
                      </div>
                      <p className="text-[11px] leading-snug">{tender.changesRequestedNotes}</p>
                    </div>
                  )}

                  {tender.status === 'rejected' && tender.rejectionReason && (
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                      <span className="font-bold block text-slate-700 mb-0.5">Decline Reason:</span>
                      <p className="text-[11px] italic">"{tender.rejectionReason}"</p>
                    </div>
                  )}

                  {/* Deadline & Locked Escrow Budget */}
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1 text-slate-500 font-mono text-[10.5px]">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>Expires: {tender.expiresAtFormatted || tender.deadline}</span>
                      </div>
                      {tender.deliveryDays && (
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Window: <strong className="text-slate-700">{tender.deliveryDays} Days</strong>
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-sm sm:text-base font-black font-mono text-slate-900 block leading-tight">
                        {formatCurrency(tender.budget)}
                      </span>
                      <span className="text-[9px] text-emerald-700 font-bold uppercase font-mono flex items-center justify-end gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>Escrow Locked</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons according to status */}
                <div className="pt-2 border-t border-[#ECEEF5]">
                  {tender.status === 'pending' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAccept(tender)}
                        disabled={isRespondingId === tender.id}
                        className="py-1.5 sm:py-2 px-3 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-bold tracking-wide transition-all cursor-pointer shadow-sm shadow-rose-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        {isRespondingId === tender.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        )}
                        <span>Accept Proposal</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenRejectModal(tender)}
                        className="py-1.5 sm:py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold tracking-wide transition-all cursor-pointer active:scale-95"
                      >
                        Decline
                      </button>
                    </div>
                  ) : tender.status === 'accepted' || tender.status === 'changes_requested' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenSubmitModal(tender)}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-bold tracking-wide transition-all cursor-pointer shadow-sm shadow-rose-500/20 flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{tender.status === 'changes_requested' ? 'Resubmit Revised Reel' : 'Submit Reel Deliverable'}</span>
                    </button>
                  ) : tender.status === 'reel_submitted' ? (
                    <div className="w-full py-2 px-3 rounded-2xl bg-purple-50/70 border border-purple-200 flex items-center justify-between text-xs">
                      <span className="text-purple-800 font-bold flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-purple-600" />
                        <span>Under Brand Review</span>
                      </span>
                      {tender.submittedUrl && (
                        <a
                          href={tender.submittedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-700 hover:text-purple-900 hover:underline inline-flex items-center gap-1 font-mono text-[11px] font-bold"
                        >
                          <span>View Submission</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ) : tender.status === 'completed' ? (
                    <div className="w-full py-2 px-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between text-xs">
                      <span className="text-emerald-800 font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Escrow Released &amp; Paid</span>
                      </span>
                      {tender.submittedUrl && (
                        <a
                          href={tender.submittedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 hover:text-emerald-900 hover:underline inline-flex items-center gap-1 font-mono text-[11px] font-bold"
                        >
                          <span>View Post</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="w-full py-2 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500 font-medium">
                      {tender.status === 'rejected' ? 'Proposal Declined by You' : 'Tender Cancelled by Brand'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 4. CONTENT SUBMISSION MODAL (tender_api_only.md Section 4)           */}
      {/* ==================================================================== */}
      {selectedCampaignForSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setSelectedCampaignForSubmit(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-[#ECEEF5] p-6 space-y-5 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF5]">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#FA2D48]" />
                <h3 className="text-base font-bold text-slate-900">Submit Reel Deliverable</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampaignForSubmit(null)}
                className="text-slate-400 hover:text-slate-800 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">{selectedCampaignForSubmit.title}</p>
              <p className="text-[#FA2D48] font-semibold">{selectedCampaignForSubmit.deliverable}</p>
              <p className="text-slate-500 text-[11px]">Brand: {selectedCampaignForSubmit.brand}</p>
            </div>

            <form onSubmit={handleSubmitContent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Live Post / Reel / Video URL <span className="text-[#FA2D48]">*</span>
                </label>
                <input
                  type="url"
                  value={submissionUrl}
                  onChange={(e) => setSubmissionUrl(e.target.value)}
                  placeholder="https://instagram.com/reel/... or YouTube video link"
                  className="w-full px-3.5 py-2.5 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-slate-900 font-mono text-xs outline-none focus:border-[#FA2D48]"
                  required
                />
              </div>

              {/* linkAdded: true Confirmation Checkbox (Required by backend spec) */}
              <div
                onClick={() => setLinkAddedChecked(!linkAddedChecked)}
                className="p-3 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] flex items-start gap-2.5 cursor-pointer select-none"
              >
                <div className="pt-0.5 text-[#FA2D48]">
                  {linkAddedChecked ? (
                    <CheckSquare className="w-4 h-4 fill-[#FA2D48] text-white" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="text-xs">
                  <span className="font-bold text-slate-800 block">Product link added to post caption / bio</span>
                  <span className="text-[11px] text-slate-500">I confirm that the unique product affiliate link has been tagged.</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Submission Notes (Optional)
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">{submissionNotes.length}/300</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="e.g. Attached link sticker, pinned coupon in top comment"
                  className="w-full px-3.5 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-slate-900 text-xs outline-none focus:border-[#FA2D48] resize-none"
                />
              </div>

              {/* Guidelines Checklist */}
              <div className="space-y-1.5 text-[11px] text-slate-600">
                <span className="font-bold text-slate-800 block">Deliverables Checklist:</span>
                {selectedCampaignForSubmit.guidelines.map((g, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#FA2D48] shrink-0" />
                    <span>{g}</span>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-bold tracking-wide transition-all cursor-pointer shadow-md shadow-rose-500/25 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Submitting Deliverable...</span>
                  </>
                ) : (
                  'Confirm Submission & Request Escrow'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 5. REJECTION MODAL (tender_api_only.md Section 3)                    */}
      {/* ==================================================================== */}
      {selectedCampaignForReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setSelectedCampaignForReject(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-[#ECEEF5] p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF5]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-bold text-slate-900">Decline Tender Proposal</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampaignForReject(null)}
                className="text-slate-400 hover:text-slate-800 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Please share a brief rationale for declining <strong>"{selectedCampaignForReject.title}"</strong>. This is sent to the brand partner.
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Reason for Declining <span className="text-[#FA2D48]">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {rejectionReason.length}/300 (min 3)
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Schedule conflicts with current shooting commitments, or deliverable format does not align with my audience."
                  className="w-full px-3.5 py-2.5 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-slate-900 text-xs outline-none focus:border-[#FA2D48] resize-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedCampaignForReject(null)}
                  className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRejecting || rejectionReason.trim().length < 3}
                  className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all cursor-pointer shadow-md shadow-rose-600/25 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isRejecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Decline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 6. TENDER DETAILS MODAL (tender_api_only.md Section 2)                */}
      {/* ==================================================================== */}
      {selectedCampaignForDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setSelectedCampaignForDetails(null)}
          />
          <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-[#ECEEF5] p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF5]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#FA2D48]" />
                <h3 className="text-base font-bold text-slate-900">Tender Brief &amp; Escrow Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampaignForDetails(null)}
                className="text-slate-400 hover:text-slate-800 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isLoadingDetails ? (
              <div className="py-12 text-center text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#FA2D48] mb-2" />
                <p className="text-xs">Loading tender specifications...</p>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Brand & Status Banner */}
                <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono text-slate-400 block">Brand Partner</span>
                    <h4 className="text-sm font-bold text-slate-900">{selectedCampaignForDetails.brand}</h4>
                    <p className="text-slate-500 text-[11px] mt-0.5">{selectedCampaignForDetails.vendorLocation}</p>
                  </div>
                  <div>
                    {renderStatusBadge(selectedCampaignForDetails.status)}
                  </div>
                </div>

                {/* Target Product to Feature */}
                {selectedCampaignForDetails.primaryProduct && (
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-800 block">Target Product to Feature:</span>
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      {selectedCampaignForDetails.primaryProduct.thumbnail && (
                        <img
                          src={selectedCampaignForDetails.primaryProduct.thumbnail}
                          alt={selectedCampaignForDetails.primaryProduct.name}
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#FA2D48] bg-rose-50 px-1.5 py-0.5 rounded-md border border-rose-200/60 inline-block mb-0.5">
                          Featured in Reel
                        </span>
                        <h5 className="text-xs font-bold text-slate-900 truncate">
                          {selectedCampaignForDetails.primaryProduct.name}
                        </h5>
                        {selectedCampaignForDetails.primaryProduct.id && (
                          <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                            Product ID: {selectedCampaignForDetails.primaryProduct.id}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Scope & Deliverables */}
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-800 block">Deliverable Scope:</span>
                  <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium">
                    {selectedCampaignForDetails.deliverable}
                  </p>
                </div>

                {/* Vendor Message / Brief */}
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-800 block">Vendor Message / Brief:</span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed font-medium italic">
                    &ldquo;{selectedCampaignForDetails.brief}&rdquo;
                  </p>
                </div>

                {/* Financials & Timeline */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] uppercase font-mono text-slate-400 block">Influencer Payout</span>
                    <span className="text-base font-black text-slate-900 font-mono mt-0.5 block">
                      {formatCurrency(selectedCampaignForDetails.budget)}
                    </span>
                    <span className="text-[9px] font-bold text-emerald-600 block mt-0.5">Escrow Locked</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] uppercase font-mono text-slate-400 block">Delivery Turnaround</span>
                    <span className="text-xs font-bold text-slate-900 font-mono mt-1 block">
                      {selectedCampaignForDetails.deliveryDays ? `${selectedCampaignForDetails.deliveryDays} Days` : 'Standard'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 col-span-2 sm:col-span-1">
                    <span className="text-[10px] uppercase font-mono text-slate-400 block">Offer Expiry</span>
                    <span className="text-xs font-bold text-slate-900 font-mono mt-1 block">
                      {selectedCampaignForDetails.expiresAtFormatted || selectedCampaignForDetails.deadline}
                    </span>
                  </div>
                </div>

                {/* Deliverables Guidelines */}
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-800 block">Content Guidelines:</span>
                  <div className="space-y-1">
                    {selectedCampaignForDetails.guidelines.map((g, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-slate-600">
                        <Check className="w-3.5 h-3.5 text-[#FA2D48] shrink-0" />
                        <span>{g}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submission URL if exists */}
                {selectedCampaignForDetails.submittedUrl && (
                  <div className="space-y-1">
                    <span className="font-bold text-slate-800 block">Submitted Content URL:</span>
                    <a
                      href={selectedCampaignForDetails.submittedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 block font-mono text-[11px] truncate hover:underline"
                    >
                      {selectedCampaignForDetails.submittedUrl}
                    </a>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCampaignForDetails(null)}
                    className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all cursor-pointer"
                  >
                    Close Specifications
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Campaigns;
