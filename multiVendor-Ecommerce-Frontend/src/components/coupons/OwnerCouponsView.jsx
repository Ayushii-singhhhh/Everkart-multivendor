// src/components/coupons/OwnerCouponsView.jsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Ticket,
  RefreshCw,
  AlertCircle,
  Loader2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Share2,
} from 'lucide-react';
import CouponTicket, { CouponTicketSkeleton } from './CouponTicket';
import CouponAppShareModal from './CouponAppShareModal';
import {
  buildCouponShareData,
  captureCouponImage,
  copyTextToClipboard,
  getCouponErrorMessage,
  getCouponShareAvailability,
} from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';

const OWNER_COUPON_THEMES = {
  vendor: {
    cardBorder: 'border-[#E5E9F0]',
    headerIconBg: 'bg-[#E6F7F6] border-[#0EA5A4]/30',
    headerIconColor: 'text-[#0F766E]',
    headingText: 'text-[#0F172A]',
    subtitleText: 'text-[#475569]',
    refreshBtn: 'border-[#E5E9F0] bg-white hover:bg-[#F4F6FA] text-[#0F172A]',
  },
  influencer: {
    cardBorder: 'border-[#ECEEF5]',
    headerIconBg: 'bg-rose-50 border-rose-200',
    headerIconColor: 'text-[#FA2D48]',
    headingText: 'text-slate-900',
    subtitleText: 'text-slate-500',
    refreshBtn: 'border-[#ECEEF5] bg-white hover:bg-rose-50/50 text-slate-700',
  },
  promoter: {
    cardBorder: 'border-stone-200',
    headerIconBg: 'bg-amber-50 border-amber-200',
    headerIconColor: 'text-[#8C6226]',
    headingText: 'text-stone-900',
    subtitleText: 'text-stone-500',
    refreshBtn: 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700',
  },
};

/**
 * Shared "My Coupons" view for Vendor, Influencer, and Customer Promoter portals.
 * Renders CouponTicket items while keeping copy, native/app share, and error handling intact.
 */
