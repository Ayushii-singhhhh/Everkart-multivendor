// src/components/admin/KycReviewDossierModal.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ShieldCheck,
  CreditCard,
  Building2,
  QrCode,
  ZoomIn,
  Copy,
  Check,
  CheckCircle,
  AlertTriangle,
  Clock,
  FileText,
  Loader2,
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '../../redux/admin/adminApi';
import { toast } from '../../context/ToastContext';
import { FILE_BASE_URL } from '../../utils/constants';

/**
 * Resolves local, relative, tunnel, or Cloudinary/S3 image URLs safely.
 */
const resolveImageUrl = (img) => {
  if (!img) return null;
  if (typeof img === 'object' && img.url) {
    return resolveImageUrl(img.url);
  }
  if (typeof img !== 'string') return null;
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
  return `${FILE_BASE_URL}${cleanPath}`;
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

export const KycReviewDossierModal = ({
  vendor,
  onClose,
  readOnly = false,
  title,
  onApproveAll,
  onRejectAll,
  onApproveDoc,
  onRejectDoc,
  actionInProgress,
}) => {
  const [liveVendor, setLiveVendor] = useState(vendor || {});
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [previewImage, setPreviewImage] = useState(null); // { url, title, sub }
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectDocType, setRejectDocType] = useState('all');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Always reset liveVendor if the vendor prop changes
  useEffect(() => {
    setLiveVendor(vendor || {});
  }, [vendor]);

  // Fetch full details from backend and sync with vendor-specific local caches on mount / vendor change
  useEffect(() => {
    if (!vendor) return;

    let isMounted = true;
    const vId = String(vendor.id || vendor._id || '').trim();
    const vEmail = String(vendor.email || vendor.vendorEmail || '').toLowerCase().trim();

    // Query remote server for deep vendor record and KYC requests queue purely from API
    const syncFromRemote = async () => {
      setIsSyncingLive(true);
      try {
        const promises = [];

        // Fetch vendor by ID
        if (vId && vId.length > 5) {
          promises.push(
            adminApi.getVendorById(vId).then((res) => {
              const fullVendor = res?.data?.vendor || res?.data?.data || res?.data || res;
              return { type: 'vendor', data: fullVendor };
            }).catch(() => null)
          );
        }

        // Fetch pending KYC requests
        promises.push(
          adminApi.getKycRequests().then((res) => {
            const list = res?.data?.items || res?.data?.requests || res?.data || res || [];
            return { type: 'kycRequests', data: Array.isArray(list) ? list : [] };
          }).catch(() => null)
        );

        const results = await Promise.allSettled(promises);
        if (!isMounted) return;

        results.forEach((res) => {
          if (res.status !== 'fulfilled' || !res.value) return;
          const { type, data } = res.value;

          if (type === 'vendor' && data && typeof data === 'object') {
            const returnedId = String(data._id || data.id || data.vendor?._id || data.vendor?.id || '').trim();
            // Verify this data really belongs to the vendor we requested
            if (!vId || !returnedId || returnedId === vId) {
              setLiveVendor((prev) => {
                const kycObj = data.kyc || data.vendor?.kyc || prev.kyc || {};
                const bankObj = data.bank || data.bankDetails || kycObj.bank || kycObj.bankDetails || prev.bankDetails || prev.bank || {};
                const panObj = data.pan || kycObj.pan || {};
                const aadharObj = data.aadhar || kycObj.aadhar || {};
                const qrObj = data.qr || kycObj.qr || {};

                return {
                  ...prev,
                  ...data,
                  kyc: {
                    ...(prev.kyc || {}),
                    ...kycObj,
                    bank: bankObj,
                    pan: panObj,
                    aadhar: aadharObj,
                    qr: qrObj,
                  },
                  bank: bankObj,
                  bankDetails: bankObj,
                  panNumber: panObj.number || panObj.panNumber || data.panNumber || kycObj.panNumber || prev.panNumber,
                  panImage: panObj.image?.url || panObj.image || panObj.url || data.panImage || kycObj.panImage || prev.panImage,
                  aadharNumber: aadharObj.number || aadharObj.aadharNumber || data.aadharNumber || kycObj.aadharNumber || prev.aadharNumber,
                  aadharImage: aadharObj.image?.url || aadharObj.image || aadharObj.url || data.aadharImage || kycObj.aadharImage || prev.aadharImage,
                  aadharBackImage: aadharObj.backImage?.url || aadharObj.backImage || aadharObj.backUrl || data.aadharBackImage || kycObj.aadharBackImage || prev.aadharBackImage,
                  qrCode: qrObj.image?.url || qrObj.image || qrObj.url || data.qrCode || kycObj.qrCode || prev.qrCode,
                  upiId: bankObj.upiId || qrObj.upiId || data.upiId || kycObj.upiId || prev.upiId,
                };
              });
            }
          }

          if (type === 'kycRequests' && Array.isArray(data)) {
            // Strictly match by vendor ID or verified email. NEVER match by company name or empty strings!
            const match = data.find((k) => {
              const kId = String(k.vendorId?._id || k.vendorId?.id || k.vendorId || k.vendor || k._id || k.id || '').trim();
              const kEmail = String(k.email || k.vendorEmail || k.vendorId?.email || '').toLowerCase().trim();
              if (vId && kId && kId === vId) return true;
              if (vEmail && vEmail !== '-' && kEmail && kEmail === vEmail) return true;
              return false;
            });

            if (match) {
              setLiveVendor((prev) => {
                const kycObj = match.kyc || prev.kyc || {};
                const bankObj = match.bank || match.bankDetails || kycObj.bank || kycObj.bankDetails || prev.bankDetails || prev.bank || {};
                const panObj = match.pan || kycObj.pan || {};
                const aadharObj = match.aadhar || kycObj.aadhar || {};
                const qrObj = match.qr || kycObj.qr || {};

                return {
                  ...prev,
                  kyc: {
                    ...(prev.kyc || {}),
                    ...kycObj,
                    bank: bankObj,
                    pan: panObj,
                    aadhar: aadharObj,
                    qr: qrObj,
                  },
                  bank: bankObj,
                  bankDetails: bankObj,
                  panNumber: match.panNumber || panObj.number || panObj.panNumber || kycObj.panNumber || prev.panNumber,
                  panImage: match.panImage || panObj.image?.url || panObj.image || match.documentUrl || prev.panImage,
                  aadharNumber: match.aadharNumber || aadharObj.number || aadharObj.aadharNumber || kycObj.aadharNumber || prev.aadharNumber,
                  aadharImage: match.aadharImage || aadharObj.image?.url || aadharObj.image || match.aadharFrontImage || prev.aadharImage,
                  aadharBackImage: match.aadharBackImage || aadharObj.backImage?.url || aadharObj.backImage || prev.aadharBackImage,
                  qrCode: match.qrCode || qrObj.image?.url || qrObj.image || prev.qrCode,
                  upiId: bankObj.upiId || qrObj.upiId || match.upiId || kycObj.upiId || prev.upiId,
                };
              });
            }
          }
        });
      } catch (err) {
        console.warn('Could not sync deep KYC record:', err);
      } finally {
        if (isMounted) setIsSyncingLive(false);
      }
    };

    syncFromRemote();

    return () => {
      isMounted = false;
    };
  }, [vendor]);

  if (!vendor) return null;

  const copyToClipboard = (text, fieldName) => {
    if (!text || text === '-') return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied to clipboard.`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Safe property extraction from live vendor
  const companyName = liveVendor.companyName || liveVendor.name || liveVendor.vendorName || vendor.companyName || '-';
  const signatory = liveVendor.signatory || liveVendor.vendorName || liveVendor.applicantName || vendor.signatory || '-';
  const email = liveVendor.email || liveVendor.vendorEmail || vendor.email || '-';
  const phone = liveVendor.phone || liveVendor.vendorPhone || vendor.phone || '-';
  const city = liveVendor.city || liveVendor.address?.city || liveVendor.location?.city || vendor.city || '-';
  const state = liveVendor.state || liveVendor.address?.state || liveVendor.location?.state || vendor.state || '-';

  const kyc = liveVendor.kyc || vendor.kyc || {};
  const bank =
    liveVendor.bank ||
    liveVendor.bankDetails ||
    kyc.bank ||
    kyc.bankDetails ||
    vendor.bank ||
    vendor.bankDetails ||
    {};

  // PAN resolution across all property variants
  const panNumber =
    liveVendor.panNumber ||
    kyc.panNumber ||
    kyc.pan?.number ||
    kyc.pan?.panNumber ||
    liveVendor.panCardNumber ||
    kyc.panCardNumber ||
    liveVendor.pan ||
    vendor.panNumber ||
    '-';

  const panImage =
    liveVendor.panImage ||
    kyc.panImage ||
    kyc.pan?.image?.url ||
    kyc.pan?.image ||
    kyc.pan?.url ||
    kyc.pan?.documentUrl ||
    liveVendor.panUrl ||
    kyc.panUrl ||
    liveVendor.panDocument ||
    vendor.panImage ||
    (liveVendor.docType === 'pan' ? liveVendor.documentUrl || liveVendor.url : null);

  // Aadhaar resolution across all property variants
  const aadharNumber =
    liveVendor.aadharNumber ||
    kyc.aadharNumber ||
    kyc.aadhar?.number ||
    kyc.aadhar?.aadharNumber ||
    liveVendor.aadharCardNumber ||
    kyc.aadhaarNumber ||
    liveVendor.aadhaarNumber ||
    liveVendor.aadhaar ||
    vendor.aadharNumber ||
    '-';

  const aadharImage =
    liveVendor.aadharImage ||
    liveVendor.aadharFrontImage ||
    kyc.aadharImage ||
    kyc.aadharFrontImage ||
    kyc.aadhar?.image?.url ||
    kyc.aadhar?.image ||
    kyc.aadhar?.url ||
    kyc.aadhar?.documentUrl ||
    liveVendor.aadharUrl ||
    kyc.aadharUrl ||
    vendor.aadharImage ||
    (liveVendor.docType === 'aadhar' ? liveVendor.documentUrl || liveVendor.url : null);

  const aadharBackImage =
    liveVendor.aadharBackImage ||
    kyc.aadharBackImage ||
    kyc.aadhar?.backImage?.url ||
    kyc.aadhar?.backImage ||
    kyc.aadhar?.backUrl ||
    liveVendor.aadharBackUrl ||
    vendor.aadharBackImage ||
    null;

  // QR resolution
  const qrCode =
    liveVendor.qrCode ||
    kyc.qrCode ||
    kyc.qr?.image?.url ||
    kyc.qr?.image ||
    kyc.qr?.url ||
    vendor.qrCode ||
    (liveVendor.docType === 'qr' ? liveVendor.documentUrl || liveVendor.url : null);

  // UPI ID resolution strictly from API data
  const upiId =
    bank.upiId ||
    kyc.qr?.upiId ||
    kyc.bank?.upiId ||
    kyc.upiId ||
    liveVendor.upiId ||
    vendor.upiId ||
    vendor.bankDetails?.upiId ||
    '';

  // Bank resolution across all property variants
  const bankDetails = {
    accountHolderName:
      bank.accountHolderName ||
      bank.holderName ||
      bank.name ||
      liveVendor.accountHolderName ||
      liveVendor.bank?.accountHolderName ||
      liveVendor.bankDetails?.accountHolderName ||
      kyc.accountHolderName ||
      kyc.bank?.accountHolderName ||
      kyc.bank?.holderName ||
      vendor.bankDetails?.accountHolderName ||
      vendor.bank?.accountHolderName ||
      '-',
    accountNumber:
      bank.accountNumber ||
      bank.accNumber ||
      bank.bankAccountNumber ||
      liveVendor.accountNumber ||
      liveVendor.bank?.accountNumber ||
      liveVendor.bankDetails?.accountNumber ||
      kyc.accountNumber ||
      kyc.bank?.accountNumber ||
      vendor.bankDetails?.accountNumber ||
      vendor.bank?.accountNumber ||
      '-',
    ifscCode:
      bank.ifscCode ||
      bank.ifsc ||
      liveVendor.ifscCode ||
      liveVendor.bank?.ifscCode ||
      liveVendor.bank?.ifsc ||
      liveVendor.bankDetails?.ifscCode ||
      kyc.ifscCode ||
      kyc.bank?.ifscCode ||
      kyc.bank?.ifsc ||
      vendor.bankDetails?.ifscCode ||
      vendor.bank?.ifscCode ||
      '-',
    bankName:
      bank.bankName ||
      bank.bank ||
      liveVendor.bankName ||
      liveVendor.bank?.bankName ||
      liveVendor.bankDetails?.bankName ||
      kyc.bankName ||
      kyc.bank?.bankName ||
      vendor.bankDetails?.bankName ||
      vendor.bank?.bankName ||
      '-',
  };

  // PAN Upload & Status
  const hasPanUploaded = Boolean(resolveImageUrl(panImage) || (panNumber && panNumber !== '-'));
  const panStatus = String(
    liveVendor.panStatus ||
    kyc.pan?.status ||
    kyc.panStatus ||
    (liveVendor.docType === 'pan' ? liveVendor.status : '') ||
    (liveVendor.isPanApproved ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isPanApproved = panStatus === 'approved' || panStatus === 'verified' || liveVendor.isPanApproved === true;
  const isPanRejected = !isPanApproved && (panStatus === 'rejected' || liveVendor.panStatus === 'rejected');

  // Aadhaar Upload & Status
  const hasAadharUploaded = Boolean(
    resolveImageUrl(aadharImage) ||
    resolveImageUrl(aadharBackImage) ||
    (aadharNumber && aadharNumber !== '-')
  );
  const aadharStatus = String(
    liveVendor.aadharStatus ||
    kyc.aadhar?.status ||
    kyc.aadharStatus ||
    (liveVendor.docType === 'aadhar' ? liveVendor.status : '') ||
    (liveVendor.isAadharApproved ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isAadharApproved = aadharStatus === 'approved' || aadharStatus === 'verified' || liveVendor.isAadharApproved === true;
  const isAadharRejected = !isAadharApproved && (aadharStatus === 'rejected' || liveVendor.aadharStatus === 'rejected');

  // Bank Upload & Status
  const hasBankUploaded = Boolean(
    (bankDetails.accountNumber && bankDetails.accountNumber !== '-') ||
    (bankDetails.accountHolderName && bankDetails.accountHolderName !== '-') ||
    (bankDetails.ifscCode && bankDetails.ifscCode !== '-')
  );
  const bankStatus = String(
    liveVendor.bankStatus ||
    kyc.bank?.status ||
    bank.status ||
    (liveVendor.docType === 'bank' ? liveVendor.status : '') ||
    (liveVendor.isBankApproved ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isBankApproved = bankStatus === 'approved' || bankStatus === 'verified' || liveVendor.isBankApproved === true;
  const isBankRejected = !isBankApproved && (bankStatus === 'rejected' || liveVendor.bankStatus === 'rejected');

  // QR / UPI Upload & Status
  const hasQrUploaded = Boolean(resolveImageUrl(qrCode) || (upiId && upiId.trim() !== ''));
  const qrStatus = String(
    liveVendor.qrStatus ||
    kyc.qr?.status ||
    kyc.qrStatus ||
    (liveVendor.docType === 'qr' ? liveVendor.status : '') ||
    (liveVendor.isQrApproved ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isQrApproved = qrStatus === 'approved' || qrStatus === 'verified' || liveVendor.isQrApproved === true;
  const isQrRejected = !isQrApproved && (qrStatus === 'rejected' || liveVendor.qrStatus === 'rejected');

  const isApproved =
    liveVendor.isKycApproved ||
    liveVendor.kycStatus === 'Verified' ||
    liveVendor.kycStatus === 'approved' ||
    (isPanApproved && isBankApproved);

  const isRejected =
    !isApproved &&
    (liveVendor.isKycRejected ||
      liveVendor.kycStatus === 'Rejected' ||
      liveVendor.kycStatus === 'rejected' ||
      isBankRejected ||
      isPanRejected ||
      isAadharRejected ||
      isQrRejected);

  const handleOpenReject = (docType = 'all') => {
    setRejectDocType(docType);
    setRejectReason('');
    setRejectError('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectError('Rejection reason is required.');
      return;
    }
    if (trimmed.length < 10) {
      setRejectError('Rejection reason must be at least 10 characters.');
      return;
    }
    setRejectError('');
    if (rejectDocType === 'all' && onRejectAll) {
      await onRejectAll(liveVendor, trimmed);
    } else if (onRejectDoc) {
      await onRejectDoc(liveVendor, rejectDocType, trimmed);
    }
    setRejectModalOpen(false);
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] my-auto flex flex-col shadow-2xl border border-stone-200/90 font-sans overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 pb-3.5 shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF5A00] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base leading-tight">
                  {companyName}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${isApproved
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : isRejected
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                >
                  {isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending Verification'}
                </span>
                {readOnly && (
                  <span className="px-2 py-0.5 rounded-md text-[9.5px] font-semibold bg-stone-100 text-slate-600">
                    View-Only
                  </span>
                )}
                {isSyncingLive && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-medium bg-blue-50 text-blue-700">
                    <Loader2 className="w-2.5 h-2.5 animate-spin text-blue-600" />
                    <span>Syncing proofs...</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {title || 'Statutory KYC Compliance Verification Dossier'} • Signatory: {signatory}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Scroll Body */}
        <div className="p-4 sm:p-6 space-y-4 text-xs font-sans overflow-y-auto flex-1 bg-[#FAF9F7]/40">
          {/* 1. Registration & Contact Credentials */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs">
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <span>Vendor Registration & Contact Credentials</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Company Name</span>
                <span className="font-bold text-slate-900 text-xs block mt-0.5">{companyName}</span>
              </div>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Signatory Representative</span>
                <span className="font-bold text-slate-900 text-xs block mt-0.5">{signatory}</span>
              </div>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Email</span>
                <span className="font-medium text-slate-800 text-xs block mt-0.5 truncate" title={email}>
                  {email}
                </span>
              </div>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Mobile & Hub</span>
                <span className="font-medium text-slate-800 text-xs block mt-0.5">
                  {phone} • {city}, {state}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Permanent Account Number (PAN Card) */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                    Permanent Account Number (PAN Card)
                  </h4>
                  <p className="text-[11px] text-slate-400">Statutory Tax Identification Document</p>
                </div>
              </div>

              {!readOnly && (
                <div className="flex items-center gap-2">
                  {isPanApproved ? (
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1.5 shadow-2xs">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                      <span>Approved</span>
                    </span>
                  ) : !hasPanUploaded ? (
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-stone-100 text-slate-500 border border-stone-200 inline-flex items-center">
                        Not Uploaded
                      </span>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve PAN</span>
                      </button>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject PAN</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {isPanRejected && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 inline-flex items-center gap-1 mr-1">
                          <X className="w-3 h-3 text-rose-600" />
                          <span>Rejected</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onApproveDoc && onApproveDoc(liveVendor, 'pan')}
                        disabled={actionInProgress === 'approve-pan'}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve PAN</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenReject('pan')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject PAN</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">PAN Card Number</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-base font-extrabold text-slate-900 tracking-wider">
                    {panNumber}
                  </span>
                  {panNumber !== '-' && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(panNumber, 'PAN Number')}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-white transition-colors cursor-pointer"
                      title="Copy PAN"
                    >
                      {copiedField === 'PAN Number' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
                <span className="text-[10.5px] text-slate-400 mt-1 block">
                  Must match 10-character Indian alphanumeric format (e.g. ABCDE1234F).
                </span>
              </div>

              <div className="md:col-span-2">
                {resolveImageUrl(panImage) ? (
                  <div className="relative group rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 max-h-48 flex items-center justify-center">
                    <img
                      src={resolveImageUrl(panImage)}
                      alt="PAN Card Scan"
                      className="w-full max-h-48 object-contain cursor-pointer transition-transform group-hover:scale-102"
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(panImage),
                          title: `PAN Card Scan — ${companyName}`,
                          sub: `PAN: ${panNumber}`,
                        })
                      }
                    />
                    <div
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(panImage),
                          title: `PAN Card Scan — ${companyName}`,
                          sub: `PAN: ${panNumber}`,
                        })
                      }
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 text-white font-semibold transition-opacity cursor-pointer text-xs"
                    >
                      <ZoomIn className="w-4 h-4" />
                      <span>Click to Zoom Scan</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200 text-slate-400 font-medium">
                    No PAN card scan image uploaded
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Aadhaar Verification Section */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                    Aadhaar Identity Proof (National ID)
                  </h4>
                  <p className="text-[11px] text-slate-400">12-Digit Statutory Resident Identification</p>
                </div>
              </div>

              {!readOnly && (
                <div className="flex items-center gap-2">
                  {isAadharApproved ? (
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1.5 shadow-2xs">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                      <span>Approved</span>
                    </span>
                  ) : !hasAadharUploaded ? (
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-stone-100 text-slate-500 border border-stone-200 inline-flex items-center">
                        Not Uploaded
                      </span>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve Aadhaar</span>
                      </button>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject Aadhaar</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {isAadharRejected && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 inline-flex items-center gap-1 mr-1">
                          <X className="w-3 h-3 text-rose-600" />
                          <span>Rejected</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onApproveDoc && onApproveDoc(liveVendor, 'aadhar')}
                        disabled={actionInProgress === 'approve-aadhar'}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve Aadhaar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenReject('aadhar')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject Aadhaar</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Aadhaar Card Number</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-base font-extrabold text-slate-900 tracking-wider">
                    {formatAadhaar(aadharNumber)}
                  </span>
                  {aadharNumber !== '-' && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(aadharNumber, 'Aadhaar Number')}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-white transition-colors cursor-pointer"
                      title="Copy Aadhaar"
                    >
                      {copiedField === 'Aadhaar Number' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
                <span className="text-[10.5px] text-slate-400 mt-1 block">
                  Standard 12-digit Indian national unique identifier.
                </span>
              </div>

              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {resolveImageUrl(aadharImage) ? (
                  <div className="relative group rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 max-h-48 flex items-center justify-center">
                    <img
                      src={resolveImageUrl(aadharImage)}
                      alt="Aadhaar Front Scan"
                      className="w-full max-h-48 object-contain cursor-pointer transition-transform group-hover:scale-102"
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(aadharImage),
                          title: `Aadhaar Front — ${companyName}`,
                          sub: `Aadhaar: ${formatAadhaar(aadharNumber)}`,
                        })
                      }
                    />
                    <div
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(aadharImage),
                          title: `Aadhaar Front — ${companyName}`,
                          sub: `Aadhaar: ${formatAadhaar(aadharNumber)}`,
                        })
                      }
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 text-white font-semibold transition-opacity cursor-pointer text-xs"
                    >
                      <ZoomIn className="w-4 h-4" />
                      <span>Aadhaar Front</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200 text-slate-400 font-medium">
                    No Aadhaar front scan uploaded
                  </div>
                )}

                {resolveImageUrl(aadharBackImage) ? (
                  <div className="relative group rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 max-h-48 flex items-center justify-center">
                    <img
                      src={resolveImageUrl(aadharBackImage)}
                      alt="Aadhaar Back Scan"
                      className="w-full max-h-48 object-contain cursor-pointer transition-transform group-hover:scale-102"
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(aadharBackImage),
                          title: `Aadhaar Back — ${companyName}`,
                          sub: `Aadhaar: ${formatAadhaar(aadharNumber)}`,
                        })
                      }
                    />
                    <div
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(aadharBackImage),
                          title: `Aadhaar Back — ${companyName}`,
                          sub: `Aadhaar: ${formatAadhaar(aadharNumber)}`,
                        })
                      }
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 text-white font-semibold transition-opacity cursor-pointer text-xs"
                    >
                      <ZoomIn className="w-4 h-4" />
                      <span>Aadhaar Back</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200 text-slate-400 font-medium">
                    No Aadhaar back scan uploaded
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4. Settlement Bank Account Details */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                    Settlement Bank Account Destination
                  </h4>
                  <p className="text-[11px] text-slate-400">Destination for Automated RTGS / NEFT Merchant Payouts</p>
                </div>
              </div>

              {!readOnly && (
                <div className="flex items-center gap-2">
                  {isBankApproved ? (
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1.5 shadow-2xs">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                      <span>Approved</span>
                    </span>
                  ) : !hasBankUploaded ? (
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-stone-100 text-slate-500 border border-stone-200 inline-flex items-center">
                        Not Uploaded
                      </span>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve Bank</span>
                      </button>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject Bank</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {isBankRejected && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 inline-flex items-center gap-1 mr-1">
                          <X className="w-3 h-3 text-rose-600" />
                          <span>Rejected</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onApproveDoc && onApproveDoc(liveVendor, 'bank')}
                        disabled={actionInProgress === 'approve-bank'}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve Bank</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenReject('bank')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject Bank</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {isBankRejected && (liveVendor.bank?.rejectionReason || kyc.bank?.rejectionReason || liveVendor.bankRejectionReason) && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span><strong>Rejection Reason:</strong> &ldquo;{liveVendor.bank?.rejectionReason || kyc.bank?.rejectionReason || liveVendor.bankRejectionReason}&rdquo;</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Account Holder Name</span>
                <span className="font-bold text-slate-900 text-xs block mt-1">
                  {bankDetails.accountHolderName}
                </span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Bank Account Number</span>
                <span className="font-mono font-bold text-slate-900 text-xs block mt-1 tracking-wide">
                  {bankDetails.accountNumber}
                </span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Bank IFSC Code</span>
                <span className="font-mono font-bold text-slate-900 text-xs block mt-1 tracking-wider uppercase">
                  {bankDetails.ifscCode}
                </span>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Bank Name</span>
                <span className="font-semibold text-slate-900 text-xs block mt-1 truncate" title={bankDetails.bankName}>
                  {bankDetails.bankName}
                </span>
              </div>
            </div>
          </div>

          {/* 5. UPI QR / Cheque Verification */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                    UPI QR / Cheque Verification
                  </h4>
                  <p className="text-[11px] text-slate-400">Instant UPI Settlement & Cancelled Cheque</p>
                </div>
              </div>

              {!readOnly && (
                <div className="flex items-center gap-2">
                  {isQrApproved ? (
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1.5 shadow-2xs">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                      <span>Approved</span>
                    </span>
                  ) : !hasQrUploaded ? (
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-stone-100 text-slate-500 border border-stone-200 inline-flex items-center">
                        Not Uploaded
                      </span>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve UPI / QR</span>
                      </button>
                      <button
                        type="button"
                        disabled
                        title="Document not uploaded"
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-slate-400 border border-stone-200 inline-flex items-center gap-1 cursor-not-allowed opacity-60"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject UPI / QR</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {isQrRejected && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 inline-flex items-center gap-1 mr-1">
                          <X className="w-3 h-3 text-rose-600" />
                          <span>Rejected</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onApproveDoc && onApproveDoc(liveVendor, 'qr')}
                        disabled={actionInProgress === 'approve-qr'}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve UPI / QR</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenReject('qr')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject UPI / QR</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {isQrRejected && (liveVendor.qr?.rejectionReason || kyc.qr?.rejectionReason || liveVendor.qrRejectionReason) && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span><strong>Rejection Reason:</strong> &ldquo;{liveVendor.qr?.rejectionReason || kyc.qr?.rejectionReason || liveVendor.qrRejectionReason}&rdquo;</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">UPI ID / Virtual Address</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-xs font-extrabold text-[#0F766E] bg-[#E6F7F6] px-2.5 py-1 rounded-md border border-[#D0F2EF] tracking-wide break-all">
                    {upiId || '-'}
                  </span>
                  {upiId && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(upiId, 'UPI ID')}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-white transition-colors cursor-pointer shrink-0 ml-1.5"
                      title="Copy UPI ID"
                    >
                      {copiedField === 'UPI ID' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
                <span className="text-[10.5px] text-slate-400 mt-1.5 block">
                  Direct UPI destination for fast escrow disbursement.
                </span>
              </div>

              <div className="md:col-span-2">
                {resolveImageUrl(qrCode) ? (
                  <div className="relative group rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 max-h-48 flex items-center justify-center p-2">
                    <img
                      src={resolveImageUrl(qrCode)}
                      alt="UPI QR Code Proof"
                      className="max-h-44 max-w-full object-contain cursor-pointer transition-transform group-hover:scale-102"
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(qrCode),
                          title: `UPI QR Code Proof — ${companyName}`,
                          sub: upiId ? `UPI ID: ${upiId}` : `Status: ${qrStatus.toUpperCase()}`,
                        })
                      }
                    />
                    <div
                      onClick={() =>
                        setPreviewImage({
                          url: resolveImageUrl(qrCode),
                          title: `UPI QR Code Proof — ${companyName}`,
                          sub: upiId ? `UPI ID: ${upiId}` : `Status: ${qrStatus.toUpperCase()}`,
                        })
                      }
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 text-white font-semibold transition-opacity cursor-pointer text-xs"
                    >
                      <ZoomIn className="w-4 h-4" />
                      <span>Zoom QR Proof</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200 text-slate-400 font-medium">
                    No UPI QR code uploaded
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Master Actions */}
        <div className="px-5 py-3.5 border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 font-sans shrink-0 bg-white">
          <div className="text-[11px] text-slate-400 font-medium">
            Approved KYC unlocks luxury catalog publishing and merchant payout settlements.
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 cursor-pointer font-sans transition-colors"
            >
              Close Dossier
            </button>

            {!readOnly && (
              <>
                {!isRejected && (
                  <button
                    type="button"
                    onClick={() => handleOpenReject('all')}
                    disabled={actionInProgress === 'reject'}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer font-sans transition-colors"
                  >
                    Reject Dossier
                  </button>
                )}

                {!isApproved && (
                  <button
                    type="button"
                    onClick={() => onApproveAll && onApproveAll(liveVendor)}
                    disabled={actionInProgress === 'approve-all'}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-[#FF5A00] hover:bg-black text-white shadow-xs inline-flex items-center gap-2 cursor-pointer font-sans transition-all active:scale-95"
                  >
                    {actionInProgress === 'approve-all' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Approving...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-3.5 h-3.5 text-amber-400" />
                        <span>Approve Entire Dossier</span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Scanned Documents */}
      {previewImage &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 font-sans animate-in fade-in duration-150"
            onClick={() => setPreviewImage(null)}
          >
            <div
              className="relative max-w-4xl w-full max-h-[90vh] flex flex-col bg-stone-900 rounded-2xl overflow-hidden shadow-2xl border border-stone-800"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-stone-800 bg-stone-950/80">
                <div>
                  <h3 className="font-bold text-white text-sm">
                    {previewImage.title}
                  </h3>
                  {previewImage.sub && (
                    <p className="text-xs text-amber-400 font-mono mt-0.5">
                      {previewImage.sub}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={previewImage.url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-slate-300 hover:text-white transition-colors"
                    title="Open original scan in new tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewImage(null)}
                    className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 flex-1 flex items-center justify-center overflow-auto bg-black/40 min-h-[300px] max-h-[75vh]">
                <img
                  src={previewImage.url}
                  alt={previewImage.title}
                  className="max-h-[70vh] max-w-full object-contain rounded-lg"
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mandatory Statutory Rejection Reason Modal */}
      {rejectModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 font-sans animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-stone-200 space-y-4 font-sans">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Reject {rejectDocType.toUpperCase()} Dossier
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Provide the official legal compliance reason for {companyName}. This will be communicated to the merchant to submit corrected proofs.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Official Rejection Explanation <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => {
                    setRejectReason(e.target.value);
                    if (rejectError && e.target.value.trim().length >= 10) {
                      setRejectError('');
                    }
                  }}
                  placeholder="e.g. PAN document illegible / Name mismatch with signatory / Cancelled cheque does not clearly display IFSC code..."
                  className={`w-full p-3 text-xs bg-stone-50 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 font-sans transition-all ${rejectError
                      ? 'border-rose-400 focus:ring-rose-500/20'
                      : 'border-stone-200 focus:ring-stone-400/20'
                    }`}
                />
                {rejectError ? (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">{rejectError}</p>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                    <span>Minimum 10 characters required</span>
                    <span className={rejectReason.trim().length >= 10 ? 'text-emerald-600 font-semibold' : ''}>
                      {rejectReason.trim().length} / 10
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-stone-100 hover:bg-stone-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  disabled={rejectReason.trim().length < 10 || Boolean(actionInProgress)}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl cursor-pointer shadow-xs"
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>,
    document.body
  );
};

export default KycReviewDossierModal;
