// src/utils/productActions.js

/**
 * Normalize product lifecycle status from API response fields.
 */
export const getProductStatus = (product) => {
  const raw = String(
    product?.status || product?.approvalStatus || 'pending'
  )
    .trim()
    .toLowerCase();

  if (raw === 'live') return 'approved';
  return raw || 'pending';
};

/**
 * Identify whether the product belongs to Admin directly (vendor === null / admin-curated)
 * rather than a third-party Vendor.
 */
export const isAdminOwnedProduct = (product) => {
  if (!product || typeof product !== 'object') return false;

  const hasVendorId = Boolean(
    product.vendorId?._id ||
      product.vendorId?.id ||
      (typeof product.vendorId === 'string' && product.vendorId.trim() && product.vendorId !== 'admin') ||
      product.vendor?._id ||
      product.vendor?.id ||
      product.vendor?.companyName
  );

  if (product.isAdminProduct === true || product.owner === 'admin' || product.createdBy === 'admin') {
    return !hasVendorId;
  }

  if (product.vendor === null && !hasVendorId) {
    return true;
  }

  return !hasVendorId && (product.source === 'ADMIN' || product.isStoreProduct === true);
};

/**
 * Read rejection reason from API response (supports backend field variations without inventing fake text).
 */
export const getProductRejectionReason = (product) => {
  if (!product || typeof product !== 'object') return '';
  const candidates = [
    product.rejectionReason,
    product.rejectReason,
    product.reason,
    product.adminNote,
    product.statusNote,
    !product.luxuryRejectReason ? product.note : '',
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
};

/**
 * Single source of truth for product approval, rejection, featured & resubmit permissions
 * based strictly on API product.status and ownership.
 */
export const getProductActions = (product) => {
  const status = getProductStatus(product);
  const isAdminOwn = isAdminOwnedProduct(product);
  const rejectionReason = getProductRejectionReason(product);

  const isPending = status === 'pending' || status === 'under_review' || status === 'submitted';
  const isApproved = status === 'approved';
  const isRejected = status === 'rejected';
  const isDraftOrInactive = status === 'draft' || status === 'inactive';

  const canApprove = isPending;
  const showApprove = !isApproved;

  let approveTooltip = 'Approve and publish this product';
  if (isRejected) {
    approveTooltip = isAdminOwn
      ? 'Rejected. Admin must resubmit this product before approving.'
      : 'Rejected. Vendor ko dobara submit karna hoga';
  } else if (isDraftOrInactive) {
    approveTooltip = isAdminOwn
      ? 'Draft/Inactive product. Submit before approving.'
      : 'Vendor submit karega tab approve hoga';
  } else if (isApproved) {
    approveTooltip = 'Already approved';
  }

  const canReject = isPending || isApproved;
  const showReject = canReject;

  const canFeature = isApproved && product?.isActive !== false;
  let featureTooltip = 'Manage Featured Spotlight Placement';
  if (isRejected) {
    featureTooltip = 'Rejected product cannot be featured';
  } else if (!isApproved) {
    featureTooltip = 'Only approved products can be featured';
  } else if (product?.isActive === false) {
    featureTooltip = 'Inactive product cannot be featured';
  }

  const canAdminResubmit = isAdminOwn && (isRejected || status === 'draft');
  const canVendorResubmit = !isAdminOwn && (isRejected || status === 'draft');

  return {
    status,
    isAdminOwn,
    isPending,
    isApproved,
    isRejected,
    isDraftOrInactive,
    rejectionReason,
    showApprove,
    canApprove,
    approveTooltip,
    showReject,
    canReject,
    canFeature,
    featureTooltip,
    canAdminResubmit,
    canVendorResubmit,
  };
};

export default getProductActions;
