// src/utils/vendorMetrics.js

/**
 * Normalizes a single vendor record and attaches computed properties:
 * - KYC status evaluation
 * - Active / Inactive account state (Active ONLY if KYC is approved)
 * - Products and pending product checks
 * - Rich KYC numbers, document images, and bank details (from vendor, nested kyc, kycRequests, or localStorage)
 */
export const normalizeVendorRecord = (vendor, productsList = [], kycRequestsList = []) => {
  const v = vendor || {};
  const id = String(v._id || v.id || '');
  const companyName = v.companyName || v.name || v.vendorName || 'Vendor Store';
  const signatory = v.vendorName || v.signatory || '-';
  const email = (v.email || '').trim();
  const phone = v.phone || '-';
  const category = v.category || v.businessType || 'General Merchandise';
  const city = v.city || v.address?.city || v.location?.city || '-';
  const state = v.state || v.address?.state || v.location?.state || '-';
  const pincode = v.pincode || v.address?.pincode || '';
  const address = [city, state, pincode].filter((x) => Boolean(x) && x !== '-').join(', ') || '-';

  // Find products belonging to this vendor
  const vendorProducts = (productsList || []).filter((prod) => {
    const prodVendorId = String(
      prod.vendorId ||
      prod.vendor?._id ||
      prod.vendor?.id ||
      prod.createdBy ||
      ''
    );
    return id && prodVendorId === id;
  });

  const products = vendorProducts.length > 0 ? vendorProducts : (Array.isArray(v.products) ? v.products : []);
  const productsCount = products.length || v.productsCount || v.productCount || 0;

  // Pending products check
  const pendingProductsCount = products.filter((p) => {
    const st = String(p.status || p.approvalStatus || 'pending').toLowerCase();
    return st === 'pending' || st === 'under_review' || st === 'submitted';
  }).length;
  const hasPendingProduct = pendingProductsCount > 0;

  // Find any submitted KYC request matching this vendor
  const matchingKyc = (kycRequestsList || []).find((k) => {
    if (!k) return false;
    const kId = String(k.vendorId?._id || k.vendorId?.id || k.vendorId || k.vendor || k._id || k.id || '');
    const kEmail = String(k.email || k.vendorEmail || k.vendorId?.email || '').toLowerCase().trim();
    const kName = String(k.vendorName || k.companyName || k.vendorId?.companyName || '').toLowerCase().trim();
    const currEmail = email.toLowerCase();
    const currName = companyName.toLowerCase();

    return (
      (id && kId && kId === id) ||
      (currEmail && currEmail !== '-' && kEmail && kEmail === currEmail) ||
      (currName && kName && currName === kName)
    );
  }) || {};

  // Deep extract nested KYC containers purely from API response
  const vKyc = v.kyc || {};
  const mKyc = matchingKyc.kyc || matchingKyc || {};
  const lKyc = {};

  // PAN details resolution
  const panNumber =
    v.panNumber ||
    vKyc.panNumber ||
    vKyc.pan?.number ||
    vKyc.pan?.panNumber ||
    mKyc.panNumber ||
    mKyc.pan?.number ||
    lKyc.panNumber ||
    v.panCardNumber ||
    v.pan ||
    '-';

  const panImage =
    v.panImage ||
    vKyc.panImage ||
    vKyc.pan?.image ||
    vKyc.pan?.url ||
    vKyc.pan?.documentUrl ||
    mKyc.panImage ||
    mKyc.pan?.image ||
    mKyc.pan?.url ||
    mKyc.documentUrl ||
    lKyc.panImage ||
    lKyc.pan?.image ||
    v.panUrl ||
    null;

  // Aadhaar details resolution
  const aadharNumber =
    v.aadharNumber ||
    vKyc.aadharNumber ||
    vKyc.aadhar?.number ||
    vKyc.aadhar?.aadharNumber ||
    mKyc.aadharNumber ||
    mKyc.aadhar?.number ||
    lKyc.aadharNumber ||
    v.aadharCardNumber ||
    v.aadhaarNumber ||
    v.aadhaar ||
    '-';

  const aadharImage =
    v.aadharImage ||
    v.aadharFrontImage ||
    vKyc.aadharImage ||
    vKyc.aadharFrontImage ||
    vKyc.aadhar?.image ||
    vKyc.aadhar?.url ||
    mKyc.aadharImage ||
    mKyc.aadharFrontImage ||
    mKyc.aadhar?.image ||
    mKyc.aadhar?.url ||
    lKyc.aadharImage ||
    lKyc.aadharFrontImage ||
    v.aadharUrl ||
    null;

  const aadharBackImage =
    v.aadharBackImage ||
    vKyc.aadharBackImage ||
    vKyc.aadhar?.backImage ||
    mKyc.aadharBackImage ||
    mKyc.aadhar?.backImage ||
    lKyc.aadharBackImage ||
    null;

  // QR Code
  const qrCode =
    v.qrCode ||
    vKyc.qrCode ||
    vKyc.qr?.image ||
    vKyc.qr?.url ||
    mKyc.qrCode ||
    mKyc.qr?.image ||
    lKyc.qrCode ||
    null;

  // Bank details resolution
  const vBank = v.bankDetails || vKyc.bankDetails || v.bank || {};
  const mBank = matchingKyc.bankDetails || mKyc.bankDetails || mKyc.bank || {};
  const lBank = lKyc.bankDetails || lKyc.bank || {};

  const bankDetails = {
    accountHolderName:
      vBank.accountHolderName ||
      vBank.holderName ||
      vBank.name ||
      mBank.accountHolderName ||
      mBank.holderName ||
      lBank.accountHolderName ||
      v.accountHolderName ||
      '-',
    accountNumber:
      vBank.accountNumber ||
      vBank.accNumber ||
      vBank.bankAccountNumber ||
      mBank.accountNumber ||
      mBank.accNumber ||
      lBank.accountNumber ||
      v.accountNumber ||
      '-',
    ifscCode:
      vBank.ifscCode ||
      vBank.ifsc ||
      mBank.ifscCode ||
      mBank.ifsc ||
      lBank.ifscCode ||
      v.ifscCode ||
      '-',
    bankName:
      vBank.bankName ||
      vBank.bank ||
      mBank.bankName ||
      mBank.bank ||
      lBank.bankName ||
      v.bankName ||
      '-',
  };

  // Check local storage approval / rejection persistence lists
  let isApprovedInLocal = false;
  let isRejectedInLocal = false;
  try {
    const approvedList = JSON.parse(localStorage.getItem('approved_kyc_vendors') || '[]');
    if (approvedList.includes(id) || (email && approvedList.includes(email.toLowerCase()))) {
      isApprovedInLocal = true;
    }
    const rejectedList = JSON.parse(localStorage.getItem('rejected_kyc_vendors') || '[]');
    if (rejectedList.includes(id) || (email && rejectedList.includes(email.toLowerCase()))) {
      isRejectedInLocal = true;
    }
  } catch (_) {}

  // Document-level approval resolution
  const panStatus = String(
    lKyc.panStatus ||
    v.panStatus ||
    vKyc.panStatus ||
    vKyc.pan?.status ||
    mKyc.panStatus ||
    mKyc.pan?.status ||
    (isApprovedInLocal ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isPanApproved = isApprovedInLocal || panStatus === 'approved' || panStatus === 'verified' || v.isPanApproved === true;

  const aadharStatus = String(
    lKyc.aadharStatus ||
    v.aadharStatus ||
    vKyc.aadharStatus ||
    vKyc.aadhar?.status ||
    mKyc.aadharStatus ||
    mKyc.aadhar?.status ||
    (isApprovedInLocal ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isAadharApproved = isApprovedInLocal || aadharStatus === 'approved' || aadharStatus === 'verified' || v.isAadharApproved === true;

  const bankStatus = String(
    lKyc.bankStatus ||
    v.bankStatus ||
    vKyc.bankStatus ||
    vKyc.bank?.status ||
    mKyc.bankStatus ||
    mKyc.bank?.status ||
    vBank.status ||
    (isApprovedInLocal ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isBankApproved = isApprovedInLocal || bankStatus === 'approved' || bankStatus === 'verified' || v.isBankApproved === true;

  const qrStatus = String(
    lKyc.qrStatus ||
    v.qrStatus ||
    vKyc.qrStatus ||
    vKyc.qr?.status ||
    mKyc.qrStatus ||
    mKyc.qr?.status ||
    (isApprovedInLocal ? 'approved' : '') ||
    ''
  ).toLowerCase();
  const isQrApproved = isApprovedInLocal || qrStatus === 'approved' || qrStatus === 'verified' || v.isQrApproved === true;

  // KYC Overall Evaluation
  // Rule: kycStatus === 'approved' / 'verified' -> Approved
  // Rule: kycStatus === 'rejected' -> Rejected
  // Rule: anything else (pending, submitted, not uploaded) -> Pending KYC
  const rawKyc = String(
    lKyc.status ||
    lKyc.kycStatus ||
    v.kycStatus ||
    vKyc.status ||
    mKyc.status ||
    v.panStatus ||
    ''
  ).toLowerCase();

  const isKycApproved =
    !isRejectedInLocal &&
    (isApprovedInLocal ||
      rawKyc === 'approved' ||
      rawKyc === 'verified' ||
      v.isKycVerified === true ||
      vKyc.status === 'approved' ||
      mKyc.status === 'approved' ||
      (isPanApproved && isBankApproved));

  const isKycRejected =
    !isKycApproved &&
    (isRejectedInLocal ||
      rawKyc === 'rejected' ||
      vKyc.status === 'rejected' ||
      mKyc.status === 'rejected' ||
      bankStatus === 'rejected' ||
      panStatus === 'rejected');

  const isKycPending = !isKycApproved && !isKycRejected;

  const kycStatusLabel = isKycApproved
    ? 'Verified'
    : isKycRejected
    ? 'Rejected'
    : (rawKyc === 'pending' || rawKyc === 'submitted' || rawKyc === 'under_review')
    ? 'Pending Review'
    : 'Not Uploaded';

  // Rule: "Vendor tabhi Active mana jaye jab KYC approved ho. Pending KYC ya Rejected vendor Active me na gina jaye."
  const isBlocked = v.status === 'Blocked' || v.isBlocked === true;
  const isActive = isKycApproved && !isBlocked;

  let accountState = 'Pending KYC';
  if (isBlocked) {
    accountState = 'Blocked';
  } else if (isKycApproved) {
    accountState = 'Active';
  } else if (isKycRejected) {
    accountState = 'Rejected';
  } else {
    accountState = 'Pending KYC';
  }

  const registeredDate = v.createdAt
    ? new Date(v.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : (v.registeredDate || '-');

  const initials = companyName
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'VN';

  return {
    ...v,
    id,
    companyName,
    signatory,
    name: companyName,
    email,
    phone,
    category,
    city,
    state,
    pincode,
    address,
    products,
    productsCount,
    pendingProductsCount,
    hasPendingProduct,
    panNumber,
    panImage,
    aadharNumber,
    aadharImage,
    aadharBackImage,
    qrCode,
    bankDetails,
    panStatus,
    aadharStatus,
    bankStatus,
    qrStatus,
    isPanApproved,
    isAadharApproved,
    isBankApproved,
    isQrApproved,
    isKycApproved,
    isKycRejected,
    isKycPending,
    kycStatusLabel,
    isActive,
    isBlocked,
    accountState,
    registeredDate,
    initials,
  };
};

/**
 * Calculates aggregate vendor metrics across all 5 user-requested categories:
 * 1. All Vendors: total registered vendors
 * 2. Active Vendors: KYC approved & not blocked
 * 3. Pending KYC: KYC neither approved nor rejected (pending or not uploaded)
 * 4. Pending Product: at least one product approval pending
 * 5. Rejected Vendors: KYC rejected by admin
 */
export const calculateVendorMetrics = (vendors = [], products = [], kycRequests = []) => {
  const normalized = vendors.map((v) => normalizeVendorRecord(v, products, kycRequests));
  const total = normalized.length;
  const active = normalized.filter((v) => v.isActive).length;
  const pendingKyc = normalized.filter((v) => v.isKycPending).length;
  const pendingProduct = normalized.filter((v) => v.hasPendingProduct).length;
  const rejected = normalized.filter((v) => v.isKycRejected).length;

  return {
    total,
    active,
    pendingKyc,
    pendingProduct,
    rejected,
    normalized,
  };
};

export default {
  normalizeVendorRecord,
  calculateVendorMetrics,
};
