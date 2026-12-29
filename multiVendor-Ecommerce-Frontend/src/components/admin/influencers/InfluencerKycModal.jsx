// src/components/admin/influencers/InfluencerKycModal.jsx
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ShieldCheck,
  CreditCard,
  Building2,
  QrCode,
  FileText,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ZoomIn,
  Copy,
  Check,
  MapPin,
  Mail,
  Loader2,
  User,
  Clock,
} from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';
import { resolveKycImageUrl, formatAadhaar } from '../../../utils/influencerKyc';
import { reviewAdminInfluencerKyc, reviewAdminInfluencer } from '../../../redux/admin/adminApi';
import { useAppDispatch } from '../../../hooks/reduxHooks';
import { toast } from '../../../context/ToastContext';

export const InfluencerKycModal = ({
  influencer,
  detailedData,
  onClose,
  onStatusUpdated,
}) => {
  const dispatch = useAppDispatch();
  const [copiedField, setCopiedField] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  // Account approval inside modal
  const [showAccountRejectBox, setShowAccountRejectBox] = useState(false);
  const [accountRejectReason, setAccountRejectReason] = useState('');

  if (!influencer) return null;

  // Merge shallow list info with detailed influencer payload from API
  const inf = { ...influencer, ...(detailedData || {}) };
  const kyc = inf.kyc || {};
  const panData = kyc.pan || {};
  const aadharData = kyc.aadhar || {};
  const bankData = kyc.bank || kyc.bankDetails || {};
  const qrData = kyc.qr || {};

  // Resolve values
  const panNumber = panData.panNumber || kyc.panNumber || inf.panNumber || inf.pan || '';
  const panImg = resolveKycImageUrl(panData.image?.url || panData.image || kyc.panImage);

  const aadharNumber = aadharData.aadharNumber || kyc.aadharNumber || inf.aadharNumber || '';
  const aadharFrontImg = resolveKycImageUrl(aadharData.image?.url || aadharData.frontImage || aadharData.image || kyc.aadharImage);
  const aadharBackImg = resolveKycImageUrl(aadharData.backImage || kyc.aadharBackImage);

  const bankName = bankData.bankName || kyc.bankName || inf.bankName || '';
  const accountHolderName = bankData.accountHolderName || kyc.accountHolderName || inf.accountHolderName || '';
  const accountNumber = bankData.accountNumber || kyc.accountNumber || inf.accountNumber || '';
  const ifscCode = bankData.ifscCode || kyc.ifscCode || inf.ifscCode || '';

  const upiId = qrData.upiId || kyc.upiId || inf.upiId || '';
  const qrImg = resolveKycImageUrl(qrData.image?.url || qrData.image || kyc.qrCode);

  // Account Approval status
  const rawApprovalStatus = String(inf.approvalStatus || inf.status || 'pending').toLowerCase();
  const isAccountApproved = rawApprovalStatus === 'approved';
  const isAccountRejected = rawApprovalStatus === 'rejected';
  const isAccountPending = !isAccountApproved && !isAccountRejected;

  const rawKycStatus = (kyc.status || inf.kycStatus || inf.approvalStatus || (inf.isKycVerified ? 'approved' : 'pending')).toLowerCase();
  const isKycApproved = rawKycStatus === 'approved' || rawKycStatus === 'verified' || inf.isKycVerified === true;
  const isKycRejected = rawKycStatus === 'rejected';

  const copyToClipboard = (text, field) => {
    if (!text || text === '-') return;
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    toast.success(`Copied ${field}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleKycReview = async (status) => {
    if (status === 'rejected' && !rejectionReason.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }

    setIsActionLoading(true);
    try {
      await dispatch(
        reviewAdminInfluencerKyc({
          id: inf.id || inf._id,
          status,
          rejectionReason: status === 'rejected' ? rejectionReason : undefined,
        })
      ).unwrap();

      toast.success(`Influencer KYC marked as ${status}.`);
      if (onStatusUpdated) onStatusUpdated();
      onClose();
    } catch (err) {
      toast.error(err || `Failed to update KYC status.`);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleAccountApproval = async (status) => {
    if (status === 'rejected' && !accountRejectReason.trim()) {
      toast.error('Please enter a rejection reason for the account.');
      return;
    }

    setIsActionLoading(true);
    try {
      await dispatch(
        reviewAdminInfluencer({
          id: inf.id || inf._id,
          status,
          reason: status === 'rejected' ? accountRejectReason.trim() : undefined,
        })
      ).unwrap();

      toast.success(
        status === 'approved'
          ? `Creator account approved! They are now visible on the Vendor hire list.`
          : `Creator account rejected.`
      );
      if (onStatusUpdated) onStatusUpdated();
      onClose();
    } catch (err) {
      toast.error(err || `Failed to update creator account approval status.`);
    } finally {
      setIsActionLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans animate-fade-in">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] my-auto flex flex-col shadow-2xl border border-stone-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 pb-3 shrink-0 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center border border-amber-200/60">
              <ShieldCheck className="w-5 h-5 text-[#C5A25D]" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span>Influencer KYC Verification Dossier</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isKycApproved
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : isKycRejected
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {isKycApproved ? 'Approved' : isKycRejected ? 'Rejected' : 'Pending Review'}
                </span>
              </h3>
              <p className="text-slate-500 text-xs">
                Review verified identity, PAN, Aadhaar, Bank Details & UPI submitted by creator.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 font-sans text-xs">
          {/* Account Status Banner & Quick Action */}
          <div className="p-4 rounded-2xl border bg-stone-50/70 border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">Account Authorization:</span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isAccountApproved
                      ? 'bg-emerald-100 text-emerald-800'
                      : isAccountRejected
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isAccountApproved ? 'Approved (Visible to Vendors)' : isAccountRejected ? 'Rejected' : 'Pending Admin Decision'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {isAccountApproved
                  ? 'This creator is active and visible in the vendor hire list for tender campaigns.'
                  : 'Approve this account to allow vendors to discover and send tenders to this creator.'}
              </p>
            </div>

            {isAccountPending && !showAccountRejectBox && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isActionLoading}
                  onClick={() => handleAccountApproval('approved')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs cursor-pointer inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Account</span>
                </button>
                <button
                  type="button"
                  disabled={isActionLoading}
                  onClick={() => setShowAccountRejectBox(true)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject Account</span>
                </button>
              </div>
            )}
          </div>

          {/* Account Rejection Box */}
          {showAccountRejectBox && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-2.5 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" /> Reason for Account Rejection
                </span>
                <button
                  type="button"
                  onClick={() => setShowAccountRejectBox(false)}
                  className="text-rose-500 hover:text-rose-700 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
              <textarea
                value={accountRejectReason}
                onChange={(e) => setAccountRejectReason(e.target.value)}
                placeholder="Explain why the account is rejected (e.g., Incomplete profile details)..."
                rows={2}
                className="w-full p-2.5 bg-white border border-rose-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
              <button
                type="button"
                disabled={isActionLoading || !accountRejectReason.trim()}
                onClick={() => handleAccountApproval('rejected')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                {isActionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                <span>Confirm Account Rejection</span>
              </button>
            </div>
          )}

          {/* Creator Profile Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80">
            <div className="flex items-center gap-3">
              <img
                src={inf.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(inf.name)}&background=0A1128&color=F1D779&bold=true`}
                alt={inf.name}
                className="w-12 h-12 rounded-full object-cover border border-stone-200 shadow-2xs shrink-0"
              />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{inf.name}</h4>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 text-[11px] mt-0.5">
                  <span className="flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" />
                    {inf.email || 'No email registered'}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {inf.location || 'Global'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 border-t sm:border-t-0 sm:border-l border-stone-200 pt-2 sm:pt-0 sm:pl-4 text-left sm:text-right shrink-0">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Rate / Video</span>
                <span className="font-bold text-slate-900 text-sm">
                  {inf.chargePerVideo > 0 ? formatCurrency(inf.chargePerVideo) : 'Custom'}
                </span>
              </div>
            </div>
          </div>

          {/* Document Pillars Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. PAN Card Document */}
            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span className="font-bold text-slate-900">PAN Card Verification</span>
                </div>
                {panNumber ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Uploaded
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-stone-100 text-slate-500">
                    Not Uploaded
                  </span>
                )}
              </div>

              <div>
                <label className="text-[10.5px] uppercase font-bold text-slate-400 tracking-wider block">PAN Number</label>
                <div className="flex items-center justify-between mt-1 p-2 bg-stone-50 rounded-xl border border-stone-200/60 font-mono font-bold text-slate-900">
                  <span>{panNumber || '—'}</span>
                  {panNumber && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(panNumber, 'PAN')}
                      className="p-1 hover:bg-stone-200 rounded text-slate-500 cursor-pointer"
                      title="Copy PAN"
                    >
                      {copiedField === 'PAN' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[10.5px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">Document Proof</span>
                {panImg ? (
                  <div
                    onClick={() => setPreviewImage({ url: panImg, title: 'PAN Card Proof' })}
                    className="group relative h-28 w-full rounded-xl border border-stone-200 overflow-hidden bg-stone-50 cursor-pointer flex items-center justify-center hover:border-indigo-400 transition-colors"
                  >
                    <img src={panImg} alt="PAN Proof" className="w-full h-full object-contain" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white font-bold text-xs">
                      <ZoomIn className="w-4 h-4" /> Click to inspect
                    </div>
                  </div>
                ) : (
                  <div className="h-24 rounded-xl border border-dashed border-stone-200 bg-stone-50/50 flex flex-col items-center justify-center text-slate-400 text-[11px]">
                    <FileText className="w-5 h-5 mb-1 opacity-40" />
                    <span>No document image provided</span>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Aadhaar Verification */}
            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-slate-900">Aadhaar Card Verification</span>
                </div>
                {aadharNumber || aadharFrontImg ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Uploaded
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-stone-100 text-slate-500">
                    Not Uploaded
                  </span>
                )}
              </div>

              <div>
                <label className="text-[10.5px] uppercase font-bold text-slate-400 tracking-wider block">Aadhaar Number</label>
                <div className="flex items-center justify-between mt-1 p-2 bg-stone-50 rounded-xl border border-stone-200/60 font-mono font-bold text-slate-900">
                  <span>{formatAadhaar(aadharNumber) || '—'}</span>
                  {aadharNumber && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(aadharNumber, 'Aadhaar')}
                      className="p-1 hover:bg-stone-200 rounded text-slate-500 cursor-pointer"
                      title="Copy Aadhaar"
                    >
                      {copiedField === 'Aadhaar' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[10.5px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">Document Proof</span>
                <div className="grid grid-cols-2 gap-2">
                  {aadharFrontImg ? (
                    <div
                      onClick={() => setPreviewImage({ url: aadharFrontImg, title: 'Aadhaar Front Proof' })}
                      className="group relative h-28 rounded-xl border border-stone-200 overflow-hidden bg-stone-50 cursor-pointer flex items-center justify-center hover:border-emerald-400 transition-colors"
                    >
                      <img src={aadharFrontImg} alt="Aadhaar Front" className="w-full h-full object-contain" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 text-white font-bold text-[10px]">
                        <ZoomIn className="w-3.5 h-3.5" /> Front
                      </div>
                    </div>
                  ) : (
                    <div className="h-28 rounded-xl border border-dashed border-stone-200 bg-stone-50/50 flex flex-col items-center justify-center text-slate-400 text-[10.5px]">
                      <span>Front missing</span>
                    </div>
                  )}

                  {aadharBackImg ? (
                    <div
                      onClick={() => setPreviewImage({ url: aadharBackImg, title: 'Aadhaar Back Proof' })}
                      className="group relative h-28 rounded-xl border border-stone-200 overflow-hidden bg-stone-50 cursor-pointer flex items-center justify-center hover:border-emerald-400 transition-colors"
                    >
                      <img src={aadharBackImg} alt="Aadhaar Back" className="w-full h-full object-contain" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 text-white font-bold text-[10px]">
                        <ZoomIn className="w-3.5 h-3.5" /> Back
                      </div>
                    </div>
                  ) : (
                    <div className="h-28 rounded-xl border border-dashed border-stone-200 bg-stone-50/50 flex flex-col items-center justify-center text-slate-400 text-[10.5px]">
                      <span>Back optional/missing</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Bank Account Details */}
            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span className="font-bold text-slate-900">Bank Account Details</span>
                </div>
                {accountNumber ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Uploaded
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-stone-100 text-slate-500">
                    Not Uploaded
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Account Holder</label>
                  <p className="font-semibold text-slate-900 mt-0.5">{accountHolderName || '—'}</p>
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Bank Name</label>
                  <p className="font-semibold text-slate-900 mt-0.5">{bankName || '—'}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-stone-100">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Account Number</label>
                    <p className="font-mono font-bold text-slate-900 mt-0.5">{accountNumber || '—'}</p>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">IFSC Code</label>
                    <p className="font-mono font-bold text-slate-900 mt-0.5">{ifscCode || '—'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. UPI & QR Code */}
            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <div className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-purple-600" />
                  <span className="font-bold text-slate-900">UPI & QR Code Payout</span>
                </div>
                {upiId || qrImg ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Uploaded
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-stone-100 text-slate-500">
                    Not Uploaded
                  </span>
                )}
              </div>

              <div>
                <label className="text-[10.5px] uppercase font-bold text-slate-400 tracking-wider block">UPI ID / VPA</label>
                <div className="flex items-center justify-between mt-1 p-2 bg-stone-50 rounded-xl border border-stone-200/60 font-mono font-bold text-slate-900">
                  <span>{upiId || '—'}</span>
                  {upiId && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(upiId, 'UPI ID')}
                      className="p-1 hover:bg-stone-200 rounded text-slate-500 cursor-pointer"
                      title="Copy UPI ID"
                    >
                      {copiedField === 'UPI ID' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[10.5px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">QR Code Proof</span>
                {qrImg ? (
                  <div
                    onClick={() => setPreviewImage({ url: qrImg, title: 'Payout QR Code' })}
                    className="group relative h-28 w-28 rounded-xl border border-stone-200 overflow-hidden bg-stone-50 cursor-pointer flex items-center justify-center hover:border-purple-400 transition-colors mx-auto"
                  >
                    <img src={qrImg} alt="QR Code" className="w-full h-full object-contain" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold text-[10px]">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ) : (
                  <div className="h-24 rounded-xl border border-dashed border-stone-200 bg-stone-50/50 flex flex-col items-center justify-center text-slate-400 text-[11px]">
                    <span>No QR Code uploaded</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Rejection input box if triggered */}
          {showRejectBox && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-2.5 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" /> Reason for KYC Rejection
                </span>
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="text-rose-500 hover:text-rose-700 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why the KYC is rejected (e.g., Unclear PAN copy, mismatch in bank account name, etc.)..."
                rows={2}
                className="w-full p-2.5 bg-white border border-rose-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
              <button
                type="button"
                disabled={isActionLoading || !rejectionReason.trim()}
                onClick={() => handleKycReview('rejected')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                {isActionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                <span>Confirm KYC Rejection</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer: Action Controls */}
        <div className="p-4 sm:px-6 sm:py-3.5 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#FAF9F7] shrink-0">
          <div className="text-slate-500 text-[11px]">
            {isKycApproved ? (
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Creator is fully KYC verified & authorized for payouts.
              </span>
            ) : isKycRejected ? (
              <span className="text-rose-700 font-bold flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> KYC was rejected. Creator can resubmit documents.
              </span>
            ) : (
              <span className="text-amber-800 font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-600" /> Awaiting compliance decision.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-stone-200 hover:bg-stone-50 cursor-pointer shadow-2xs transition-colors"
            >
              Close
            </button>

            {!isKycApproved && (
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => handleKycReview('approved')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs transition-colors inline-flex items-center gap-1.5"
              >
                {isActionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Approve KYC</span>
              </button>
            )}

            {!isKycRejected && !showRejectBox && (
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => setShowRejectBox(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer shadow-2xs transition-colors inline-flex items-center gap-1.5"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject KYC</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Image Zoom Lightbox */}
      {previewImage && (
        <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-4 space-y-3 relative shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{previewImage.title}</h4>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1 rounded-full bg-stone-100 hover:bg-stone-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[70vh] flex items-center justify-center overflow-auto p-2 bg-stone-50 rounded-xl">
              <img src={previewImage.url} alt="Proof" className="max-h-[65vh] object-contain rounded" />
            </div>
            <div className="flex justify-end">
              <a
                href={previewImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open original document in new tab
              </a>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

export default InfluencerKycModal;
