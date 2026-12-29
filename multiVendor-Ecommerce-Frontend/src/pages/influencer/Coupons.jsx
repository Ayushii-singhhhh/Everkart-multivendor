// src/pages/influencer/Coupons.jsx
import React from 'react';
import OwnerCouponsView from '../../components/coupons/OwnerCouponsView';
import couponService from '../../services/couponService';

export default function InfluencerCoupons() {
  return (
    <OwnerCouponsView
      title="My Creator Coupons"
      subtitle="Share your exclusive influencer discount codes directly with your followers."
      emptyHint="No coupons are assigned to your creator profile yet."
      fetchCoupons={couponService.getInfluencerCoupons}
      shareCoupon={couponService.shareInfluencerCoupon}
      themeVariant="influencer"
    />
  );
}
