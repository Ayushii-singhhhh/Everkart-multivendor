// src/components/coupons/UserCouponsList.jsx
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import CouponTicket, { CouponTicketSkeleton } from './CouponTicket';
import couponService from '../../services/couponService';
import {
  copyTextToClipboard,
  getCouponErrorMessage,
  getUserCouponStatusMeta,
} from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';

/**
 * Customer "My Coupons" list shared between standalone `/customer/coupons` page
 * and the Profile "My Coupons" tab.
 */
export default function UserCouponsList({ onApplyCode, compact = false }) {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, pages: 1 });
  const [statusFilter, setStatusFilter] = useState('all'); // client filter over current page: 'all' | 'available'
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const loadCoupons = useCallback(async (pageNum = 1) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await couponService.getUserCoupons({ page: pageNum, limit: 12 });
      const data = res?.data || res || {};
      const list = Array.isArray(data.coupons)
        ? data.coupons
        : Array.isArray(data.items)
        ? data.items
        : Array.isArray(data)
        ? data
        : [];
      const pg = data.pagination || {};
      const total = Number(pg.total ?? list.length) || 0;
      const limit = Number(pg.limit ?? 12) || 12;
      const pages = Number(pg.pages ?? pg.totalPages ?? Math.max(1, Math.ceil(total / limit))) || 1;
      setCoupons(list);
      setPagination({
        total,
        page: Number(pg.page ?? pageNum) || 1,
        limit,
        pages,
      });
    } catch (err) {
      setErrorMsg(getCouponErrorMessage(err, 'Unable to load your coupons.'));
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons(1);
  }, [loadCoupons]);

  const handleCopy = async (item) => {
    const id = item._id || item.id || item.couponId || item.code;
    if (!item.code) return;
    const ok = await copyTextToClipboard(item.code);
    if (ok) {
      setCopiedId(id);
      toast.success(`Coupon code "${item.code}" copied!`);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } else {
      toast.error('Copy failed. Please copy the code manually.');
    }
  };

  const handleApply = (code) => {
    if (!code) return;
    if (typeof onApplyCode === 'function') {
      onApplyCode(code);
      return;
    }
    try {
      sessionStorage.setItem('pendingCouponCode', code);
    } catch {
      // Ignore storage failure; query param still passes code
    }
    navigate(`/customer/cart?coupon=${encodeURIComponent(code)}`);
  };

  const visibleCoupons =
    statusFilter === 'available'
      ? coupons.filter((c) => String(c.status || '').toLowerCase() === 'available')
      : coupons;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200">
          {[
            { key: 'all', label: 'All Coupons' },
            { key: 'available', label: 'Available' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                statusFilter === tab.key
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => loadCoupons(pagination.page)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {errorMsg && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" aria-busy="true" aria-label="Loading coupons">
          <CouponTicketSkeleton compact={compact} />
          <CouponTicketSkeleton compact={compact} />
        </div>
      )}

      {/* Empty */}
      {!loading && !errorMsg && visibleCoupons.length === 0 && (
        <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-stone-50/70 border border-dashed border-stone-300 rounded-2xl">
          <div className="w-11 h-11 rounded-xl bg-white border border-stone-200 flex items-center justify-center mb-3">
            <Sparkles className="w-5 h-5 text-stone-400" />
          </div>
          <p className="text-sm font-bold text-stone-800">
            {statusFilter === 'available' ? 'No available coupons on this page' : 'No coupons found'}
          </p>
          <p className="text-xs text-stone-500 max-w-sm mt-1">
            When stores, creators, or our team share exclusive promo codes with you, they will appear here.
          </p>
        </div>
      )}

      {/* Ticket Grid */}
      {!loading && visibleCoupons.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {visibleCoupons.map((item) => {
            const id = item._id || item.id || item.couponId || item.code;
            const statusMeta = getUserCouponStatusMeta(item.status);
            const statusKey = String(item.status || '').toLowerCase();
            const disabledReason =
              statusKey === 'used'
                ? 'This coupon has already been used.'
                : statusKey === 'expired'
                ? 'This coupon has expired.'
                : statusKey === 'fully_used'
                ? 'This coupon has reached its maximum usage limit.'
                : statusKey === 'inactive'
                ? 'This coupon is currently inactive.'
                : 'This coupon cannot be applied.';

            return (
              <CouponTicket
                key={id}
                coupon={item}
                variant="user"
                themeVariant="customer"
                compact={compact}
                copied={copiedId === id}
                onCopy={handleCopy}
                actions={
                  statusMeta.isAvailable ? (
                    <button
                      type="button"
                      onClick={() => handleApply(item.code)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-[#FF5A00] hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>Apply Coupon</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span title={disabledReason} className="w-full sm:w-auto inline-flex">
                      <button
                        type="button"
                        disabled
                        className="w-full sm:w-auto py-2 px-3.5 rounded-xl bg-stone-200 border border-stone-300 text-center text-[11px] font-semibold text-stone-600 cursor-not-allowed"
                      >
                        {statusMeta.label} · {disabledReason}
                      </button>
                    </span>
                  )
                }
              />
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-stone-600">
          <span>
            Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong> ({pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadCoupons(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 font-semibold"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => loadCoupons(pagination.page + 1)}
              disabled={pagination.page >= pagination.pages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 font-semibold"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
