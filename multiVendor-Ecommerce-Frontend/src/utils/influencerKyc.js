// src/utils/influencerKyc.js
import { FILE_BASE_URL } from './constants';

export const INFLUENCER_KYC_STORAGE_KEY = 'influencer_kyc_data';

/**
 * Resolves local, relative, data URI, or S3/Cloudinary image URLs safely.
 */
export const resolveKycImageUrl = (img) => {
  if (!img) return null;
  if (typeof img === 'object' && img.url) {
    return resolveKycImageUrl(img.url);
  }
  if (typeof img !== 'string') return null;
  const trimmed = img.trim();
  if (!trimmed || trimmed === '-' || trimmed === 'null' || trimmed === 'undefined') {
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
 * Clears any legacy locally cached KYC snapshot (KYC stays strictly dynamic from backend API).
 */
export const getStoredInfluencerKyc = () => {
  try {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(INFLUENCER_KYC_STORAGE_KEY);
    }
  } catch {}
  return null;
};

/**
 * No-op: ensures stale KYC documents/details are never persisted across accounts in localStorage.
 */
export const setStoredInfluencerKyc = () => {
  try {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(INFLUENCER_KYC_STORAGE_KEY);
    }
  } catch {}
};

/**
 * Formats a 12-digit Aadhaar number as "XXXX XXXX XXXX" for readability.
 */
export const formatAadhaar = (num) => {
  if (!num || num === '-') return '-';
  const clean = String(num).replace(/\D/g, '').slice(0, 12);
  if (clean.length === 12) {
    return clean.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
  }
  return num;
};

/**
 * Evaluates the full KYC state for an influencer.
 *
 * Rules:
 * 1. An influencer is only "pending" / "under_review" if they have actually submitted KYC documents
 *    (file proofs uploaded or explicit KYC submission).
 * 2. If the user has not uploaded any KYC documents, status is "not_submitted".
 * 3. In Reel and Collab pages, if unsubmitted, show "Upload KYC Documents" button.
 *    If submitted (pending), show "Pending Status" banner with link to KYC page.
 */
