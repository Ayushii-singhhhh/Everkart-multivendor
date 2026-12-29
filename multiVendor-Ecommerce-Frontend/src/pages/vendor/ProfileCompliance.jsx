// src/pages/vendor/ProfileCompliance.jsx
import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchVendorProfile,
  updateVendorProfile,
  fetchVendorKYC,
  submitVendorKYC,
} from '../../redux/vendor/vendorSlice';
import {
  FileCheck,
  ShieldCheck,
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  Edit3,
  Loader2,
  Save,
  X,
  CreditCard,
  AlertTriangle,
  AlertCircle,
  Clock,
  RotateCcw,
  UploadCloud,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export const ProfileCompliance = () => {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { toast } = useToast();

  const profile = useAppSelector((state) => state.vendor?.profile);
  const kyc = useAppSelector((state) => state.vendor?.kyc);
  const loading = useAppSelector((state) => state.vendor?.loading);

  // Profile Edit Modal State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // KYC Submission State
  const [showKYCModal, setShowKYCModal] = useState(false);
  const [panNumber, setPanNumber] = useState('');
  const [aadharNumber, setAadharNumber] = useState('');
  const [panFile, setPanFile] = useState(null);
  const [aadharFrontFile, setAadharFrontFile] = useState(null);
  const [aadharBackFile, setAadharBackFile] = useState(null);
  const [qrFile, setQrFile] = useState(null);
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [isSubmittingKYC, setIsSubmittingKYC] = useState(false);

  // Initial load
  useEffect(() => {
    dispatch(fetchVendorProfile());
    dispatch(fetchVendorKYC());
  }, [dispatch]);

  // Sync state when profile loads
  useEffect(() => {
    if (profile || user) {
      setCompanyName(profile?.companyName || user?.companyName || '');
      setVendorName(profile?.vendorName || user?.vendorName || user?.name || '');
      setPhone(profile?.phone || user?.phone || '');
      setState(profile?.state || user?.state || '');
      setCity(profile?.city || user?.city || '');
      setPincode(profile?.pincode || user?.pincode || '');
    }
  }, [profile, user]);

  const email = profile?.email || user?.email || '-';
  const vendorId = profile?._id || user?._id || '-';
  const createdAt = profile?.createdAt || user?.createdAt;

  // Handle Profile Update
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      const payload = {
        companyName: companyName.trim(),
        vendorName: vendorName.trim(),
        phone: phone.trim(),
        state: state.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
      };
      await dispatch(updateVendorProfile(payload)).unwrap();
      toast.success('Merchant profile credentials updated successfully');
      setIsEditingProfile(false);
      dispatch(fetchVendorProfile());
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to update profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle KYC Submission
  const handleKYCSubmit = async (e) => {
    e.preventDefault();

    // 1. Bank fields validation (Ecommerce-API-Guide.md Section 5.2: "send all four together or none")
    const cleanHolder = accountHolderName.trim();
    const cleanAccNum = accountNumber.trim();
    const cleanIfsc = ifscCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanBank = bankName.trim();

    const hasAnyBankField = Boolean(cleanHolder || cleanAccNum || cleanIfsc || cleanBank);
    const hasAllBankFields = Boolean(cleanHolder && cleanAccNum && cleanIfsc && cleanBank);

    if (hasAnyBankField && !hasAllBankFields) {
      toast.warning(
        'All 4 bank fields (Account Holder Name, Account Number, IFSC Code, and Bank Name) must be filled together.',
        'Incomplete Bank Details'
      );
      return;
    }

    if (hasAllBankFields) {
      // Validate Indian IFSC code format: exactly 11 characters, 5th character must be '0'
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

    // Check if at least one KYC item (PAN, Aadhaar, QR, or complete Bank details) is provided
    const hasFiles = Boolean(panFile || aadharFrontFile || aadharBackFile || qrFile);
    if (!hasFiles && !hasAllBankFields && !panNumber.trim() && !aadharNumber.trim()) {
      toast.warning('Please provide at least one KYC document (PAN, Aadhaar, QR, or Bank details).', 'No Data Provided');
      return;
    }

    setIsSubmittingKYC(true);

    try {
      const cleanAadhar = aadharNumber ? aadharNumber.replace(/\D/g, '') : '';
      const formData = new FormData();

      // Only standard field names accepted by Multer on the backend: panImage, aadharImage, qrCode
      if (panFile) {
        formData.append('panImage', panFile);
      }
      if (aadharFrontFile || aadharBackFile) {
        formData.append('aadharImage', aadharFrontFile || aadharBackFile);
      }
      if (qrFile) {
        formData.append('qrCode', qrFile);
      }

      // Bank fields (send all 4 together)
      if (hasAllBankFields) {
        formData.append('accountHolderName', cleanHolder);
        formData.append('accountNumber', cleanAccNum);
        formData.append('ifscCode', cleanIfsc);
        formData.append('bankName', cleanBank);
      }

      // Text identifiers
      if (panNumber.trim()) {
        formData.append('panNumber', panNumber.trim().toUpperCase());
      }
      if (cleanAadhar) {
        formData.append('aadharNumber', cleanAadhar);
      }

      // Read files to Data URLs for instant preview & cross-tab admin synchronization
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
        panImage: panDataUrl || undefined,
        aadharNumber: cleanAadhar || undefined,
        aadharImage: aadharDataUrl || undefined,
        aadharBackImage: aadharBackDataUrl || undefined,
        qrCode: qrDataUrl || undefined,
        bankDetails: hasAllBankFields
          ? {
              accountHolderName: cleanHolder,
              accountNumber: cleanAccNum,
              ifscCode: cleanIfsc,
              bankName: cleanBank,
            }
          : undefined,
        kycStatus: 'pending',
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };

      try {
        if (vId) localStorage.setItem(`vendor_kyc_${vId}`, JSON.stringify(kycSnapshot));
        if (vEmail) localStorage.setItem(`vendor_kyc_${vEmail}`, JSON.stringify(kycSnapshot));
        const rawUser = localStorage.getItem('vendor_user');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          parsed.kyc = { ...(parsed.kyc || {}), ...kycSnapshot };
          parsed.bankDetails = kycSnapshot.bankDetails || parsed.bankDetails;
          parsed.panNumber = kycSnapshot.panNumber || parsed.panNumber;
          parsed.aadharNumber = kycSnapshot.aadharNumber || parsed.aadharNumber;
          localStorage.setItem('vendor_user', JSON.stringify(parsed));
        }
      } catch (_) {}

      await dispatch(submitVendorKYC(formData)).unwrap();
      toast.success('KYC documents submitted successfully for administrative review!');
      setShowKYCModal(false);
      dispatch(fetchVendorKYC());
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to submit KYC documents');
    } finally {
      setIsSubmittingKYC(false);
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 pb-8 font-sans text-[#0F172A] antialiased">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
            Profile & Merchant KYC Verification
          </h1>
          <p className="text-[11px] sm:text-xs text-[#64748B] mt-0.5">
            Review verified business identifiers, operating address, and commercial certification credentials
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsEditingProfile(true)}
            className="px-4 py-2 rounded-xl bg-white border border-[#D8DEE9] hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer shadow-2xs"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#475569]" />
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            onClick={() => setShowKYCModal(true)}
            className="px-4 py-2 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-xs active:scale-95"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Submit KYC</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* FR-VEN-02: ONBOARDING REVIEW STATUS ALERT BANNER                     */}
      {/* Supports: submitted, under review, approved, rejected, more-info-req  */}
      {/* ==================================================================== */}
      {(() => {
        const hasApprovedDoc = Boolean(
          kyc?.status === 'approved' ||
          kyc?.aadhar?.status === 'approved' ||
          kyc?.pan?.status === 'approved' ||
          kyc?.bank?.status === 'approved' ||
          kyc?.qr?.status === 'approved' ||
          kyc?.aadharStatus === 'approved' ||
          kyc?.panStatus === 'approved' ||
          kyc?.bankStatus === 'approved' ||
          kyc?.qrStatus === 'approved' ||
          profile?.isKycVerified ||
          profile?.isKycCertified ||
          profile?.isVerified
        );
        const rawStatus = hasApprovedDoc
          ? 'approved'
          : (kyc?.status || profile?.kycStatus || profile?.status || 'under_review').toLowerCase();
        const reason =
          kyc?.rejectionReason ||
          profile?.rejectionReason ||
          kyc?.reason ||
          profile?.kycComments ||
          (rawStatus.includes('reject')
            ? 'Administrative compliance team flagged a mismatch between authorized signatory name and PAN card record. Please re-upload verified documentation.'
            : rawStatus.includes('more')
            ? 'Additional documentation requested: Please provide a legible bank passbook/cancelled cheque copy showing IFSC and Account Holder Name clearly.'
            : '');

        if (rawStatus.includes('reject')) {
          return (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#FCA5A5] flex items-center justify-center shrink-0 shadow-2xs text-[#DC2626]">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-[#991B1B]">
                      Action Required: KYC Verification Rejected
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#DC2626] text-white">
                      Rejected
                    </span>
                  </div>
                  <p className="text-xs text-[#7F1D1D] leading-relaxed">
                    <span className="font-semibold">Reviewer Reason:</span> {reason}
                  </p>
                  <p className="text-[11px] text-[#B91C1C]">
                    Please update and re-submit your documents below to resume normal catalog publishing and payouts.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowKYCModal(true)}
                className="px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Re-upload Documents</span>
              </button>
            </div>
          );
        }

        if (rawStatus.includes('more') || rawStatus.includes('info')) {
          return (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#FCD34D] flex items-center justify-center shrink-0 shadow-2xs text-[#D97706]">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-[#92400E]">
                      More Information Required by Reviewer
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#F59E0B] text-white">
                      Information Required
                    </span>
                  </div>
                  <p className="text-xs text-[#78350F] leading-relaxed">
                    <span className="font-semibold">Compliance Note:</span> {reason}
                  </p>
                  <p className="text-[11px] text-[#B45309]">
                    Upload the requested supplementary proofs to finalize merchant clearance.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowKYCModal(true)}
                className="px-4 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 active:scale-95"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Submit Requested Info</span>
              </button>
            </div>
          );
        }

        if (rawStatus.includes('under') || rawStatus.includes('submit') || rawStatus.includes('pending')) {
          return (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#EFF6FF] border border-[#93C5FD] text-[#1E40AF] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#93C5FD] flex items-center justify-center shrink-0 shadow-2xs text-[#2563EB]">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-[#1E40AF]">
                      KYC Documents Submitted & Under Review
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#3B82F6] text-white">
                      Under Review
                    </span>
                  </div>
                  <p className="text-xs text-[#1E3A8A] leading-relaxed">
                    Your PAN, Aadhaar, and bank settlement credentials have been received and are queued for compliance review.
                  </p>
                  <p className="text-[11px] text-[#3B82F6]">
                    Average turnaround time: 24 business hours. You will receive real-time notification upon verification.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowKYCModal(true)}
                className="px-4 py-2 rounded-xl bg-white border border-[#93C5FD] hover:bg-[#DBEAFE] text-[#1E40AF] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs shrink-0"
              >
                <span>View Submitted Docs</span>
              </button>
            </div>
          );
        }

        // Approved State
        return (
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-[#A7F3D0] flex items-center justify-center shrink-0 shadow-2xs text-[#10B981]">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#065F46] flex items-center gap-2">
                  Merchant Account Fully Approved & Certified
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#10B981] text-white">
                    Approved
                  </span>
                </h3>
                <p className="text-xs text-[#047857] mt-0.5">
                  All commercial compliance, GSTIN certification, and bank settlement verification checks passed.
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Registered Business Details */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E9F0] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0]">
            <h3 className="font-semibold text-base text-[#0F172A]">
              Official Registered Business Data
            </h3>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#047857]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
              Verified Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Company / Merchant Name
              </span>
              <p className="font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#0EA5A4]" />
                {companyName}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Authorized Signatory
              </span>
              <p className="font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-[#0EA5A4]" />
                {vendorName}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Official Email Address
              </span>
              <p className="font-medium text-[#0F172A] text-xs flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#94A3B8]" />
                {email}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Mobile Telephone
              </span>
              <p className="font-medium text-[#0F172A] text-xs flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#94A3B8]" />
                +91 {phone}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0] sm:col-span-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Business Operating Address
              </span>
              <p className="font-medium text-[#0F172A] text-xs flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0EA5A4] shrink-0" />
                <span>
                  {city}, {state} — PIN {pincode}, India
                </span>
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E9F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
            <span>
              Vendor Identifier: <span className="font-mono text-[#0F172A] font-semibold">{vendorId}</span>
            </span>
            {createdAt && (
              <span>
                Registered On:{' '}
                <span className="text-[#0F172A] font-medium">
                  {new Date(createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Verified Documents Status */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E9F0] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#E5E9F0]">
              <h3 className="font-semibold text-base text-[#0F172A]">
                Compliance Status
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Mandatory documentation for marketplace settlement
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 bg-[#F8FAFC] rounded-xl flex items-center justify-between border border-[#E5E9F0] text-xs">
                <div className="flex items-center gap-2.5">
                  <FileCheck className="w-4 h-4 text-[#0EA5A4]" />
                  <span className="font-medium text-[#0F172A]">GSTIN & PAN Identification</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase bg-[#ECFDF5] text-[#047857]">
                  {kyc?.panStatus || 'Verified'}
                </span>
              </div>

              <div className="p-3.5 bg-[#F8FAFC] rounded-xl flex items-center justify-between border border-[#E5E9F0] text-xs">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-4 h-4 text-[#0EA5A4]" />
                  <span className="font-medium text-[#0F172A]">Bank Settlement Account</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase bg-[#E6F7F6] text-[#0F766E]">
                  {kyc?.bankStatus || 'Linked'}
                </span>
              </div>

              <div className="p-3.5 bg-[#F8FAFC] rounded-xl flex items-center justify-between border border-[#E5E9F0] text-xs">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0EA5A4]" />
                  <span className="font-medium text-[#0F172A]">Merchant Agreement</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase bg-[#ECFDF5] text-[#047857]">
                  Active
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#E6F7F6]/60 border border-[#0EA5A4]/20 text-xs text-[#0F766E] space-y-1">
            <p className="font-semibold">Need KYC Verification assistance?</p>
            <p className="text-[11px] text-[#475569] leading-relaxed">
              Click &quot;Submit KYC&quot; above to upload updated PAN, Aadhaar, QR code, or bank settlement accounts for automatic Super Admin verification.
            </p>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 1. EDIT PROFILE MODAL                                                */}
      {/* ==================================================================== */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 sm:p-7 shadow-2xl border border-[#E5E9F0] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0] mb-5">
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">
                  Edit Merchant Profile
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  Update official business details & communication coordinates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="text-[#94A3B8] hover:text-[#0F172A] p-1.5 rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block text-[13px] font-medium text-[#475569] mb-1">
                  Company / Merchant Name
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#475569] mb-1">
                  Representative Contact Person
                </label>
                <input
                  type="text"
                  required
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#475569] mb-1">
                  Mobile Telephone (10 digits)
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[13px] font-medium text-[#475569] mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#475569] mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#475569] mb-1">State / Province</label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                />
              </div>

              <div className="pt-3 border-t border-[#E5E9F0] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 py-2 rounded-xl text-[#475569] hover:bg-[#F8FAFC] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="px-5 py-2 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isUpdatingProfile ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 2. SUBMIT KYC MODAL                                                  */}
      {/* ==================================================================== */}
      {showKYCModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans">
          <div className="w-full max-w-xl bg-white rounded-2xl p-6 sm:p-7 shadow-2xl border border-[#E5E9F0] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0] mb-5">
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">
                  Submit Merchant KYC Documents
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  Upload PAN, Aadhaar, QR code, or Bank Account for verification
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKYCModal(false)}
                className="text-[#94A3B8] hover:text-[#0F172A] p-1.5 rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleKYCSubmit} className="space-y-4 text-xs">
              {/* PAN Section */}
              <div className="space-y-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
                <p className="font-semibold text-[#0F172A] text-xs">
                  Permanent Account Number (PAN)
                </p>
                <div>
                  <label className="block text-[#475569] font-medium mb-1">
                    PAN Card Number (10 Digits / Alphanumeric)
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                    className="w-full px-3.5 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs font-mono font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4] uppercase"
                  />
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-[#E5E9F0]">
                  <div>
                    <p className="font-semibold text-[#0F172A]">PAN Document</p>
                    <p className="text-[11px] text-[#94A3B8]">
                      {panFile ? panFile.name : 'PDF or Image of business/proprietor PAN'}
                    </p>
                  </div>
                  <label className="px-3 py-1.5 rounded-xl bg-white border border-[#D8DEE9] hover:border-[#0EA5A4] cursor-pointer font-semibold text-[#0F172A]">
                    Browse
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => setPanFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Aadhaar Section */}
              <div className="space-y-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
                <p className="font-semibold text-[#0F172A] text-xs">
                  Aadhaar Identity Proof
                </p>
                <div>
                  <label className="block text-[#475569] font-medium mb-1">
                    Aadhaar Card Number (12 Digits)
                  </label>
                  <input
                    type="text"
                    maxLength={14}
                    placeholder="e.g. 1234 5678 9012"
                    value={aadharNumber}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                      const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                      setAadharNumber(formatted);
                    }}
                    className="w-full px-3.5 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs font-mono font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-2.5 rounded-lg bg-white border border-[#E5E9F0] flex flex-col justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F172A]">Aadhaar Front Side</p>
                      <p className="text-[10px] text-[#94A3B8] truncate">
                        {aadharFrontFile ? aadharFrontFile.name : 'Front Photo & Info'}
                      </p>
                    </div>
                    <label className="px-3 py-1 rounded-lg bg-[#F8FAFC] border border-[#D8DEE9] hover:border-[#0EA5A4] cursor-pointer font-semibold text-[#0F172A] text-center">
                      Browse Front
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => setAadharFrontFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#E5E9F0] flex flex-col justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F172A]">Aadhaar Back Side</p>
                      <p className="text-[10px] text-[#94A3B8] truncate">
                        {aadharBackFile ? aadharBackFile.name : 'Back Address Copy'}
                      </p>
                    </div>
                    <label className="px-3 py-1 rounded-lg bg-[#F8FAFC] border border-[#D8DEE9] hover:border-[#0EA5A4] cursor-pointer font-semibold text-[#0F172A] text-center">
                      Browse Back
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => setAadharBackFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* QR Code */}
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0] flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#0F172A]">Payment UPI / Bank QR Code</p>
                  <p className="text-[11px] text-[#94A3B8]">
                    {qrFile ? qrFile.name : 'Image of boutique settlement QR code'}
                  </p>
                </div>
                <label className="px-3 py-1.5 rounded-xl bg-white border border-[#D8DEE9] hover:border-[#0EA5A4] cursor-pointer font-semibold text-[#0F172A]">
                  Browse
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Bank Settlement Account Fields */}
              <div className="space-y-3 pt-3 border-t border-[#E5E9F0]">
                <p className="font-semibold text-[#475569] uppercase tracking-wider text-[11px]">
                  Bank Settlement Details
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[13px] font-medium text-[#475569] mb-1">Account Holder Name</label>
                    <input
                      type="text"
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      placeholder="e.g. Acme Retail Pvt Ltd"
                      className="w-full px-3 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#475569] mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. HDFC Bank"
                      className="w-full px-3 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#475569] mb-1">Account Number</label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="e.g. 50200012345678"
                      className="w-full px-3 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#475569] mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="e.g. HDFC0001234"
                      className="w-full px-3 py-2 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E5E9F0] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowKYCModal(false)}
                  className="px-4 py-2 rounded-xl text-[#475569] hover:bg-[#F8FAFC] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingKYC}
                  className="px-5 py-2 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white font-semibold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSubmittingKYC ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  <span>Submit for Verification</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileCompliance;
