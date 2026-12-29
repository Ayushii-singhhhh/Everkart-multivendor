// src/pages/customer/PromoterCoupons.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import OwnerCouponsView from '../../components/coupons/OwnerCouponsView';
import couponService from '../../services/couponService';

export default function PromoterCoupons() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
      <div>
        <Link
          to="/customer/profile"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Profile
        </Link>
      </div>

      <OwnerCouponsView
        title="Promoter Coupons"
        subtitle="Manage and share coupons assigned to your customer promoter account."
        emptyHint="No promoter coupons have been assigned to your account yet."
        fetchCoupons={couponService.getPromoterCoupons}
        shareCoupon={couponService.sharePromoterCoupon}
        themeVariant="promoter"
      />
    </div>
  );
}
