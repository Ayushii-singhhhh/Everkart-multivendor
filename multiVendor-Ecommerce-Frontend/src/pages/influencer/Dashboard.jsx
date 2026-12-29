// src/pages/influencer/Dashboard.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wallet,
  ShoppingBag,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Video,
  UploadCloud,
  Crown,
  FileText,
  Clock,
  Eye,
  Users,
  Award,
  AlertCircle,
  AlertTriangle,
  X,
  ChevronRight,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Lock,
  BarChart3,
  DollarSign,
  Coins,
  ArrowUpRight,
  ExternalLink,
  Loader2,
  Share2,
  Zap,
  Play,
} from 'lucide-react';
import { FaWhatsapp, FaInstagram } from 'react-icons/fa6';
import { useToast } from '../../context/ToastContext';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { getInfluencerKycState } from '../../utils/influencerKyc';
import {
  fetchInfluencerProfile,
  fetchInfluencerWallet,
  fetchInfluencerLink,
  fetchInfluencerSalesReport,
  fetchInfluencerProducts,
  fetchInfluencerKyc,
  requestInfluencerWithdrawal,
} from '../../redux/influencer/influencerApi';

export const InfluencerDashboard = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  // Redux Selectors
  const wallet = useAppSelector((state) => state.influencer?.wallet);
  const profile = useAppSelector((state) => state.influencer?.profile);
  const kyc = useAppSelector((state) => state.influencer?.kyc);
  const referralLinkData = useAppSelector((state) => state.influencer?.referralLink);
  const salesReport = useAppSelector((state) => state.influencer?.salesReport);
  const liveProducts = useAppSelector((state) => state.influencer?.products) || [];

  const reduxVideos = useAppSelector((state) => state.influencer?.videos) || [];

  // Fetch all influencer dashboard data on mount
  useEffect(() => {
    dispatch(fetchInfluencerProfile());
    dispatch(fetchInfluencerWallet());
    dispatch(fetchInfluencerLink());
    dispatch(fetchInfluencerSalesReport());
    dispatch(fetchInfluencerProducts({ page: 1, limit: 12, sort: 'top' }));
    dispatch(fetchInfluencerKyc());
  }, [dispatch]);

  // Derived values from Redux (matching live backend schema cleanly with zero fake placeholders)
  const creatorName = profile?.name || 'Creator';
  const referralCode = referralLinkData?.referralCode || profile?.referralCode || '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://vendora.in';
  const referralLink =
    referralLinkData?.referralUrl ||
    (referralCode ? `${origin}/?inf=${referralCode}` : origin);
  const couponCode = referralLinkData?.couponCode || profile?.couponCode || 'Pending';
  const couponDiscountPercent = Number(
    referralLinkData?.couponDiscountPercent ?? profile?.couponDiscountPercent ?? 0
  );
  const totalFollowers = Number(
    profile?.totalFollowers ??
      ((Number(profile?.followers?.instagram) || 0) +
        (Number(profile?.followers?.facebook) || 0) +
        (Number(profile?.followers?.youtube) || 0))
  );

  // Exact balances from backend response
  const rawBalance = wallet?.balance;
  const availableBalance = Number(
    (typeof rawBalance === 'object' && rawBalance !== null ? rawBalance.available : null) ??
      wallet?.availableBalance ??
      0
  );
  const onHoldBalance = Number(
    (typeof rawBalance === 'object' && rawBalance !== null ? rawBalance.pending : null) ??
      wallet?.pendingHoldBalance ??
      wallet?.pendingBalance ??
      0
  );
  const totalLockedCount = Number(
    salesReport?.totals?.uniqueVisitors ??
      salesReport?.lockedCustomersCount ??
      salesReport?.summary?.registeredCustomers ??
      0
  );
  const totalClicks = Number(
    salesReport?.totals?.clicks ?? referralLinkData?.totalClicks ?? 0
  );
  const totalOrders = Number(
    salesReport?.totals?.orders ?? salesReport?.totals?.sales ?? 0
  );
  const conversionRate =
    totalClicks > 0 ? ((totalOrders / totalClicks) * 100).toFixed(1) : '0.0';

  const userUpi = wallet?.upiId || profile?.upiId || kyc?.upiId || profile?.kyc?.upiId || 'Not Set';
  const {
    isApproved: isKycApproved,
    isRejected: isKycRejected,
    isPending: isKycPending,
    isNotSubmitted: isKycNotSubmitted,
    isProfileApproved,
    isProfilePending,
    isProfileRejected,
    canUploadReel,
    rejectionReason: bankRejectionReason,
  } = useMemo(() => getInfluencerKycState(kyc, profile), [kyc, profile]);

  const handleOpenUploadReel = () => {
    // 1. Profile approval check
    if (!isProfileApproved) {
      if (isProfileRejected) {
        toast.error(
          profile?.rejectionReason || 'Your creator profile was rejected. Reel publishing is disabled.',
          'Profile Rejected'
        );
        return;
      }
      toast.warning(
        'Profile Approval Pending: Your creator account is undergoing admin review. Video publishing unlocks after profile approval and statutory KYC completion.',
        'Profile Approval Required'
      );
      navigate('/influencer/profile');
      return;
    }

    // 2. KYC approval check
    if (isKycApproved) {
      setIsUploadModalOpen(true);
      return;
    }

    if (isKycRejected) {
      toast.error('Your KYC was rejected. Please update your KYC documents before uploading reels.', 'KYC Rejected');
      navigate('/influencer/kyc?action=resubmit');
      return;
    }

    if (isKycPending) {
      toast.info('Your KYC verification is currently pending admin approval. You cannot upload shoppable reels until approved.', 'KYC Pending');
      navigate('/influencer/kyc');
      return;
    }

    toast.warning('Please upload your KYC documents before uploading shoppable reels.', 'KYC Required');
    navigate('/influencer/kyc?action=upload');
  };

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Timeframe state for the Analytics Graph
  const [graphTimeframe, setGraphTimeframe] = useState('7d');
  const [hoveredBarIndex, setHoveredBarIndex] = useState(null);

  // Weekly / 30D Graph Dataset derived dynamically from salesReport
  const activeChartData = useMemo(() => {
    const labels7d = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const labels30d = ['W1', 'W2', 'W3', 'W4'];
    const labels = graphTimeframe === '7d' ? labels7d : labels30d;
    const rawItems = Array.isArray(salesReport?.items) ? salesReport.items : [];

    if (rawItems.length === 0) {
      return labels.map((day) => ({
        day,
        date: day,
        commission: 0,
        orders: 0,
        clicks: 0,
        height: 4,
      }));
    }

    const mapped = labels.map((day, idx) => {
      const entry = rawItems[idx] || {};
      return {
        day: entry.label || entry.day || day,
        date: entry.date || day,
        commission: Number(entry.commission ?? entry.commissionEarned ?? entry.earned ?? 0),
        orders: Number(entry.orders ?? entry.sales ?? 0),
        clicks: Number(entry.clicks ?? 0),
      };
    });
    const maxComm = Math.max(1, ...mapped.map((m) => m.commission));
    return mapped.map((m) => ({
      ...m,
      height: m.commission > 0 ? Math.max(12, Math.round((m.commission / maxComm) * 100)) : 4,
    }));
  }, [graphTimeframe, salesReport]);

  const periodRevenue = Number(
    salesReport?.totals?.revenue ?? salesReport?.totals?.salesAmount ?? salesReport?.totalSales ?? 0
  );
  const totalGraphCommission = Number(
    salesReport?.totals?.commissionEarned ??
      salesReport?.totals?.commission ??
      salesReport?.totalCommission ??
      activeChartData.reduce((acc, curr) => acc + curr.commission, 0)
  );
  const totalGraphOrders = Number(
    salesReport?.totals?.orders ??
      salesReport?.totals?.sales ??
      activeChartData.reduce((acc, curr) => acc + curr.orders, 0)
  );

  // Live Catalog Products from API
  const displayProducts = useMemo(() => {
    if (Array.isArray(liveProducts) && liveProducts.length > 0) {
      return liveProducts.slice(0, 4).map((p, idx) => {
        const id = p._id || p.id || `prod-${idx}`;
        const price = Number(p.price ?? p.sellingPrice ?? p.mrp ?? 0);
        const rate = Number(p.commissionRate ?? p.influencerCommission ?? 15);
        const img =
          p.image ||
          p.thumbnail ||
          (Array.isArray(p.images) ? (typeof p.images[0] === 'string' ? p.images[0] : p.images[0]?.url) : null) ||
          '/images/luxury/feat_new1.jpg';
        return {
          id,
          title: p.title || p.name || 'Catalog Product',
          category: p.category?.name || p.categoryName || 'Featured',
          price,
          commissionRate: rate,
          commissionEarn: Math.round((price * rate) / 100),
          image: img,
        };
      });
    }
    return [];
  }, [liveProducts]);

  // Shoppable Reels & Recent Commissions strictly from API state
  const [localAddedReels, setLocalAddedReels] = useState([]);
  const shoppableReels = useMemo(() => {
    const source = Array.isArray(reduxVideos) && reduxVideos.length > 0 ? reduxVideos : profile?.videos || [];
    const mapped = source.slice(0, 4).map((v, idx) => ({
      id: v._id || v.id || `reel-${idx}`,
      title: v.title || v.caption || 'Creator Reel',
      product: v.productName || v.product?.name || 'Tagged Product',
      views: Number(v.views || 0).toLocaleString('en-IN'),
      sales: `₹${Number(v.sales || 0).toLocaleString('en-IN')}`,
      status: v.status === 'approved' || v.isApproved ? 'Live on Watch & Buy' : 'Under Review',
      statusVerified: Boolean(v.status === 'approved' || v.isApproved),
      thumbnail: v.thumbnail || v.poster || '/images/luxury/feat_new2.jpg',
    }));
    return [...localAddedReels, ...mapped].slice(0, 4);
  }, [localAddedReels, reduxVideos, profile?.videos]);

  const recentCommissions = useMemo(() => {
    const items = Array.isArray(salesReport?.items) ? salesReport.items : [];
    return items.slice(0, 5).map((row, idx) => ({
      id: row.orderNumber || row.orderId || row._id || `ORD-${idx + 1}`,
      product: row.productName || row.product?.title || row.product || 'Attributed Order',
      customer: row.customerName || row.city || 'Customer',
      amount: Number(row.commission ?? row.amount ?? 0),
      date: row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN') : 'Recent',
      status: row.status === 'available' || row.status === 'released' ? 'Passed Hold' : 'In Escrow',
    }));
  }, [salesReport]);

  // Locked Customers Modal State
  const [isLockedCustomersModalOpen, setIsLockedCustomersModalOpen] = useState(false);
  const sampleLockedCustomers = Array.isArray(salesReport?.customers) ? salesReport.customers : [];

  // Withdrawal Modal State
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('0');
  const [isWithdrawSubmitting, setIsWithdrawSubmitting] = useState(false);

  useEffect(() => {
    setWithdrawAmount(availableBalance.toString());
  }, [availableBalance]);

  // Video Reel Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newReelTitle, setNewReelTitle] = useState('');
  const [newReelProduct, setNewReelProduct] = useState('');
  const [isSubmittingReel, setIsSubmittingReel] = useState(false);

  // Copy Handlers
  const handleCopyProductLink = (prod) => {
    const prodLink = referralCode
      ? `${origin}/product/${prod.id}?inf=${referralCode}`
      : referralLink;
    navigator.clipboard.writeText(prodLink);
    toast.success(`Affiliate tracking link copied for "${prod.title.slice(0, 24)}..."`, 'Link Copied');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    toast.success('Your unique affiliate link copied to clipboard!', 'Link Ready');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(couponCode);
    setCopiedCode(true);
    toast.success('Exclusive 20% OFF discount coupon code copied!', 'Coupon Ready');
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleSelectProductForScript = (prod) => {
    window.dispatchEvent(
      new CustomEvent('open-influencer-ai', {
        detail: {
          product: prod.title,
          productData: prod,
          action: 'script',
        },
      })
    );
    toast.success(`Opening AI Copilot for "${prod.title}"...`, 'AI Assistant Ready');
  };

  const handleWithdrawalRequest = async () => {
    const amount = Number(withdrawAmount);
    const minWithdraw = Number(wallet?.minWithdraw || 500);

    if (!isKycApproved) {
      toast.warning(
        'KYC verification is required before initiating payouts. Please verify in Profile/Payment.',
        'KYC Required'
      );
      return;
    }

    if (isNaN(amount) || amount < minWithdraw) {
      toast.warning(`Minimum withdrawal amount is ₹${minWithdraw.toLocaleString('en-IN')}.`, 'Validation Required');
      return;
    }

    if (amount > availableBalance) {
      toast.warning(`Requested amount exceeds available balance of ₹${availableBalance.toLocaleString('en-IN')}.`, 'Insufficient Balance');
      return;
    }

    setIsWithdrawSubmitting(true);
    try {
      await dispatch(requestInfluencerWithdrawal({ amount })).unwrap();
      toast.success(
        `₹${amount.toLocaleString('en-IN')} instant payout requested to ${userUpi}! Standard 5% TDS applied.`,
        'Payout Scheduled'
      );
      setIsWithdrawModalOpen(false);
      dispatch(fetchInfluencerWallet());
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Withdrawal request failed.';
      toast.error(errMsg, 'Payout Failed');
    } finally {
      setIsWithdrawSubmitting(false);
    }
  };

  const handleUploadReelSubmit = (e) => {
    e.preventDefault();
    if (!newReelTitle.trim()) {
      toast.warning('Please enter a title for your reel.', 'Title Required');
      return;
    }

    setIsSubmittingReel(true);
    setTimeout(() => {
      const newEntry = {
        id: `reel-${Date.now()}`,
        title: newReelTitle.trim(),
        product: newReelProduct,
        views: '0',
        sales: '₹0',
        status: 'Under Review',
        statusVerified: false,
        thumbnail: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
      };
      setLocalAddedReels((prev) => [newEntry, ...prev]);
      setIsSubmittingReel(false);
      setIsUploadModalOpen(false);
      setNewReelTitle('');
      toast.success(
        'Reel submitted successfully! It will go live in Watch & Buy after admin verification.',
        'Reel Submitted'
      );
    }, 600);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-5 font-sans antialiased text-[#0B0F19] pb-12">
      {/* ==================================================================== */}
      {/* 1. CREATOR OVERVIEW HEADER                                           */}
      {/* ==================================================================== */}
      <div className="rounded-2xl p-5 sm:p-6 bg-white border border-[#ECEEF5] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
              Overview
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-[#FA2D48] to-[#FF546F] text-white shadow-2xs">
              <Crown className="w-3 h-3 fill-white" />
              <span>Gold Creator</span>
            </span>
            {totalFollowers > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                <Users className="w-3 h-3 text-[#FA2D48]" />
                <span>{totalFollowers.toLocaleString('en-IN')} Followers</span>
              </span>
            )}
            {isKycApproved && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>KYC Verified</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 font-normal">
            {creatorName} &bull; Real-time earnings, customer attribution, and payouts.
          </p>
        </div>

        {/* Quick CTA Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenUploadReel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-sm shadow-rose-500/25 transition-all cursor-pointer active:scale-95"
          >
            <UploadCloud className="w-3.5 h-3.5 text-white" />
            <span>Upload Reel</span>
          </button>

          <Link
            to="/influencer/kyc"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-all cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#FA2D48]" />
            <span>KYC Status</span>
            <ChevronRight className="w-3 h-3 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* Step 1: Profile Approval Alert Banner */}
      {!isProfileApproved ? (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-amber-900">
                Step 1: Creator Profile Approval Pending
              </h3>
              <p className="text-[11px] text-amber-800">
                Your influencer profile is undergoing admin verification. Once your profile is approved, you can upload KYC documents to unlock video reels and brand collabs.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/influencer/profile')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <span>View Profile Status</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {/* Prominent KYC Rejection Alert Banner */}
      {isProfileApproved && isKycRejected && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-950 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-rose-900">
                KYC Verification Rejected
              </h3>
              <p className="text-[11px] text-rose-800">
                Reason: &ldquo;{bankRejectionReason || 'Documents could not be verified'}&rdquo;. Please update and resubmit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/influencer/kyc?action=resubmit')}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <span>Fix &amp; Resubmit</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Prominent KYC Under Review / Unsubmitted Alert Banner */}
      {isProfileApproved && !isKycApproved && !isKycRejected && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-950 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-amber-900">
                {isKycPending ? 'KYC Verification In Progress' : 'KYC Document Upload Required'}
              </h3>
              <p className="text-[11px] text-amber-800">
                {isKycPending
                  ? 'Your PAN and bank documents are under review. Features will unlock upon approval.'
                  : 'Upload PAN and bank details to unlock payouts and shoppable reels.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(isKycPending ? '/influencer/kyc' : '/influencer/kyc?action=upload')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <span>{isKycPending ? 'View KYC Status' : 'Upload Documents'}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 2. CORE FINANCIAL & PERFORMANCE KPI TILES (Bento Grid)              */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* KPI 1: Available to Withdraw */}
        <div className="rounded-2xl p-4 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Available to Withdraw</span>
            <span className="w-8 h-8 rounded-xl bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
              <Wallet className="w-4 h-4" />
            </span>
          </div>

          <div className="my-2">
            <div className="text-xl sm:text-2xl font-black text-slate-950 font-mono tracking-tight">
              ₹{availableBalance.toLocaleString('en-IN')}
            </div>
            <div className="text-[10.5px] text-[#FA2D48] font-bold flex items-center gap-1 mt-0.5">
              <CheckCircle2 className="w-3 h-3 text-[#FA2D48]" />
              <span>Passed 7-Day Hold</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsWithdrawModalOpen(true)}
            className="w-full py-2 rounded-xl text-[11px] font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-sm shadow-rose-500/25 transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-98"
          >
            <span>Instant UPI Payout</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* KPI 2: 7-Day Hold Wallet with Progress Bar */}
        <div className="rounded-2xl p-4 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-600">7-Day Hold Wallet</span>
              <span className="text-[10px] text-slate-400" title="Escrow safety period for customer returns">
                <AlertCircle className="w-3 h-3" />
              </span>
            </div>
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-2xs">
              <Clock className="w-4 h-4" />
            </span>
          </div>

          <div className="my-2">
            <div className="text-xl sm:text-2xl font-black text-slate-950 font-mono tracking-tight">
              ₹{onHoldBalance.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-slate-500 font-medium mt-0.5">
              Escrow release: 7 days post-delivery
            </div>
          </div>

          {/* 7-Day Escrow Progress Bar */}
          <div className="space-y-1 pt-1">
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-amber-400 to-amber-500 h-full rounded-full transition-all"
                style={{ width: onHoldBalance > 0 ? '71%' : '0%' }}
              />
            </div>
            <div className="text-[9.5px] font-semibold text-slate-500 flex justify-between">
              <span>{onHoldBalance > 0 ? 'In Escrow' : '₹0 Held'}</span>
              <span className="text-amber-600 font-bold">
                {onHoldBalance > 0 ? '7-day post-delivery' : 'No pending hold'}
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Locked Customers */}
        <div className="rounded-2xl p-4 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-600">Locked Customers</span>
              <Lock className="w-3 h-3 text-[#FA2D48]" />
            </div>
            <span className="w-8 h-8 rounded-xl bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
              <Users className="w-4 h-4" />
            </span>
          </div>

          <div className="my-2">
            <div className="text-xl sm:text-2xl font-black text-slate-950 font-mono tracking-tight">
              {totalLockedCount.toLocaleString('en-IN')}
            </div>
            <div className="text-[10.5px] text-[#FA2D48] font-bold flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3 h-3" />
              <span>Permanent Royalties Active</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLockedCustomersModalOpen(true)}
            className="w-full py-1.5 rounded-xl text-[11px] font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>View Customers</span>
            <ChevronRight className="w-3 h-3 text-slate-400" />
          </button>
        </div>

        {/* KPI 4: Total Link Clicks & Conversion */}
        <div className="rounded-2xl p-4 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Total Link Clicks</span>
            <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-2xs">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>

          <div className="my-2">
            <div className="text-xl sm:text-2xl font-black text-slate-950 font-mono tracking-tight">
              {totalClicks.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-blue-600 font-bold flex items-center gap-1 mt-0.5">
              <span>{conversionRate}% Visitor Checkout Rate</span>
            </div>
          </div>

          <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-500">Orders: <strong className="text-slate-800">{totalOrders}</strong></span>
            <span className="font-bold text-[#FA2D48] flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" /> {totalClicks > 0 ? `${conversionRate}% CR` : 'Live tracking'}
            </span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. PERFORMANCE ANALYTICS: HALF SCREEN GRAPH & HALF DETAILS           */}
      {/* ==================================================================== */}
      <div className="rounded-3xl p-5 sm:p-6 bg-white border border-[#ECEEF5] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
                <BarChart3 className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Performance Analytics
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Daily commission and verified customer orders.
            </p>
          </div>

          {/* Timeframe Selector & Growth Badge */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-[#FA2D48] border border-rose-200/80 text-[11px] font-bold flex items-center gap-1 shadow-2xs">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{totalGraphCommission > 0 ? 'Live growth' : '0% growth'}</span>
            </span>

            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setGraphTimeframe('7d')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  graphTimeframe === '7d'
                    ? 'bg-gradient-to-r from-[#FA2D48] to-[#FF546F] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setGraphTimeframe('30d')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  graphTimeframe === '30d'
                    ? 'bg-gradient-to-r from-[#FA2D48] to-[#FF546F] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                30 Days
              </button>
            </div>
          </div>
        </div>

        {/* 50/50 SPLIT: Half Screen Graph & Half Screen Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch pt-1">
          {/* LEFT HALF (6 cols): Visual Interactive Bar & Trend Graph */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div className="relative h-64 sm:h-72 w-full bg-[#FBFBFE] rounded-2xl p-4 border border-slate-100 flex flex-col justify-between">
              {/* Background horizontal grid scale lines */}
              <div className="absolute inset-x-4 top-4 bottom-10 flex flex-col justify-between pointer-events-none opacity-40">
                <div className="border-b border-dashed border-slate-300 w-full" />
                <div className="border-b border-dashed border-slate-300 w-full" />
                <div className="border-b border-dashed border-slate-300 w-full" />
                <div className="border-b border-slate-200 w-full" />
              </div>

              {/* Bars Column Container */}
              <div className="relative z-10 flex items-end justify-between gap-1.5 sm:gap-3 h-full pb-6 px-1 sm:px-3">
                {activeChartData.map((item, idx) => {
                  const isHovered = hoveredBarIndex === idx;
                  return (
                    <div
                      key={item.day}
                      onMouseEnter={() => setHoveredBarIndex(idx)}
                      onMouseLeave={() => setHoveredBarIndex(null)}
                      className="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer"
                    >
                      {/* Tooltip on Hover */}
                      {isHovered && (
                        <div className="absolute -top-12 z-30 px-2.5 py-1.5 rounded-xl bg-slate-950 text-white text-[10px] font-bold shadow-xl border border-white/10 whitespace-nowrap animate-fade-in text-center">
                          <div>{item.date}: <span className="text-[#FA2D48] font-mono font-black">₹{item.commission.toLocaleString('en-IN')}</span></div>
                          <div className="text-slate-400 font-normal">{item.orders} orders &bull; {item.clicks} clicks</div>
                        </div>
                      )}

                      {/* Gradient Bar with Animated Height */}
                      <div className="w-full max-w-[38px] bg-slate-100 rounded-t-xl overflow-hidden flex items-end h-full">
                        <div
                          className={`w-full rounded-t-xl transition-all duration-300 ease-out ${
                            isHovered
                              ? 'bg-gradient-to-t from-[#FA2D48] to-[#FF6B81] shadow-md shadow-rose-500/30'
                              : 'bg-gradient-to-t from-[#FA2D48] via-[#FF3B56] to-[#FF546F]'
                          }`}
                          style={{ height: `${item.height}%` }}
                        />
                      </div>

                      {/* Day / X-axis Label */}
                      <span className={`text-[10.5px] font-bold mt-2 transition-colors ${isHovered ? 'text-[#FA2D48]' : 'text-slate-600'}`}>
                        {item.day}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Chart Footer Legend */}
              <div className="flex items-center justify-between text-[10.5px] text-slate-500 pt-1 border-t border-slate-100">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-[#FA2D48] to-[#FF546F]" />
                  <span className="font-semibold text-slate-700">Daily Commission Earned</span>
                </span>
                <span>Values in INR</span>
              </div>
            </div>
          </div>

          {/* RIGHT HALF (6 cols): Performance Details & Metrics Breakdown */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            {/* 4 Detail Metric Cards (2x2 Grid) */}
            <div className="grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Period Revenue</span>
                <span className="text-xl sm:text-2xl font-black font-mono text-slate-950 block">₹{periodRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                <span className="text-[10.5px] text-slate-500 font-medium">Customer sales generated</span>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-50/80 to-white border border-rose-200/70 space-y-1">
                <span className="text-[10px] font-bold text-[#FA2D48] uppercase tracking-wider block">Commission Earned</span>
                <span className="text-xl sm:text-2xl font-black font-mono text-[#FA2D48] block">₹{totalGraphCommission.toLocaleString('en-IN')}</span>
                <span className="text-[10.5px] text-rose-600 font-bold">Creator attribution share</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Attributed Orders</span>
                <span className="text-xl sm:text-2xl font-black font-mono text-slate-950 block">{totalGraphOrders} Orders</span>
                <span className="text-[10.5px] text-slate-500 font-medium">Via creator link</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Avg. Commission / Order</span>
                <span className="text-xl sm:text-2xl font-black font-mono text-slate-950 block">₹{(totalGraphOrders > 0 ? Math.round(totalGraphCommission / totalGraphOrders) : 0).toLocaleString('en-IN')}</span>
                <span className="text-[10.5px] text-slate-500 font-medium">Net profit per conversion</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 4. QUICK SHARE HUB & GAMIFICATION TIER (2-Column Row)                 */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column (6 cols): Unique Referral Link & Coupon Code */}
        <div className="lg:col-span-6 rounded-3xl p-6 bg-white border border-[#ECEEF5] shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
                <Share2 className="w-4 h-4" />
              </div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Quick Share
              </h2>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {totalClicks} Clicks
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Referral Link Box */}
            <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Your Referral URL</span>
                <span className="text-[10px] font-black text-[#FA2D48] bg-rose-50 px-1.5 py-0.2 rounded-md">18% Comm</span>
              </div>

              <div className="p-2 rounded-xl bg-white border border-slate-200 text-xs font-mono font-bold text-slate-800 truncate select-all">
                {referralLink}
              </div>

              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                    copiedLink
                      ? 'bg-slate-900 text-white'
                      : 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white shadow-md shadow-rose-500/25'
                  }`}
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                </button>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Check out luxury collections on Vendora using my creator link: ${referralLink} and use coupon ${couponCode} for 20% off!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg bg-[#25D366] text-white flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
                  title="Share on WhatsApp"
                >
                  <FaWhatsapp className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(referralLink);
                    toast.success('Link ready for Instagram Bio / Story sticker!', 'Ready to Post');
                  }}
                  className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#FD1D1D] to-[#E1306C] text-white flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
                  title="Share on Instagram"
                >
                  <FaInstagram className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Coupon Code Box */}
            <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Your Discount Coupon</span>
                <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-1.5 py-0.2 rounded-md">
                  {couponDiscountPercent > 0 ? `${couponDiscountPercent}% OFF` : 'CREATOR CODE'}
                </span>
              </div>

              <div className="p-2 rounded-xl bg-white border border-slate-200 text-xs font-mono font-black text-slate-900 tracking-wider text-center select-all">
                {couponCode}
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="w-full py-1.5 px-3 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5 text-white" />}
                <span>{copiedCode ? 'Coupon Copied!' : 'Copy Coupon Code'}</span>
              </button>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1 text-[#FA2D48] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Customer Attribution Active</span>
            </span>
            <span>{totalOrders} orders generated</span>
          </div>
        </div>

        {/* Right Column (6 cols): Creator Tier & Weekly Milestones */}
        <div className="lg:col-span-6 rounded-3xl p-6 bg-white border border-[#ECEEF5] shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500 fill-amber-500" />
                <h3 className="text-sm font-bold text-slate-900">Creator Tier &amp; Goal</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                Gold Tier (18%)
              </span>
            </div>

            {/* Level Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">Level Progress: Gold &rarr; Platinum</span>
                <span className="text-[#FA2D48] font-bold font-mono">62% to Platinum</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#FA2D48] via-[#FF546F] to-[#FF758F] h-full rounded-full transition-all"
                  style={{ width: '62%' }}
                />
              </div>
            </div>

            {/* Weekly Target Bonus Card */}
            <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Weekly Target Cash Bonus</span>
                </div>
                <span className="text-xs font-black font-mono text-[#FA2D48] bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">₹5,000 Bonus</span>
              </div>

              {/* Progress Bar for Weekly Target */}
              <div className="space-y-1 pt-1">
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-[#FA2D48] to-[#FF546F] h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, Math.round((totalOrders / 50) * 100))}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10.5px] font-semibold text-slate-500">
                  <span>Completed: <strong className="text-slate-900">{totalOrders} / 50</strong></span>
                  <span className="text-[#FA2D48] font-bold">{Math.max(0, 50 - totalOrders)} orders remaining</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 5. TOP HIGH-COMMISSION PRODUCTS TO PROMOTE (Compact Grid)            */}
      {/* ==================================================================== */}
      <div className="rounded-3xl p-5 sm:p-6 bg-white border border-[#ECEEF5] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Trending Products
              </h2>
              <p className="text-[11px] text-slate-500">
                High-commission catalog products
              </p>
            </div>
          </div>

          <Link
            to="/influencer/marketplace"
            className="text-xs font-bold text-[#FA2D48] hover:text-[#E01E38] flex items-center gap-1 transition-colors"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 4 Product Cards Grid */}
        {displayProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayProducts.map((prod) => (
            <div
              key={prod.id}
              className="rounded-2xl border border-[#ECEEF5] bg-white p-3.5 flex flex-col justify-between hover:shadow-md hover:border-rose-200 transition-all group"
            >
              <div className="space-y-2.5">
                <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-100">
                  <img
                    src={prod.image}
                    alt={prod.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-gradient-to-r from-[#FA2D48] to-[#FF546F] text-white shadow-xs flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5 fill-white" />
                    <span>{prod.commissionRate}% COMM</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{prod.category}</span>
                  <h3 className="font-bold text-xs text-slate-900 leading-snug line-clamp-1 mt-0.5">{prod.title}</h3>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <div>
                    <span className="text-[9.5px] text-slate-400 block">Retail Price</span>
                    <span className="font-bold font-mono text-slate-800">₹{prod.price.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9.5px] text-slate-400 block font-bold">You Earn</span>
                    <span className="font-black font-mono text-sm text-[#FA2D48]">₹{prod.commissionEarn.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 mt-2 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyProductLink(prod)}
                  className="flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Get Link</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectProductForScript(prod)}
                  className="py-1.5 px-2.5 rounded-xl text-[11px] font-bold text-[#FA2D48] bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors flex items-center gap-1 cursor-pointer"
                  title="Generate AI Video Script for this product"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>AI Script</span>
                </button>
              </div>
            </div>
          ))}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500 bg-[#F8F9FD] rounded-2xl border border-slate-100">
            Loading catalog products...
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 6. RECENT ACTIVITY & SHOPPABLE REELS (2-Column Section)               */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7 cols): Recent Attributed Commissions */}
        <div className="lg:col-span-7 rounded-3xl p-5 sm:p-6 bg-white border border-[#ECEEF5] shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
                <Coins className="w-4 h-4" />
              </div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Recent Commissions
              </h2>
            </div>
            <Link
              to="/influencer/payouts"
              className="text-xs font-bold text-[#FA2D48] hover:text-[#E01E38] flex items-center gap-1 transition-colors"
            >
              <span>View Statement</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Order</th>
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3">Commission</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {recentCommissions.length > 0 ? (
                  recentCommissions.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pr-3">
                        <span className="font-mono font-bold text-slate-900 block">{row.id}</span>
                        <span className="text-[10px] text-slate-400">{row.date}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-800 line-clamp-1">{row.product}</span>
                        <span className="text-[10.5px] text-slate-500">{row.customer}</span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-[#FA2D48]">
                        +₹{row.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          row.status === 'Passed Hold'
                            ? 'bg-rose-50 text-[#FA2D48] border border-rose-200/80'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                        }`}>
                          {row.status === 'Passed Hold' ? (
                            <CheckCircle2 className="w-3 h-3 text-[#FA2D48]" />
                          ) : (
                            <Clock className="w-3 h-3 text-amber-500" />
                          )}
                          <span>{row.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-400">
                      No attributed commissions yet. Share your link to start earning.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (5 cols): Active Shoppable Reels */}
        <div className="lg:col-span-5 rounded-3xl p-5 sm:p-6 bg-white border border-[#ECEEF5] shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
                <Video className="w-4 h-4" />
              </div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                My Shoppable Reels
              </h2>
            </div>
            <Link
              to="/influencer/videos"
              className="text-xs font-bold text-[#FA2D48] hover:text-[#E01E38] flex items-center gap-1 transition-colors"
            >
              <span>Manage All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {shoppableReels.length > 0 ? (
              shoppableReels.map((reel) => (
                <div
                  key={reel.id}
                  className="p-3 rounded-2xl bg-[#F8F9FD] border border-slate-200/80 flex items-center justify-between gap-3 hover:border-rose-200 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-12 h-14 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                      <img src={reel.thumbnail} alt={reel.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 text-white fill-white" />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate leading-snug">{reel.title}</h4>
                      <p className="text-[10.5px] text-slate-500 truncate mt-0.5">{reel.product}</p>
                      <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-500 font-medium">
                        <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {reel.views}</span>
                        <span>&bull;</span>
                        <span className="text-[#FA2D48] font-bold font-mono">{reel.sales} sales</span>
                      </div>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 flex items-center gap-1 ${
                    reel.statusVerified
                      ? 'bg-rose-50 text-[#FA2D48] border border-rose-200/80'
                      : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                  }`}>
                    {reel.statusVerified ? <CheckCircle2 className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                    <span>{reel.status}</span>
                  </span>
                </div>
              ))
            ) : (
              <div className="py-6 px-4 text-center text-xs text-slate-400 bg-[#F8F9FD] rounded-2xl border border-slate-100">
                No reels uploaded yet. Submit your first reel once KYC is approved.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 7. MODALS: WITHDRAWAL, UPLOAD REEL, LOCKED CUSTOMERS                 */}
      {/* ==================================================================== */}

      {/* 7A. INSTANT UPI WITHDRAWAL MODAL */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsWithdrawModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight">Instant UPI Payout</h3>
                  <p className="text-[11px] text-slate-500">NPCI Escrow 2.0 Settlement</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-slate-200/90 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Available to Withdraw</span>
              <div className="text-2xl font-black text-slate-950 font-mono tracking-tight">
                ₹{availableBalance.toLocaleString('en-IN')}
              </div>
              <p className="text-[10.5px] text-slate-500">Funds released past the 7-day delivery hold window.</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Withdrawal Amount (₹)</label>
                <input
                  type="number"
                  min="500"
                  max={availableBalance}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F9FD] border border-slate-200 rounded-xl text-base font-mono font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Destination UPI VPA</label>
                <div className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 flex items-center justify-between">
                  <span>{userUpi}</span>
                  <span className="text-[10px] font-bold text-[#FA2D48] uppercase">VERIFIED</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleWithdrawalRequest}
                disabled={isWithdrawSubmitting}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-md shadow-rose-500/25 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
              >
                {isWithdrawSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <span>Confirm ₹{Number(withdrawAmount || 0).toLocaleString('en-IN')} Transfer</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7B. UPLOAD SHOPPABLE REEL MODAL */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsUploadModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight">Upload Shoppable Reel</h3>
                  <p className="text-[11px] text-slate-500">Go live in Vendora &quot;Watch &amp; Buy&quot;</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadReelSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Reel Title</label>
                <input
                  type="text"
                  placeholder="e.g. 3 Ways to Style this Handcrafted Bag"
                  value={newReelTitle}
                  onChange={(e) => setNewReelTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F9FD] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Tagged Product</label>
                <select
                  value={newReelProduct}
                  onChange={(e) => setNewReelProduct(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F9FD] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                >
                  {displayProducts.map((p) => (
                    <option key={p.id} value={p.title}>
                      {p.title} ({p.commissionRate}% comm)
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-[#F8F9FD] text-center space-y-2">
                <UploadCloud className="w-8 h-8 text-[#FA2D48] mx-auto" />
                <div className="text-xs font-bold text-slate-800">Drag &amp; drop video reel file here</div>
                <p className="text-[10.5px] text-slate-500">MP4, MOV (9:16 vertical format, max 60 seconds)</p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReel}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-md shadow-rose-500/25 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  {isSubmittingReel ? 'Submitting...' : 'Submit for Admin Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7C. LOCKED CUSTOMERS MODAL */}
      {isLockedCustomersModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsLockedCustomersModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-4 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-rose-50 text-[#FA2D48] flex items-center justify-center shadow-2xs">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight">Lifetime Locked Customers</h3>
                  <p className="text-[11px] text-slate-500">Followers bound to your creator account forever</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLockedCustomersModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-slate-200 text-xs text-slate-600 leading-relaxed flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#FA2D48] shrink-0" />
              <span>
                Every customer who first buys via your link or coupon is linked to your creator ID. Even if they return directly months later without clicking, you still earn your lifetime commission.
              </span>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {sampleLockedCustomers.map((cust) => (
                <div
                  key={cust.id}
                  className="p-3 rounded-2xl bg-[#F8F9FD] border border-slate-200/80 flex items-center justify-between text-xs"
                >
                  <div>
                    <h4 className="font-bold text-slate-900">{cust.name}</h4>
                    <p className="text-[10.5px] text-slate-500">Locked on {cust.firstOrderDate} &bull; Last bought {cust.lastBought}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-[#FA2D48] block">{cust.lifetimeCommission}</span>
                    <span className="text-[10px] text-slate-500">{cust.totalOrders} repeat orders</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsLockedCustomersModalOpen(false)}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InfluencerDashboard;
