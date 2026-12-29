// src/pages/admin/vendors/ApproveKYC.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminVendors,
  fetchAdminProducts,
  fetchAdminKycRequests,
} from '../../../redux/admin/adminApi';
import TableComponent from '../../../components/global/TableComponent';
import { calculateVendorMetrics } from '../../../utils/vendorMetrics';
import { KycReviewDossierModal } from '../../../components/admin/KycReviewDossierModal';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  FileCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';

/**
 * Resolves local, relative, tunnel, or Cloudinary/S3 image URLs safely.
 */
const resolveImageUrl = (img) => {
  if (!img || typeof img !== 'string') return null;
  const trimmed = img.trim();
  if (
    !trimmed ||
    trimmed === '-' ||
    trimmed === 'null' ||
    trimmed === 'undefined'
  ) {
    return null;
  }
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }
  const cleanPath = trimmed.replace(/^\/+/, '');
  const baseOrigin = (import.meta.env.VITE_API_BASE_URL || 'https://vendor.starchainlabs.in/api/').replace(/\/api\/?$/, '');
  return `${baseOrigin}/${cleanPath}`;
};

/**
 * Formats a 12-digit Aadhaar number as "XXXX XXXX XXXX" for readability.
 */
const formatAadhaar = (num) => {
  if (!num || num === '-') return '-';
  const clean = String(num).replace(/\D/g, '').slice(0, 12);
  if (clean.length === 12) {
    return clean.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
  }
  return num;
};

