// src/pages/vendor/Dashboard.jsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchVendorProfile,
  fetchVendorCategories,
  fetchVendorOrders,
  fetchVendorProducts,
  fetchVendorKYC,
} from '../../redux/vendor/vendorSlice';
import {
  useVendorDashboardStats,
  useVendorSalesAnalytics,
} from '../../redux/vendor/vendorApi';
import {
  mapDashboardStats,
  mapSalesAnalytics,
  formatChangePercent,
} from '../../utils/vendorDashboardAdapters';
import { formatCurrency } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { useVendorNotifications } from '../../hooks/useVendorNotifications';
import {
  IndianRupee,
  Package,
  Boxes,
  Truck,
  RotateCcw,
  Wallet,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  BarChart3,
  Bell,
  MessageSquare,
  HelpCircle,
  X,
  Loader2,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  ShieldCheck,
  ShoppingBag,
  Share2,
  Sparkles,
} from 'lucide-react';
import VendorProductListingModal from '../../components/vendor/VendorProductListingModal';
import KycVerificationGateModal from '../../components/vendor/KycVerificationGateModal';

// Available top metric tabs matching Amazon/Atelier Vendor Seller Hub
const METRIC_TABS = [
  { id: 'business', label: 'My business', icon: TrendingUp },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'products', label: 'Products', icon: Boxes },
  { id: 'supply_chain', label: 'Supply chain', icon: Truck },
  { id: 'finance', label: 'Finance', icon: Wallet },
  { id: 'marketing', label: 'Marketing', icon: Share2 },
  { id: 'returns', label: 'Returns', icon: RotateCcw },
];

export const SALES_PERIOD_OPTIONS = [
  { id: 'Today', label: 'Today', period: 'Today' },
  { id: 'Week', label: 'Week', period: '7D' },
  { id: 'Month', label: 'Month', period: '30D' },
  { id: 'Year', label: 'Year', period: null, disabled: true, tooltip: 'Coming soon' },
];

