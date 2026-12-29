// src/pages/vendor/Coupons.jsx
import React from 'react';
import OwnerCouponsView from '../../components/coupons/OwnerCouponsView';
import couponService from '../../services/couponService';

export default function VendorCoupons() {
  return (
    <OwnerCouponsView
      title="My Vendor Coupons"
      subtitle="Share coupons assigned to your store with buyers via email or phone."
      emptyHint="No coupons are currently assigned to your vendor account. Contact Admin to issue a store coupon."
      fetchCoupons={couponService.getVendorCoupons}
      shareCoupon={couponService.shareVendorCoupon}
      themeVariant="vendor"
    />
  );
}