export const ApproveKYC = () => {
  const dispatch = useAppDispatch();

  const rawVendorsState = useAppSelector((state) => state.admin?.vendors);
  const rawProductsState = useAppSelector((state) => state.admin?.products);
  const loading = useAppSelector((state) => state.admin?.loading || false);

  const [search, setSearch] = useState('');
  const [inspectVendor, setInspectVendor] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load real backend data
  const loadApprovedVendors = async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        dispatch(fetchAdminVendors({ limit: 100 })).unwrap(),
        dispatch(fetchAdminProducts({ limit: 100 })).unwrap(),
        dispatch(fetchAdminKycRequests({ status: 'approved', kycStatus: 'approved' })).unwrap(),
      ]);
    } catch (err) {
      console.warn('Could not fetch approved KYC vendors from server:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadApprovedVendors();
  }, [dispatch]);

  // Extract raw vendor items safely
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

  // Calculate synchronized metrics from real backend data
  const metrics = useMemo(() => {
    return calculateVendorMetrics(rawVendorItems, rawProductItems);
  }, [rawVendorItems, rawProductItems]);

  // Strictly filter ONLY vendors whose kycStatus = approved
  // A vendor with pending KYC, not uploaded KYC, or rejected KYC must NEVER appear here.
  const approvedVendorsList = useMemo(() => {
    return metrics.normalized.filter((v) => v.isKycApproved === true);
  }, [metrics]);

  // Filter by search query
  const filteredVendors = useMemo(() => {
    if (!search.trim()) return approvedVendorsList;
    const q = search.toLowerCase().trim();
    return approvedVendorsList.filter((v) => {
      const matchName = (v.companyName || '').toLowerCase().includes(q);
      const matchSignatory = (v.signatory || '').toLowerCase().includes(q);
      const matchEmail = (v.email || '').toLowerCase().includes(q);
      const matchPhone = (v.phone || '').toLowerCase().includes(q);
      const matchCity = (v.city || '').toLowerCase().includes(q);
      const matchPan = (v.panNumber || '').toLowerCase().includes(q);
      const matchAadhaar = (v.aadharNumber || '').toLowerCase().includes(q);
      const matchBankAcc = (v.bankDetails?.accountNumber || '').toLowerCase().includes(q);
      const matchId = (v.id || '').toLowerCase().includes(q);

      return (
        matchName ||
        matchSignatory ||
        matchEmail ||
        matchPhone ||
        matchCity ||
        matchPan ||
        matchAadhaar ||
        matchBankAcc ||
        matchId
      );
    });
  }, [approvedVendorsList, search]);

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Statutory Compliance & Legal Ledger
            </span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight flex items-center gap-2">
            <span>Approve KYC</span>
            <span className="text-sm font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {approvedVendorsList.length} Approved
            </span>
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Verified vendors with approved PAN card, Aadhaar documentation, and verified settlement bank details.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={loadApprovedVendors}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Refresh verified KYC ledger"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'
              }`}
            />
            <span>Refresh</span>
          </button>
          <Link
            to="/admin/vendors"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
            <span>Return to All Vendors</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search approved vendors by name, signatory, PAN, Aadhaar, bank..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
          />
        </div>

        {/* Removed non-approved options: only shows Approved status */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs font-bold text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>KYC Status: Approved ({approvedVendorsList.length})</span>
          </div>
        </div>
      </div>

      {/* Submissions List Table */}
      <TableComponent variant="admin" minWidth="1050px">
        <thead className="bg-[#F8FAFC] border-b border-stone-200/90 text-slate-700 uppercase tracking-wider text-[10.5px] font-bold">
          <tr>
            <th className="py-4 px-5 min-w-[240px]">Vendor & Store</th>
            <th className="py-4 px-5 min-w-[170px]">Signatory Representative</th>
            <th className="py-4 px-5 min-w-[280px]">Statutory KYC Details</th>
            <th className="py-4 px-5 min-w-[130px]">Operating Hub</th>
            <th className="py-4 px-5 text-center min-w-[110px]">KYC Status</th>
            <th className="py-4 px-5 text-center min-w-[130px]">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 font-sans">
          {filteredVendors.length === 0 ? (
            <tr>
              <td colSpan="6" className="py-16 text-center">
                <div className="max-w-md mx-auto text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                    <FileCheck className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    No approved vendors yet.
                  </p>
                  <p className="text-xs text-slate-500">
                    Approve vendors from All Vendors → Pending KYC. Once approved, they will appear here with full compliance records.
                  </p>
                  <div className="pt-2">
                    <Link
                      to="/admin/vendors?status=pending-kyc"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF5A00] text-white text-xs font-bold rounded-xl hover:bg-black transition-colors shadow-2xs"
                    >
                      <span>Go to Pending KYC</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-black text-[10px]">
                        {metrics.pendingKyc}
                      </span>
                    </Link>
                  </div>
                </div>
              </td>
            </tr>
          ) : (
            filteredVendors.map((v) => (
              <tr
                key={v.id}
                className="hover:bg-[#FAF9F7]/90 transition-colors"
              >
                {/* Vendor & Store */}
                <td className="py-3.5 px-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FF5A00] text-[#D4AF37] border border-[#D4AF37]/30 flex items-center justify-center font-bold text-xs shrink-0">
                      {v.initials}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-sm font-sans">
                        {v.companyName}
                      </p>
                      <p className="text-[11px] text-slate-400 font-normal">
                        {v.category}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Signatory Representative */}
                <td className="py-3.5 px-5">
                  <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{v.signatory}</span>
                  </p>
                  {v.email && (
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                      {v.email}
                    </p>
                  )}
                  {v.phone && (
                    <p className="text-[11px] text-slate-400 font-mono">
                      {v.phone}
                    </p>
                  )}
                </td>

                {/* Statutory KYC Details */}
                <td className="py-3.5 px-5">
                  <div className="flex flex-wrap gap-1.5 items-center">
                    {/* PAN Badge */}
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold ${
                        v.panNumber && v.panNumber !== '-'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-stone-100 text-slate-400'
                      }`}
                      title={v.panNumber && v.panNumber !== '-' ? `PAN: ${v.panNumber}` : 'PAN'}
                    >
                      <CreditCard className="w-3 h-3" />
                      <span>{v.panNumber && v.panNumber !== '-' ? v.panNumber : 'PAN'}</span>
                    </span>

                    {/* Aadhaar Badge */}
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold ${
                        v.aadharNumber && v.aadharNumber !== '-'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-stone-100 text-slate-400'
                      }`}
                      title={v.aadharNumber && v.aadharNumber !== '-' ? `Aadhaar: ${v.aadharNumber}` : 'Aadhaar'}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>{v.aadharNumber && v.aadharNumber !== '-' ? formatAadhaar(v.aadharNumber) : 'Aadhaar'}</span>
                    </span>

                    {/* Bank Badge */}
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        v.bankDetails?.accountNumber && v.bankDetails.accountNumber !== '-'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-stone-100 text-slate-400'
                      }`}
                      title={
                        v.bankDetails?.accountNumber && v.bankDetails.accountNumber !== '-'
                          ? `A/C: ${v.bankDetails.accountNumber} (${v.bankDetails.ifscCode})`
                          : 'Bank Details'
                      }
                    >
                      <Building2 className="w-3 h-3" />
                      <span>{v.bankDetails?.bankName && v.bankDetails.bankName !== '-' ? v.bankDetails.bankName : 'Bank'}</span>
                    </span>
                  </div>
                </td>

                {/* Operating Hub */}
                <td className="py-3.5 px-5">
                  <p className="text-xs font-semibold text-slate-800">
                    {v.city}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {v.state} {v.pincode ? `• ${v.pincode}` : ''}
                  </p>
                </td>

                {/* Status: Always Approved here */}
                <td className="py-3.5 px-5 text-center">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Approved</span>
                  </span>
                </td>

                {/* Actions: View-only Inspect */}
                <td className="py-3.5 px-5 text-center whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setInspectVendor(v)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer font-sans"
                    title="Inspect approved KYC dossier in view-only mode"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Inspect</span>
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </TableComponent>

      {/* Reusable KYC Dossier Modal in view-only mode (readOnly={true}) */}
      {inspectVendor && (
        <KycReviewDossierModal
          key={`approve-kyc-${inspectVendor._id || inspectVendor.id}`}
          vendor={inspectVendor}
          readOnly={true}
          title="Verified Statutory KYC Dossier"
          onClose={() => setInspectVendor(null)}
        />
      )}
    </div>
  );
};

export default ApproveKYC;