export const VendorDashboard = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  // Modals state
  const [showListingModal, setShowListingModal] = useState(false);
  const [kycGateModal, setKycGateModal] = useState({
    isOpen: false,
    status: 'not_submitted', // 'not_submitted' | 'pending' | 'rejected'
    reason: '',
  });

  // Active top metric tab
  const [activeTab, setActiveTab] = useState('business');

  // Filter Controls
  const [salesPeriod, setSalesPeriod] = useState('Today'); // Top stats period: 'Today' | '7D' | '30D' | '1Y'
  const [analyticsPeriod, setAnalyticsPeriod] = useState('Today'); // Sales Analytics period: 'Today' | '7D' | '30D'

  // Ref for horizontal scrolling chart
  const chartScrollRef = useRef(null);

  // Header Drawers (Notifications, Messages, Help)
  const [activeDrawer, setActiveDrawer] = useState(null);

  // Notifications via unified hook
  const { items: notifications, unreadCount, loading: loadingNotifications } = useVendorNotifications();

  // Hovered Chart Point
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Redux profile, KYC & categories (needed for merchant identity and product listing creation)
  const profile = useAppSelector((state) => state.vendor?.profile);
  const kyc = useAppSelector((state) => state.vendor?.kyc);
  const vendorProducts = useAppSelector((state) => state.vendor?.products || []);
  const reduxVendorSession = useAppSelector((state) => state.auth?.sessions?.vendor?.user);
  const authState = useAppSelector((state) => state.auth);

  const currentVendor = useMemo(() => {
    let localStored = null;
    try {
      const raw = localStorage.getItem('vendor_user');
      if (raw) localStored = JSON.parse(raw);
    } catch (_) {}
    return profile || reduxVendorSession || (authState?.role === 'VENDOR' ? authState?.user : null) || localStored || authState?.user;
  }, [profile, reduxVendorSession, authState]);

  useEffect(() => {
    dispatch(fetchVendorProfile());
    dispatch(fetchVendorKYC());
    dispatch(fetchVendorCategories());
    dispatch(fetchVendorProducts({ page: 1, limit: 100 }));
    dispatch(fetchVendorOrders({ page: 1, limit: 50 }));
  }, [dispatch]);

  // ============================================================================
  // API 1: /api/vendor/dashboard/stats
  // ============================================================================
  const {
    data: rawStatsData,
    loading: loadingStats,
    error: statsError,
    refetch: refetchStats,
  } = useVendorDashboardStats({
    period: salesPeriod,
    b2bOnly: false,
  });

  // Map known response shape via tolerant adapter
  const rawStats = mapDashboardStats(rawStatsData);
  const stats = rawStats;

  // ============================================================================
  // API 2: /api/vendor/sales-analytics
  // ============================================================================
  const {
    data: rawSalesAnalyticsData,
    loading: loadingAnalytics,
    error: analyticsError,
    refetch: refetchAnalytics,
  } = useVendorSalesAnalytics({
    period: analyticsPeriod,
    b2bOnly: false,
  });

  // Map chart points directly from backend response (returns array of { label, sales, units })
  const chartPoints = useMemo(() => {
    return mapSalesAnalytics(rawSalesAnalyticsData, analyticsPeriod);
  }, [rawSalesAnalyticsData, analyticsPeriod]);

  // Refetch both when Retry is pressed
  const handleRetryAll = () => {
    refetchStats();
    refetchAnalytics();
  };

  // Vendor Business Details
  const companyName = profile?.companyName || user?.companyName || '-';
  const vendorName = profile?.vendorName || user?.vendorName || user?.name || '-';
  const vendorMerchantId =
    profile?._id?.slice(-8)?.toUpperCase() || user?._id?.slice(-8)?.toUpperCase() || '-';

  // 1. Check doc-level or object-level approval statuses from backend
  const hasApprovedDoc = Boolean(
    kyc?.panStatus === 'approved' ||
    kyc?.aadharStatus === 'approved' ||
    kyc?.bankStatus === 'approved' ||
    kyc?.qrStatus === 'approved' ||
    kyc?.pan?.status === 'approved' ||
    kyc?.aadhar?.status === 'approved' ||
    kyc?.bank?.status === 'approved' ||
    kyc?.bankDetails?.status === 'approved' ||
    kyc?.qr?.status === 'approved' ||
    kyc?.isVerified === true ||
    profile?.isVerified === true ||
    user?.isVerified === true ||
    profile?.isKycVerified === true ||
    user?.isKycVerified === true ||
    profile?.isKycCertified === true ||
    user?.isKycCertified === true
  );

  const rawKycStatus = String(
    kyc?.status ||
    kyc?.kycStatus ||
    profile?.kyc?.status ||
    profile?.kycStatus ||
    user?.kycStatus ||
    ''
  ).toLowerCase().trim();

  // Detect account inactive or unauthorized from backend response
  const isAccountInactiveError =
    Boolean((statsError && /inactive|not found/i.test(statsError)) ||
    (analyticsError && /inactive|not found/i.test(analyticsError)));

  const isBankRejected = kyc?.bank?.status === 'rejected' || kyc?.bankStatus === 'rejected';
  const isPanRejected = kyc?.pan?.status === 'rejected' || kyc?.panStatus === 'rejected';
  const isAadharRejected = kyc?.aadhar?.status === 'rejected' || kyc?.aadharStatus === 'rejected';
  const isAnyKycRejected = isBankRejected || isPanRejected || isAadharRejected || rawKycStatus.includes('reject');
  const bankRejectionReason = kyc?.bank?.rejectionReason || kyc?.bankDetails?.rejectionReason || 'Account no is wrong';

  const isRejected = isAnyKycRejected;

  const isPanApproved = kyc?.pan?.status === 'approved' || kyc?.panStatus === 'approved';
  const isAadharApproved = kyc?.aadhar?.status === 'approved' || kyc?.aadharStatus === 'approved';
  const isBankApproved = kyc?.bank?.status === 'approved' || kyc?.bankStatus === 'approved' || kyc?.bankDetails?.status === 'approved';

  const isApproved =
    !isRejected &&
    (
      rawKycStatus === 'approved' ||
      rawKycStatus === 'verified' ||
      rawKycStatus === 'certified' ||
      kyc?.isVerified === true ||
      profile?.isKycVerified === true ||
      user?.isKycVerified === true ||
      profile?.isKycCertified === true ||
      user?.isKycCertified === true ||
      (isPanApproved && isAadharApproved && isBankApproved)
    );

  const hasPanDoc = Boolean(kyc?.pan?.image?.url || kyc?.pan?.image || kyc?.panImage || kyc?.panNumber || kyc?.pan?.number);
  const hasAadharDoc = Boolean(kyc?.aadhar?.image?.url || kyc?.aadhar?.image || kyc?.aadharImage || kyc?.aadharNumber || kyc?.aadhar?.number);
  const hasBankDoc = Boolean(kyc?.bank?.accountNumber || kyc?.bankDetails?.accountNumber || kyc?.bank?.accountHolderName);
  const hasSubmittedKyc = hasPanDoc || hasAadharDoc || hasBankDoc || Boolean(kyc?.submittedAt || kyc?.aadhar?.submittedAt || kyc?.pan?.submittedAt || kyc?.bank?.submittedAt);

  const isPanPending = kyc?.pan?.status === 'pending' || kyc?.panStatus === 'pending';
  const isAadharPending = kyc?.aadhar?.status === 'pending' || kyc?.aadharStatus === 'pending';
  const isBankPending = kyc?.bank?.status === 'pending' || kyc?.bankStatus === 'pending' || kyc?.bankDetails?.status === 'pending';
  const isAnyDocPending = isPanPending || isAadharPending || isBankPending;

  const isPending =
    !isApproved &&
    !isRejected &&
    (
      isAnyDocPending ||
      hasSubmittedKyc ||
      rawKycStatus.includes('pending') ||
      rawKycStatus.includes('review') ||
      rawKycStatus.includes('submit') ||
      rawKycStatus.includes('under')
    );

  const isAccountActive = isApproved;

  // Real-time pending orders calculation for vendor
  const pendingOrdersCount = useMemo(() => {
    return stats?.orderStatus?.openOrders ?? 0;
  }, [stats]);

  // Intercept "+ Add Product" button: route unverified/unapproved vendors directly to KYC page
  const handleOpenAddProduct = () => {
    if (isApproved) {
      setShowListingModal(true);
      return;
    }

    // Direct routing to KYC page when not verified/approved
    if (isRejected) {
      toast.error('Your KYC verification was rejected. Please re-submit your KYC documents.', 'KYC Action Required');
      navigate('/vendor/kyc?action=resubmit');
      return;
    }

    if (isPending) {
      toast.info('Your KYC verification is currently under review by Admin. You cannot add products until KYC is approved.', 'KYC Under Review');
      navigate('/vendor/kyc');
      return;
    }

    toast.warning('KYC verification is required before listing products. Please upload your KYC proofs.', 'KYC Required');
    navigate('/vendor/kyc?action=upload');
  };

  const handleNavigateToKyc = () => {
    const currentStatus = kycGateModal.status;
    setKycGateModal((prev) => ({ ...prev, isOpen: false }));
    if (currentStatus === 'rejected') {
      navigate('/vendor/kyc?action=resubmit');
    } else if (currentStatus === 'not_submitted') {
      navigate('/vendor/kyc?action=upload');
    } else {
      navigate('/vendor/kyc');
    }
  };

  const handleOpenDrawer = (drawerName) => {
    setActiveDrawer((prev) => (prev === drawerName ? null : drawerName));
  };

  // Safe display helper: 0 is rendered as 0; null shows "Data not available yet"
  const renderValueOrUnavailable = (val, formatter = (v) => v) => {
    if (val === null || val === undefined) {
      return <span className="text-xs text-[#94A3B8] font-normal">Data not available yet</span>;
    }
    return formatter(val);
  };

  // Change indicator helper: hides percent and arrow if change is null; never shows NaN
  const renderChangeBadge = (changeVal) => {
    if (changeVal === null || changeVal === undefined || isNaN(changeVal)) return null;
    const isPositive = changeVal > 0;
    const isNegative = changeVal < 0;

    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[10.5px] font-bold px-1.5 py-0.2 rounded-md ${
          isPositive
            ? 'text-[#047857] bg-[#ECFDF5]'
            : isNegative
            ? 'text-[#B91C1C] bg-[#FEF2F2]'
            : 'text-[#64748B] bg-[#F1F5F9]'
        }`}
      >
        {isPositive && <ArrowUpRight className="w-3 h-3" />}
        {isNegative && <ArrowDownRight className="w-3 h-3" />}
        <span>{formatChangePercent(changeVal)}</span>
      </span>
    );
  };

  // Status Badge Helper
  const renderStatusBadge = (status = '') => {
    const s = String(status).toLowerCase();
    if (s.includes('confirmed') || s.includes('paid') || s.includes('delivered') || s.includes('approved')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#ECFDF5] text-[#047857]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          {status}
        </span>
      );
    }
    if (s.includes('shipped') || s.includes('dispatch')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#EFF6FF] text-[#1D4ED8]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
          {status}
        </span>
      );
    }
    if (s.includes('cancel') || s.includes('reject') || s.includes('fail')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#FEF2F2] text-[#B91C1C]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
          {status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#FFFBEB] text-[#B45309]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
        {status}
      </span>
    );
  };

  // Calculate alert rows for Left "Actions" Panel:
  // Rules: only show a row when its count is greater than 0
  const actionAlerts = [];
  if (stats?.actionNeeded?.toConfirm && stats.actionNeeded.toConfirm > 0) {
    actionAlerts.push({
      id: 'toConfirm',
      title: 'Orders to Confirm',
      count: stats.actionNeeded.toConfirm,
      desc: 'Customer orders awaiting your confirmation before fulfillment.',
      linkText: 'Confirm orders',
      linkUrl: '/vendor/orders',
      type: 'warning',
    });
  }
  if (stats?.actionNeeded?.toShip && stats.actionNeeded.toShip > 0) {
    actionAlerts.push({
      id: 'toShip',
      title: 'Orders to Ship',
      count: stats.actionNeeded.toShip,
      desc: 'Confirmed packages ready for courier dispatch and AWB generation.',
      linkText: 'Dispatch consignments',
      linkUrl: '/vendor/orders',
      type: 'danger',
    });
  }
  if (stats?.actionNeeded?.toSendToWarehouse && stats.actionNeeded.toSendToWarehouse > 0) {
    actionAlerts.push({
      id: 'toSendToWarehouse',
      title: 'Send to Admin Warehouse',
      count: stats.actionNeeded.toSendToWarehouse,
      desc: 'Items routed for centralized luxury inspection or warehouse transit.',
      linkText: 'Transfer to hub',
      linkUrl: '/vendor/orders',
      type: 'info',
    });
  }
  if (stats?.actionNeeded?.returnRequests && stats.actionNeeded.returnRequests > 0) {
    actionAlerts.push({
      id: 'returnRequests',
      title: 'Return Requests Pending',
      count: stats.actionNeeded.returnRequests,
      desc: 'Customer return claims requiring inspection approval.',
      linkText: 'Review returns',
      linkUrl: '/vendor/orders',
      type: 'danger',
    });
  }
  if (stats?.inventory?.outOfStock && stats.inventory.outOfStock > 0) {
    actionAlerts.push({
      id: 'outOfStock',
      title: 'Out of Stock Items',
      count: stats.inventory.outOfStock,
      desc: 'Active listings with zero inventory units available for sale.',
      linkText: 'Restock inventory',
      linkUrl: '/vendor/inventory',
      type: 'danger',
    });
  }
  if (stats?.inventory?.lowStock && stats.inventory.lowStock > 0) {
    actionAlerts.push({
      id: 'lowStock',
      title: 'Low Stock Warnings',
      count: stats.inventory.lowStock,
      desc: `Units at or below safety threshold (${stats.inventory.lowStockLimit ?? 5} units).`,
      linkText: 'Review stock',
      linkUrl: '/vendor/inventory',
      type: 'warning',
    });
  }

  // Chart computation values
  const maxChartSales = Math.max(...chartPoints.map((p) => p.sales), 1);

  return (
    <div className="space-y-3 sm:space-y-3.5 pb-8 font-sans text-[#0F172A] antialiased">
      {/* ==================================================================== */}
      {/* 1. WELCOME CARD (Original Atelier styling with drawer controls)      */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-xl py-2.5 px-4 sm:py-3 sm:px-5 border border-[#E5E9F0] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#0F766E] to-[#115E59] text-white flex items-center justify-center font-bold text-xs tracking-wider shadow-xs border border-[#E5E9F0]">
              {companyName.slice(0, 2).toUpperCase()}
            </div>
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-2 border-white rounded-full ${
                isAccountActive ? 'bg-[#10B981]' : isAccountInactiveError ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'
              }`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[#0F172A] tracking-tight">
                {vendorName && vendorName !== '-' ? `Welcome back, ${vendorName}` : 'Welcome to Vendor Portal'}
              </h2>
              <span
                className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  isApproved
                    ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                    : isRejected
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                    : isAccountInactiveError
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                    : 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                }`}
              >
                {isApproved
                  ? 'Approved • Merchant Active'
                  : isRejected
                  ? 'KYC Rejected'
                  : isAccountInactiveError
                  ? 'Account Inactive'
                  : 'KYC Pending'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#64748B] mt-0.5 font-medium">
              <span>{companyName}</span>
              <span className="text-[#CBD5E1]">•</span>
              <span className="font-mono text-[#475569]">ID: {vendorMerchantId}</span>
              <span className="text-[#CBD5E1]">•</span>
              <span className="text-[#0EA5A4]">India (IN)</span>
              {stats?.period?.fromIST && stats?.period?.toIST && (
                <>
                  <span className="text-[#CBD5E1]">•</span>
                  <span className="text-[10.5px] font-mono text-[#64748B] bg-[#F4F6FA] px-2 py-0.5 rounded-md border border-[#E5E9F0]">
                    IST: {stats.period.fromIST} – {stats.period.toIST}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action icons & Primary Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRetryAll}
            className="p-1.5 rounded-lg border border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] text-[#64748B] transition-colors cursor-pointer"
            title="Refresh Dashboard Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStats || loadingAnalytics ? 'animate-spin text-[#0EA5A4]' : ''}`} />
          </button>

          {/* Notifications Toggle */}
          <button
            type="button"
            onClick={() => handleOpenDrawer('notifications')}
            className={`p-1.5 rounded-lg border transition-colors relative cursor-pointer ${
              activeDrawer === 'notifications'
                ? 'bg-[#E6F7F6] border-[#0EA5A4] text-[#0F766E]'
                : 'border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] text-[#64748B]'
            }`}
            title="Notifications"
          >
            <Bell className="w-3.5 h-3.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-600 text-white rounded-full text-[8.5px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Messages Toggle */}
          <button
            type="button"
            onClick={() => handleOpenDrawer('messages')}
            className={`p-1.5 rounded-lg border transition-colors relative cursor-pointer ${
              activeDrawer === 'messages'
                ? 'bg-[#E6F7F6] border-[#0EA5A4] text-[#0F766E]'
                : 'border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] text-[#64748B]'
            }`}
            title="Customer Inquiries"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>

          {/* Help Toggle */}
          <button
            type="button"
            onClick={() => handleOpenDrawer('help')}
            className={`p-1.5 rounded-lg border transition-colors relative cursor-pointer ${
              activeDrawer === 'help'
                ? 'bg-[#E6F7F6] border-[#0EA5A4] text-[#0F766E]'
                : 'border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] text-[#64748B]'
            }`}
            title="Help & Knowledge Base"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>

          {/* Manage Catalog button */}
          <button
            type="button"
            onClick={() => navigate('/vendor/inventory')}
            className="px-3 py-1.5 rounded-lg border border-[#D8DEE9] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer"
          >
            Manage Catalog
          </button>

          {/* Add Product button (KYC Gated) */}
          <button
            type="button"
            onClick={handleOpenAddProduct}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Prominent KYC Rejection Alert Banner */}
      {isAnyKycRejected && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-500 text-rose-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-rose-900">
                  Action Required: Settlement Bank Details Verification Rejected
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white shadow-2xs">
                  Rejected
                </span>
              </div>
              <p className="text-xs text-rose-900 leading-relaxed">
                <span className="font-bold text-rose-950">Reviewer Reason:</span>{' '}
                <span className="bg-rose-100/90 px-2 py-0.5 rounded-md font-semibold text-rose-950 border border-rose-300">
                  &ldquo;{bankRejectionReason}&rdquo;
                </span>
              </p>
              <p className="text-[11px] text-rose-700">
                Your settlement bank details must be corrected to enable merchant payout disbursements and catalog clearance.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/vendor/kyc?action=fix-bank')}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 active:scale-95 whitespace-nowrap"
          >
            <span>Fix Bank Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* DRAWER PANELS: NOTIFICATIONS / MESSAGES / HELP                      */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {activeDrawer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden bg-white rounded-2xl border border-[#E5E9F0] shadow-lg p-5"
          >
            {/* Drawer 1: Notifications */}
            {activeDrawer === 'notifications' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0]">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#0EA5A4]" />
                    <h3 className="font-bold text-[#0F172A] text-sm">Notifications</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#F4F6FA] font-medium text-[#475569]">
                      {notifications.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer(null)}
                    className="p-1 rounded-md text-[#94A3B8] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {loadingNotifications ? (
                  <div className="py-8 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0EA5A4]" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#64748B]">
                    No new notifications at this time.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {notifications.map((n, idx) => (
                      <div
                        key={n.id || idx}
                        className="p-3 rounded-xl border text-xs flex items-start justify-between gap-3 bg-[#F8FAFC] border-[#E5E9F0]"
                      >
                        <div className="space-y-1">
                          <p className="font-bold text-[#0F172A]">{n.title}</p>
                          <p className="text-[#475569]">{n.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Drawer 2: Customer Inquiries */}
            {activeDrawer === 'messages' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0]">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#0EA5A4]" />
                    <h3 className="font-bold text-[#0F172A] text-sm">Customer Inquiries</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer(null)}
                    className="p-1 rounded-md text-[#94A3B8] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="py-8 text-center text-xs text-[#64748B]">
                  No customer inquiries at this time.
                </div>
              </div>
            )}

            {/* Drawer 3: Help & Support */}
            {activeDrawer === 'help' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0]">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-[#0EA5A4]" />
                    <h3 className="font-bold text-[#0F172A] text-sm">Seller Help & Knowledge Base</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer(null)}
                    className="p-1 rounded-md text-[#94A3B8] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E5E9F0] space-y-1">
                    <h4 className="font-bold text-[#0F172A]">Listing Guidelines</h4>
                    <p className="text-[#64748B] text-[11px]">
                      Images (JPEG/PNG/WEBP, max 5MB, 1 to 8 files), GST rates, specifications, and MRP compliance.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/vendor/inventory')}
                      className="text-[#0EA5A4] hover:underline font-semibold text-[11px] block pt-1 cursor-pointer"
                    >
                      View catalog →
                    </button>
                  </div>

                  <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E5E9F0] space-y-1">
                    <h4 className="font-bold text-[#0F172A]">Fee Schedule & Margins</h4>
                    <p className="text-[#64748B] text-[11px]">
                      Calculate referral fees, closing fees, weight handling, and net margin estimates.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/vendor/inventory')}
                      className="text-[#0EA5A4] hover:underline font-semibold text-[11px] block pt-1 cursor-pointer"
                    >
                      Open revenue calculator →
                    </button>
                  </div>

                  <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E5E9F0] space-y-1">
                    <h4 className="font-bold text-[#0F172A]">Order Fulfillment</h4>
                    <p className="text-[#64748B] text-[11px]">
                      Confirm ordered items, print warehouse manifest, and send items to the Admin warehouse.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/vendor/orders')}
                      className="text-[#0EA5A4] hover:underline font-semibold text-[11px] block pt-1 cursor-pointer"
                    >
                      Manage orders →
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* 2. DASHBOARD TABS BAR (My Business, Orders, Products, Supply Chain,   */}
      {/*    Finance, Marketing, Returns)                                      */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-xl border border-[#E5E9F0] shadow-xs p-2 sm:p-2.5">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1 overflow-x-auto py-0.5 no-scrollbar scroll-smooth min-w-0 flex-1">
            {METRIC_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={(e) => {
                    setActiveTab(tab.id);
                    e.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'center',
                      block: 'nearest',
                    });
                  }}
                  className={`relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-200 cursor-pointer shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F4F6FA]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="vendorDashboardMetricTab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#FF5A00] shadow-xs"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Time Period Filter placed in the top right corner */}
          <div className="flex items-center shrink-0 ml-1.5 sm:ml-2">
            <select
              value={salesPeriod}
              onChange={(e) => setSalesPeriod(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F8FAFC] border border-[#D8DEE9] hover:border-[#94A3B8] rounded-lg text-xs font-semibold text-[#0F172A] cursor-pointer outline-none focus:border-[#0EA5A4] transition-colors shadow-2xs"
            >
              <option value="Today">Today</option>
              <option value="7D">1 Week (7D)</option>
              <option value="30D">1 Month (30D)</option>
              <option value="1Y">1 Year (1Y)</option>
            </select>
          </div>
        </div>

        {/* Tab Content Display Area with tightened padding */}
        <div className="pt-2 border-t border-[#F1F5F9] mt-1.5">
          {loadingStats ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#64748B]">
              <Loader2 className="w-4 h-4 animate-spin text-[#0EA5A4]" />
              <span>Loading dashboard metrics...</span>
            </div>
          ) : statsError ? (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-amber-900 shadow-xs">
              <div className="flex items-start sm:items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                <div>
                  <span className="font-bold text-amber-950 mr-1.5">
                    {statsError.toLowerCase().includes('inactive') || statsError.toLowerCase().includes('not found')
                      ? 'Account Inactive / Pending Admin Approval:'
                      : 'Dashboard Stats Error:'}
                  </span>
                  <span className="text-amber-900 font-medium">{statsError}</span>
                  {(statsError.toLowerCase().includes('inactive') || statsError.toLowerCase().includes('not found')) && (
                    <span className="text-amber-800 block sm:inline sm:ml-1 text-[11px]">
                      (Admin panel se vendor activate hone ke baad ya valid active vendor credentials se login karne par live metrics load honge.)
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                {(statsError.toLowerCase().includes('inactive') || statsError.toLowerCase().includes('not found')) && (
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem('vendor_token');
                      localStorage.removeItem('user_role');
                      navigate('/vendor/login');
                    }}
                    className="px-2.5 py-1 rounded-md bg-amber-600 text-white font-semibold hover:bg-amber-700 transition cursor-pointer text-[11px]"
                  >
                    Sign In Again
                  </button>
                )}
                <button
                  type="button"
                  onClick={refetchStats}
                  className="px-2.5 py-1 rounded-md border border-amber-300 font-bold text-amber-900 hover:bg-amber-100 transition cursor-pointer text-[11px]"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* TAB 1: My Business Tab */}
              {activeTab === 'business' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                  {/* sales.sales */}
                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#64748B]">Sales Volume</span>
                      {renderChangeBadge(stats?.sales?.change?.sales)}
                    </div>
                    <div className="mt-1.5">
                      <p className="text-lg sm:text-xl font-bold text-[#0F172A] tabular-nums">
                        {renderValueOrUnavailable(stats?.sales?.sales, formatCurrency)}
                      </p>
                      {stats?.sales?.previous?.sales !== null && stats?.sales?.previous?.sales !== undefined && (
                        <span className="text-[10px] text-[#94A3B8] block mt-0.5">
                          Previous: {formatCurrency(stats.sales.previous.sales)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pending Orders (was units ordered) */}
                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#64748B]">Pending Orders</span>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded">
                        Action Required
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <p className="text-lg sm:text-xl font-bold text-[#0F172A] tabular-nums">
                        {pendingOrdersCount}
                      </p>
                      <span className="text-[10px] text-[#94A3B8] block mt-0.5">
                        Awaiting fulfillment / dispatch
                      </span>
                    </div>
                  </div>

                  {/* sales.orders */}
                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#64748B]">Total Orders</span>
                      {renderChangeBadge(stats?.sales?.change?.orders)}
                    </div>
                    <div className="mt-1.5">
                      <p className="text-lg sm:text-xl font-bold text-[#0F172A] tabular-nums">
                        {renderValueOrUnavailable(stats?.sales?.orders)}
                      </p>
                      {stats?.sales?.previous?.orders !== null && stats?.sales?.previous?.orders !== undefined && (
                        <span className="text-[10px] text-[#94A3B8] block mt-0.5">
                          Previous: {stats.sales.previous.orders} orders
                        </span>
                      )}
                    </div>
                  </div>

                  {/* sales.averageOrderValue */}
                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#64748B]">Average Order Value (AOV)</span>
                      <span className="text-[10px] font-bold text-[#0F766E] uppercase bg-[#E6F7F6] px-1.5 py-0.5 rounded">
                        AOV
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <p className="text-lg sm:text-xl font-bold text-[#0F172A] tabular-nums">
                        {renderValueOrUnavailable(stats?.sales?.averageOrderValue, formatCurrency)}
                      </p>
                      <span className="text-[10px] text-[#94A3B8] block mt-0.5">Gross per placed order</span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Orders Tab */}
              {activeTab === 'orders' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                    <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                      <span className="text-[11px] font-medium text-[#64748B] block">Open Orders (Placed + Confirmed)</span>
                      <p className="text-lg sm:text-xl font-bold text-[#1D4ED8] mt-1 tabular-nums">
                        {renderValueOrUnavailable(stats?.orderStatus?.openOrders)}
                      </p>
                      <Link to="/vendor/orders" className="text-[10.5px] text-[#0EA5A4] hover:underline font-semibold mt-1 inline-block">
                        View order queue →
                      </Link>
                    </div>

                    <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                      <span className="text-[11px] font-medium text-[#64748B] block">Shipped (In Transit)</span>
                      <p className="text-lg sm:text-xl font-bold text-[#0F766E] mt-1 tabular-nums">
                        {renderValueOrUnavailable(stats?.orderStatus?.shipped)}
                      </p>
                      <span className="text-[10px] text-[#94A3B8] block mt-1">Dispatched via courier partner</span>
                    </div>

                    <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                      <span className="text-[11px] font-medium text-[#64748B] block">Delivered & Fulfilled</span>
                      <p className="text-lg sm:text-xl font-bold text-[#047857] mt-1 tabular-nums">
                        {renderValueOrUnavailable(stats?.orderStatus?.delivered)}
                      </p>
                      <span className="text-[10px] text-[#94A3B8] block mt-1">
                        Cancelled: {stats?.orderStatus?.cancelled ?? 0}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap text-xs text-[#475569] pt-1">
                    <span className="text-[11px] font-bold text-[#0F172A]">Status Breakdown:</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-[10.5px] font-semibold">
                      Placed: {stats?.orderStatus?.placed ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-[10.5px] font-semibold">
                      Confirmed: {stats?.orderStatus?.confirmed ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#E6F7F6] text-[#0F766E] border border-[#99F6E4] text-[10.5px] font-semibold">
                      Shipped: {stats?.orderStatus?.shipped ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] text-[10.5px] font-semibold">
                      Delivered: {stats?.orderStatus?.delivered ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[10.5px] font-semibold">
                      Cancelled: {stats?.orderStatus?.cancelled ?? 0}
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 3: Products Tab */}
              {activeTab === 'products' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                    <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                      <span className="text-[11px] font-medium text-[#64748B] block">Active Listings Ratio</span>
                      <p className="text-lg sm:text-xl font-bold text-[#047857] mt-1 tabular-nums">
                        {stats?.products?.approved !== null && stats?.products?.total !== null ? (
                          <>
                            {stats.products.approved}{' '}
                            <span className="text-xs font-normal text-[#64748B]">
                              active out of {stats.products.total} total
                            </span>
                          </>
                        ) : (
                          renderValueOrUnavailable(stats?.products?.approved)
                        )}
                      </p>
                      <Link to="/vendor/inventory" className="text-[10.5px] text-[#0EA5A4] hover:underline font-semibold mt-1 inline-block">
                        Manage catalog →
                      </Link>
                    </div>

                    <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                      <span className="text-[11px] font-medium text-[#64748B] block">Pending Admin Moderation</span>
                      <p className="text-lg sm:text-xl font-bold text-[#B45309] mt-1 tabular-nums">
                        {renderValueOrUnavailable(stats?.products?.pending)}
                      </p>
                      <span className="text-[10px] text-[#94A3B8] block mt-1">
                        Drafts: {stats?.products?.draft ?? 0} | Rejected: {stats?.products?.rejected ?? 0}
                      </span>
                    </div>

                    <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                      <span className="text-[11px] font-medium text-[#64748B] block">Luxury Verified Status</span>
                      <p className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1 tabular-nums">
                        {stats?.products?.luxury?.approved ?? 0}{' '}
                        <span className="text-xs font-normal text-[#64748B]">Approved</span>
                      </p>
                      <span className="text-[10px] text-[#94A3B8] block mt-1">
                        Luxury Requested: {stats?.products?.luxury?.requested ?? 0}
                      </span>
                    </div>
                  </div>

                  {/* Status counts required by prompt */}
                  <div className="flex items-center gap-2 flex-wrap text-xs text-[#475569] pt-1">
                    <span className="text-[11px] font-bold text-[#0F172A]">Inventory Status Breakdown:</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] text-[10.5px] font-semibold">
                      Approved: {stats?.products?.approved ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-[10.5px] font-semibold">
                      Pending: {stats?.products?.pending ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F4F6FA] text-[#475569] border border-[#E2E8F0] text-[10.5px] font-semibold">
                      Draft: {stats?.products?.draft ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[10.5px] font-semibold">
                      Rejected: {stats?.products?.rejected ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#64748B] border border-[#CBD5E1] text-[10.5px] font-semibold">
                      Inactive: {stats?.products?.inactive ?? 0}
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 4: Supply Chain Tab */}
              {activeTab === 'supply_chain' && (
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-medium text-[#64748B]">Shipped Consignments</span>
                    <p className="text-2xl font-bold text-[#0F766E] mt-0.5 tabular-nums">
                      {renderValueOrUnavailable(stats?.orderStatus?.shipped)}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Packages handed over to registered courier partners. (No other data).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/vendor/orders')}
                    className="px-3.5 py-2 bg-white border border-[#D8DEE9] hover:bg-[#F8FAFC] rounded-xl text-xs font-semibold text-[#0F172A] transition-colors cursor-pointer shrink-0"
                  >
                    Track Dispatch Manifests →
                  </button>
                </div>
              )}

              {/* TAB 5: Finance Tab */}
              {activeTab === 'finance' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                    <span className="text-[11px] font-medium text-[#64748B] block">Available Wallet Balance</span>
                    <p className="text-lg sm:text-xl font-bold text-[#047857] mt-1 tabular-nums">
                      {renderValueOrUnavailable(stats?.wallet?.available, formatCurrency)}
                    </p>
                    <Link to="/vendor/settlements" className="text-[10.5px] text-[#0EA5A4] hover:underline font-semibold mt-1 inline-block">
                      Request payout disbursement →
                    </Link>
                  </div>

                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                    <span className="text-[11px] font-medium text-[#64748B] block">Pending Escrow Balance</span>
                    <p className="text-lg sm:text-xl font-bold text-[#B45309] mt-1 tabular-nums">
                      {renderValueOrUnavailable(stats?.wallet?.pending, formatCurrency)}
                    </p>
                    <span className="text-[10px] text-[#94A3B8] block mt-1">Pending order fulfillment & escrow release</span>
                  </div>

                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                    <span className="text-[11px] font-medium text-[#64748B] block">Total Lifetime Earned</span>
                    <p className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1 tabular-nums">
                      {renderValueOrUnavailable(stats?.wallet?.earned, formatCurrency)}
                    </p>
                    <span className="text-[10px] text-[#94A3B8] block mt-1">
                      Total Withdrawn: {formatCurrency(stats?.wallet?.withdrawn ?? 0)}
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 6: Marketing Tab */}
              {activeTab === 'marketing' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="bg-[#F8FAFC] rounded-xl p-3.5 border border-[#E5E9F0] space-y-1">
                    <span className="text-xs font-medium text-[#64748B] block">Campaign Impressions</span>
                    <p className="text-base font-semibold text-[#94A3B8]">Data not available yet</p>
                    <p className="text-[10.5px] text-[#94A3B8]">
                      Impressions metric is not provided by the current API service.
                    </p>
                  </div>
                  <div className="bg-[#F8FAFC] rounded-xl p-3.5 border border-[#E5E9F0] space-y-1">
                    <span className="text-xs font-medium text-[#64748B] block">Storefront Conversion Rate</span>
                    <p className="text-base font-semibold text-[#94A3B8]">Data not available yet</p>
                    <p className="text-[10.5px] text-[#94A3B8]">
                      Conversion rate metric is not provided by the current API service.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 7: Returns Tab */}
              {activeTab === 'returns' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                    <span className="text-[11px] font-medium text-[#64748B] block">Returns Requested</span>
                    <p className="text-lg sm:text-xl font-bold text-[#B45309] mt-1 tabular-nums">
                      {renderValueOrUnavailable(stats?.returns?.requested)}
                    </p>
                    <span className="text-[10px] text-[#94A3B8] block mt-1">Pending claims submitted by buyers</span>
                  </div>

                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                    <span className="text-[11px] font-medium text-[#64748B] block">Returns Approved</span>
                    <p className="text-lg sm:text-xl font-bold text-[#0F766E] mt-1 tabular-nums">
                      {renderValueOrUnavailable(stats?.returns?.approved)}
                    </p>
                    <span className="text-[10px] text-[#94A3B8] block mt-1">Authorized return shipments</span>
                  </div>

                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E5E9F0]">
                    <span className="text-[11px] font-medium text-[#64748B] block">Refund amount at stake</span>
                    <p className="text-lg sm:text-xl font-bold text-[#B91C1C] mt-1 tabular-nums">
                      {renderValueOrUnavailable(stats?.returns?.amountAtStake, formatCurrency)}
                    </p>
                    <span className="text-[10px] text-[#94A3B8] block mt-1">Total escrow value subject to dispute</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. ROW 2: LEFT "ACTIONS" PANEL (5 cols) + SALES OVERVIEW & CHART (7)  */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-3.5 items-start">
        {/* Left Column: Actions & Returns Panel (5 cols) */}
        <div className="lg:col-span-5 space-y-3 sm:space-y-3.5">
          {/* Actions Card: Alert rows from actionNeeded and inventory */}
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#E5E9F0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E9F0]">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#0F172A] text-xs sm:text-sm">Action Items</span>
                <span
                  className={`w-5 h-5 rounded-full font-bold text-[10px] flex items-center justify-center ${
                    actionAlerts.length > 0 ? 'bg-[#FF5A00] text-white' : 'bg-[#ECFDF5] text-[#047857]'
                  }`}
                >
                  {actionAlerts.length}
                </span>
              </div>
              <span className="text-[9.5px] uppercase font-bold text-[#94A3B8]">Alerts & Queue</span>
            </div>

            {loadingStats ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="w-4 h-4 animate-spin text-[#0EA5A4]" />
                <span>Checking operational queues...</span>
              </div>
            ) : actionAlerts.length === 0 ? (
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-1">
                <div className="flex items-center gap-1.5 text-[#047857] font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                  <span>All Operational Actions Clear</span>
                </div>
                <p className="text-[11px] text-[#475569]">
                  No pending confirmations, shipment dispatches, return disputes, or stock shortages recorded.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {actionAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                      alert.type === 'danger'
                        ? 'bg-rose-50/60 border-rose-200'
                        : alert.type === 'warning'
                        ? 'bg-amber-50/60 border-amber-200'
                        : 'bg-sky-50/60 border-sky-200'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0F172A]">{alert.title}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase ${
                            alert.type === 'danger'
                              ? 'bg-rose-600 text-white'
                              : alert.type === 'warning'
                              ? 'bg-amber-600 text-white'
                              : 'bg-sky-600 text-white'
                          }`}
                        >
                          {alert.count}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#475569]">{alert.desc}</p>
                    </div>

                    <Link
                      to={alert.linkUrl}
                      className="text-[#0EA5A4] hover:underline font-bold text-[11px] shrink-0 pt-0.5"
                    >
                      {alert.linkText} →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dedicated Returns Card (Rule: add a "Returns" card using returns.requested, returns.approved, and returns.amountAtStake) */}
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-[#E5E9F0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E9F0]">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#0EA5A4]" />
                <span className="font-bold text-[#0F172A] text-xs sm:text-sm">Customer Returns</span>
              </div>
              <span className="text-[9.5px] uppercase font-bold text-[#94A3B8]">Reverse Logistics</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E5E9F0]">
                <span className="text-[10.5px] text-[#64748B] block font-medium">Requested Claims</span>
                <p className="text-base font-bold text-[#B45309] mt-0.5 tabular-nums">
                  {renderValueOrUnavailable(stats?.returns?.requested)}
                </p>
              </div>

              <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E5E9F0]">
                <span className="text-[10.5px] text-[#64748B] block font-medium">Approved Returns</span>
                <p className="text-base font-bold text-[#0F766E] mt-0.5 tabular-nums">
                  {renderValueOrUnavailable(stats?.returns?.approved)}
                </p>
              </div>
            </div>

            <div className="p-2.5 bg-[#FEF2F2]/60 rounded-xl border border-rose-200 flex items-center justify-between">
              <div>
                <span className="text-[10.5px] font-bold text-[#991B1B] block uppercase tracking-wider">
                  Refund amount at stake
                </span>
                <p className="text-base font-bold text-[#B91C1C] mt-0.5 tabular-nums">
                  {renderValueOrUnavailable(stats?.returns?.amountAtStake, formatCurrency)}
                </p>
              </div>
              <Link
                to="/vendor/orders"
                className="text-[11px] font-bold text-[#0EA5A4] hover:underline"
              >
                Review claims →
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Sales Overview & Analytics Chart (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl p-3.5 sm:p-4 border border-[#E5E9F0] shadow-xs space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">Sales Analytics</h3>
                <span className="px-2 py-0.5 bg-[#E6F7F6] text-[#0F766E] rounded-full text-[10px] font-bold uppercase tracking-wider">
                  {SALES_PERIOD_OPTIONS.find((o) => o.period === analyticsPeriod || o.id === analyticsPeriod)?.label || analyticsPeriod}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Dynamic revenue and volume telemetry from `/api/vendor/sales-analytics`
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto shrink-0">
              {/* Refresh Button to the left of the filter (same row, 8px gap, same height) */}
              <button
                type="button"
                onClick={refetchAnalytics}
                disabled={loadingAnalytics}
                className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] flex items-center justify-center transition-colors shadow-2xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Refresh sales analytics"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAnalytics ? 'animate-spin text-[#0EA5A4]' : ''}`} />
              </button>

              {/* Period Filter Buttons: Today, Week, Month, Year */}
              <div className="inline-flex items-center h-8 p-0.5 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] shrink-0">
                {SALES_PERIOD_OPTIONS.map((opt) => {
                  const isActive = !opt.disabled && (analyticsPeriod === opt.period || analyticsPeriod === opt.id);
                  if (opt.disabled) {
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled
                        title={opt.tooltip}
                        className="h-full px-2.5 flex items-center justify-center rounded-md text-[11px] font-semibold text-[#94A3B8] opacity-50 cursor-not-allowed select-none whitespace-nowrap"
                      >
                        {opt.label}
                      </button>
                    );
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnalyticsPeriod(opt.period)}
                      className={`h-full px-2.5 flex items-center justify-center rounded-md text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-white text-[#0F766E] shadow-2xs font-bold'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Metrics Under Chart Heading */}
          <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E5E9F0] grid grid-cols-3 gap-2.5 text-center">
            <div>
              <p className="text-[10px] uppercase font-bold text-[#64748B] tracking-wider">Ordered Sales</p>
              <p className="text-base font-bold text-[#0F172A] mt-0.5 tabular-nums">
                {renderValueOrUnavailable(stats?.sales?.sales, formatCurrency)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-[#64748B] tracking-wider">Pending Orders</p>
              <p className="text-base font-bold text-[#0F172A] mt-0.5 tabular-nums">
                {pendingOrdersCount}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-[#64748B] tracking-wider">Open Orders</p>
              <p className="text-base font-bold text-[#0F172A] mt-0.5 tabular-nums">
                {renderValueOrUnavailable(stats?.orderStatus?.openOrders)}
              </p>
            </div>
          </div>

          {/* Chart Rendering Area with Left/Right Scroll feature */}
          <div className="min-h-[210px] w-full bg-[#F8FAFC]/50 rounded-xl border border-[#E5E9F0] p-4 flex flex-col justify-between">
            {loadingAnalytics ? (
              <div className="h-44 w-full flex flex-col items-center justify-center space-y-2">
                <Loader2 className="w-6 h-6 animate-spin text-[#0EA5A4]" />
                <p className="text-xs text-[#64748B]">Loading sales analytics...</p>
              </div>
            ) : analyticsError ? (
              <div className="h-44 w-full flex flex-col items-center justify-center space-y-2 text-center p-4">
                <AlertCircle className="w-7 h-7 text-amber-500" />
                <p className="text-xs font-bold text-[#0F172A]">Failed to load sales analytics</p>
                <p className="text-[11px] text-[#64748B] max-w-sm">
                  {analyticsError}
                  {(analyticsError.toLowerCase().includes('inactive') || analyticsError.toLowerCase().includes('not found')) && (
                    <span className="block mt-1 text-[10.5px] text-amber-700">
                      Backend server has restricted access. Activate account in Admin panel or re-login.
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={refetchAnalytics}
                    className="px-3 py-1.5 rounded-lg bg-[#FF5A00] text-white text-xs font-semibold hover:bg-[#E04F00] transition-colors cursor-pointer"
                  >
                    Retry
                  </button>
                  {(analyticsError.toLowerCase().includes('inactive') || analyticsError.toLowerCase().includes('not found')) && (
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem('vendor_token');
                        localStorage.removeItem('user_role');
                        navigate('/vendor/login');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#D8DEE9] text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      Re-login
                    </button>
                  )}
                </div>
              </div>
            ) : chartPoints.length === 0 ? (
              // Rule: If the mapped array is empty, show: "No sales recorded for this period". Do not draw fake zero bars or dummy points.
              <div className="h-44 w-full flex flex-col items-center justify-center text-center space-y-1.5 p-4">
                <BarChart3 className="w-8 h-8 text-[#94A3B8]" />
                <p className="text-xs font-bold text-[#0F172A]">No sales recorded for this period</p>
                <p className="text-[11px] text-[#64748B] max-w-xs">
                  Telemetry will update automatically once verified customer transactions occur.
                </p>
              </div>
            ) : (
              // Dynamic Responsive Chart with Left/Right Scroll Controls
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-[#E5E9F0]">
                  <div className="text-xs font-mono text-[#0F766E] truncate mr-2">
                    {hoveredPoint ? (
                      <span>
                        <strong className="font-bold">{hoveredPoint.label}:</strong> {formatCurrency(hoveredPoint.sales)} • {hoveredPoint.units} units
                      </span>
                    ) : (
                      <span className="text-[#64748B] text-[11px]">Hover or scroll horizontally across timeline</span>
                    )}
                  </div>

                  {/* Left & Right Timeline Scroll Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => chartScrollRef.current?.scrollBy({ left: -220, behavior: 'smooth' })}
                      className="w-6 h-6 rounded-md bg-white hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                      title="Scroll left"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => chartScrollRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
                      className="w-6 h-6 rounded-md bg-white hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                      title="Scroll right"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Horizontal Scrollable Chart Body */}
                <div
                  ref={chartScrollRef}
                  className="w-full overflow-x-auto scrollbar-thin scroll-smooth py-1"
                >
                  <div
                    className="h-36 flex items-end gap-1.5 sm:gap-2 px-1"
                    style={{
                      minWidth: `${Math.max(chartPoints.length * 44, 480)}px`,
                    }}
                  >
                    {chartPoints.map((pt, idx) => {
                      const heightPercent = Math.max(Math.round((pt.sales / maxChartSales) * 100), 8);
                      const isHovered = hoveredPoint?.label === pt.label;

                      return (
                        <div
                          key={idx}
                          className="flex-1 min-w-[36px] max-w-[56px] flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
                          onMouseEnter={() => setHoveredPoint(pt)}
                          onMouseLeave={() => setHoveredPoint(null)}
                        >
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full rounded-t-md transition-all ${
                              isHovered
                                ? 'bg-[#FF5A00] shadow-sm'
                                : 'bg-[#99F6E4] group-hover:bg-[#0EA5A4]'
                            }`}
                          />
                          <span className="text-[9.5px] sm:text-[10px] text-[#64748B] font-mono truncate max-w-full block leading-none">
                            {pt.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 4. ROW 3: RECENT ORDERS (7 cols) + TOP PRODUCTS (5 cols)             */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-3.5 items-start">
        {/* Recent Orders Panel (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl p-3.5 sm:p-4 border border-[#E5E9F0] shadow-xs space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E5E9F0]">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">Recent Orders</h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Telemetry feed from `stats.recentOrders`
              </p>
            </div>
            <Link
              to="/vendor/orders"
              className="text-xs font-semibold text-[#0EA5A4] hover:underline flex items-center gap-0.5"
            >
              <span>View all orders</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!stats?.recentOrders || stats.recentOrders.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Package className="w-8 h-8 text-[#CBD5E1] mx-auto" />
              <p className="text-xs font-semibold text-[#0F172A]">No customer orders placed yet</p>
              <p className="text-[11px] text-[#64748B]">
                Orders will appear here as customers complete checkout for this period.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9] overflow-x-auto">
              {stats.recentOrders.map((order, idx) => {
                const orderId = order._id || order.id || `order-${idx}`;
                const orderNum = order.orderNumber || `ORD-${String(orderId).slice(-6).toUpperCase()}`;
                const customerName = order.userId?.name || order.customerName || order.user?.name || 'Customer';
                const firstItemName =
                  order.items?.[0]?.product?.name ||
                  order.items?.[0]?.name ||
                  order.title ||
                  order.productName ||
                  'Consignment item';
                const totalAmt = Number(
                  order.totalAmount || order.summary?.finalPrice || order.amount || order.price || 0
                );
                const orderStatus = order.status || 'placed';

                return (
                  <div key={orderId} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0F172A]">{orderNum}</span>
                        {renderStatusBadge(orderStatus)}
                      </div>
                      <p className="text-[#64748B] text-[11px] truncate max-w-xs">{firstItemName}</p>
                      <span className="text-[10px] text-[#94A3B8]">Customer: {customerName}</span>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <p className="font-bold text-[#0F172A]">{formatCurrency(totalAmt)}</p>
                      <Link
                        to="/vendor/orders"
                        className="inline-block px-2.5 py-1 rounded-lg bg-[#E6F7F6] hover:bg-[#CCF0EE] text-[#0F766E] text-[10px] font-bold transition-colors"
                      >
                        View Order
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Products Panel (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl p-3.5 sm:p-4 border border-[#E5E9F0] shadow-xs space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E5E9F0]">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">Top Products</h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Telemetry feed from `stats.topProducts`
              </p>
            </div>
            <Link
              to="/vendor/inventory"
              className="text-xs font-semibold text-[#0EA5A4] hover:underline flex items-center gap-0.5"
            >
              <span>Manage catalog</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!stats?.topProducts || stats.topProducts.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Boxes className="w-8 h-8 text-[#CBD5E1] mx-auto" />
              <p className="text-xs font-semibold text-[#0F172A]">No top products recorded yet</p>
              <p className="text-[11px] text-[#64748B]">
                Product sales volume will rank bestsellers automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {stats.topProducts.map((p, idx) => {
                const pId = p._id || p.id || `top-${idx}`;
                const title = p.name || p.title || 'Product listing';
                const unitsSold = p.unitsSold ?? p.units ?? p.quantity ?? p.orders ?? 0;
                const revenue = Number(p.revenue ?? p.sales ?? p.total ?? p.price ?? 0);
                const thumb =
                  p.thumbnail ||
                  (Array.isArray(p.images)
                    ? typeof p.images[0] === 'string'
                      ? p.images[0]
                      : p.images[0]?.url
                    : null) ||
                  p.image;

                return (
                  <div key={pId} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          className="w-9 h-9 rounded-lg object-cover border border-[#E5E9F0] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-[#F8FAFC] border border-[#E5E9F0] flex items-center justify-center text-[#94A3B8] shrink-0">
                          <Boxes className="w-4 h-4" />
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-[#0F172A] truncate max-w-[160px] sm:max-w-[180px]">
                          {title}
                        </p>
                        <span className="text-[10px] text-[#64748B]">
                          Volume: <strong className="text-[#0F766E]">{unitsSold} units</strong>
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-[#0F172A]">{formatCurrency(revenue)}</p>
                      <span className="text-[10px] text-[#94A3B8] uppercase">
                        {p.status || 'Active'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 5. MODALS INTEGRATED                                                 */}
      {/* ==================================================================== */}
      <VendorProductListingModal
        isOpen={showListingModal}
        onClose={() => setShowListingModal(false)}
        onCreated={() => {
          refetchStats();
          refetchAnalytics();
        }}
      />

      <KycVerificationGateModal
        isOpen={kycGateModal.isOpen}
        onClose={() => setKycGateModal({ ...kycGateModal, isOpen: false })}
        status={kycGateModal.status}
        reason={kycGateModal.reason}
        onNavigateKyc={handleNavigateToKyc}
      />
    </div>
  );
};

export default VendorDashboard;
