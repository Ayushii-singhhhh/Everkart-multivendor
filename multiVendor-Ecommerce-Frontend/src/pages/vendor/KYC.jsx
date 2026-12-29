// src/pages/vendor/KYC.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchVendorProfile, fetchVendorKYC, submitVendorKYC, updateVendorKYC } from '../../redux/vendor/vendorSlice';
import { toast } from '../../context/ToastContext';
import { FILE_BASE_URL } from '../../utils/constants';
import { KycAutofillUploadField } from '../../components/common/KycAutofillUploadField';
import {
  ShieldCheck,
  CreditCard,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  X,
  UploadCloud,
  RotateCcw,
  AlertCircle,
  Eye,
  ZoomIn,
  Building2,
  QrCode,
  ArrowRight,
  ExternalLink,
  Copy,
  Check,
  FileText,
  Download,
} from 'lucide-react';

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

export const VendorKYC = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const profile = useAppSelector((state) => state.vendor?.profile);
  const kyc = useAppSelector((state) => state.vendor?.kyc);

  const [showKYCModal, setShowKYCModal] = useState(false);
  const [previewImage, setPreviewImage] = useState(null); // { url, title, sub, isPdf, fileName }
  const [imageLoadError, setImageLoadError] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const openDocumentPreview = (url, title, sub, attachedFile) => {
    let resolvedUrl = url;
    const fileName =
      attachedFile?.name ||
      (typeof url === 'string' && !url.startsWith('data:') ? url.split('/').pop().split('?')[0] : '');

    const isPdfDoc = Boolean(
      attachedFile?.type === 'application/pdf' ||
      fileName.toLowerCase().endsWith('.pdf') ||
      (typeof url === 'string' && (
        url.toLowerCase().includes('.pdf') ||
        url.startsWith('data:application/pdf') ||
        url.toLowerCase().includes('pancard') ||
        url.toLowerCase().includes('adhar card')
      ))
    );

    if (attachedFile instanceof File || attachedFile instanceof Blob) {
      try {
        resolvedUrl = URL.createObjectURL(attachedFile);
      } catch (_) {}
    }

    setImageLoadError(false);
    setPreviewImage({
      url: resolvedUrl,
      title,
      sub,
      isPdf: isPdfDoc,
      fileName,
    });
  };

  // Form State
  const [panNumber, setPanNumber] = useState('');
  const [panFile, setPanFile] = useState(null);

  const [aadharNumber, setAadharNumber] = useState('');
  const [aadharFrontFile, setAadharFrontFile] = useState(null);
  const [aadharBackFile, setAadharBackFile] = useState(null);

  const [qrFile, setQrFile] = useState(null);
  const [upiId, setUpiId] = useState('');

  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');

  const [isSubmittingKYC, setIsSubmittingKYC] = useState(false);

  useEffect(() => {
    dispatch(fetchVendorProfile());
    dispatch(fetchVendorKYC());
  }, [dispatch]);

  // Read deep KYC structure directly matching backend schema
  const panData = kyc?.pan || {};
  const aadharData = kyc?.aadhar || {};
  const bankData = kyc?.bank || kyc?.bankDetails || {};
  const qrData = kyc?.qr || {};

  const panImageUrl = resolveImageUrl(panData.image?.url || panData.image || kyc?.panImage);
  const aadharImageUrl = resolveImageUrl(aadharData.image?.url || aadharData.image || aadharData.frontImage || kyc?.aadharImage);
  const qrImageUrl = resolveImageUrl(qrData.image?.url || qrData.image || kyc?.qrCode);

  const resolvedPanNumber = panData.panNumber || panData.number || kyc?.panNumber || '';
  const resolvedAadharNumber = aadharData.aadharNumber || aadharData.number || kyc?.aadharNumber || '';
  const resolvedUpiId = bankData.upiId || qrData.upiId || kyc?.upiId || profile?.upiId || '';

  // Check whether each document has actually been submitted by the vendor
  const hasPan = Boolean(resolvedPanNumber || panImageUrl);
  const hasAadhar = Boolean(resolvedAadharNumber || aadharImageUrl);
  const hasBank = Boolean(bankData.accountNumber || bankData.accountHolderName);
  const hasQr = Boolean(qrImageUrl || kyc?.qrCode || resolvedUpiId);

  const hasSubmittedAny = hasPan || hasAadhar || hasBank || hasQr;

  const rawPanStatus = panData.status || kyc?.panStatus;
  const panStatus = hasPan ? String(rawPanStatus || 'pending').toLowerCase() : 'not_submitted';
  const isPanApproved = panStatus === 'approved';
  const isPanRejected = panStatus === 'rejected';

  const rawAadharStatus = aadharData.status || kyc?.aadharStatus;
  const aadharStatus = hasAadhar ? String(rawAadharStatus || 'pending').toLowerCase() : 'not_submitted';
  const isAadharApproved = aadharStatus === 'approved';
  const isAadharRejected = aadharStatus === 'rejected';

  const rawBankStatus = bankData.status || kyc?.bankStatus;
  const bankStatus = hasBank ? String(rawBankStatus || 'pending').toLowerCase() : 'not_submitted';
  const isBankApproved = bankStatus === 'approved';
  const isBankRejected = bankStatus === 'rejected';
  const bankRejectionReason = bankData.rejectionReason || 'Account no is wrong';

  const rawQrStatus = qrData.status || kyc?.qrStatus || (resolvedUpiId ? bankData.status : '');
  const qrStatus = hasQr ? String(rawQrStatus || 'pending').toLowerCase() : 'not_submitted';
  const isQrApproved = qrStatus === 'approved';
  const isQrRejected = qrStatus === 'rejected';

  const hasAnyRejection = isBankRejected || isPanRejected || isAadharRejected || isQrRejected;

  // Per Ecommerce-API-Guide.md §5.2: items in pending or approved state are locked; only unsubmitted or rejected items can be sent
  const isPanLocked = hasPan && !isPanRejected;
  const isAadharLocked = hasAadhar && !isAadharRejected;
  const isBankLocked = hasBank && !isBankRejected;
  const isQrLocked = Boolean(qrImageUrl || kyc?.qrCode) && !isQrRejected;

  // Pre-fill fields from fetched KYC data or profile info
  useEffect(() => {
    if (kyc) {
      if (bankData.accountHolderName && !accountHolderName) {
        setAccountHolderName(bankData.accountHolderName);
      } else if (!accountHolderName && (profile?.vendorName || profile?.companyName)) {
        setAccountHolderName(profile.vendorName || profile.companyName);
      }
      if (bankData.accountNumber && !accountNumber) setAccountNumber(bankData.accountNumber);
      if (bankData.ifscCode && !ifscCode) setIfscCode(bankData.ifscCode);
      if (bankData.bankName && !bankName) setBankName(bankData.bankName);

      const panNum = resolvedPanNumber;
      if (panNum && !panNumber) setPanNumber(panNum);

      const aadharNum = resolvedAadharNumber;
      if (aadharNum && !aadharNumber) {
        const raw = String(aadharNum).replace(/\D/g, '').slice(0, 12);
        setAadharNumber(raw.replace(/(\d{4})(?=\d)/g, '$1 '));
      }

      const upiVal = resolvedUpiId;
      if (upiVal && !upiId) setUpiId(upiVal);
    } else if (profile && !accountHolderName) {
      if (profile.vendorName || profile.companyName) {
        setAccountHolderName(profile.vendorName || profile.companyName);
      }
    }
  }, [kyc, profile]);

  // Sync state whenever modal is opened
  useEffect(() => {
    if (showKYCModal) {
      const panNum = resolvedPanNumber || profile?.panNumber || profile?.panCard;
      if (panNum && !panNumber) setPanNumber(panNum);
      const aadharNum = resolvedAadharNumber || profile?.aadharNumber;
      if (aadharNum && !aadharNumber) {
        const raw = String(aadharNum).replace(/\D/g, '').slice(0, 12);
        setAadharNumber(raw.replace(/(\d{4})(?=\d)/g, '$1 '));
      }
      const upiVal = resolvedUpiId;
      if (upiVal && !upiId) setUpiId(upiVal);
    }
  }, [showKYCModal, resolvedPanNumber, resolvedAadharNumber, resolvedUpiId, profile]);

  const handleCloseModal = () => {
    setShowKYCModal(false);
    if (location.search) {
      navigate('/vendor/kyc', { replace: true });
    }
  };

  // Check URL query parameters (e.g. ?action=fix-bank or ?action=resubmit) to auto-open modal
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const action = params.get('action');
    if (!action) return;

    if (action === 'fix-bank' || action === 'resubmit') {
      setShowKYCModal(true);
      return;
    }

    if (action === 'upload') {
      // If KYC data is not yet loaded into state, wait until data arrives
      if (!kyc && !profile) return;

      // If user has already submitted documents and they are under review, do NOT open modal and clean URL
      if (hasSubmittedAny && !hasAnyRejection) {
        setShowKYCModal(false);
        navigate('/vendor/kyc', { replace: true });
      } else if (!hasSubmittedAny) {
        setShowKYCModal(true);
      }
    }
  }, [location.search, kyc, profile, hasSubmittedAny, hasAnyRejection, navigate]);

  // Synchronize: Once KYC data loads, if documents are already submitted & under review, ensure modal is closed and URL is clean
  useEffect(() => {
    if (kyc && hasSubmittedAny && !hasAnyRejection) {
      const params = new URLSearchParams(location.search);
      if (params.get('action') === 'upload') {
        setShowKYCModal(false);
        navigate('/vendor/kyc', { replace: true });
      }
    }
  }, [kyc, hasSubmittedAny, hasAnyRejection, location.search, navigate]);

  const copyToClipboard = (text, fieldName) => {
    if (!text || text === '-') return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied to clipboard.`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleKYCSubmit = async (e) => {
    e.preventDefault();

    const cleanHolder = accountHolderName.trim();
    const cleanAccNum = accountNumber.trim();
    const cleanIfsc = ifscCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanBank = bankName.trim();

    const hasAnyBankField = !isBankLocked && Boolean(cleanHolder || cleanAccNum || cleanIfsc || cleanBank);
    const hasAllBankFields = !isBankLocked && Boolean(cleanHolder && cleanAccNum && cleanIfsc && cleanBank);

    if (hasAnyBankField && !hasAllBankFields) {
      toast.warning(
        'All 4 bank fields (Account Holder Name, Account Number, IFSC Code, and Bank Name) must be filled together.',
        'Incomplete Bank Details'
      );
      return;
    }

    if (hasAllBankFields) {
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
        toast.warning(
          `Invalid IFSC Code "${cleanIfsc}". It must be exactly 11 characters with "0" as the 5th character (e.g. HDFC0001824).`,
          'Invalid IFSC Code'
        );
        return;
      }
      if (cleanAccNum.length < 9 || cleanAccNum.length > 20) {
        toast.warning('Bank Account Number must be between 9 and 20 digits.', 'Invalid Account Number');
        return;
      }
    }

    const canSubmitPan = !isPanLocked && Boolean(panFile || panNumber.trim());
    const canSubmitAadhar = !isAadharLocked && Boolean(aadharFrontFile || aadharBackFile || aadharNumber.trim());
    const canSubmitQr = !isQrLocked && Boolean(qrFile);
    const canSubmitUpi = Boolean(upiId.trim()) && (!isBankLocked || upiId.trim() !== resolvedUpiId);

    if (!canSubmitPan && !canSubmitAadhar && !canSubmitQr && !hasAllBankFields && !canSubmitUpi) {
      toast.info(
        'Your KYC documents are already submitted and under review or approved. Only unsubmitted or rejected items can be uploaded.',
        'KYC Already Submitted'
      );
      return;
    }

    setIsSubmittingKYC(true);

    try {
      const cleanAadhar = aadharNumber ? aadharNumber.replace(/\D/g, '') : '';
      const formData = new FormData();

      if (!isPanLocked && panFile) {
        formData.append('panImage', panFile);
      }
      if (!isAadharLocked && (aadharFrontFile || aadharBackFile)) {
        formData.append('aadharImage', aadharFrontFile || aadharBackFile);
      }
      if (!isQrLocked && qrFile) {
        formData.append('qrCode', qrFile);
      }
      if (canSubmitUpi) {
        formData.append('upiId', upiId.trim());
      }

      if (hasAllBankFields) {
        formData.append('accountHolderName', cleanHolder);
        formData.append('accountNumber', cleanAccNum);
        formData.append('ifscCode', cleanIfsc);
        formData.append('bankName', cleanBank);
      }

      if (!isPanLocked && panNumber.trim()) {
        formData.append('panNumber', panNumber.trim().toUpperCase());
      }
      if (!isAadharLocked && cleanAadhar) {
        formData.append('aadharNumber', cleanAadhar);
      }

      // Convert files to Data URLs for instant preview & cross-tab sync
      const fileToDataUrl = (file) =>
        new Promise((resolve) => {
          if (!file) return resolve(null);
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        });

      const [panDataUrl, aadharDataUrl, aadharBackDataUrl, qrDataUrl] = await Promise.all([
        fileToDataUrl(panFile),
        fileToDataUrl(aadharFrontFile),
        fileToDataUrl(aadharBackFile),
        fileToDataUrl(qrFile),
      ]);

      const vId = String(profile?._id || profile?.id || '');
      const vEmail = String(profile?.email || '').toLowerCase().trim();

      const kycSnapshot = {
        panNumber: panNumber.trim().toUpperCase() || undefined,
        panImage: panDataUrl || panImageUrl || undefined,
        aadharNumber: cleanAadhar || undefined,
        aadharImage: aadharDataUrl || aadharImageUrl || undefined,
        aadharBackImage: aadharBackDataUrl || undefined,
        qrCode: qrDataUrl || qrImageUrl || undefined,
        upiId: upiId.trim() || undefined,
        bankDetails: hasAllBankFields
          ? {
            accountHolderName: cleanHolder,
            accountNumber: cleanAccNum,
            ifscCode: cleanIfsc,
            bankName: cleanBank,
          }
          : undefined,
        bank: hasAllBankFields
          ? {
            accountHolderName: cleanHolder,
            accountNumber: cleanAccNum,
            ifscCode: cleanIfsc,
            bankName: cleanBank,
            status: 'pending',
          }
          : undefined,
        kycStatus: 'pending',
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };

      try {
        if (vId) localStorage.setItem(`vendor_kyc_${vId}`, JSON.stringify(kycSnapshot));
        if (vEmail) localStorage.setItem(`vendor_kyc_${vEmail}`, JSON.stringify(kycSnapshot));
      } catch (_) { }

      await dispatch(
        hasSubmittedAny ? updateVendorKYC(formData) : submitVendorKYC(formData)
      ).unwrap();
      toast.success('KYC documents submitted successfully for administrative review!');
      setShowKYCModal(false);
      dispatch(fetchVendorKYC());
    } catch (err) {
      const msg = typeof err === 'string' ? err : err?.message || 'Failed to submit KYC documents';
      toast.error(msg);
    } finally {
      setIsSubmittingKYC(false);
    }
  };

  return (
    <div className="space-y-4 pb-12 font-sans text-[#0F172A] antialiased max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Statutory KYC Clearance & Settlement Ledger
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2.5">
            <span>KYC & Commercial Compliance</span>
            {hasAnyRejection && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-600 text-white shadow-xs">
                Action Required • Rejection
              </span>
            )}
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Review uploaded statutory identity proofs, PAN card documentation, and verified settlement bank account.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowKYCModal(true)}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 ${
            hasAnyRejection
              ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
              : !hasSubmittedAny
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-[#FF5A00] hover:bg-[#E04F00] text-white'
          }`}
        >
          {hasAnyRejection ? <RotateCcw className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          <span>{hasAnyRejection ? 'Fix Rejected Documents' : !hasSubmittedAny ? 'Submit KYC Documents' : 'Upload / Re-submit KYC'}</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* 1. MASTER COMPLIANCE STATUS ALERT BANNER                             */}
      {/* ==================================================================== */}
      {!hasSubmittedAny ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-amber-950">
                  Statutory KYC Verification Required
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-600 text-white">
                  Action Required
                </span>
              </div>
              <p className="text-[12px] text-amber-900 leading-relaxed">
                You have not submitted your statutory KYC verification proofs yet. Please upload your PAN card, Aadhaar identity documents, and settlement bank details to unlock instant automated payouts and product listing.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowKYCModal(true)}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 active:scale-95 whitespace-nowrap"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Submit KYC Documents</span>
          </button>
        </div>
      ) : hasAnyRejection ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-500 text-rose-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-rose-900">
                  Action Required: {isBankRejected ? 'Settlement Bank Details Rejected' : 'KYC Document Rejected'}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white">
                  Rejected
                </span>
              </div>
              {isBankRejected && (
                <div className="text-xs text-rose-900 leading-relaxed">
                  <span className="font-bold text-rose-950">Official Auditor Rejection Reason:</span>{' '}
                  <span className="bg-rose-100/90 px-2 py-0.5 rounded-md font-semibold text-rose-950 border border-rose-300">
                    &ldquo;{bankRejectionReason}&rdquo;
                  </span>
                </div>
              )}
              <p className="text-[11.5px] text-rose-700">
                The highlighted red section below requires your immediate correction. Please update the details and re-submit to enable merchant payout disbursements.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowKYCModal(true)}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 active:scale-95 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Update & Resubmit Now</span>
          </button>
        </div>
      ) : isPanApproved && isAadharApproved && isBankApproved ? (
        <div className="p-4 sm:p-4.5 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#A7F3D0] flex items-center justify-center shrink-0 shadow-2xs text-[#10B981]">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#065F46] flex items-center gap-2">
                Merchant Account Fully Approved & Certified
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#10B981] text-white">
                  Approved
                </span>
              </h3>
              <p className="text-xs text-[#047857] mt-0.5">
                All statutory compliance checks, tax identification, and settlement bank destination passed audit.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-4.5 rounded-2xl bg-[#EFF6FF] border border-[#93C5FD] text-[#1E40AF] shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#93C5FD] flex items-center justify-center shrink-0 shadow-2xs text-[#2563EB]">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1E40AF] flex items-center gap-2">
                KYC Documents Submitted & In Administrative Review
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#3B82F6] text-white">
                  Under Review
                </span>
              </h3>
              <p className="text-xs text-[#1E3A8A] mt-0.5">
                Submitted PAN scan, Aadhaar identity proofs, and bank details are queued for compliance clearance.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 2. SUBMITTED DOCUMENTS GRID (CARD SHOWCASES WITH LIVE IMAGES & STATUS) */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: PAN & Tax Identification */}
        <div
          className={`rounded-2xl p-5 border transition-all space-y-3.5 ${
            isPanRejected
              ? 'border-2 border-rose-500 bg-rose-50/70 shadow-sm'
              : isPanApproved
                ? 'border-emerald-300 bg-emerald-50/30 shadow-2xs'
                : hasPan
                  ? 'border-[#E5E9F0] bg-white shadow-xs'
                  : 'border-slate-200 bg-slate-50/50 shadow-none'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isPanRejected
                    ? 'bg-rose-100 text-rose-600'
                    : isPanApproved
                      ? 'bg-emerald-100 text-emerald-700'
                      : hasPan
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-slate-100 text-slate-500'
                }`}
              >
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#0F172A]">Permanent Account Number (PAN)</h4>
                <p className="text-xs text-[#64748B]">Statutory Tax Identification Document</p>
              </div>
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                !hasPan
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : isPanRejected
                    ? 'bg-rose-600 text-white border-rose-600'
                    : isPanApproved
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}
            >
              {!hasPan ? 'Not Submitted' : isPanApproved ? 'Approved' : isPanRejected ? 'Rejected' : 'Under Review'}
            </span>
          </div>

          {/* PAN Number Display */}
          <div className="p-3 bg-white rounded-xl border border-stone-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">PAN Number</span>
              <span className={`font-mono text-sm tracking-wider ${resolvedPanNumber ? 'font-extrabold text-slate-900' : 'text-slate-400 font-medium'}`}>
                {resolvedPanNumber || 'Not Provided'}
              </span>
            </div>
            {resolvedPanNumber && (
              <button
                type="button"
                onClick={() => copyToClipboard(resolvedPanNumber, 'PAN Number')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                {copiedField === 'PAN Number' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {/* Submitted Document Scan Preview */}
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">Submitted Document Scan</span>
            {panImageUrl ? (
              <div className="relative group rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 h-36 flex items-center justify-center">
                <img
                  src={panImageUrl}
                  alt="PAN Document Proof"
                  className="w-full h-full object-contain cursor-pointer transition-transform group-hover:scale-102"
                  onClick={() =>
                    setPreviewImage({
                      url: panImageUrl,
                      title: 'PAN Card Proof',
                      sub: `Status: ${panStatus.toUpperCase()}`,
                    })
                  }
                />
                <div
                  onClick={() =>
                    setPreviewImage({
                      url: panImageUrl,
                      title: 'PAN Card Proof',
                      sub: `Status: ${panStatus.toUpperCase()}`,
                    })
                  }
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 text-white font-semibold transition-opacity cursor-pointer text-xs"
                >
                  <ZoomIn className="w-4 h-4" />
                  <span>Click to Zoom Scan</span>
                </div>
              </div>
            ) : (
              <div className="p-4 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200 text-xs text-slate-400">
                No PAN scan uploaded
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-xs text-[#64748B]">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{panData.submittedAt ? new Date(panData.submittedAt).toLocaleDateString('en-GB') : hasPan ? 'Submitted' : 'Not Submitted'}</span>
            </span>
            {isPanApproved ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verified by Super Admin</span>
              </span>
            ) : !hasPan ? (
              <span className="text-slate-400 font-medium">Pending Submission</span>
            ) : (
              <span className="text-amber-700 font-semibold">Under Review</span>
            )}
          </div>
        </div>

        {/* Card 2: Aadhaar Identity Proof */}
        <div
          className={`rounded-2xl p-5 border transition-all space-y-3.5 ${
            isAadharRejected
              ? 'border-2 border-rose-500 bg-rose-50/70 shadow-sm'
              : isAadharApproved
                ? 'border-emerald-300 bg-emerald-50/30 shadow-2xs'
                : hasAadhar
                  ? 'border-[#E5E9F0] bg-white shadow-xs'
                  : 'border-slate-200 bg-slate-50/50 shadow-none'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isAadharRejected
                    ? 'bg-rose-100 text-rose-600'
                    : isAadharApproved
                      ? 'bg-emerald-100 text-emerald-700'
                      : hasAadhar
                        ? 'bg-purple-50 text-purple-700'
                        : 'bg-slate-100 text-slate-500'
                }`}
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#0F172A]">Aadhaar Identity Proof</h4>
                <p className="text-xs text-[#64748B]">12-Digit Statutory Resident Identification</p>
              </div>
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                !hasAadhar
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : isAadharRejected
                    ? 'bg-rose-600 text-white border-rose-600'
                    : isAadharApproved
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}
            >
              {!hasAadhar ? 'Not Submitted' : isAadharApproved ? 'Approved' : isAadharRejected ? 'Rejected' : 'Under Review'}
            </span>
          </div>

          {/* Aadhaar Number Display */}
          <div className="p-3 bg-white rounded-xl border border-stone-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Aadhaar Number</span>
              <span className={`font-mono text-sm tracking-wider ${resolvedAadharNumber ? 'font-extrabold text-slate-900' : 'text-slate-400 font-medium'}`}>
                {resolvedAadharNumber ? formatAadhaar(resolvedAadharNumber) : 'Not Provided'}
              </span>
            </div>
            {resolvedAadharNumber && (
              <button
                type="button"
                onClick={() => copyToClipboard(resolvedAadharNumber, 'Aadhaar Number')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                {copiedField === 'Aadhaar Number' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {/* Submitted Aadhaar Scan Preview */}
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">Submitted Document Scan</span>
            {aadharImageUrl ? (
              <div className="relative group rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 h-36 flex items-center justify-center">
                <img
                  src={aadharImageUrl}
                  alt="Aadhaar Document Proof"
                  className="w-full h-full object-contain cursor-pointer transition-transform group-hover:scale-102"
                  onClick={() =>
                    setPreviewImage({
                      url: aadharImageUrl,
                      title: 'Aadhaar Card Proof',
                      sub: `Status: ${aadharStatus.toUpperCase()}`,
                    })
                  }
                />
                <div
                  onClick={() =>
                    setPreviewImage({
                      url: aadharImageUrl,
                      title: 'Aadhaar Card Proof',
                      sub: `Status: ${aadharStatus.toUpperCase()}`,
                    })
                  }
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 text-white font-semibold transition-opacity cursor-pointer text-xs"
                >
                  <ZoomIn className="w-4 h-4" />
                  <span>Click to Zoom Scan</span>
                </div>
              </div>
            ) : (
              <div className="p-4 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200 text-xs text-slate-400">
                No Aadhaar scan uploaded
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-xs text-[#64748B]">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{aadharData.submittedAt ? new Date(aadharData.submittedAt).toLocaleDateString('en-GB') : hasAadhar ? 'Submitted' : 'Not Submitted'}</span>
            </span>
            <span className={`font-semibold ${hasAadhar ? 'text-amber-800' : 'text-slate-400 font-medium'}`}>
              {hasAadhar ? 'Queue: Compliance Review' : 'Pending Submission'}
            </span>
          </div>
        </div>

        {/* Card 3: Settlement Bank Destination (RED WHEN REJECTED) */}
        <div
          className={`rounded-2xl p-5 border transition-all space-y-3.5 ${
            isBankRejected
              ? 'border-2 border-rose-500 bg-rose-50/70 shadow-sm'
              : isBankApproved
                ? 'border-emerald-300 bg-emerald-50/30 shadow-2xs'
                : hasBank
                  ? 'border-[#E5E9F0] bg-white shadow-xs'
                  : 'border-slate-200 bg-slate-50/50 shadow-none'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isBankRejected
                    ? 'bg-rose-600 text-white shadow-xs'
                    : isBankApproved
                      ? 'bg-emerald-100 text-emerald-700'
                      : hasBank
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                }`}
              >
                {isBankRejected ? <AlertTriangle className="w-5 h-5 text-white" /> : <Building2 className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#0F172A]">Settlement Bank Destination</h4>
                <p className="text-xs text-[#64748B]">Destination for Automated RTGS / NEFT Payouts</p>
              </div>
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                !hasBank
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : isBankRejected
                    ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                    : isBankApproved
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}
            >
              {!hasBank ? 'Not Submitted' : isBankRejected ? 'Rejected' : isBankApproved ? 'Approved' : 'Under Review'}
            </span>
          </div>

          {/* Prominent Auditor Rejection Reason Callout when Rejected */}
          {isBankRejected && (
            <div className="p-3.5 rounded-xl bg-white border border-rose-300 text-rose-950 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-rose-700 text-xs uppercase tracking-wide">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Auditor Rejection Reason</span>
              </div>
              <p className="font-bold text-sm text-rose-950">
                &ldquo;{bankRejectionReason}&rdquo;
              </p>
              <p className="text-[11px] text-rose-700">
                Please click &ldquo;Update Bank Details&rdquo; below to correct your account number and re-submit.
              </p>
            </div>
          )}

          {/* Submitted Bank Details Grid */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 bg-white rounded-xl border border-stone-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Account Holder</span>
              <span className={`font-bold block mt-0.5 truncate ${hasBank && bankData.accountHolderName ? 'text-slate-900' : 'text-slate-400'}`}>
                {bankData.accountHolderName || '—'}
              </span>
            </div>
            <div
              className={`p-2.5 rounded-xl border ${
                isBankRejected ? 'bg-rose-100/60 border-rose-300' : 'bg-white border-stone-200'
              }`}
            >
              <span className="text-[10px] uppercase font-bold text-rose-700 block">
                Account Number {isBankRejected && '⚠️ (Wrong)'}
              </span>
              <span className={`font-mono block mt-0.5 tracking-wider ${hasBank && bankData.accountNumber ? 'font-extrabold text-slate-900' : 'text-slate-400'}`}>
                {bankData.accountNumber || '—'}
              </span>
            </div>
            <div className="p-2.5 bg-white rounded-xl border border-stone-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">IFSC Code</span>
              <span className={`font-mono block mt-0.5 uppercase ${hasBank && bankData.ifscCode ? 'font-bold text-slate-900' : 'text-slate-400'}`}>
                {bankData.ifscCode || '—'}
              </span>
            </div>
            <div className="p-2.5 bg-white rounded-xl border border-stone-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Bank Name</span>
              <span className={`block mt-0.5 truncate ${hasBank && bankData.bankName ? 'font-semibold text-slate-900' : 'text-slate-400'}`}>
                {bankData.bankName || '—'}
              </span>
            </div>
          </div>

          {/* Quick Resubmit Action Button */}
          {isBankRejected ? (
            <button
              type="button"
              onClick={() => setShowKYCModal(true)}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors active:scale-95"
            >
              <span>Update & Resubmit Bank Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : !hasBank ? (
            <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-xs text-[#64748B]">
              <span className="flex items-center gap-1 text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                <span>Not Submitted</span>
              </span>
              <button
                type="button"
                onClick={() => setShowKYCModal(true)}
                className="text-xs font-bold text-amber-700 hover:text-amber-800 underline cursor-pointer"
              >
                Add Bank Details
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-xs text-[#64748B]">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{bankData.submittedAt ? new Date(bankData.submittedAt).toLocaleDateString('en-GB') : 'Submitted'}</span>
              </span>
              <span className={isBankApproved ? 'text-emerald-700 font-semibold' : 'text-[#0EA5A4] font-semibold'}>
                {isBankApproved ? 'Verified & Active' : 'Automated Payout Ready'}
              </span>
            </div>
          )}
        </div>

        {/* Card 4: UPI QR Code / Cheque Verification */}
        <div
          className={`rounded-2xl p-5 border transition-all space-y-3.5 ${
            isQrRejected
              ? 'border-2 border-rose-500 bg-rose-50/70 shadow-sm'
              : isQrApproved
                ? 'border-emerald-300 bg-emerald-50/30 shadow-2xs'
                : hasQr
                  ? 'border-[#E5E9F0] bg-white shadow-xs'
                  : 'border-slate-200 bg-slate-50/50 shadow-none'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${hasQr ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#0F172A]">UPI QR / Cheque Verification</h4>
                <p className="text-xs text-[#64748B]">Instant UPI Settlement & Cancelled Cheque</p>
              </div>
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                !hasQr
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : isQrApproved
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : isQrRejected
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}
            >
              {!hasQr ? 'Not Submitted' : isQrApproved ? 'Approved' : isQrRejected ? 'Rejected' : 'Under Review'}
            </span>
          </div>

          {/* Submitted QR Document Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-400">Submitted Proof</span>
              {(resolvedUpiId || upiId) && (
                <span className="text-[11px] font-mono font-bold text-[#0F766E] bg-[#E6F7F6] px-2 py-0.5 rounded-md border border-[#D0F2EF]">
                  {resolvedUpiId || upiId}
                </span>
              )}
            </div>
            {qrImageUrl ? (
              <div className="relative group rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 h-36 flex items-center justify-center">
                <img
                  src={qrImageUrl}
                  alt="QR Document Proof"
                  className="w-full h-full object-contain cursor-pointer transition-transform group-hover:scale-102"
                  onClick={() =>
                    setPreviewImage({
                      url: qrImageUrl,
                      title: 'UPI QR Proof',
                      sub: `Status: ${qrStatus.toUpperCase()}`,
                    })
                  }
                />
                <div
                  onClick={() =>
                    setPreviewImage({
                      url: qrImageUrl,
                      title: 'UPI QR Proof',
                      sub: `Status: ${qrStatus.toUpperCase()}`,
                    })
                  }
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 text-white font-semibold transition-opacity cursor-pointer text-xs"
                >
                  <ZoomIn className="w-4 h-4" />
                  <span>Click to Zoom Proof</span>
                </div>
              </div>
            ) : (
              <div className="p-4 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200 text-xs text-slate-400">
                No QR code uploaded
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-xs text-[#64748B]">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{qrData.submittedAt ? new Date(qrData.submittedAt).toLocaleDateString('en-GB') : hasQr ? 'Submitted' : 'Not Submitted'}</span>
            </span>
            <span className={hasQr ? 'text-amber-800 font-semibold' : 'text-slate-400 font-medium'}>
              {hasQr ? 'Escrow Clearance' : 'Optional'}
            </span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. KYC UPLOAD / RESUBMIT MODAL                                       */}
      {/* ==================================================================== */}
      {showKYCModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm font-sans animate-fade-in">
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#E5E9F0] max-h-[90vh] flex flex-col overflow-hidden relative">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-5 border-b border-[#E5E9F0] bg-white shrink-0">
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">
                    {hasAnyRejection ? 'Correct & Resubmit KYC Proofs' : 'Submit Merchant KYC Proofs'}
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    {isBankRejected
                      ? 'Please correct your Bank Account Number as requested by the compliance auditor.'
                      : 'Upload statutory PAN, Aadhaar and Bank proofs for administrative review'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="p-1 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <div className="p-5 sm:p-6 overflow-y-auto flex-1">
                <form onSubmit={handleKYCSubmit} className="space-y-4 text-xs">
                  {/* PAN Section */}
                  <div
                    className={`space-y-3 p-3.5 rounded-xl border ${
                      isPanApproved ? 'bg-emerald-50/40 border-emerald-200' : 'bg-[#F8FAFC] border-[#E5E9F0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-[#0F172A] flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-[#0EA5A4]" />
                        <span>Permanent Account Number (PAN)</span>
                      </h4>
                      {isPanApproved && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Approved & Certified
                        </span>
                      )}
                    </div>

                    {isPanApproved ? (
                      <div className="p-3 bg-white rounded-xl border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Your PAN document has already been verified and locked.</span>
                      </div>
                    ) : (
                      <KycAutofillUploadField
                        type="pan"
                        value={panNumber}
                        onChangeValue={setPanNumber}
                        file={panFile}
                        onFileSelect={setPanFile}
                        fileLabel="PAN Card Document (PDF/JPG/PNG)"
                        theme="vendor"
                      />
                    )}
                  </div>

                  {/* Aadhaar Section */}
                  <div
                    className={`space-y-3 p-3.5 rounded-xl border ${
                      isAadharApproved ? 'bg-emerald-50/40 border-emerald-200' : 'bg-[#F8FAFC] border-[#E5E9F0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-[#0F172A] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#0EA5A4]" />
                        <span>Aadhaar Identity Proof</span>
                      </h4>
                      {isAadharApproved && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Approved by Admin
                        </span>
                      )}
                    </div>

                    {isAadharApproved ? (
                      <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Your Aadhaar KYC is already approved by the administrator and locked.</span>
                      </div>
                    ) : (
                      <KycAutofillUploadField
                        type="aadhaar"
                        value={aadharNumber}
                        onChangeValue={setAadharNumber}
                        file={aadharFrontFile}
                        onFileSelect={setAadharFrontFile}
                        fileLabel="Aadhaar Front Side (Photo & Info)"
                        theme="vendor"
                        extraFileInput={
                          <div className="mt-2">
                            <label className="block text-[#475569] font-medium mb-1">
                              Aadhaar Back Side (Address)
                            </label>
                            <input
                              type="file"
                              accept=".pdf,image/*"
                              onChange={(e) => setAadharBackFile(e.target.files?.[0] || null)}
                              className="w-full p-2 bg-white border border-[#D8DEE9] rounded-xl text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-[#E6F7F6] file:text-[#0F766E]"
                            />
                            {aadharBackFile && (
                              <span className="text-[10px] text-[#0F766E] font-medium block mt-1 truncate">
                                Attached: {aadharBackFile.name}
                              </span>
                            )}
                          </div>
                        }
                      />
                    )}
                  </div>

                  {/* QR Code Section */}
                  <div className="p-3.5 rounded-xl border bg-[#F8FAFC] border-[#E5E9F0]">
                    <KycAutofillUploadField
                      type="upi"
                      label="UPI QR Code / Cancelled Cheque"
                      subLabel="Instant Direct UPI Settlement"
                      value={upiId}
                      onChangeValue={setUpiId}
                      file={qrFile}
                      onFileSelect={setQrFile}
                      fileLabel="Upload UPI QR Code / Cheque (PDF/Image)"
                      theme="vendor"
                    />
                  </div>

                  {/* Bank Details Section (HIGHLIGHTED IN RED IF REJECTED) */}
                  <div
                    className={`p-4 rounded-xl space-y-3 border-2 ${isBankRejected ? 'bg-rose-50/70 border-rose-400' : 'bg-[#F8FAFC] border-[#E5E9F0]'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-[#0F172A] flex items-center gap-1.5">
                        <Building2 className={`w-4 h-4 ${isBankRejected ? 'text-rose-600' : 'text-[#0EA5A4]'}`} />
                        <span>Settlement Bank Account Details</span>
                      </h4>
                      {isBankRejected && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-600 text-white">
                          Fix Required
                        </span>
                      )}
                    </div>

                    {isBankRejected && (
                      <div className="p-2.5 rounded-lg bg-rose-100 border border-rose-300 text-rose-950 text-xs font-semibold">
                        ⚠️ Reason for Rejection: &ldquo;{bankRejectionReason}&rdquo; — please enter the correct account number below.
                      </div>
                    )}

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[#475569] font-medium mb-1">Account Holder Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Atelier Maison Pvt. Ltd."
                          value={accountHolderName}
                          onChange={(e) => setAccountHolderName(e.target.value)}
                          className="w-full px-3.5 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={`block font-medium mb-1 ${isBankRejected ? 'text-rose-700 font-bold' : 'text-[#475569]'}`}>
                            Account Number {isBankRejected && '* (Must be correct)'}
                          </label>
                          <input
                            type="text"
                            placeholder="50100293847829"
                            value={accountNumber}
                            onChange={(e) => setAccountNumber(e.target.value)}
                            className={`w-full px-3.5 py-2 bg-white rounded-xl text-xs font-mono font-bold text-[#0F172A] outline-none ${isBankRejected
                                ? 'border-2 border-rose-500 focus:ring-2 focus:ring-rose-500/30'
                                : 'border border-[#D8DEE9] focus:border-[#0EA5A4]'
                              }`}
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-[#475569] font-medium">Bank IFSC Code</label>
                            <span className="text-[10px] text-[#94A3B8] font-mono">11 chars</span>
                          </div>
                          <input
                            type="text"
                            maxLength={11}
                            placeholder="e.g. HDFC0001824"
                            value={ifscCode}
                            onChange={(e) =>
                              setIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))
                            }
                            className="w-full px-3.5 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs font-mono font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4] uppercase"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[#475569] font-medium mb-1">Bank Name & Branch</label>
                        <input
                          type="text"
                          placeholder="HDFC Bank, Commercial Branch"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          className="w-full px-3.5 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit Actions */}
                  <div className="pt-3 border-t border-[#E5E9F0] flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="px-4 py-2 rounded-xl border border-[#D8DEE9] text-[#475569] hover:bg-[#F8FAFC] text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingKYC}
                      className={`px-5 py-2 rounded-xl text-white text-xs font-bold transition-all shadow-xs cursor-pointer ${hasAnyRejection
                          ? 'bg-rose-600 hover:bg-rose-700 active:scale-95'
                          : 'bg-[#FF5A00] hover:bg-[#E04F00]'
                        }`}
                    >
                      {isSubmittingKYC ? 'Submitting Documents...' : 'Submit Documents for Audit'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ==================================================================== */}
      {/* 4. DOCUMENT SCAN IMAGE & PDF LIGHTBOX                                */}
      {/* ==================================================================== */}
      {previewImage &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 font-sans animate-in fade-in duration-150"
            onClick={() => setPreviewImage(null)}
          >
            <div
              className="relative max-w-4xl w-full max-h-[90vh] flex flex-col bg-stone-900 rounded-2xl overflow-hidden shadow-2xl border border-stone-800"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-stone-800 bg-stone-950/80">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-white text-sm">
                      {previewImage.title}
                    </h3>
                    {previewImage.isPdf && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                        PDF Document
                      </span>
                    )}
                  </div>
                  {previewImage.sub && (
                    <p className="text-xs text-amber-400 font-mono mt-0.5">
                      {previewImage.sub}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {previewImage.url && (
                    <a
                      href={previewImage.url}
                      target="_blank"
                      rel="noreferrer"
                      download={previewImage.fileName || 'document'}
                      className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-slate-300 hover:text-white transition-colors"
                      title="Open / Download Document"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewImage(null)}
                    className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 flex-1 flex items-center justify-center overflow-auto bg-black/40 min-h-[320px] max-h-[75vh]">
                {previewImage.isPdf ? (
                  previewImage.url && !imageLoadError ? (
                    <iframe
                      src={previewImage.url}
                      title={previewImage.title}
                      className="w-full h-[65vh] rounded-xl border-0 bg-white"
                      onError={() => setImageLoadError(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-8 text-center text-white space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                        <FileText className="w-7 h-7" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">{previewImage.fileName || previewImage.title}</h4>
                        <p className="text-xs text-stone-400 mt-1 max-w-sm">
                          Attached PDF Document for vendor verification.
                        </p>
                      </div>
                      {previewImage.url && (
                        <a
                          href={previewImage.url}
                          target="_blank"
                          rel="noreferrer"
                          download={previewImage.fileName || 'kyc-document.pdf'}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-md"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Open / Download PDF</span>
                        </a>
                      )}
                    </div>
                  )
                ) : !imageLoadError && previewImage.url ? (
                  <img
                    src={previewImage.url}
                    alt={previewImage.title}
                    onError={() => setImageLoadError(true)}
                    className="max-h-[70vh] max-w-full object-contain rounded-lg"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-center text-white space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-stone-800 text-stone-400 flex items-center justify-center">
                      <FileText className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-200">{previewImage.title}</p>
                      <p className="text-xs text-stone-400 mt-1 max-w-xs">
                        Document scan file attached for admin verification.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      {previewImage.url && !previewImage.url.startsWith('blob:') && (
                        <a
                          href={previewImage.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-bold text-stone-200 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Scan</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewImage(null);
                          setShowKYCModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Update File</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default VendorKYC;
