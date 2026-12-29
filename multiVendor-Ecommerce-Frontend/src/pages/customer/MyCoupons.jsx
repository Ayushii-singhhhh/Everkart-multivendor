// src/pages/customer/MyCoupons.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Ticket } from 'lucide-react';
import UserCouponsList from '../../components/coupons/UserCouponsList';

export default function MyCoupons() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
            <Ticket className="w-5 h-5 text-amber-700" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">My Coupons</h1>
            <p className="text-xs sm:text-sm text-stone-500">
              View coupons shared with you and apply available offers directly to your cart.
            </p>
          </div>
        </div>

        <Link
          to="/customer/cart"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Go to Cart
        </Link>
      </div>

      <UserCouponsList />
    </div>
  );
}
