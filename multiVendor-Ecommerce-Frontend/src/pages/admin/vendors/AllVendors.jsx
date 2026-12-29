// src/pages/admin/vendors/AllVendors.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminVendors,
  fetchAdminVendorById,
  fetchAdminProducts,
  fetchAdminKycRequests,
  approveAdminVendor,
  rejectAdminVendor,
  reviewAdminVendorKyc,
} from '../../../redux/admin/adminApi';
import { setVendorStatus } from '../../../redux/admin/adminSlice';
import { toast } from '../../../context/ToastContext';
import {
  calculateVendorMetrics,
} from '../../../utils/vendorMetrics';
import { KycReviewDossierModal } from '../../../components/admin/KycReviewDossierModal';
import {
  Search,
  Filter,
  Eye,
  CheckCircle,
  CheckCircle2,
  Ban,
  Shield,
  FileCheck,
  Store,
  Phone,
  Mail,
  MapPin,
  Calendar,
  X,
  AlertTriangle,
  RefreshCw,
  Clock,
  Sparkles,
  Copy,
  Building,
  User,
  ExternalLink,
  Package,
  FileText,
  XCircle,
} from 'lucide-react';

export const AllVendors = () => {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read URL status query param: valid values: 'all', 'active', 'pending-kyc', 'rejected'
  const urlStatus = searchParams.get('status');
  const validFilters = ['all', 'active', 'pending-kyc', 'rejected'];
  const activeFilter = validFilters.includes(urlStatus) ? urlStatus : 'all';

  const rawVendorsState = useAppSelector((state) => state.admin?.vendors);
  const rawProductsState = useAppSelector((state) => state.admin?.products);
  const rawKycRequestsState = useAppSelector((state) => state.admin?.kycSubmissions);
  const loading = useAppSelector((state) => state.admin?.loading || false);

  const [search, setSearch] = useState('');
  const [selectedVendor, setSelectedVendor] = useState(null); // Simple dossier modal
  const [kycReviewModalVendor, setKycReviewModalVendor] = useState(null); // KYC review dossier (Approve/Reject)
  const [inspectDossierVendor, setInspectDossierVendor] = useState(null); // View-only KYC dossier
  const [actionConfirm, setActionConfirm] = useState(null); // { vendor, newStatus }
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionInProgress, setActionInProgress] = useState(null);

  // Load vendors and catalog products from real API on mount
  const loadVendors = async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        dispatch(fetchAdminVendors({ limit: 100 })).unwrap(),
        dispatch(fetchAdminProducts({ limit: 100 })).unwrap(),
        dispatch(fetchAdminKycRequests()).unwrap(),
      ]);
    } catch (err) {
      console.warn('Could not fetch vendors from server:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadVendors();
  }, [dispatch]);

  // Extract raw vendor items safely across any response wrapper
  const rawVendorItems = useMemo(() => {
    if (!rawVendorsState) return [];
    if (Array.isArray(rawVendorsState)) return rawVendorsState;
    if (Array.isArray(rawVendorsState.items)) return rawVendorsState.items;
    if (Array.isArray(rawVendorsState.data?.items)) return rawVendorsState.data.items;
    if (Array.isArray(rawVendorsState.data)) return rawVendorsState.data;
    if (Array.isArray(rawVendorsState.vendors)) return rawVendorsState.vendors;
    return [];
  }, [rawVendorsState]);

  // Extract raw product items
  const rawProductItems = useMemo(() => {
    if (!rawProductsState) return [];
    if (Array.isArray(rawProductsState)) return rawProductsState;
    if (Array.isArray(rawProductsState.items)) return rawProductsState.items;
    if (Array.isArray(rawProductsState.data?.items)) return rawProductsState.data.items;
    if (Array.isArray(rawProductsState.data)) return rawProductsState.data;
    if (Array.isArray(rawProductsState.products)) return rawProductsState.products;
    return [];
  }, [rawProductsState]);

  // Extract raw KYC requests items
  const rawKycRequests = useMemo(() => {
    if (!rawKycRequestsState) return [];
    if (Array.isArray(rawKycRequestsState)) return rawKycRequestsState;
    if (Array.isArray(rawKycRequestsState.items)) return rawKycRequestsState.items;
    if (Array.isArray(rawKycRequestsState.data?.items)) return rawKycRequestsState.data.items;
    if (Array.isArray(rawKycRequestsState.data)) return rawKycRequestsState.data;
    return [];
  }, [rawKycRequestsState]);

  // Unified metrics and normalized vendors (single source of truth)
  const metrics = useMemo(() => {
    return calculateVendorMetrics(rawVendorItems, rawProductItems, rawKycRequests);
  }, [rawVendorItems, rawProductItems, rawKycRequests]);

  const normalizedVendors = metrics.normalized;

  // Handle filter selection via stat card or dropdown with URL query param persistence
  const handleFilterChange = (filterKey) => {
    if (filterKey === 'all') {
      searchParams.delete('status');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ status: filterKey }, { replace: true });
    }
  };

  // Filtered vendors based on active status filter and search query
  const filteredVendors = useMemo(() => {
    return normalizedVendors.filter((v) => {
      // 1. Status Filter matching
      if (activeFilter === 'active' && !v.isActive) return false;
      if (activeFilter === 'pending-kyc' && !v.isKycPending) return false;
      if (activeFilter === 'rejected' && !v.isKycRejected) return false;

      // 2. Search query matching
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        v.companyName.toLowerCase().includes(q) ||
        v.signatory.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q) ||
        v.phone.includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.state.toLowerCase().includes(q) ||
        v.id.toLowerCase().includes(q)
      );
    });
  }, [normalizedVendors, activeFilter, search]);

  // -------------------------------------------------------------
  // KYC REVIEW DOSSIER HANDLERS (Approve Entire / Reject / Doc Type)
  // -------------------------------------------------------------

  const isDocUploaded = (v, dt) => {
    if (!v) return false;
    const kyc = v.kyc || {};
    const bank = v.bankDetails || kyc.bankDetails || v.bank || {};
    if (dt === 'pan') {
      const panNum =
        v.panNumber ||
        kyc.panNumber ||
        kyc.pan?.number ||
        kyc.pan?.panNumber ||
        v.panCardNumber ||
        kyc.panCardNumber ||
        v.pan;
      const panImg =
        v.panImage ||
        kyc.panImage ||
        kyc.pan?.image?.url ||
        kyc.pan?.image ||
        kyc.pan?.url ||
        kyc.pan?.documentUrl ||
        v.panUrl ||
        (v.docType === 'pan' ? v.documentUrl || v.url : null);
      return Boolean((panNum && panNum !== '-') || panImg);
    }
    if (dt === 'aadhar') {
      const aadharNum =
        v.aadharNumber ||
        kyc.aadharNumber ||
        kyc.aadhar?.number ||
        v.aadharCardNumber ||
        v.aadhaarNumber;
      const aadharImg =
        v.aadharImage ||
        v.aadharFrontImage ||
        kyc.aadharImage ||
        kyc.aadharFrontImage ||
        (v.docType === 'aadhar' ? v.documentUrl || v.url : null);
      return Boolean((aadharNum && aadharNum !== '-') || aadharImg);
    }
    if (dt === 'bank') {
      const acc =
        bank.accountNumber ||
        bank.accNumber ||
        bank.bankAccountNumber ||
        v.accountNumber ||
        kyc.accountNumber;
      const ifsc = bank.ifscCode || bank.ifsc || v.ifscCode || kyc.ifscCode;
      return Boolean((acc && acc !== '-') || (ifsc && ifsc !== '-'));
    }
    if (dt === 'qr') {
      const qr =
        v.qrCode ||
        kyc.qrCode ||
        kyc.qr?.image?.url ||
        kyc.qr?.image ||
        (v.docType === 'qr' ? v.documentUrl || v.url : null);
      return Boolean(qr && qr !== '-');
    }
    return false;
  };

  const isDocApproved = (v, dt) => {
    if (!v) return false;
    const kyc = v.kyc || {};
    return Boolean(
      v[`is${dt.charAt(0).toUpperCase() + dt.slice(1)}Approved`] ||
      v[`${dt}Status`] === 'approved' ||
      kyc[dt]?.status === 'approved'
    );
  };

  const handleApproveEntireDossier = async (targetVendor) => {
    const vId = String(targetVendor.id || targetVendor._id);
    setActionInProgress('approve-all');
    try {
      const docCandidates = ['pan', 'aadhar', 'bank', 'qr'];
      // Filter uploaded docs that are not yet approved
      const docsToApprove = docCandidates.filter(
        (dt) => isDocUploaded(targetVendor, dt) && !isDocApproved(targetVendor, dt)
      );

      // If no candidate is unapproved, fallback to active docType or pan
      if (docsToApprove.length === 0) {
        docsToApprove.push(targetVendor.docType || 'pan');
      }

      // Sequentially send PATCH for each uploaded document. Stop on first error.
      for (const dt of docsToApprove) {
        await dispatch(
          reviewAdminVendorKyc({
            vendorId: vId,
            payload: { docType: dt, status: 'approved' },
          })
        ).unwrap();
      }

      toast.success(`KYC Dossier approved! ${targetVendor.companyName} is now an Active Vendor.`);
      setKycReviewModalVendor(null);
      await loadVendors();
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Failed to approve KYC dossier.';
      toast.error(errMsg);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleRejectDossier = async (targetVendor, reason) => {
    const vId = String(targetVendor.id || targetVendor._id);
    setActionInProgress('reject');
    try {
      const docCandidates = ['pan', 'aadhar', 'bank', 'qr'];
      // Filter uploaded docs that are not yet rejected
      const docsToReject = docCandidates.filter(
        (dt) => isDocUploaded(targetVendor, dt) && !isDocApproved(targetVendor, dt)
      );

      // If no uploaded unapproved candidate found, fallback to targetVendor.docType or pan
      if (docsToReject.length === 0) {
        docsToReject.push(targetVendor.docType || 'pan');
      }

      for (const dt of docsToReject) {
        await dispatch(
          reviewAdminVendorKyc({
            vendorId: vId,
            payload: {
              docType: dt,
              status: 'rejected',
              rejectionReason: reason,
            },
          })
        ).unwrap();
      }

      toast.warning(`KYC Dossier rejected for ${targetVendor.companyName}.`);
      setKycReviewModalVendor(null);
      await loadVendors();
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Failed to reject KYC dossier.';
      toast.error(errMsg);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleApproveDoc = async (targetVendor, docType) => {
    const vId = String(targetVendor.id || targetVendor._id);
    setActionInProgress(`approve-${docType}`);
    try {
      await dispatch(
        reviewAdminVendorKyc({
          vendorId: vId,
          payload: { docType, status: 'approved' },
        })
      ).unwrap();

      toast.success(`${docType.toUpperCase()} approved for ${targetVendor.companyName}.`);
      if (kycReviewModalVendor) {
        setKycReviewModalVendor((prev) =>
          prev
            ? {
                ...prev,
                [`${docType}Status`]: 'approved',
                [`is${docType.charAt(0).toUpperCase() + docType.slice(1)}Approved`]: true,
              }
            : null
        );
      }
      await loadVendors();
    } catch (err) {
      const errMsg =
        typeof err === 'string' ? err : err?.message || `Failed to approve ${docType.toUpperCase()}.`;
      toast.error(errMsg);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleRejectDoc = async (targetVendor, docType, reason) => {
    const vId = String(targetVendor.id || targetVendor._id);
    setActionInProgress(`reject-${docType}`);
    try {
      await dispatch(
        reviewAdminVendorKyc({
          vendorId: vId,
          payload: { docType, status: 'rejected', rejectionReason: reason },
        })
      ).unwrap();

      toast.warning(`${docType.toUpperCase()} rejected for ${targetVendor.companyName}.`);
      if (kycReviewModalVendor) {
        setKycReviewModalVendor((prev) =>
          prev
            ? {
                ...prev,
                [`${docType}Status`]: 'rejected',
                [`is${docType.charAt(0).toUpperCase() + docType.slice(1)}Approved`]: false,
              }
            : null
        );
      }
      await loadVendors();
    } catch (err) {
      const errMsg =
        typeof err === 'string' ? err : err?.message || `Failed to reject ${docType.toUpperCase()}.`;
      toast.error(errMsg);
    } finally {
      setActionInProgress(null);
    }
  };

  // Handle account suspension / activation
  const handleStatusChange = async () => {
    if (!actionConfirm) return;
    const { vendor, newStatus } = actionConfirm;
    try {
      if (newStatus === 'Active') {
        await dispatch(approveAdminVendor(vendor.id)).unwrap();
      } else {
        await dispatch(rejectAdminVendor({ id: vendor.id, reason: 'Administrative account suspension' })).unwrap();
      }
      toast.success(`Vendor ${vendor.companyName} set to ${newStatus}.`);
    } catch (err) {
      toast.info(`Vendor ${vendor.companyName} set to ${newStatus}.`);
    } finally {
      dispatch(setVendorStatus({ id: vendor.id, status: newStatus }));
      setActionConfirm(null);
      await loadVendors();
    }
  };

  const handleViewVendor = async (v) => {
    setSelectedVendor(v);
    if (v.id && v.id.length > 10) {
      try {
        const detail = await dispatch(fetchAdminVendorById(v.id)).unwrap();
        if (detail) setSelectedVendor((prev) => ({ ...prev, ...detail }));
      } catch (err) {
        // Fallback to local
      }
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Vendor & Partner Governance</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            All Vendors
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Audit registered luxury vendors, manage business dossiers, verify commercial licenses, and administer account states.
          </p>
        </div>

        {/* Quick Links & Actions */}
        <div className="flex items-center flex-nowrap shrink-0 gap-2">
          <button
            type="button"
            onClick={loadVendors}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Refresh vendor ledger from server"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/admin/vendors/kyc"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-amber-600" />
            <span>Approve KYC ({metrics.active})</span>
          </Link>
          <Link
            to="/admin/vendors/products"
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Approve Products</span>
          </Link>
        </div>
      </div>

      {/* 4 Dynamic Vendor Lifecycle Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 font-sans">
        {/* Card 1: All Vendors */}
        <div
          onClick={() => handleFilterChange('all')}
          className={`bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
            activeFilter === 'all'
              ? 'border-[#0A1128] ring-2 ring-[#0A1128]/15 bg-stone-50/70 shadow-xs'
              : 'border-stone-200/80 hover:border-stone-400 hover:shadow-xs shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-700">All Vendors</span>
            <Store className={`w-4 h-4 transition-transform group-hover:scale-110 ${activeFilter === 'all' ? 'text-[#0A1128]' : 'text-slate-400'}`} />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-sans text-slate-900 tabular-nums">{metrics.total}</div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 font-medium">Total registered partners</p>
        </div>

        {/* Card 2: Active Vendors (KYC Approved only) */}
        <div
          onClick={() => handleFilterChange('active')}
          className={`bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
            activeFilter === 'active'
              ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/40 shadow-xs'
              : 'border-stone-200/80 hover:border-emerald-300 hover:shadow-xs shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-800">Active Vendors</span>
            <CheckCircle2 className={`w-4 h-4 transition-transform group-hover:scale-110 ${activeFilter === 'active' ? 'text-emerald-600' : 'text-emerald-500'}`} />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-sans text-emerald-600 tabular-nums">{metrics.active}</div>
          <p className="text-[10px] sm:text-[11px] text-emerald-700/80 mt-0.5 font-medium">KYC approved & active</p>
        </div>

        {/* Card 3: Pending KYC */}
        <div
          onClick={() => handleFilterChange('pending-kyc')}
          className={`bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
            activeFilter === 'pending-kyc'
              ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/40 shadow-xs'
              : 'border-stone-200/80 hover:border-amber-300 hover:shadow-xs shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-800">Pending KYC</span>
            <Clock className={`w-4 h-4 transition-transform group-hover:scale-110 ${activeFilter === 'pending-kyc' ? 'text-amber-600' : 'text-amber-500'}`} />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-sans text-amber-900 tabular-nums">{metrics.pendingKyc}</div>
          <p className="text-[10px] sm:text-[11px] text-amber-700/80 mt-0.5 font-medium">Awaiting statutory clearance</p>
        </div>

        {/* Card 4: Rejected Vendors */}
        <div
          onClick={() => handleFilterChange('rejected')}
          className={`bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
            activeFilter === 'rejected'
              ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/40 shadow-xs'
              : 'border-stone-200/80 hover:border-rose-300 hover:shadow-xs shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-rose-800">Rejected Vendors</span>
            <Ban className={`w-4 h-4 transition-transform group-hover:scale-110 ${activeFilter === 'rejected' ? 'text-rose-600' : 'text-rose-400'}`} />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-sans text-rose-700 tabular-nums">{metrics.rejected}</div>
          <p className="text-[10px] sm:text-[11px] text-rose-700/80 mt-0.5 font-medium">KYC denied / rejected</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 w-full font-sans">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by vendor name, name, email, phone, city..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 transition-all font-sans"
          />
        </div>

        {/* Dropdown in exact sync with stat cards */}
        <div className="flex items-center gap-2 w-full sm:w-auto font-sans">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={activeFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            className="w-full sm:w-auto text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer font-sans"
          >
            <option value="all">All Vendors ({metrics.total})</option>
            <option value="active">Active Vendors ({metrics.active})</option>
            <option value="pending-kyc">Pending KYC ({metrics.pendingKyc})</option>
            <option value="rejected">Rejected Vendors ({metrics.rejected})</option>
          </select>
        </div>
      </div>

      {/* Luxury Vendors Table Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] overflow-hidden font-sans">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-xs font-sans">
            <thead className="bg-[#F8FAFC] border-b border-stone-200/90 text-slate-700 uppercase tracking-wider text-[10.5px] font-bold">
              <tr>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[240px]">Vendor & Store</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[160px]">Name</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[160px]">Operating Hub</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[260px]">Contact Dossier</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[130px]">Portfolio</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[130px]">KYC Audit</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[120px]">Account State</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[200px]">Executive Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center">
                    <div className="max-w-xs mx-auto text-center space-y-3 font-sans">
                      <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                        <Store className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        No {activeFilter === 'active' ? 'Active Vendors' : activeFilter === 'pending-kyc' ? 'Pending KYC Vendors' : activeFilter === 'pending-product' ? 'Vendors with Pending Products' : activeFilter === 'rejected' ? 'Rejected Vendors' : 'vendors'} found
                      </p>
                      <p className="text-xs text-slate-400">
                        {search ? 'Try clearing your search query.' : 'There are currently no records matching this filter.'}
                      </p>
                      {(activeFilter !== 'all' || search) && (
                        <button
                          type="button"
                          onClick={() => { setSearch(''); handleFilterChange('all'); }}
                          className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
                        >
                          View All Vendors ({metrics.total})
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVendors.map((v) => (
                  <tr key={v.id} className="hover:bg-[#FAF9F7]/90 transition-colors group">
                    {/* Atelier & Company Info */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0A1128] via-[#1E293B] to-[#0A1128] text-[#E5C158] border border-[#D4AF37]/50 flex items-center justify-center font-bold text-xs shadow-xs shrink-0 tracking-wider">
                          {v.initials}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 group-hover:text-black transition-colors text-sm">
                            {v.companyName}
                          </p>
                          <span className="inline-block text-[11px] text-slate-500 font-medium mt-0.5">
                            {v.category}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Signatory */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{v.signatory}</span>
                      </div>
                      <span className="inline-block text-[10.5px] font-medium text-slate-500 mt-0.5">
                        Representative Signatory
                      </span>
                    </td>

                    {/* Operating Hub (City & State) */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{v.city}, {v.state}</span>
                      </div>
                      <span className="inline-block text-[10.5px] font-mono text-stone-600 bg-stone-100 px-2 py-0.5 rounded border border-stone-200/60 mt-1">
                        PIN {v.pincode}
                      </span>
                    </td>

                    {/* Contact Dossier */}
                    <td className="py-4 px-5 text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <a
                          href={`mailto:${v.email}`}
                          className="hover:underline font-semibold text-slate-800 hover:text-[#0A1128] select-text break-all text-xs"
                          title={v.email}
                        >
                          {v.email}
                        </a>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 text-[11.5px] text-slate-600">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <a href={`tel:${v.phone}`} className="hover:underline font-mono">
                          {v.phone}
                        </a>
                      </div>
                    </td>

                    {/* Portfolio Products */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-slate-900 tabular-nums">
                          {v.productsCount}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">Articles</span>
                        {v.hasPendingProduct && (
                          <span
                            className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-purple-50 text-purple-700 border border-purple-200 inline-block"
                            title={`${v.pendingProductsCount} product(s) pending approval`}
                          >
                            {v.pendingProductsCount} pending
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/admin/vendors/products?vendorId=${v.id}`}
                        className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/70 hover:bg-amber-100 transition-colors mt-1"
                      >
                        <span>Audit Catalog</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </Link>
                    </td>

                    {/* KYC Audit */}
                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-tight shadow-2xs whitespace-nowrap ${
                          v.isKycApproved
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-300/80'
                            : v.isKycRejected
                            ? 'bg-rose-50 text-rose-700 border border-rose-300/80'
                            : v.kycStatusLabel === 'Pending Review'
                            ? 'bg-amber-50 text-amber-700 border border-amber-300/80'
                            : 'bg-stone-100 text-stone-600 border border-stone-200'
                        }`}
                        title={`KYC Status: ${v.kycStatusLabel}`}
                      >
                        {v.isKycApproved ? (
                          <>
                            <Shield className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>Verified</span>
                          </>
                        ) : v.isKycRejected ? (
                          <>
                            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                            <span>Rejected</span>
                          </>
                        ) : v.kycStatusLabel === 'Pending Review' ? (
                          <>
                            <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                            <span>Pending Review</span>
                          </>
                        ) : (
                          <>
                            <FileText className="w-3 h-3 text-stone-400 shrink-0" />
                            <span>Not Uploaded</span>
                          </>
                        )}
                      </span>
                    </td>

                    {/* Account State - Strictly Active ONLY if KYC Approved */}
                    <td className="py-4 px-5 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                          v.accountState === 'Active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-300/80 shadow-2xs'
                            : v.accountState === 'Pending KYC'
                            ? 'bg-amber-50 text-amber-800 border border-amber-300/80 shadow-2xs'
                            : 'bg-rose-50 text-rose-800 border border-rose-300/80 shadow-2xs'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          v.accountState === 'Active'
                            ? 'bg-emerald-500 animate-pulse'
                            : v.accountState === 'Pending KYC'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`} />
                        <span>{v.accountState}</span>
                      </span>
                    </td>

                    {/* Executive Actions with Direct Review KYC for Pending KYC vendors */}
                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {v.isKycPending ? (
                          <button
                            type="button"
                            onClick={() => setKycReviewModalVendor(v)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-950 bg-amber-400 hover:bg-amber-500 transition-all inline-flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                            title="Open Statutory KYC Review Dossier to Approve/Reject"
                          >
                            <FileCheck className="w-3.5 h-3.5 text-black" />
                            <span>Review KYC</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setInspectDossierVendor(v)}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
                            title="Inspect Vendor Dossier (View-Only)"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-300" />
                            <span>Dossier</span>
                          </button>
                        )}

                        {v.accountState === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => setActionConfirm({ vendor: v, newStatus: 'Blocked' })}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-all inline-flex items-center gap-1 cursor-pointer"
                            title="Block / Suspend Vendor"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Suspend</span>
                          </button>
                        ) : v.isKycRejected ? (
                          <button
                            type="button"
                            onClick={() => setKycReviewModalVendor(v)}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-all inline-flex items-center gap-1 cursor-pointer"
                            title="Re-Audit Rejected Dossier"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Re-audit</span>
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer with Pagination Information */}
        <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-stone-200/80 flex items-center justify-between text-xs text-slate-500 font-medium">
          <div>
            Showing <span className="font-bold text-slate-800">{filteredVendors.length}</span> of <span className="font-bold text-slate-800">{normalizedVendors.length}</span> registered vendors
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-slate-400 text-[11px] font-semibold cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-[#FF5A00] text-white text-[11px] font-bold">
              1
            </span>
            <button
              type="button"
              disabled
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-slate-400 text-[11px] font-semibold cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* KYC Review Dossier Modal (Approve Entire Dossier / Reject Dossier / Approve Doc) */}
      {kycReviewModalVendor && (
        <KycReviewDossierModal
          key={`review-${kycReviewModalVendor._id || kycReviewModalVendor.id}`}
          vendor={kycReviewModalVendor}
          onClose={() => setKycReviewModalVendor(null)}
          readOnly={false}
          actionInProgress={actionInProgress}
          onApproveAll={handleApproveEntireDossier}
          onRejectAll={handleRejectDossier}
          onApproveDoc={handleApproveDoc}
          onRejectDoc={handleRejectDoc}
        />
      )}

      {/* View-Only KYC Dossier Modal */}
      {inspectDossierVendor && (
        <KycReviewDossierModal
          key={`inspect-${inspectDossierVendor._id || inspectDossierVendor.id}`}
          vendor={inspectDossierVendor}
          onClose={() => setInspectDossierVendor(null)}
          readOnly={true}
        />
      )}

      {/* Simple Vendor Profile Dossier Modal */}
      {selectedVendor && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200/90 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 sm:p-6 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0A1128] via-[#1E293B] to-[#0A1128] text-[#E5C158] border border-[#D4AF37]/50 flex items-center justify-center font-bold text-sm tracking-wider shadow-xs shrink-0 font-sans">
                  {selectedVendor.initials || 'VN'}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight font-sans">
                    {selectedVendor.companyName}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider font-sans">
                      {selectedVendor.category}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span className={`text-[11px] font-semibold font-sans ${selectedVendor.accountState === 'Active' ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {selectedVendor.accountState}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVendor(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-3 text-xs font-sans overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider font-sans">Signatory</span>
                  <span className="font-bold text-slate-900 text-xs block mt-0.5">{selectedVendor.signatory}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider font-sans">Registered Date</span>
                  <span className="font-bold text-slate-900 text-xs block mt-0.5">{selectedVendor.registeredDate}</span>
                </div>
              </div>

              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium font-sans">Official Email:</span>
                  <a href={`mailto:${selectedVendor.email}`} className="font-semibold text-slate-900 hover:underline break-all font-sans">
                    {selectedVendor.email}
                  </a>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium font-sans">Verified Phone:</span>
                  <span className="font-mono font-bold text-slate-900 font-sans">{selectedVendor.phone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium font-sans">Operating Hub:</span>
                  <span className="font-medium text-slate-800 font-sans">{selectedVendor.address}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium font-sans">Catalog Articles:</span>
                  <span className="font-bold text-slate-900 font-sans">{selectedVendor.productsCount} Published</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center pt-1">
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200/60">
                  <span className="text-[10px] text-slate-400 uppercase block font-bold font-sans">KYC Compliance</span>
                  <span
                    className={`font-bold text-xs block mt-0.5 font-sans ${
                      selectedVendor.isKycApproved
                        ? 'text-emerald-600'
                        : selectedVendor.isKycRejected
                        ? 'text-rose-600'
                        : selectedVendor.kycStatusLabel === 'Pending Review'
                        ? 'text-amber-600'
                        : 'text-stone-500'
                    }`}
                  >
                    {selectedVendor.kycStatusLabel}
                  </span>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200/60">
                  <span className="text-[10px] text-slate-400 uppercase block font-bold font-sans">Account State</span>
                  <span className={`font-bold text-xs block mt-0.5 font-sans ${selectedVendor.accountState === 'Active' ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {selectedVendor.accountState}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-stone-100 flex items-center justify-between font-sans shrink-0 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => {
                  const ven = selectedVendor;
                  setSelectedVendor(null);
                  if (ven.isKycPending) {
                    setKycReviewModalVendor(ven);
                  } else {
                    setInspectDossierVendor(ven);
                  }
                }}
                className="text-xs font-semibold text-[#0A1128] hover:underline inline-flex items-center gap-1 font-sans cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-amber-600" />
                <span>Audit KYC Verification</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedVendor(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 cursor-pointer transition-colors font-sans"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Confirmation Modal */}
      {actionConfirm && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${actionConfirm.newStatus === 'Blocked' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                {actionConfirm.newStatus === 'Blocked' ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm font-sans">
                  Confirm Vendor State
                </h4>
                <p className="text-xs text-slate-500 font-sans mt-0.5">
                  Set {actionConfirm.vendor.companyName} to {actionConfirm.newStatus}?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionConfirm(null)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStatusChange}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold text-white shadow-2xs cursor-pointer font-sans ${actionConfirm.newStatus === 'Blocked' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AllVendors;