export const getInfluencerKycState = (kyc, profile) => {
  // Purge any legacy localStorage KYC cache and read strictly from live API objects
  getStoredInfluencerKyc();

  const merged = {
    ...(profile?.kyc && typeof profile.kyc === 'object' ? profile.kyc : {}),
    ...(kyc && typeof kyc === 'object' ? kyc : {}),
  };

  const panData = merged.pan || {};
  const aadharData = merged.aadhar || {};
  const bankData = merged.bank || merged.bankDetails || {
    accountHolderName: merged.accountHolderName,
    accountNumber: merged.accountNumber,
    ifscCode: merged.ifscCode,
    bankName: merged.bankName,
  };
  const qrData = merged.qr || {};

  const panImageUrl = resolveKycImageUrl(panData.image?.url || panData.image || merged.panImage);
  const aadharImageUrl = resolveKycImageUrl(
    aadharData.image?.url || aadharData.image || aadharData.frontImage || merged.aadharImage
  );
  const qrImageUrl = resolveKycImageUrl(qrData.image?.url || qrData.image || merged.qrCode);

  // Check whether individual documents/fields actually exist in the dynamic API payload
  const hasPanDoc = Boolean(
    panImageUrl ||
    merged.panNumber ||
    profile?.kyc?.panNumber ||
    (panData.status && panData.status !== 'not_submitted')
  );
  const hasAadharDoc = Boolean(
    aadharImageUrl ||
    merged.aadharNumber ||
    profile?.kyc?.aadharNumber ||
    (aadharData.status && aadharData.status !== 'not_submitted')
  );
  const hasBankDoc = Boolean(
    bankData.accountNumber &&
    (bankData.accountHolderName || bankData.bankName || bankData.ifscCode) &&
    (!bankData.status || bankData.status !== 'not_submitted')
  );
  const hasQrDoc = Boolean(
    qrImageUrl ||
    merged.upiId ||
    profile?.kyc?.upiId ||
    (qrData.status && qrData.status !== 'not_submitted')
  );

  // Did the user actually submit KYC documents?
  const hasUploadedDocs = Boolean(
    merged.documentsSubmitted ||
    profile?.kyc?.submittedAt ||
    merged.submittedAt ||
    (merged.panNumber && (merged.upiId || bankData.accountNumber)) ||
    panImageUrl ||
    aadharImageUrl ||
    qrImageUrl ||
    (merged.status && merged.status !== 'not_submitted' && merged.status !== 'unsubmitted')
  );

  // Approval check
  // NOTE: Profile approval (profile.approvalStatus) and KYC approval (kyc.status) are distinct lifecycle gates!
  // Profile approval unlocks KYC document submission.
  // KYC approval unlocks reel video uploads and brand collaborations.
  const rawStatus = String(
    merged.status ||
    profile?.kyc?.status ||
    profile?.kycStatus ||
    (hasUploadedDocs ? 'pending' : 'not_submitted')
  ).toLowerCase();

  const isApproved =
    rawStatus === 'approved' ||
    rawStatus === 'verified' ||
    Boolean(merged.isVerified || profile?.isKycVerified || profile?.isKycCertified);

  const isRejected = !isApproved && (
    rawStatus === 'rejected' ||
    panData.status === 'rejected' ||
    bankData.status === 'rejected' ||
    aadharData.status === 'rejected' ||
    qrData.status === 'rejected'
  );

  const isPending = !isApproved && !isRejected && hasUploadedDocs && (
    rawStatus === 'pending' ||
    rawStatus === 'under_review' ||
    rawStatus === 'submitted'
  );

  const isNotSubmitted = !isApproved && !isRejected && !isPending;

  const overallStatus = isApproved
    ? 'approved'
    : isRejected
    ? 'rejected'
    : isPending
    ? 'pending'
    : 'not_submitted';

  // Profile-level approval flags (Admin profile review vs statutory KYC)
  const profileApprovalRaw = String(profile?.approvalStatus || 'pending').toLowerCase();
  const isProfileApproved = profileApprovalRaw === 'approved';
  const isProfileRejected = profileApprovalRaw === 'rejected';
  const isProfilePending = !isProfileApproved && !isProfileRejected;

  // Staged permissions
  const canSubmitKyc = isProfileApproved;
  const canUploadReel = isProfileApproved && isApproved;
  const canParticipateInCollabs = isProfileApproved && isApproved;

  // Individual pillar statuses
  const panStatus = isApproved
    ? 'approved'
    : panData.status === 'rejected'
    ? 'rejected'
    : (hasPanDoc && isPending)
    ? (panData.status || 'pending')
    : 'not_submitted';

  const aadharStatus = isApproved
    ? 'approved'
    : aadharData.status === 'rejected'
    ? 'rejected'
    : (hasAadharDoc && isPending)
    ? (aadharData.status || 'pending')
    : 'not_submitted';

  const bankStatus = isApproved
    ? 'approved'
    : bankData.status === 'rejected'
    ? 'rejected'
    : (hasBankDoc && isPending)
    ? (bankData.status || 'pending')
    : 'not_submitted';

  const qrStatus = isApproved
    ? 'approved'
    : qrData.status === 'rejected'
    ? 'rejected'
    : (hasQrDoc && isPending)
    ? (qrData.status || 'pending')
    : 'not_submitted';

  const rejectionReason =
    bankData.rejectionReason ||
    panData.rejectionReason ||
    aadharData.rejectionReason ||
    merged.rejectionReason ||
    'Document details could not be verified by admin.';

  return {
    status: overallStatus,
    overallStatus,
    isApproved,
    isRejected,
    isPending,
    isNotSubmitted,
    isProfileApproved,
    isProfilePending,
    isProfileRejected,
    canSubmitKyc,
    canUploadReel,
    canParticipateInCollabs,
    hasUploadedDocs,
    hasPanDoc,
    hasAadharDoc,
    hasBankDoc,
    hasQrDoc,
    panStatus,
    aadharStatus,
    bankStatus,
    qrStatus,
    panImageUrl,
    aadharImageUrl,
    qrImageUrl,
    rejectionReason,
    mergedKyc: merged,
  };
};

/**
 * Returns true if the influencer's profile has been approved by admin.
 */
export const isInfluencerProfileApproved = (profile) => {
  return String(profile?.approvalStatus || '').toLowerCase() === 'approved';
};

// Re-export real OCR and document text extraction functions from kycOcr
export { extractPanFromFile, extractAadhaarFromFile, extractUpiFromQrFile } from './kycOcr';

