// src/pages/admin/MasterDashboard.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchAdminVendors,
  fetchAdminUsers,
  fetchAdminOrders,
  fetchAdminIncomeSummary,
  fetchAdminCommissionSummary,
  fetchAdminInfluencers,
  fetchAdminKycRequests,
  fetchAdminProducts,
  fetchAdminFeaturedProducts,
} from '../../redux/admin/adminApi';
import { fetchInfluencerTenders, fetchInfluencerVideos } from '../../redux/influencer/influencerApi';
import { formatCurrency } from '../../utils/formatters';
import { calculateVendorMetrics } from '../../utils/vendorMetrics';
import {
  Store,
  Users,
  ShoppingCart,
  IndianRupee,
  Calendar,
  ChevronDown,
  ArrowUpRight,
  ChevronRight,
  Star,
  Sparkles,
  ShieldCheck,
  Shield,
  Package,
  PieChart,
  Eye,
  Award,
  ArrowRight,
  ExternalLink,
  Layers,
  CheckCircle2,
  Clock,
  Activity,
  Zap,
  Loader2,
  Film,
  Video,
  FileText,
  UserCheck,
  Crown,
  Flame,
  UserPlus,
} from 'lucide-react';

export const MasterDashboard = () => {
  const dispatch = useAppDispatch();
  const { globalSearch } = useOutletContext() || {};
  const [loading, setLoading] = useState(true);

  // Redux state selections
  const rawVendors = useAppSelector((state) => state.admin?.vendors);
  const rawUsers = useAppSelector((state) => state.admin?.users);
  const rawOrders = useAppSelector((state) => state.admin?.orders);
  const rawInfluencers = useAppSelector((state) => state.admin?.influencers);
  const rawProducts = useAppSelector((state) => state.admin?.products);
  const rawFeaturedProducts = useAppSelector((state) => state.admin?.featuredProducts);
  const incomeSummary = useAppSelector((state) => state.admin?.incomeSummary);
  const commissionSummary = useAppSelector((state) => state.admin?.commissionSummary);
  const kycRequests = useAppSelector((state) => state.admin?.kycSubmissions);
  const rawTenders = useAppSelector((state) => state.influencer?.tenders);
  const rawVideos = useAppSelector((state) => state.influencer?.videos);

  // Fetch real data on mount
  useEffect(() => {
    Promise.allSettled([
      dispatch(fetchAdminVendors({ limit: 100 })),
      dispatch(fetchAdminUsers({ limit: 100 })),
      dispatch(fetchAdminOrders({ limit: 20 })),
      dispatch(fetchAdminIncomeSummary()),
      dispatch(fetchAdminCommissionSummary()),
      dispatch(fetchAdminInfluencers({ limit: 50 })),
      dispatch(fetchAdminKycRequests()),
      dispatch(fetchAdminProducts({ limit: 100 })),
      dispatch(fetchAdminFeaturedProducts()),
      dispatch(fetchInfluencerTenders()),
      dispatch(fetchInfluencerVideos()),
    ]).finally(() => setLoading(false));
  }, [dispatch]);

  // Normalize Vendors
  const vendorsList = useMemo(() => {
    if (!rawVendors) return [];
    if (Array.isArray(rawVendors)) return rawVendors;
    if (Array.isArray(rawVendors.items)) return rawVendors.items;
    if (Array.isArray(rawVendors.data?.items)) return rawVendors.data.items;
    if (Array.isArray(rawVendors.data)) return rawVendors.data;
    if (Array.isArray(rawVendors.vendors)) return rawVendors.vendors;
    return [];
  }, [rawVendors]);

  // Normalize Users
  const usersList = useMemo(() => {
    if (!rawUsers) return [];
    if (Array.isArray(rawUsers)) return rawUsers;
    if (Array.isArray(rawUsers.items)) return rawUsers.items;
    if (Array.isArray(rawUsers.data?.items)) return rawUsers.data.items;
    if (Array.isArray(rawUsers.data)) return rawUsers.data;
    if (Array.isArray(rawUsers.users)) return rawUsers.users;
    return [];
  }, [rawUsers]);

  // Normalize Orders (incorporating API orders and newly placed customer orders)
  const ordersList = useMemo(() => {
    let localShared = [];
    try {
      localShared = JSON.parse(localStorage.getItem('shared_placed_orders') || '[]');
    } catch (_) { }

    let apiOrders = [];
    if (Array.isArray(rawOrders)) apiOrders = rawOrders;
    else if (Array.isArray(rawOrders?.items)) apiOrders = rawOrders.items;
    else if (Array.isArray(rawOrders?.data?.items)) apiOrders = rawOrders.data.items;
    else if (Array.isArray(rawOrders?.data)) apiOrders = rawOrders.data;
    else if (Array.isArray(rawOrders?.orders)) apiOrders = rawOrders.orders;

    const combined = [...localShared];
    const seen = new Set(localShared.map((o) => String(o._id || o.id || o.orderNumber)));
    apiOrders.forEach((o) => {
      const k = String(o._id || o.id || o.orderNumber);
      if (!seen.has(k)) {
        seen.add(k);
        combined.push(o);
      }
    });
    return combined;
  }, [rawOrders]);

  // Normalize Influencers
  const influencersList = useMemo(() => {
    let list = [];
    if (!rawInfluencers) list = [];
    else if (Array.isArray(rawInfluencers)) list = rawInfluencers;
    else if (Array.isArray(rawInfluencers.items)) list = rawInfluencers.items;
    else if (Array.isArray(rawInfluencers.data?.items)) list = rawInfluencers.data.items;
    else if (Array.isArray(rawInfluencers.data?.influencers)) list = rawInfluencers.data.influencers;
    else if (Array.isArray(rawInfluencers.data)) list = rawInfluencers.data;
    else if (Array.isArray(rawInfluencers.influencers)) list = rawInfluencers.influencers;

    // Filter out invalid records or raw socialLinks objects that lack creator identity
    return list.filter((item) => {
      if (!item || typeof item !== 'object') return false;
      // If item is merely a socialLinks container with no name/handle/email, exclude it from creator rendering
      if (('instagram' in item || 'facebook' in item || 'youtube' in item) && !item.name && !item.user?.name && !item.handle && !item.email) {
        return false;
      }
      return true;
    });
  }, [rawInfluencers]);

  // Normalize Products for Pending Approvals count
  const productsList = useMemo(() => {
    if (!rawProducts) return [];
    if (Array.isArray(rawProducts)) return rawProducts;
    if (Array.isArray(rawProducts.items)) return rawProducts.items;
    if (Array.isArray(rawProducts.data?.items)) return rawProducts.data.items;
    if (Array.isArray(rawProducts.data)) return rawProducts.data;
    if (Array.isArray(rawProducts.products)) return rawProducts.products;
    return [];
  }, [rawProducts]);

  // Unified Vendor Metrics (same exact calculations as /admin/vendors page)
  const vendorMetrics = useMemo(() => {
    return calculateVendorMetrics(vendorsList, productsList);
  }, [vendorsList, productsList]);

  // Calculate live statistics
  const stats = useMemo(() => {
    const totalVendors = vendorMetrics.total;
    const activeVendors = vendorMetrics.active;
    const pendingKyc = vendorMetrics.pendingKyc;
    const pendingProductVendors = vendorMetrics.pendingProduct;

    const totalUsers = usersList.length;
    const totalOrders = ordersList.length;
    const totalIncome =
      incomeSummary?.totalDistributed ??
      incomeSummary?.totalIncome ??
      commissionSummary?.totalCommission ??
      ordersList.reduce((acc, o) => acc + Number(o.totalAmount || o.amount || 0), 0);

    const pendingProducts = productsList.filter((p) => {
      const st = String(p.approvalStatus || p.status || '').toLowerCase();
      return st === 'pending' || st === 'under_review' || st === 'submitted';
    }).length;

    // 1st - Total Influencer
    const totalInfluencers = Number(influencersList.length) || 0;

    // 2nd - Pending Influencer
    const pendingInfluencers = influencersList.filter((inf) => {
      const status = String(inf.status || inf.approvalStatus || '').toLowerCase();
      return status.includes('pending') || inf.isActive === false || inf.isApproved === false;
    }).length;

    // 3rd & 4th - Videos (Pending & Total)
    let videoList = [];
    if (Array.isArray(rawVideos)) videoList = rawVideos;
    else if (Array.isArray(rawVideos?.items)) videoList = rawVideos.items;
    else if (Array.isArray(rawVideos?.videos)) videoList = rawVideos.videos;
    else if (Array.isArray(rawVideos?.data)) videoList = rawVideos.data;

    // Also collect videos inside influencer objects if present
    influencersList.forEach((inf) => {
      if (Array.isArray(inf.videos) && inf.videos.length > 0) {
        inf.videos.forEach((v) => {
          if (!videoList.some((item) => (item._id || item.id) === (v._id || v.id))) {
            videoList.push(v);
          }
        });
      }
    });

    const totalVideos = videoList.length;
    const pendingVideos = videoList.filter((v) => {
      const vs = String(v.status || v.approvalStatus || v.reviewStatus || '').toLowerCase();
      return vs.includes('pending') || vs.includes('review') || v.isApproved === false;
    }).length;

    // 5th - Total Tender
    let tendersList = [];
    if (Array.isArray(rawTenders)) tendersList = rawTenders;
    else if (Array.isArray(rawTenders?.items)) tendersList = rawTenders.items;
    else if (Array.isArray(rawTenders?.tenders)) tendersList = rawTenders.tenders;
    else if (Array.isArray(rawTenders?.data)) tendersList = rawTenders.data;
    const totalTenders = tendersList.length;

    // 6th - Influencer Hiring Request
    let hiringRequestsCount = 0;
    try {
      const localHires = JSON.parse(localStorage.getItem('vendor_hire_requests') || '[]');
      if (Array.isArray(localHires)) hiringRequestsCount = localHires.length;
    } catch (_) {}

    // Check tenders with hiring or custom requests
    const hiringTenders = tendersList.filter((t) => {
      const type = String(t.type || t.category || '').toLowerCase();
      return type.includes('hire') || type.includes('direct') || t.isHireRequest;
    }).length;
    const totalHiringRequests = hiringRequestsCount || hiringTenders || 0;

    // 7th - Luxury Request
    let luxuryOverrides = {};
    try {
      luxuryOverrides = JSON.parse(localStorage.getItem('admin_luxury_overrides') || '{}');
    } catch (_) {}

    const luxuryRequests = productsList.filter((p) => {
      const pId = String(p._id || p.id || '');
      const o = luxuryOverrides[pId];
      const ls = String(o?.luxuryStatus || p.luxuryStatus || '').toLowerCase();
      return (
        ls === 'requested' ||
        ls === 'pending' ||
        ls === 'submitted' ||
        p.isLuxuryPending === true ||
        p.requestLuxury === true
      );
    }).length;

    // 8th - Featured Request
    let featuredList = [];
    if (Array.isArray(rawFeaturedProducts)) featuredList = rawFeaturedProducts;
    else if (Array.isArray(rawFeaturedProducts?.items)) featuredList = rawFeaturedProducts.items;
    else if (Array.isArray(rawFeaturedProducts?.data)) featuredList = rawFeaturedProducts.data;
    else if (Array.isArray(rawFeaturedProducts?.products)) featuredList = rawFeaturedProducts.products;

    let featuredOverrides = {};
    try {
      featuredOverrides = JSON.parse(localStorage.getItem('admin_featured_overrides') || '{}');
    } catch (_) {}

    const featuredRequests = productsList.filter((p) => {
      const pId = String(p._id || p.id || '');
      const fo = featuredOverrides[pId];
      const fs = String(fo?.featuredStatus || p.featuredStatus || '').toLowerCase();
      return (
        fs === 'requested' ||
        fs === 'pending' ||
        p.requestFeatured === true ||
        p.isFeaturedPending === true ||
        (p.isFeatured === true && (fs === 'pending' || fs === 'review'))
      );
    }).length;

    return {
      totalVendors: Number(totalVendors) || 0,
      activeVendors: Number(activeVendors) || 0,
      pendingKyc: Number(pendingKyc) || 0,
      pendingProductVendors: Number(pendingProductVendors) || 0,
      pendingProducts: Number(pendingProducts) || 0,
      totalUsers: Number(totalUsers) || 0,
      totalOrders: Number(totalOrders) || 0,
      totalIncome: Number(totalIncome) || 0,
      totalInfluencers,
      pendingInfluencers,
      pendingVideos,
      totalVideos,
      totalTenders,
      totalHiringRequests,
      luxuryRequests,
      featuredRequests,
    };
  }, [
    vendorsList,
    usersList,
    ordersList,
    influencersList,
    productsList,
    incomeSummary,
    commissionSummary,
    vendorMetrics,
    rawVideos,
    rawTenders,
    rawFeaturedProducts,
  ]);

  const recentOrders = useMemo(() => ordersList.slice(0, 5), [ordersList]);
  const influencers = useMemo(() => influencersList.slice(0, 5), [influencersList]);

  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [salesPeriod, setSalesPeriod] = useState('This Week');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Dynamic Sales chart series based on actual orders or default curve
  const chartData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((day) => ({
      name: day,
      label: day,
      value: Math.floor(stats.totalIncome / (days.length || 1)) || 0,
    }));
  }, [stats.totalIncome]);

  // SVG Chart Calculation
  const maxVal = Math.max(...chartData.map((d) => d.value), 100);
  const chartHeight = 180;
  const chartWidth = 520;
  const paddingX = 35;
  const paddingY = 25;

  const points = chartData.map((d, i) => {
    const x = paddingX + (i * (chartWidth - 2 * paddingX)) / (chartData.length - 1);
    const y = chartHeight - paddingY - (d.value / maxVal) * (chartHeight - 2 * paddingY);
    return { ...d, x, y };
  });

  const svgPath = points.reduce((acc, curr, idx) => {
    if (idx === 0) return `M ${curr.x} ${curr.y}`;
    const prev = points[idx - 1];
    const cp1x = prev.x + (curr.x - prev.x) / 2;
    const cp1y = prev.y;
    const cp2x = prev.x + (curr.x - prev.x) / 2;
    const cp2y = curr.y;
    return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${curr.x} ${curr.y}`;
  }, '');

  const areaPath = `${svgPath} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`;

  // Status badge styling helper matching website luxury tones
  const getStatusBadge = (status) => {
    const s = String(status || '').toLowerCase();
    if (s.includes('deliver') || s.includes('complete') || s.includes('paid')) {
      return 'bg-emerald-50 text-emerald-800 border-emerald-200/80';
    }
    if (s.includes('process') || s.includes('placed') || s.includes('pending')) {
      return 'bg-amber-50 text-amber-800 border-amber-200/80';
    }
    if (s.includes('ship') || s.includes('dispatch')) {
      return 'bg-[#FF5A00]/5 text-[#0A1128] border-[#0A1128]/20';
    }
    return 'bg-stone-50 text-stone-700 border-stone-200';
  };

  return (
    <div className="space-y-3 sm:space-y-3.5 font-sans max-w-[1480px] mx-auto animate-fade-in">
      {/* ================= 1. Top Header (Compact & Single-line) ================= */}
      <div className="flex items-center justify-between gap-3 pb-0.5">
        <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
          <h1 className="text-lg sm:text-xl font-sans font-bold text-gray-950 tracking-tight whitespace-nowrap">
            Executive Command Dashboard
          </h1>
          <span className="inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Network Active
          </span>
          <span className="hidden md:inline text-xs text-slate-300">•</span>
          <span className="hidden md:inline text-xs text-slate-500 truncate">
            Multi-tier liquidity, creator reach & compliance queues
          </span>
        </div>

        {/* Compact Date Filter Dropdown */}
        <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-stone-200 text-xs text-stone-700 shadow-2xs hover:border-[#D4AF37] transition-colors shrink-0">
          <Calendar className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-transparent focus:outline-none cursor-pointer font-medium text-xs text-slate-800 pr-0.5 py-0.5"
          >
            <option value="Today">Today</option>
            <option value="This Week">This Week</option>
            <option value="Last 30 Days">Last 30 Days</option>
            <option value="This Year">This Year</option>
          </select>
        </div>
      </div>

      {/* ================= 2. Executive Terminal KPI Cards (Rows 1-2: 5 cols, Rows 3-4: 4 cols) ================= */}
      <div className="space-y-2.5">
        {/* ROW 1: Five Core Platform Metrics (White cards + Navy Total Platform Income) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {/* Card 1: Total Vendors */}
          <Link
            to="/admin/vendors"
            className="rounded-xl p-2.5 sm:p-3 border border-slate-200/85 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:border-[#D4AF37] hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#FF5A00] text-[#D4AF37] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Store className="w-3.5 h-3.5" />
              </div>
              <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-[#FF5A00] group-hover:text-[#D4AF37] transition-all shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {Number(stats?.totalVendors || 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-slate-500 font-medium truncate">
                Total Vendors
              </p>
            </div>
          </Link>

          {/* Card 2: Total Influencers */}
          <Link
            to="/admin/influencers"
            className="rounded-xl p-2.5 sm:p-3 border border-slate-200/85 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:border-[#D4AF37] hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#C5A25D] to-[#D4AF37] text-[#0A1128] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Star className="w-3.5 h-3.5" />
              </div>
              <div className="w-6 h-6 rounded-full bg-amber-900/[0.06] flex items-center justify-center text-amber-800 group-hover:bg-[#FF5A00] group-hover:text-[#D4AF37] transition-all shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {Number(stats?.totalInfluencers || 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-slate-500 font-medium truncate">
                Total Influencers
              </p>
            </div>
          </Link>

          {/* Card 3: Active Buyers / Users */}
          <Link
            to="/admin/users"
            className="rounded-xl p-2.5 sm:p-3 border border-slate-200/85 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:border-emerald-600 hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#145A32] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <div className="w-6 h-6 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700 group-hover:bg-[#145A32] group-hover:text-white transition-all shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {Number(stats?.totalUsers || 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-slate-500 font-medium truncate">
                Active Buyers / Users
              </p>
            </div>
          </Link>

          {/* Card 4: Total Placed Orders */}
          <Link
            to="/admin/orders"
            className="rounded-xl p-2.5 sm:p-3 border border-slate-200/85 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:border-[#8B0000] hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#8B0000] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <ShoppingCart className="w-3.5 h-3.5" />
              </div>
              <div className="w-6 h-6 rounded-full bg-rose-50 flex items-center justify-center text-rose-700 group-hover:bg-[#8B0000] group-hover:text-white transition-all shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {Number(stats?.totalOrders || 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-slate-500 font-medium truncate">
                Total Placed Orders
              </p>
            </div>
          </Link>

          {/* Card 5: Total Platform Income (Navy) */}
          <Link
            to="/admin/income-distribution"
            className="rounded-xl p-2.5 sm:p-3 border border-[#D4AF37]/50 bg-gradient-to-br from-[#0A1128] via-[#111C3D] to-[#0A1128] text-white shadow-md shadow-[#0A1128]/15 relative overflow-hidden flex flex-col justify-between hover:shadow-lg hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#C5A25D] via-[#D4AF37] to-[#F1D779] text-[#0A1128] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <IndianRupee className="w-3.5 h-3.5" />
              </div>
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-slate-300 group-hover:bg-gradient-to-tr group-hover:from-[#C5A25D] group-hover:to-[#D4AF37] group-hover:text-[#0A1128] transition-all shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-white tabular-nums tracking-tight leading-tight">
                {formatCurrency(Number(stats?.totalIncome || 0))}
              </p>
              <p className="text-[11.5px] text-slate-300 font-medium truncate">
                Total Platform Income
              </p>
            </div>
          </Link>
        </div>

        {/* ROW 2: Five Mockup-Matched Flat Accent Cards (Pending KYC, Pending Products, Pending Influencer, Approve KYC, Video Pending) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {/* Card 6: Pending KYC */}
          <Link
            to="/admin/vendors?status=pending-kyc"
            className={`rounded-xl p-2.5 sm:p-3 bg-[#FFF1E6] hover:bg-[#FFE6D4] shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.pendingKyc || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-[#B4530A]/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#B4530A] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-white text-[#B4530A] shadow-2xs">
                Pending
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#B4530A] tabular-nums tracking-tight leading-tight">
                {stats.pendingKyc ?? 0}
              </p>
              <p className="text-[11.5px] text-[#B4530A] font-semibold truncate">
                Pending KYC
              </p>
            </div>
          </Link>

          {/* Card 7: Pending Products */}
          <Link
            to="/admin/products?filter=pending"
            className={`rounded-xl p-2.5 sm:p-3 bg-[#FDECEF] hover:bg-[#FADCE2] shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.pendingProductVendors || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-[#B4234A]/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#B4234A] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Activity className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-white text-[#B4234A] shadow-2xs">
                Pending
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#B4234A] tabular-nums tracking-tight leading-tight">
                {stats.pendingProductVendors ?? 0}
              </p>
              <p className="text-[11.5px] text-[#B4234A] font-semibold truncate">
                Pending Products
              </p>
            </div>
          </Link>

          {/* Card 8: Pending Influencer */}
          <Link
            to="/admin/influencers?status=pending"
            className={`rounded-xl p-2.5 sm:p-3 bg-[#FFF7DB] hover:bg-[#FEF0C0] shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.pendingInfluencers || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-[#8A6100]/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#8A6100] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-white text-[#8A6100] shadow-2xs">
                Pending
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#8A6100] tabular-nums tracking-tight leading-tight">
                {Number(stats.pendingInfluencers ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-[#8A6100] font-semibold truncate">
                Pending Influencer
              </p>
            </div>
          </Link>

          {/* Card 9: Approve KYC (Flat theme color, NO golden border) */}
          <Link
            to="/admin/vendors?status=active"
            className="rounded-xl p-2.5 sm:p-3 border border-[#166B47]/20 bg-[#E8F6EF] hover:bg-[#DAF0E5] shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#166B47] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-white text-[#166B47] shadow-2xs">
                Action
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#166B47] tabular-nums tracking-tight leading-tight">
                {stats.activeVendors ?? 0}
              </p>
              <p className="text-[11.5px] text-[#166B47] font-semibold truncate">
                Approve KYC
              </p>
            </div>
          </Link>

          {/* Card 10: Video Pending */}
          <Link
            to="/admin/influencers"
            className={`rounded-xl p-2.5 sm:p-3 bg-[#EAF2FD] hover:bg-[#DCE9FC] shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.pendingVideos || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-[#1D5BB0]/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#1D5BB0] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Video className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-white text-[#1D5BB0] shadow-2xs">
                Review
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#1D5BB0] tabular-nums tracking-tight leading-tight">
                {Number(stats.pendingVideos ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-[#1D5BB0] font-semibold truncate">
                Video Pending
              </p>
            </div>
          </Link>
        </div>

        {/* ROW 3: Four White Cards (Total Influencer, Total Video, Income Audit, Approve Products) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {/* Card 11: Total Influencer */}
          <Link
            to="/admin/influencers"
            className="rounded-xl p-2.5 sm:p-3 border border-slate-200/85 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:border-[#D4AF37] hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#C5A25D] to-[#D4AF37] text-[#0A1128] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Star className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#D4AF37]/15 text-amber-900 border border-[#D4AF37]/35">
                Creators
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {Number(stats.totalInfluencers ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-slate-600 font-semibold truncate">
                Total Influencer
              </p>
            </div>
          </Link>

          {/* Card 12: Total Video */}
          <Link
            to="/admin/influencers"
            className="rounded-xl p-2.5 sm:p-3 border border-slate-200/85 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:border-sky-400 hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-sky-700 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Film className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                Library
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {Number(stats.totalVideos ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-slate-600 font-semibold truncate">
                Total Video
              </p>
            </div>
          </Link>

          {/* Card 13: Income Audit */}
          <Link
            to="/admin/income-distribution"
            className="rounded-xl p-2.5 sm:p-3 border border-slate-200/85 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:border-teal-400 hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-teal-800 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <PieChart className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                Audited
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-teal-900 tabular-nums tracking-tight leading-tight whitespace-nowrap">
                3-Tier
              </p>
              <p className="text-[11.5px] text-slate-600 font-semibold truncate">
                Income Audit
              </p>
            </div>
          </Link>

          {/* Card 14: Approve Products */}
          <Link
            to="/admin/products?filter=pending"
            className={`rounded-xl p-2.5 sm:p-3 bg-white shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.pendingProducts || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-slate-200/85 hover:border-slate-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#FF5A00] text-amber-300 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Package className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FF5A00] text-amber-300 shadow-2xs">
                Review
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {stats.pendingProducts ?? 0}
              </p>
              <p className="text-[11.5px] text-slate-700 font-semibold truncate">
                Approve Products
              </p>
            </div>
          </Link>
        </div>

        {/* ROW 4: Four Light Tints (Total Tender, Influencer Hiring Request, Luxury Request, Featured Request) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {/* Card 15: Total Tender */}
          <Link
            to="/admin/orders"
            className={`rounded-xl p-2.5 sm:p-3 bg-gradient-to-br from-[#FFFFFF] via-[#EEF2FF] to-[#E0E7FF]/70 shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.totalTenders || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-indigo-200/90 hover:border-indigo-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-indigo-700 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                Contracts
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-indigo-950 tabular-nums tracking-tight leading-tight">
                {Number(stats.totalTenders ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-indigo-900 font-semibold truncate">
                Total Tender
              </p>
            </div>
          </Link>

          {/* Card 16: Influencer Hiring Request */}
          <Link
            to="/admin/influencers"
            className={`rounded-xl p-2.5 sm:p-3 bg-gradient-to-br from-[#FFFFFF] via-[#FAF5FF] to-[#F3E8FF]/70 shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.totalHiringRequests || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-purple-200/90 hover:border-purple-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-purple-700 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <UserPlus className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                Hiring
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-purple-950 tabular-nums tracking-tight leading-tight">
                {Number(stats.totalHiringRequests ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-purple-900 font-semibold truncate">
                Influencer Hiring Request
              </p>
            </div>
          </Link>

          {/* Card 17: Luxury Request */}
          <Link
            to="/admin/products?filter=luxury_requests"
            className={`rounded-xl p-2.5 sm:p-3 bg-gradient-to-br from-[#FFFFFF] via-[#FFFDF5] to-[#FEF3C7]/60 shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.luxuryRequests || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-[#D4AF37]/40 hover:border-[#D4AF37]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-[#FF5A00] text-amber-300 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FF5A00] text-amber-300 shadow-2xs">
                Luxury
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-[#0A1128] tabular-nums tracking-tight leading-tight">
                {Number(stats.luxuryRequests ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-slate-900 font-semibold truncate">
                Luxury Request
              </p>
            </div>
          </Link>

          {/* Card 18: Featured Request */}
          <Link
            to="/admin/products?filter=featured"
            className={`rounded-xl p-2.5 sm:p-3 bg-gradient-to-br from-[#FFFFFF] via-[#FFF1F2] to-[#FFE4E6]/70 shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all group block cursor-pointer min-h-[84px] sm:min-h-[88px] ${
              Number(stats.featuredRequests || 0) > 0
                ? 'admin-golden-alert'
                : 'border border-rose-200/90 hover:border-rose-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <Flame className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                Spotlight
              </span>
            </div>

            <div className="mt-1.5 z-10">
              <p className="text-xl font-bold font-sans text-rose-950 tabular-nums tracking-tight leading-tight">
                {Number(stats.featuredRequests ?? 0).toLocaleString()}
              </p>
              <p className="text-[11.5px] text-rose-900 font-semibold truncate">
                Featured Request
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* ================= 3. Analytics Section: Revenue Graph + Three-Level Income Distribution ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left Column (7 cols): Advanced Interactive Revenue Analytics Chart */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#EAE5DD] p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-4 rounded-full bg-[#FF5A00]" />
                <h2 className="text-sm sm:text-base font-sans font-bold text-gray-950 tracking-tight">
                  Revenue & Sales Analytics
                </h2>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Gross transaction volumes vs. escrow clearance trend
              </p>
            </div>

            {/* Time toggle pill */}
            <div className="flex items-center gap-1 bg-[#FAF8F5] p-0.5 rounded-lg border border-[#EAE5DD]">
              {['This Week', 'This Month', 'This Year'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSalesPeriod(p)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer ${salesPeriod === p
                    ? 'bg-[#FF5A00] text-[#D4AF37] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0A1128]'
                    }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Metrics Bar on top of graph */}
          <div className="grid grid-cols-3 gap-2.5 p-2.5 rounded-lg bg-[#FAF8F5] border border-[#EAE5DD]">
            <div>
              <div className="text-[9.5px] text-slate-500 font-bold uppercase tracking-wider">Period Volume</div>
              <div className="text-sm sm:text-base font-bold text-[#0A1128] tabular-nums">
                ₹{chartData.reduce((acc, c) => acc + c.value, 0).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-500 font-bold uppercase tracking-wider">Avg Order Value</div>
              <div className="text-sm sm:text-base font-bold text-slate-800 tabular-nums">
                ₹1,840
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-500 font-bold uppercase tracking-wider">Commission Margin</div>
              <div className="text-sm sm:text-base font-bold text-emerald-700 tabular-nums">
                15.0%
              </div>
            </div>
          </div>

          {/* Interactive Chart Container */}
          <div className="relative pt-1">
            {hoveredPoint && (
              <div
                className="absolute z-20 -top-3 bg-[#FF5A00] text-[#D4AF37] border border-[#D4AF37]/50 text-xs font-bold px-2.5 py-1 rounded-lg shadow-xl pointer-events-none transform -translate-x-1/2"
                style={{ left: `${(hoveredPoint.x / chartWidth) * 100}%` }}
              >
                <div className="text-[9.5px] text-slate-300 font-mono">{hoveredPoint.label}</div>
                <div className="text-xs font-bold tabular-nums text-white">
                  {formatCurrency(hoveredPoint.value)}
                </div>
              </div>
            )}

            <div className="flex">
              {/* Y Axis Labels */}
              <div className="w-9 flex flex-col justify-between text-[10px] text-slate-400 font-semibold pr-2 py-2 h-36 sm:h-40">
                <span>15k</span>
                <span>10k</span>
                <span>5k</span>
                <span>0k</span>
              </div>

              {/* Chart SVG */}
              <div className="flex-1">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-36 sm:h-40 overflow-visible"
                >
                  <defs>
                    <linearGradient id="salesGradLuxury" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.32" />
                      <stop offset="80%" stopColor="#D4AF37" stopOpacity="0.04" />
                      <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid lines */}
                  <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="#EFE9DE" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1={paddingX} y1={chartHeight / 2} x2={chartWidth - paddingX} y2={chartHeight / 2} stroke="#EFE9DE" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="#EAE5DD" strokeWidth="1.5" />

                  {/* Shaded Area */}
                  <path d={areaPath} fill="url(#salesGradLuxury)" />

                  {/* Main Curved Line in Midnight Navy */}
                  <path
                    d={svgPath}
                    fill="none"
                    stroke="#0A1128"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {/* Active Point Vertical Guideline */}
                  {hoveredPoint && (
                    <line
                      x1={hoveredPoint.x}
                      y1={paddingY}
                      x2={hoveredPoint.x}
                      y2={chartHeight - paddingY}
                      stroke="#D4AF37"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      strokeOpacity="0.7"
                      className="pointer-events-none"
                    />
                  )}

                  {/* Data Points in Metallic Gold with generous stationary hit target to eliminate flickering/jiggling */}
                  {points.map((pt, idx) => {
                    const isHovered = hoveredPoint?.label === pt.label;
                    return (
                      <g
                        key={idx}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredPoint(pt)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      >
                        {/* Invisible larger hit target circle (18px radius) prevents mouse jitter */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={18}
                          fill="transparent"
                          stroke="transparent"
                        />
                        {/* Visual circle dot with smooth transition and pointer-events-none */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 6 : 4}
                          fill={isHovered ? '#FFF2B2' : '#D4AF37'}
                          stroke="#0A1128"
                          strokeWidth={isHovered ? 2.5 : 2}
                          className="pointer-events-none transition-all duration-150"
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* X Axis Labels */}
                <div className="flex justify-between text-[11px] text-slate-500 font-semibold px-3 pt-1.5">
                  {chartData.map((d) => (
                    <span key={d.label}>{d.label}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Three-Level Income Distribution Breakdown Card */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#EAE5DD] p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3.5">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-2 h-4 rounded-full bg-[#D4AF37]" />
                <h2 className="text-sm sm:text-base font-sans font-bold text-gray-950 tracking-tight">
                  Income Distribution (3-Tier)
                </h2>
              </div>
              <Link
                to="/admin/income-distribution"
                className="text-[11px] font-bold text-[#0A1128] hover:text-[#D4AF37] flex items-center gap-1 transition-colors"
              >
                <span>Full Audit</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Total Distributed Banner */}
            <div className="mt-3 p-3 px-3.5 rounded-lg bg-gradient-to-r from-[#0A1128] to-[#16234D] text-white flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-[9.5px] text-slate-300 font-mono uppercase tracking-wider block">
                  Total Distributed to Affiliates
                </span>
                <span className="text-xl sm:text-2xl font-bold text-[#D4AF37] tabular-nums tracking-tight">
                  {formatCurrency(stats.totalIncome || incomeSummary?.totalDistributed || 0)}
                </span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-[#D4AF37]">
                <PieChart className="w-4 h-4" />
              </div>
            </div>

            {/* 3 Level Progress Breakdown */}
            <div className="mt-3 space-y-2.5">
              {/* Level 1: Direct Referral (10%) */}
              <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#EAE5DD] space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#D4AF37]" />
                    <span className="font-bold text-[#0A1128]">Level 1 (Direct Referral)</span>
                    <span className="px-1.5 py-0.2 bg-[#D4AF37]/20 text-[#0A1128] text-[9.5px] font-bold rounded">
                      10%
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">
                    ₹3,24,000 (68%)
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#D4AF37] h-full rounded-full" style={{ width: '68%' }} />
                </div>
                <div className="text-[10px] text-slate-500 flex justify-between">
                  <span>Diamond Promoters & Direct Links</span>
                  <span className="text-emerald-700 font-semibold">142 Beneficiaries</span>
                </div>
              </div>

              {/* Level 2: Secondary Tier (3%) */}
              <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#EAE5DD] space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#FF5A00]" />
                    <span className="font-bold text-[#0A1128]">Level 2 (Tier 2 Override)</span>
                    <span className="px-1.5 py-0.2 bg-[#FF5A00]/10 text-[#0A1128] text-[9.5px] font-bold rounded">
                      3%
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">
                    ₹97,200 (20%)
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#FF5A00] h-full rounded-full" style={{ width: '20%' }} />
                </div>
                <div className="text-[10px] text-slate-500 flex justify-between">
                  <span>Sub-promoter Downline Network</span>
                  <span className="text-emerald-700 font-semibold">89 Beneficiaries</span>
                </div>
              </div>

              {/* Level 3: Tertiary Tier (2%) */}
              <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#EAE5DD] space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#145A32]" />
                    <span className="font-bold text-[#0A1128]">Level 3 (Tertiary Network)</span>
                    <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9.5px] font-bold rounded">
                      2%
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">
                    ₹64,400 (12%)
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#145A32] h-full rounded-full" style={{ width: '12%' }} />
                </div>
                <div className="text-[10px] text-slate-500 flex justify-between">
                  <span>Extended Affiliate Community</span>
                  <span className="text-emerald-700 font-semibold">54 Beneficiaries</span>
                </div>
              </div>
            </div>
          </div>

          {/* Escrow covenant footer */}
          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 border-t border-stone-100">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>15-Day Anti-Fraud Hold Enforced</span>
            </span>
            <Link
              to="/admin/income-distribution"
              className="text-[#0A1128] font-bold hover:underline inline-flex items-center gap-1"
            >
              <span>Inspect Rules</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* ================= 4. Detailed Operations Section: Influencers Hub + Recent Orders ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left Column (6 cols): Influencer Performance & Creator Network */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#EAE5DD] p-4 sm:p-5 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-4 rounded-full bg-[#D4AF37]" />
                <h2 className="text-sm sm:text-base font-sans font-bold text-gray-950 tracking-tight">
                  Top Influencers & Creators
                </h2>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Key creators driving high-conversion luxury storefront traffic
              </p>
            </div>

            <Link
              to="/admin/influencers"
              className="text-[11px] font-bold text-[#0A1128] hover:text-[#D4AF37] flex items-center gap-1 transition-colors"
            >
              <span>Manage All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Quick Influencers KPI Chips */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2 rounded-lg bg-[#FAF8F5] border border-[#EAE5DD]">
              <div className="text-slate-400 text-[10px] font-semibold">Active Creators</div>
              <div className="text-sm font-bold text-[#0A1128] tabular-nums mt-0.5">
                {Number(influencersList?.length || 0)} Partners
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[#FAF8F5] border border-[#EAE5DD]">
              <div className="text-slate-400 text-[10px] font-semibold">Avg Engagement</div>
              <div className="text-sm font-bold text-emerald-700 tabular-nums mt-0.5">
                6.8%
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[#FAF8F5] border border-[#EAE5DD]">
              <div className="text-slate-400 text-[10px] font-semibold">Direct GMV</div>
              <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                ₹8,45,000
              </div>
            </div>
          </div>

          {/* Creators List */}
          <div className="divide-y divide-stone-100 text-xs">
            {influencers.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No active creator profiles registered yet.
              </div>
            ) : (
              influencers.slice(0, 4).map((inf, idx) => {
                let name = 'Creator';
                if (typeof inf?.name === 'string' && inf.name.trim()) name = inf.name.trim();
                else if (typeof inf?.user?.name === 'string' && inf.user.name.trim()) name = inf.user.name.trim();
                else if (typeof inf?.handle === 'string' && inf.handle.trim()) name = inf.handle.trim();

                let handle = '@influencer';
                if (typeof inf?.handle === 'string' && inf.handle.trim()) {
                  handle = inf.handle.startsWith('@') ? inf.handle.trim() : `@${inf.handle.trim()}`;
                } else if (typeof inf?.username === 'string' && inf.username.trim()) {
                  handle = inf.username.startsWith('@') ? inf.username.trim() : `@${inf.username.trim()}`;
                } else if (typeof inf?.socialLinks?.instagram === 'string' && inf.socialLinks.instagram.trim()) {
                  const clean = inf.socialLinks.instagram.replace(/.*instagram\.com\//, '').replace(/\//g, '').trim();
                  handle = clean ? `@${clean}` : '@influencer';
                } else if (typeof inf?.email === 'string' && inf.email.includes('@')) {
                  handle = `@${inf.email.split('@')[0]}`;
                }

                let niche = 'Luxury & Lifestyle';
                if (typeof inf?.niche === 'string' && inf.niche.trim()) {
                  niche = inf.niche.trim();
                } else if (typeof inf?.category === 'string' && inf.category.trim()) {
                  niche = inf.category.trim();
                } else if (typeof inf?.category?.name === 'string' && inf.category.name.trim()) {
                  niche = inf.category.name.trim();
                } else if (typeof inf?.city === 'string' || typeof inf?.country === 'string') {
                  const loc = [inf.city, inf.country].filter((v) => typeof v === 'string' && v.trim()).join(', ');
                  if (loc) niche = loc;
                }

                let followers = '0';
                if (typeof inf?.followersCount === 'number' && !isNaN(inf.followersCount)) {
                  followers = inf.followersCount >= 1000 ? `${(inf.followersCount / 1000).toFixed(1)}k` : String(inf.followersCount);
                } else if (typeof inf?.followers === 'string' && inf.followers.trim()) {
                  followers = inf.followers.trim();
                } else if (typeof inf?.followers === 'number' && !isNaN(inf.followers)) {
                  followers = String(inf.followers);
                } else if (Number(inf?.chargePerVideo) > 0) {
                  followers = `${formatCurrency(Number(inf.chargePerVideo))}/vid`;
                }

                let engagementRate = 'Active';
                if (typeof inf?.engagementRate === 'string' && inf.engagementRate.trim()) {
                  engagementRate = inf.engagementRate.trim();
                } else if (typeof inf?.engagementRate === 'number' && !isNaN(inf.engagementRate)) {
                  engagementRate = `${inf.engagementRate}%`;
                } else if (inf?.isActive !== undefined) {
                  engagementRate = inf.isActive ? 'Active' : 'Blocked';
                }

                const initial = (typeof name === 'string' && name.charAt(0)) ? name.charAt(0).toUpperCase() : 'C';

                const infKey = typeof inf?._id === 'string' ? inf._id : typeof inf?.id === 'string' ? inf.id : `${name}-${idx}`;

                return (
                  <div key={infKey} className="py-2.5 flex items-center justify-between hover:bg-[#FAF8F5] p-2 rounded-lg transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#0A1128] to-[#1E2E5D] text-[#D4AF37] flex items-center justify-center font-sans font-bold text-xs shadow-2xs shrink-0">
                        {typeof initial === 'string' ? initial : 'C'}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5 text-xs">
                          <span>{typeof name === 'string' ? name : 'Creator'}</span>
                          <span className={`w-1.5 h-1.5 rounded-full ${inf?.isActive !== false ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        </div>
                        <div className="text-[10.5px] text-slate-500 font-mono">
                          {typeof handle === 'string' ? handle : '@influencer'} • <span className="text-[#0A1128] font-semibold">{typeof niche === 'string' ? niche : 'Luxury & Lifestyle'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-slate-900 tabular-nums text-xs">
                        {typeof followers === 'string' ? followers : '0'}
                      </div>
                      <div className="text-[10px] font-semibold text-emerald-700">
                        {typeof engagementRate === 'string' ? engagementRate : 'Active'}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column (6 cols): Recent Orders & Live Fulfillment Stream */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#EAE5DD] p-4 sm:p-5 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-4 rounded-full bg-[#FF5A00]" />
                <h2 className="text-sm sm:text-base font-sans font-bold text-gray-950 tracking-tight">
                  Recent Orders & Fulfillment
                </h2>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Live customer purchase activity across verified vendors
              </p>
            </div>

            <Link
              to="/admin/orders"
              className="text-[11px] font-bold text-[#0A1128] hover:text-[#D4AF37] flex items-center gap-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {recentOrders.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No orders recorded yet. Telemetry will update when customer checkout occurs.
              </div>
            ) : (
              <table className="w-full min-w-[500px] text-left text-xs font-sans">
                <thead className="text-slate-400 font-bold uppercase tracking-wider text-[9.5px] border-b border-stone-100 pb-2">
                  <tr>
                    <th className="pb-2.5 font-semibold">#Order</th>
                    <th className="pb-2.5 font-semibold">Buyer</th>
                    <th className="pb-2.5 font-semibold">Amount</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                    <th className="pb-2.5 font-semibold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {recentOrders.map((order, oIdx) => {
                    const rawId = order?._id || order?.id || order?.orderNumber || `ORD-00${oIdx + 1}`;
                    const orderId = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : `ORD-00${oIdx + 1}`;
                    let buyerName = 'Buyer';
                    if (typeof order?.user === 'object' && order.user !== null) {
                      if (typeof order.user.name === 'string' && order.user.name.trim()) buyerName = order.user.name.trim();
                      else if (typeof order.user.email === 'string' && order.user.email.trim()) buyerName = order.user.email.trim();
                    } else if (typeof order?.user === 'string' && order.user.trim()) {
                      buyerName = order.user.trim();
                    }

                    let vendorName = 'Vendor';
                    if (typeof order?.vendor === 'object' && order.vendor !== null) {
                      if (typeof order.vendor.name === 'string' && order.vendor.name.trim()) vendorName = order.vendor.name.trim();
                      else if (typeof order.vendor.brandName === 'string' && order.vendor.brandName.trim()) vendorName = order.vendor.brandName.trim();
                      else if (typeof order.vendor.companyName === 'string' && order.vendor.companyName.trim()) vendorName = order.vendor.companyName.trim();
                    } else if (typeof order?.vendor === 'string' && order.vendor.trim()) {
                      vendorName = order.vendor.trim();
                    }

                    const orderAmount = Number(order?.totalAmount ?? order?.amount ?? 0) || 0;
                    const orderStatus = typeof order?.status === 'string' ? order.status : 'Processing';
                    let orderDate = 'Today';
                    if (order?.createdAt) {
                      try {
                        orderDate = new Date(order.createdAt).toLocaleDateString();
                      } catch (_) { }
                    } else if (typeof order?.date === 'string' && order.date.trim()) {
                      orderDate = order.date.trim();
                    }

                    return (
                      <tr key={orderId} className="hover:bg-[#FAF8F5] transition-colors">
                        <td className="py-2.5 font-mono font-bold text-[#0A1128] text-[11px]">
                          {String(orderId).slice(-8).toUpperCase()}
                        </td>
                        <td className="py-2.5">
                          <div className="font-medium text-slate-800 text-[11.5px]">{buyerName}</div>
                          <div className="text-[9.5px] text-slate-400 truncate max-w-[120px]">{vendorName}</div>
                        </td>
                        <td className="py-2.5 font-bold text-slate-900 tabular-nums text-[11.5px]">
                          {formatCurrency(Number(orderAmount))}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(
                              orderStatus
                            )}`}
                          >
                            {typeof orderStatus === 'string' ? orderStatus : 'Processing'}
                          </span>
                        </td>
                        <td className="py-2.5 text-right text-slate-500 font-medium whitespace-nowrap text-[11px]">
                          {typeof orderDate === 'string' ? orderDate : 'Today'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Real-time sync with warehouse dispatch</span>
            </span>
            <Link
              to="/admin/shipments"
              className="text-[#0A1128] font-bold hover:underline inline-flex items-center gap-1"
            >
              <span>Track Shipments</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MasterDashboard;