export default function OwnerCouponsView({
  title = 'My Coupons',
  subtitle = 'View coupons assigned to your account and share them with your audience.',
  emptyHint = 'No coupons have been assigned to your account yet.',
  fetchCoupons,
  themeVariant = 'promoter',
}) {
  const theme = OWNER_COUPON_THEMES[themeVariant] || OWNER_COUPON_THEMES.promoter;
  const [coupons, setCoupons] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [appShareState, setAppShareState] = useState(null); // { coupon, imageFile }
  const [sharingAppId, setSharingAppId] = useState(null);
  const ticketRefs = useRef({});
  const cachedFilesRef = useRef({}); // { [id]: { signature, file } }
  const inFlightCapturesRef = useRef({}); // { [id]: { signature, promise } }

  const getCouponSignature = useCallback(
    (coupon) =>
      [
        coupon?.code,
        coupon?.type,
        coupon?.value,
        coupon?.maxDiscount,
        coupon?.minOrderAmount,
        coupon?.expiresAt,
        coupon?.usedCount,
        coupon?.usageLimit,
        coupon?.isActive,
        coupon?.status,
      ].join('|'),
    []
  );

  const ensureCouponImageFile = useCallback(
    async (coupon) => {
      const id = coupon?._id || coupon?.id || coupon?.code;
      const signature = getCouponSignature(coupon);
      const cached = cachedFilesRef.current[id];
      if (cached && cached.signature === signature) {
        return cached.file;
      }

      const inFlight = inFlightCapturesRef.current[id];
      if (inFlight && inFlight.signature === signature) {
        return inFlight.promise;
      }

      const ticketNode = ticketRefs.current[id];
      if (!ticketNode) {
        throw new Error('Coupon ticket element is not ready to capture.');
      }

      const capturePromise = captureCouponImage(ticketNode, { code: coupon.code })
        .then((file) => {
          cachedFilesRef.current[id] = { signature, file };
          return file;
        })
        .finally(() => {
          if (inFlightCapturesRef.current[id]?.signature === signature) {
            delete inFlightCapturesRef.current[id];
          }
        });

      inFlightCapturesRef.current[id] = { signature, promise: capturePromise };
      return capturePromise;
    },
    [getCouponSignature]
  );

  const loadCoupons = useCallback(
    async (pageNum = 1) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await fetchCoupons({ page: pageNum, limit: 12 });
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
        setErrorMsg(getCouponErrorMessage(err, 'Failed to load coupons.'));
        setCoupons([]);
      } finally {
        setLoading(false);
      }
    },
    [fetchCoupons]
  );

  useEffect(() => {
    loadCoupons(1);
  }, [loadCoupons]);

  // Pre-generate ticket PNGs on mount/update so navigator.share can fire inside click gesture
  useEffect(() => {
    if (loading || coupons.length === 0) return undefined;
    let cancelled = false;

    const warmTicketImages = async () => {
      for (const coupon of coupons) {
        if (cancelled) break;
        const availability = getCouponShareAvailability(coupon);
        if (!availability.canShare) continue;
        try {
          await ensureCouponImageFile(coupon);
        } catch {
          // Will capture cleanly on hover or click
        }
      }
    };

    const timer = setTimeout(warmTicketImages, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [loading, coupons, ensureCouponImageFile]);

  const handleCopyCode = async (coupon) => {
    const id = coupon._id || coupon.id || coupon.code;
    const code = coupon.code || '';
    if (!code) return;
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopiedId(id);
      toast.success(`Coupon code "${code}" copied!`);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } else {
      toast.error('Unable to copy code. Please copy it manually.');
    }
  };

  const executeShareWithFile = async (coupon, file, id) => {
    const { title, text, url } = buildCouponShareData(coupon);
    const caption = url ? `${text}\n${url}` : text;

    const canShareFiles =
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] });

    if (!canShareFiles) {
      setAppShareState({ coupon, imageFile: file });
      return;
    }

    copyTextToClipboard(caption).catch(() => {});

    try {
      await navigator.share({
        files: [file],
        title,
        text: caption,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setAppShareState({ coupon, imageFile: file });
      }
    } finally {
      setSharingAppId((prev) => (prev === id ? null : prev));
    }
  };

  const handleShareViaApps = async (coupon) => {
    const id = coupon._id || coupon.id || coupon.code;
    const availability = getCouponShareAvailability(coupon);
    if (!availability.canShare || sharingAppId === id) return;

    const signature = getCouponSignature(coupon);
    const cached = cachedFilesRef.current[id];

    // If PNG is already cached, invoke navigator.share synchronously inside the click gesture
    if (cached && cached.signature === signature && cached.file) {
      setSharingAppId(id);
      await executeShareWithFile(coupon, cached.file, id);
      setSharingAppId((prev) => (prev === id ? null : prev));
      return;
    }

    setSharingAppId(id);
    try {
      const file = await ensureCouponImageFile(coupon);
      await executeShareWithFile(coupon, file, id);
    } catch {
      setAppShareState({ coupon, imageFile: null });
    } finally {
      setSharingAppId((prev) => (prev === id ? null : prev));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border ${theme.cardBorder} rounded-2xl p-5 shadow-sm`}>
        <div className="flex items-start gap-3.5">
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${theme.headerIconBg}`}>
            <Ticket className={`w-5 h-5 ${theme.headerIconColor}`} />
          </div>
          <div>
            <h1 className={`text-xl font-bold tracking-tight ${theme.headingText}`}>{title}</h1>
            <p className={`text-xs sm:text-sm mt-0.5 ${theme.subtitleText}`}>{subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadCoupons(pagination.page)}
          disabled={loading}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 self-start sm:self-auto ${theme.refreshBtn}`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Verbatim backend error alert (handles 403 Promoter access only, 404, etc.) */}
      {errorMsg && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <div className="text-sm font-medium">{errorMsg}</div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" aria-busy="true" aria-label="Loading coupons">
          <CouponTicketSkeleton />
          <CouponTicketSkeleton />
        </div>
      )}

      {/* Empty State */}
      {!loading && !errorMsg && coupons.length === 0 && (
        <div className="flex flex-col items-center justify-center text-center py-14 px-6 bg-white border border-dashed border-stone-300 rounded-2xl">
          <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-3 ${theme.headerIconBg}`}>
            <Sparkles className={`w-6 h-6 ${theme.headerIconColor}`} />
          </div>
          <h3 className="text-base font-bold text-stone-800">No Coupons Assigned</h3>
          <p className="text-sm text-stone-500 max-w-md mt-1">{emptyHint}</p>
        </div>
      )}

      {/* Ticket Grid */}
      {!loading && coupons.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {coupons.map((coupon) => {
            const id = coupon._id || coupon.id || coupon.code;
            const shareAvailability = getCouponShareAvailability(coupon);
            const isSharingViaApp = sharingAppId === id;
            const ticketActionBtnClass =
              themeVariant === 'promoter'
                ? 'bg-[#FF5A00] hover:bg-black text-[#FAF8F5]'
                : 'bg-white/15 hover:bg-white/25 border border-white/25 text-white';

            return (
              <CouponTicket
                key={id}
                ref={(el) => {
                  if (el) {
                    ticketRefs.current[id] = el;
                  } else {
                    delete ticketRefs.current[id];
                  }
                }}
                coupon={coupon}
                variant="owner"
                themeVariant={themeVariant}
                copied={copiedId === id}
                onCopy={handleCopyCode}
                actions={
                  <span
                    title={
                      !shareAvailability.canShare
                        ? shareAvailability.reason
                        : 'Share via WhatsApp, Instagram, Gmail, SMS, or Telegram'
                    }
                    className="w-full sm:w-auto inline-flex"
                  >
                    <button
                      type="button"
                      onMouseEnter={() => shareAvailability.canShare && ensureCouponImageFile(coupon).catch(() => {})}
                      onFocus={() => shareAvailability.canShare && ensureCouponImageFile(coupon).catch(() => {})}
                      onTouchStart={() => shareAvailability.canShare && ensureCouponImageFile(coupon).catch(() => {})}
                      onClick={() => handleShareViaApps(coupon)}
                      disabled={!shareAvailability.canShare || isSharingViaApp}
                      aria-label={`Share coupon ${coupon.code} via apps`}
                      className={`w-full sm:w-auto py-2 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${ticketActionBtnClass}`}
                    >
                      {isSharingViaApp ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{isSharingViaApp ? 'Sharing...' : 'Share'}</span>
                    </button>
                  </span>
                }
              />
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && pagination.pages > 1 && (
        <div className="flex items-center justify-between bg-white border border-stone-200 rounded-xl px-4 py-3 text-xs text-stone-600">
          <span>
            Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong> ({pagination.total} coupons)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadCoupons(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-40 font-semibold"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => loadCoupons(pagination.page + 1)}
              disabled={pagination.page >= pagination.pages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-40 font-semibold"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Native Share Fallback Modal (Desktop / Unsupported Browsers) */}
      <CouponAppShareModal
        isOpen={Boolean(appShareState?.coupon)}
        coupon={appShareState?.coupon}
        imageFile={appShareState?.imageFile}
        onClose={() => setAppShareState(null)}
        themeVariant={themeVariant}
      />
    </div>
  );
}
