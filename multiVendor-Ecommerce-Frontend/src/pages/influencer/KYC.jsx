// src/pages/influencer/KYC.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchInfluencerKyc, submitInfluencerKyc, fetchInfluencerProfile } from '../../redux/influencer/influencerApi';
import { useToast } from '../../context/ToastContext';
import {
  getInfluencerKycState,
  resolveKycImageUrl,
  formatAadhaar,
} from '../../utils/influencerKyc';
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
  Wallet,
  Sparkles,
  Info,
  Lock,
  Loader2,
  FileText,
  Download,
} from 'lucide-react';

export const InfluencerKYC = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const profile = useAppSelector((state) => state.influencer?.profile);
  const kyc = useAppSelector((state) => state.influencer?.kyc);
  const isKycSubmitting = useAppSelector((state) => state.influencer?.kycSubmitStatus?.loading);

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

  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);


  useEffect(() => {
    dispatch(fetchInfluencerProfile());
    dispatch(fetchInfluencerKyc());
  }, [dispatch]);

  // Evaluate complete KYC state using the standard compliance engine
  const kycState = useMemo(() => {
    return getInfluencerKycState(kyc, profile);
  }, [kyc, profile]);

  const {
    isApproved: isOverallApproved,
    isRejected: hasAnyRejection,
    isPending: isOverallPending,
    isNotSubmitted,
    isProfileApproved,
    isProfilePending,
    isProfileRejected,
    canSubmitKyc,
    panStatus,
    aadharStatus,
    bankStatus,
    qrStatus,
    panImageUrl,
    aadharImageUrl,
    qrImageUrl,
    rejectionReason: bankRejectionReason,
    mergedKyc,
    hasPanDoc,
    hasAadharDoc,
    hasBankDoc,
    hasQrDoc,
    hasUploadedDocs: hasSubmittedAny,
  } = kycState;

  const panData = mergedKyc.pan || {};
  const aadharData = mergedKyc.aadhar || {};
  const bankData = mergedKyc.bank || mergedKyc.bankDetails || {};
  const qrData = mergedKyc.qr || {};

  // Sync fields strictly from live backend KYC & profile payloads (never retain stale user state)
  useEffect(() => {
    const bankObj = mergedKyc.bank || mergedKyc.bankDetails || {};
    const flatHasBank = Boolean(mergedKyc.accountNumber && (mergedKyc.accountHolderName || mergedKyc.bankName || mergedKyc.ifscCode));

    const panNum =
      mergedKyc.panNumber ||
      panData.number ||
      profile?.kyc?.panNumber ||
      profile?.panNumber ||
      '';
    setPanNumber(panNum);

    const aadharNum =
      mergedKyc.aadharNumber ||
      aadharData.number ||
      profile?.kyc?.aadharNumber ||
      '';
    if (aadharNum) {
      const raw = String(aadharNum).replace(/\D/g, '').slice(0, 12);
      setAadharNumber(raw.replace(/(\d{4})(?=\d)/g, '$1 '));
    } else {
      setAadharNumber('');
    }

    const upiVal =
      mergedKyc.upiId ||
      qrData.upiId ||
      profile?.kyc?.upiId ||
      profile?.upiId ||
      '';
    setUpiId(upiVal);

    setAccountHolderName(bankObj.accountHolderName || (flatHasBank ? mergedKyc.accountHolderName : '') || '');
    setAccountNumber(bankObj.accountNumber || (flatHasBank ? mergedKyc.accountNumber : '') || '');
    setIfscCode(bankObj.ifscCode || (flatHasBank ? mergedKyc.ifscCode : '') || '');
    setBankName(bankObj.bankName || (flatHasBank ? mergedKyc.bankName : '') || '');
  }, [kyc, profile]);

  // Reset file pickers and re-sync from live API state whenever modal opens
  useEffect(() => {
    if (showKYCModal) {
      setPanFile(null);
      setAadharFrontFile(null);
      setAadharBackFile(null);
      setQrFile(null);
    }
  }, [showKYCModal]);

  // Check URL query parameters (e.g. ?action=resubmit or ?action=upload)
  const handleOpenUploadModal = () => {
    if (!canSubmitKyc) {
      if (isProfileRejected) {
        toast.error(
          profile?.rejectionReason || 'Your creator profile was rejected. KYC document submission is disabled.',
          'Profile Rejected'
        );
        return;
      }
      toast.warning(
        'Profile Approval Pending: Your influencer profile is currently being reviewed by admin. You can upload and submit KYC documents once your profile is approved.',
        'Profile Approval Required'
      );
      return;
    }
    setShowKYCModal(true);
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const action = params.get('action');
    if (action === 'fix-bank' || action === 'resubmit' || action === 'upload') {
      if (canSubmitKyc) {
        setShowKYCModal(true);
      }
    }
  }, [location.search, canSubmitKyc]);

  const copyToClipboard = (text, fieldName) => {
    if (!text || text === '-') return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied to clipboard.`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleKYCSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isKycSubmitting) return;

    if (!canSubmitKyc) {
      toast.error(
        'Profile Approval Pending: You can submit KYC documents only after your influencer profile is approved by admin.',
        'Profile Approval Required'
      );
      return;
    }

    const errors = {};
    const cleanHolder = accountHolderName.trim();
    const cleanAccNum = accountNumber.trim();
    const cleanIfsc = ifscCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanBank = bankName.trim();
    const cleanUpi = upiId.trim();
    const cleanPan = panNumber.trim().toUpperCase();
    const cleanAadhar = aadharNumber ? aadharNumber.replace(/\D/g, '') : '';

    // 1. Mandatory PAN Number validation: ABCDE1234F
    if (!cleanPan) {
      errors.panNumber = 'PAN number is required.';
    } else if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      errors.panNumber = 'Invalid PAN format. Must be 10 characters (e.g. ABCDE1234F).';
    }

    // 2. PAN file document validation: required if user hasn't already uploaded one
    const hasExistingPanImg = Boolean(panImageUrl);
    if (!panFile && !hasExistingPanImg) {
      errors.panImage = 'PAN card image/document is required.';
    }

    // 3. Aadhaar Number & document validation
    const hasExistingAadharImg = Boolean(aadharImageUrl);
    if (!aadharFrontFile && !aadharBackFile && !hasExistingAadharImg) {
      errors.aadharImage = 'Aadhaar card document is required.';
    }
    if (cleanAadhar && cleanAadhar.length !== 12) {
      errors.aadharNumber = 'Aadhaar number must be exactly 12 digits.';
    }

    // 4. Payout validation: At least one payout method (Bank or UPI)
    const hasAnyBank = Boolean(cleanHolder || cleanAccNum || cleanIfsc || cleanBank);
    const hasAllBank = Boolean(cleanHolder && cleanAccNum && cleanIfsc && cleanBank);

    if (hasAnyBank && !hasAllBank) {
      if (!cleanHolder) errors.accountHolderName = 'Account holder name is required.';
      if (!cleanBank) errors.bankName = 'Bank name is required.';
      if (!cleanAccNum) errors.accountNumber = 'Account number is required.';
      if (!cleanIfsc) errors.ifscCode = 'IFSC code is required.';
    }

    if (hasAllBank) {
      if (!/^\d{9,18}$/.test(cleanAccNum)) {
        errors.accountNumber = 'Bank account number must be numeric (9 to 18 digits).';
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
        errors.ifscCode = 'Invalid IFSC format. Must be 11 characters with 5th character 0 (e.g. HDFC0001824).';
      }
    }

    if (!cleanUpi && !hasAllBank) {
      errors.payout = 'Please provide either complete Bank Account details or a valid UPI ID for payout.';
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      toast.warning(firstError, 'Validation Error');
      return;
    }

    setIsSubmitting(true);

    try {
      // Build multipart/form-data as per backend contract
      const formData = new FormData();

      // Text fields
      formData.append('panNumber', cleanPan);
      const panName = cleanHolder || profile?.name || 'Creator';
      formData.append('panName', panName);

      if (cleanAadhar) {
        formData.append('aadharNumber', cleanAadhar);
      }

      if (cleanUpi) {
        formData.append('upiId', cleanUpi);
      }

      if (hasAllBank) {
        formData.append('accountHolderName', cleanHolder);
        formData.append('accountNumber', cleanAccNum);
        formData.append('ifscCode', cleanIfsc);
        formData.append('bankName', cleanBank);
      }

      // File fields: append only File instances when user chose them
      if (panFile instanceof File || panFile instanceof Blob) {
        formData.append('panImage', panFile);
      }

      const aadharFile = aadharFrontFile || aadharBackFile;
      if (aadharFile instanceof File || aadharFile instanceof Blob) {
        formData.append('aadharImage', aadharFile);
      }

      if (qrFile instanceof File || qrFile instanceof Blob) {
        formData.append('qrCode', qrFile);
      }

      await dispatch(submitInfluencerKyc(formData)).unwrap();

      toast.success('KYC documents submitted successfully. Verification status will update within 24-48 hours.', 'KYC Submitted');
      setShowKYCModal(false);
      setFormErrors({});

      // Refetch KYC status & profile to immediately show updated status
      dispatch(fetchInfluencerKyc());
      dispatch(fetchInfluencerProfile());
    } catch (err) {
      console.error('Influencer KYC submission error:', err);
      const status = err?.status;
      const errMsg =
        typeof err === 'string'
          ? err
          : err?.message || err?.data?.message || 'KYC submission failed. Please check your inputs.';

      if (status === 401) {
        toast.error('Please login first to submit KYC.', 'Session Expired');
        navigate('/influencer/login');
        return;
      }

      if (status === 409) {
        // Backend business rule collision (e.g. KYC already submitted or pending review)
        toast.error(errMsg, 'Submission Conflict (409)');
      } else {
        toast.error(errMsg, 'Submission Failed');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Approved & Verified</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-[#FA2D48] border border-rose-200 shadow-2xs">
            <AlertTriangle className="w-3.5 h-3.5 text-[#FA2D48]" />
            <span>Action Required (Rejected)</span>
          </span>
        );
      case 'pending':
      case 'under_review':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Under Review</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
            <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
            <span>Not Submitted</span>
          </span>
        );
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-5 font-sans antialiased text-[#0B0F19] pb-12">
      {/* ==================================================================== */}
      {/* 1. TOP HEADER & OVERALL VERIFICATION STATUS BANNER                   */}
      {/* ==================================================================== */}
      <div className="rounded-[24px] sm:rounded-[28px] p-5 sm:p-6 bg-white/90 backdrop-blur-xl border border-slate-200/90 shadow-[0_4px_24px_rgba(0,0,0,0.03)] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-rose-100/30 via-amber-50/20 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider bg-rose-50 text-[#FA2D48] border border-rose-200/80 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FA2D48]" />
                <span>Statutory Compliance</span>
              </span>

              {/* Profile Approval Status Badge */}
              {isProfileApproved ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Profile Approved</span>
                </span>
              ) : isProfileRejected ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Profile Rejected</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Profile Pending Admin Approval</span>
                </span>
              )}

              {/* KYC Status Badge */}
              {isOverallApproved ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>KYC Approved • Reels &amp; Collabs Active</span>
                </span>
              ) : hasAnyRejection ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold bg-rose-50 text-[#FA2D48] border border-rose-200 shadow-2xs">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FA2D48]" />
                  <span>KYC Action Required</span>
                </span>
              ) : isOverallPending ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>KYC Pending Admin Approval</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>KYC Documents Required</span>
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
              KYC Verification
            </h1>
            <p className="text-xs text-slate-500 leading-normal">
              Statutory compliance and identity verification. Complete Profile approval first, then submit KYC documents to unlock promotional reels and brand collabs.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenUploadModal}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-black text-white shadow-md transition-all cursor-pointer ${
                !canSubmitKyc
                  ? 'bg-slate-400 hover:bg-slate-500 shadow-slate-400/25'
                  : 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] shadow-rose-500/25 hover:scale-[1.02] active:scale-98'
              }`}
            >
              <UploadCloud className="w-4 h-4 text-white" />
              <span>
                {!canSubmitKyc
                  ? 'Awaiting Profile Approval'
                  : isNotSubmitted
                  ? 'Upload KYC Documents'
                  : 'Update KYC Documents'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Profile Approval Pending Notice (Step 1 Gate) */}
      {isProfilePending && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-amber-900">
                  Step 1: Creator Profile Approval Pending
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-200 text-amber-900">
                  Step 1 of 2
                </span>
              </div>
              <p className="text-xs text-amber-900 leading-relaxed">
                Your influencer profile is currently under review by our admin team. As soon as your profile is approved, document uploading (PAN, Aadhaar, Bank/UPI) will be enabled.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Profile Rejection Notice */}
      {isProfileRejected && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-sm sm:text-base text-rose-900">
                Creator Profile Application Rejected
              </h3>
              <p className="text-xs text-rose-800 leading-relaxed">
                {profile?.rejectionReason || 'Your creator application was not approved by administration. Statutory KYC submission is currently unavailable.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Prominent Rejection Alert Banner if applicable */}
      {hasAnyRejection && isProfileApproved && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-500 text-rose-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-rose-900">
                  KYC Verification Rejected
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white shadow-2xs">
                  Rejected
                </span>
              </div>
              <p className="text-xs text-rose-900 leading-relaxed">
                <span className="font-bold text-rose-950">Reviewer Note:</span>{' '}
                <span className="bg-rose-100/90 px-2 py-0.5 rounded-md font-semibold text-rose-950 border border-rose-300">
                  &ldquo;{bankRejectionReason}&rdquo;
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 active:scale-95 whitespace-nowrap"
          >
            <span>Fix &amp; Resubmit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Under Review Alert Banner if applicable */}
      {isOverallPending && isProfileApproved && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-amber-900">
                KYC Verification In Progress
              </h3>
              <p className="text-[11.5px] text-amber-800 leading-relaxed mt-0.5">
                Compliance team is verifying your documents. Features will unlock upon approval.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Unsubmitted Alert Banner if applicable */}
      {isNotSubmitted && isProfileApproved && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-950 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <UploadCloud className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-amber-900">
                KYC Documents Required
              </h3>
              <p className="text-[11.5px] text-amber-800 leading-relaxed mt-0.5">
                Your profile is approved! Upload PAN and bank details now to unlock reel publishing and brand collaborations.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs shrink-0"
          >
            <span>Upload Documents Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 2. FOUR CORE STATUTORY KYC CARDS                                    */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* CARD 1: PAN CARD VERIFICATION */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">PAN Card Verification</h3>
                  <p className="text-[11px] text-slate-500">TDS 5% Compliance (Sec 194H)</p>
                </div>
              </div>
              {getStatusBadge(panStatus)}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">PAN Number</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 uppercase">
                    {hasPanDoc ? (panNumber || mergedKyc.panNumber || panData.number || '-') : 'Not Submitted'}
                  </span>
                  {hasPanDoc && (panNumber || mergedKyc.panNumber || panData.number) && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(panNumber || mergedKyc.panNumber || panData.number, 'PAN')}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      title="Copy PAN"
                    >
                      {copiedField === 'PAN' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              {(panImageUrl || panFile) && (
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">PAN Document</span>
                  <button
                    type="button"
                    onClick={() =>
                      openDocumentPreview(
                        panFile ? URL.createObjectURL(panFile) : panImageUrl,
                        'PAN Card Document',
                        panNumber || 'Tax Identification',
                        panFile
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FA2D48] hover:text-rose-700 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Document</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <span>{hasPanDoc ? 'Update PAN Details' : 'Upload PAN Card'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 2: GOVERNMENT AADHAAR / ID VERIFICATION */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-200/80 flex items-center justify-center">
                  <FileCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Government ID (Aadhaar)</h3>
                  <p className="text-[11px] text-slate-500">Identity &amp; Address Verification</p>
                </div>
              </div>
              {getStatusBadge(aadharStatus)}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Aadhaar Number</span>
                <span className="font-mono font-bold text-slate-900">
                  {hasAadharDoc ? (formatAadhaar(aadharNumber || mergedKyc.aadharNumber || aadharData.number) || '-') : 'Not Submitted'}
                </span>
              </div>

              {(aadharImageUrl || aadharFrontFile || aadharBackFile) && (
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">Aadhaar Document</span>
                  <button
                    type="button"
                    onClick={() =>
                      openDocumentPreview(
                        aadharFrontFile || aadharBackFile
                          ? URL.createObjectURL(aadharFrontFile || aadharBackFile)
                          : aadharImageUrl,
                        'Aadhaar Card Document',
                        formatAadhaar(aadharNumber) || 'Government Identity Proof',
                        aadharFrontFile || aadharBackFile
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FA2D48] hover:text-rose-700 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Document</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <span>{hasAadharDoc ? 'Update Aadhaar Card' : 'Upload Aadhaar Card'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 3: BANK SETTLEMENT ACCOUNT */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Bank Account Details</h3>
                  <p className="text-[11px] text-slate-500">Weekly Friday Escrow Payouts</p>
                </div>
              </div>
              {getStatusBadge(bankStatus)}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Account Holder</span>
                <span className="font-bold text-slate-900">{hasBankDoc ? (accountHolderName || bankData.accountHolderName || profile?.name || 'Not Set') : 'Not Set'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Bank Name</span>
                <span className="font-bold text-slate-900">{hasBankDoc ? (bankName || bankData.bankName || 'Not Set') : 'Not Set'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Account Number</span>
                <span className="font-mono font-bold text-slate-900">
                  {hasBankDoc ? (accountNumber ? `•••• ${accountNumber.slice(-4)}` : bankData.accountNumber ? `•••• ${String(bankData.accountNumber).slice(-4)}` : 'Not Set') : 'Not Set'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">IFSC Code</span>
                <span className="font-mono font-bold text-slate-900 uppercase">{hasBankDoc ? (ifscCode || bankData.ifscCode || 'Not Set') : 'Not Set'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <span>{hasBankDoc ? 'Update Bank Account' : 'Link Bank Account'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 4: UPI ID & QR CODE */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 border border-purple-200/80 flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">UPI VPA &amp; QR Code</h3>
                  <p className="text-[11px] text-slate-500">Instant Direct UPI Disbursements</p>
                </div>
              </div>
              {getStatusBadge(qrStatus)}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">UPI VPA</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#FA2D48]">
                    {hasQrDoc ? (upiId || mergedKyc.upiId || qrData.upiId || 'Not Set') : 'Not Set'}
                  </span>
                  {hasQrDoc && (upiId || mergedKyc.upiId || qrData.upiId) && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(upiId || mergedKyc.upiId || qrData.upiId, 'UPI ID')}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      title="Copy UPI ID"
                    >
                      {copiedField === 'UPI ID' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              {(qrImageUrl || qrFile) && (
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">Uploaded QR Code</span>
                  <button
                    type="button"
                    onClick={() =>
                      openDocumentPreview(
                        qrFile ? URL.createObjectURL(qrFile) : qrImageUrl,
                        'UPI QR Code',
                        upiId || 'Instant UPI Settlement',
                        qrFile
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FA2D48] hover:text-rose-700 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View QR Code</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <span>{hasQrDoc ? 'Update UPI / QR Code' : 'Add UPI / QR Code'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. MODAL: SUBMIT / UPDATE KYC DOCUMENTS                              */}
      {/* ==================================================================== */}
      {showKYCModal &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
            <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#FA2D48] flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Submit Creator KYC Details</h2>
                    <p className="text-xs text-slate-500">Provide verified compliance details for instant payout clearance</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKYCModal(false)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleKYCSubmit} autoComplete="off" className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                {/* Section 1: PAN Card */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                  <KycAutofillUploadField
                    type="pan"
                    label="1. PAN Card Details"
                    subLabel="Mandatory for TDS 5%"
                    value={panNumber}
                    onChangeValue={(val) => {
                      setPanNumber(val);
                      if (formErrors.panNumber) setFormErrors((prev) => ({ ...prev, panNumber: null }));
                    }}
                    file={panFile}
                    onFileSelect={(f) => {
                      setPanFile(f);
                      if (formErrors.panImage) setFormErrors((prev) => ({ ...prev, panImage: null }));
                    }}
                    fileLabel="PAN Card Photo / Document"
                    theme="influencer"
                  />
                  {formErrors.panNumber && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.panNumber}</span>
                    </p>
                  )}
                  {formErrors.panImage && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.panImage}</span>
                    </p>
                  )}
                </div>

                {/* Section 2: Aadhaar Number */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                  <KycAutofillUploadField
                    type="aadhaar"
                    label="2. Government ID (Aadhaar)"
                    subLabel="Government Identity Proof"
                    value={aadharNumber}
                    onChangeValue={(val) => {
                      setAadharNumber(val);
                      if (formErrors.aadharNumber) setFormErrors((prev) => ({ ...prev, aadharNumber: null }));
                    }}
                    file={aadharFrontFile}
                    onFileSelect={(f) => {
                      setAadharFrontFile(f);
                      if (formErrors.aadharImage) setFormErrors((prev) => ({ ...prev, aadharImage: null }));
                    }}
                    fileLabel="Aadhaar Card Photo (Front/Back)"
                    theme="influencer"
                  />
                  {formErrors.aadharNumber && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.aadharNumber}</span>
                    </p>
                  )}
                  {formErrors.aadharImage && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.aadharImage}</span>
                    </p>
                  )}
                </div>

                {/* Section 3: Bank Settlement Details */}
                <div className="space-y-3 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>3. Bank Account for Direct UPI / Escrow</span>
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">Weekly Payout Release</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Account Holder Name</label>
                      <input
                        type="text"
                        name="kyc_account_holder"
                        autoComplete="new-password"
                        data-lpignore="true"
                        data-form-type="other"
                        value={accountHolderName}
                        onChange={(e) => {
                          setAccountHolderName(e.target.value);
                          if (formErrors.accountHolderName) setFormErrors((prev) => ({ ...prev, accountHolderName: null }));
                        }}
                        placeholder="As shown in passbook"
                        className={`w-full px-3 py-2 text-xs rounded-xl border bg-white text-slate-900 focus:ring-2 outline-none ${
                          formErrors.accountHolderName ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200' : 'border-slate-200 focus:border-[#FA2D48] focus:ring-[#FA2D48]/15'
                        }`}
                      />
                      {formErrors.accountHolderName && (
                        <p className="text-[10px] text-rose-600 mt-1">{formErrors.accountHolderName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Bank Name</label>
                      <input
                        type="text"
                        name="kyc_bank_name"
                        autoComplete="new-password"
                        data-lpignore="true"
                        data-form-type="other"
                        value={bankName}
                        onChange={(e) => {
                          setBankName(e.target.value);
                          if (formErrors.bankName) setFormErrors((prev) => ({ ...prev, bankName: null }));
                        }}
                        placeholder="e.g. HDFC Bank, ICICI Bank"
                        className={`w-full px-3 py-2 text-xs rounded-xl border bg-white text-slate-900 focus:ring-2 outline-none ${
                          formErrors.bankName ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200' : 'border-slate-200 focus:border-[#FA2D48] focus:ring-[#FA2D48]/15'
                        }`}
                      />
                      {formErrors.bankName && (
                        <p className="text-[10px] text-rose-600 mt-1">{formErrors.bankName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Account Number</label>
                      <input
                        type="text"
                        name="kyc_account_number"
                        autoComplete="new-password"
                        data-lpignore="true"
                        data-form-type="other"
                        value={accountNumber}
                        onChange={(e) => {
                          setAccountNumber(e.target.value.replace(/\D/g, ''));
                          if (formErrors.accountNumber) setFormErrors((prev) => ({ ...prev, accountNumber: null }));
                        }}
                        placeholder="9 to 18 digit account number"
                        className={`w-full px-3 py-2 text-xs font-mono rounded-xl border bg-white text-slate-900 focus:ring-2 outline-none ${
                          formErrors.accountNumber ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200' : 'border-slate-200 focus:border-[#FA2D48] focus:ring-[#FA2D48]/15'
                        }`}
                      />
                      {formErrors.accountNumber && (
                        <p className="text-[10px] text-rose-600 mt-1">{formErrors.accountNumber}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">IFSC Code</label>
                      <input
                        type="text"
                        name="kyc_ifsc_code"
                        autoComplete="new-password"
                        data-lpignore="true"
                        data-form-type="other"
                        maxLength={11}
                        value={ifscCode}
                        onChange={(e) => {
                          setIfscCode(e.target.value.toUpperCase());
                          if (formErrors.ifscCode) setFormErrors((prev) => ({ ...prev, ifscCode: null }));
                        }}
                        placeholder="e.g. HDFC0001824"
                        className={`w-full px-3 py-2 text-xs font-mono uppercase rounded-xl border bg-white text-slate-900 focus:ring-2 outline-none ${
                          formErrors.ifscCode ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200' : 'border-slate-200 focus:border-[#FA2D48] focus:ring-[#FA2D48]/15'
                        }`}
                      />
                      {formErrors.ifscCode && (
                        <p className="text-[10px] text-rose-600 mt-1">{formErrors.ifscCode}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 4: UPI ID & QR Code */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                  <KycAutofillUploadField
                    type="upi"
                    label="4. UPI Virtual Payment Address (VPA)"
                    subLabel="Fast Instant Transfers"
                    value={upiId}
                    onChangeValue={(val) => {
                      setUpiId(val);
                      if (formErrors.payout) setFormErrors((prev) => ({ ...prev, payout: null }));
                    }}
                    file={qrFile}
                    onFileSelect={setQrFile}
                    fileLabel="Upload UPI QR Code (Optional)"
                    theme="influencer"
                  />
                  {formErrors.payout && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-2 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formErrors.payout}</span>
                    </p>
                  )}
                </div>

                {/* Modal Footer Buttons */}
                <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowKYCModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || isKycSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FA2D48] text-white text-xs font-bold shadow-md shadow-rose-500/25 hover:shadow-lg transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting || isKycSubmitting ? (
                      <>
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        <span>Submitting KYC...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Save &amp; Submit KYC for Review</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ==================================================================== */}
      {/* 4. MODAL: IMAGE & PDF DOCUMENT PREVIEW LIGHTBOX                      */}
      {/* ==================================================================== */}
      {previewImage &&
        createPortal(
          <div
            onClick={() => setPreviewImage(null)}
            className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150 cursor-zoom-out font-sans"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-3xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 cursor-default flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="p-4 sm:px-6 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-white truncate">
                      {previewImage.title}
                    </h3>
                    {previewImage.isPdf && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-[#FA2D48] border border-rose-500/30 whitespace-nowrap">
                        PDF Document
                      </span>
                    )}
                  </div>
                  {previewImage.sub && (
                    <p className="text-xs text-slate-400 font-mono mt-0.5 truncate">{previewImage.sub}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {previewImage.url && (
                    <a
                      href={previewImage.url}
                      target="_blank"
                      rel="noreferrer"
                      download={previewImage.fileName || 'kyc-document'}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                      title="Open / Download Document"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewImage(null)}
                    className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Content Body */}
              <div className="p-4 sm:p-6 bg-slate-950/60 flex items-center justify-center min-h-[340px] max-h-[75vh] overflow-hidden">
                {previewImage.isPdf ? (
                  previewImage.url && !imageLoadError ? (
                    <iframe
                      src={previewImage.url}
                      title={previewImage.title}
                      className="w-full h-[65vh] rounded-2xl border-0 bg-white shadow-lg"
                      onError={() => setImageLoadError(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-8 text-center text-white space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-[#FA2D48] flex items-center justify-center">
                        <FileText className="w-8 h-8" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          {previewImage.fileName || previewImage.title}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
                          PDF Document attached for statutory compliance. View or download the full document below.
                        </p>
                      </div>
                      <div className="flex items-center gap-3 pt-2">
                        {previewImage.url && (
                          <a
                            href={previewImage.url}
                            target="_blank"
                            rel="noreferrer"
                            download={previewImage.fileName || 'kyc-document.pdf'}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:opacity-95 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download / Open PDF</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewImage(null);
                            setShowKYCModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Re-attach Document</span>
                        </button>
                      </div>
                    </div>
                  )
                ) : !imageLoadError && previewImage.url ? (
                  <img
                    src={previewImage.url}
                    alt={previewImage.title}
                    onError={() => setImageLoadError(true)}
                    className="max-h-[65vh] max-w-full object-contain rounded-xl shadow-lg"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-center text-white space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center">
                      <FileText className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-200">{previewImage.title}</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-xs leading-relaxed">
                        Document scan file attached for verification. If the previous file session expired, please re-attach.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      {previewImage.url && !previewImage.url.startsWith('blob:') && (
                        <a
                          href={previewImage.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Document</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewImage(null);
                          setShowKYCModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FA2D48] hover:bg-rose-600 text-xs font-bold text-white transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Update / Re-attach File</span>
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

export default InfluencerKYC;
