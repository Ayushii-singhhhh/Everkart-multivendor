// src/components/coupons/CouponTicket.jsx
import React, { forwardRef, useState } from 'react';
import { Ticket, Copy, Check, Calendar, Users, UserCheck, Sparkles } from 'lucide-react';
import {
  copyTextToClipboard,
  formatCouponDate,
  formatCouponOfferText,
  getStorefrontDomain,
  getUserCouponStatusMeta,
} from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';

/**
 * Ticket visual theme palettes anchored to existing portal tokens in tailwind.config.js & themeColors.js:
 * - vendor: deep teal/green ticket with warm gold offer text
 * - influencer: deep crimson/maroon ticket with cream text
 * - customer / promoter: customer prime-blue (#0A1128) colored stub + cream/ivory main body
 */
const TICKET_THEMES = {
  vendor: {
    stubBg: 'bg-gradient-to-br from-[#073B37] to-[#0B544E] text-white',
    mainBg: 'bg-gradient-to-br from-brand to-brand-hover text-white',
    divider: 'border-[#D4AF37]/45',
    codePill: 'bg-[#052926]/70 border-[#D4AF37]/40 text-[#FEF3C7]',
    copyBtn: 'bg-white/10 hover:bg-white/20 border-white/20 text-white focus-visible:ring-[#D4AF37]',
    stubMuted: 'text-teal-100/80',
    topLabel: 'text-teal-100/85',
    offerAccent: 'text-[#F5D061]', // warm gold accent on deep teal
    subText: 'text-teal-50/90',
    metaText: 'text-teal-100/85',
    progressTrack: 'bg-black/25',
    progressFill: 'bg-[#D4AF37]',
    statusActiveBadge: 'bg-[#D4AF37]/20 text-[#FEF3C7] border-[#D4AF37]/50',
    statusInactiveBadge: 'bg-black/25 text-white/85 border-white/25',
    patternColor: 'text-[#D4AF37]/15',
    stampBorder: 'border-white/55 text-white/90 bg-[#073B37]/80',
  },
  influencer: {
    stubBg: 'bg-gradient-to-br from-[#520818] to-[#6E0D22] text-[#FFF7ED]',
    mainBg: 'bg-gradient-to-br from-[#881337] to-[#9F1239] text-[#FFF7ED]',
    divider: 'border-[#FFE4D6]/40',
    codePill: 'bg-[#3D0410]/70 border-[#FFE4D6]/35 text-[#FFF7ED]',
    copyBtn: 'bg-white/10 hover:bg-white/20 border-white/20 text-[#FFF7ED] focus-visible:ring-[#FFF7ED]',
    stubMuted: 'text-[#FFE4D6]/80',
    topLabel: 'text-[#FFE4D6]/85',
    offerAccent: 'text-[#FFF5E4]', // crisp cream offer text
    subText: 'text-[#FFE8EE]/95',
    metaText: 'text-[#FFE4D6]/85',
    progressTrack: 'bg-black/25',
    progressFill: 'bg-[#FFE8D6]',
    statusActiveBadge: 'bg-[#FFF5E4]/20 text-[#FFF7ED] border-[#FFF5E4]/45',
    statusInactiveBadge: 'bg-black/25 text-[#FFF5E4]/85 border-white/25',
    patternColor: 'text-[#FFF5E4]/15',
    stampBorder: 'border-[#FFF5E4]/55 text-[#FFF7ED]/95 bg-[#520818]/80',
  },
  customer: {
    stubBg: 'bg-gradient-to-br from-[#060B1B] to-prime-blue text-[#FAF8F5]',
    mainBg: 'bg-gradient-to-br from-[#FFFDF9] to-[#F6EFE2] text-prime-blue',
    divider: 'border-prime-blue/25',
    codePill: 'bg-white/10 border-prime-gold/45 text-[#FAF8F5]',
    copyBtn: 'bg-white/10 hover:bg-white/20 border-prime-gold/30 text-[#FAF8F5] focus-visible:ring-prime-gold',
    stubMuted: 'text-prime-gold/90',
    topLabel: 'text-prime-blue/65',
    offerAccent: 'text-prime-blue',
    subText: 'text-slate-700',
    metaText: 'text-slate-600',
    progressTrack: 'bg-[#FF5A00]/10',
    progressFill: 'bg-prime-gold',
    statusActiveBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    statusInactiveBadge: 'bg-stone-200/80 text-stone-700 border-stone-300',
    patternColor: 'text-prime-gold/25',
    stampBorder: 'border-prime-blue/45 text-prime-blue/85 bg-[#FFFDF9]/90',
  },
};
TICKET_THEMES.promoter = TICKET_THEMES.customer;

/**
 * Splits `formatCouponOfferText(coupon)` into hero display pieces while keeping
 * `formatCouponOfferText` as the single source of truth for offer formatting.
 */
function parseOfferDisplay(coupon) {
  const formatted = formatCouponOfferText(coupon) || coupon?.offerText || '';
  if (!formatted) {
    return { headlineValue: '', headlineSuffix: '', detailLines: [], rawText: '' };
  }

  const offMatch = formatted.match(/^(.+?)\s+off(?:\s+(.*))?$/i);
  if (!offMatch) {
    return { headlineValue: formatted, headlineSuffix: '', detailLines: [], rawText: formatted };
  }

  const headlineValue = offMatch[1].trim();
  const tail = (offMatch[2] || '').trim();
  const detailLines = [];

  if (tail) {
    const aboveIdx = tail.toLowerCase().indexOf('on orders above');
    if (aboveIdx > 0) {
      detailLines.push(tail.slice(0, aboveIdx).trim());
      detailLines.push(tail.slice(aboveIdx).trim());
    } else {
      detailLines.push(tail);
    }
  }

  return { headlineValue, headlineSuffix: 'OFF', detailLines, rawText: formatted };
}

/**
 * Resolves active/usable state and badge label/stamp text uniformly for owner and user variants.
 */
function resolveTicketState(coupon, variant) {
  if (variant === 'owner') {
    const usageLimit = Number(coupon?.usageLimit || 0);
    const usedCount = Number(coupon?.usedCount || 0);
    const remaining =
      coupon?.remaining !== undefined && coupon?.remaining !== null
        ? Number(coupon.remaining)
        : Math.max(0, usageLimit - usedCount);
    const isExpired = Boolean(coupon?.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now());
    const isFullyUsed = usageLimit > 0 && (usedCount >= usageLimit || remaining <= 0);
    const isInactive = !coupon?.isActive;

    if (isInactive) {
      return { isUsable: false, statusLabel: 'Inactive', stampText: 'INACTIVE', usedCount, usageLimit, remaining };
    }
    if (isExpired) {
      return { isUsable: false, statusLabel: 'Expired', stampText: 'EXPIRED', usedCount, usageLimit, remaining };
    }
    if (isFullyUsed) {
      return { isUsable: false, statusLabel: 'Limit Reached', stampText: 'FULLY USED', usedCount, usageLimit, remaining };
    }
    return { isUsable: true, statusLabel: 'Active', stampText: '', usedCount, usageLimit, remaining };
  }

  const meta = getUserCouponStatusMeta(coupon?.status);
  const stampText = meta.isAvailable ? '' : meta.label.toUpperCase();
  return {
    isUsable: meta.isAvailable,
    statusLabel: meta.label,
    badgeClassOverride: meta.isAvailable ? null : meta.badgeClass,
    stampText,
    usedCount: 0,
    usageLimit: 0,
    remaining: 0,
  };
}

/**
 * Shared premium perforated voucher ticket used across Vendor, Influencer,
 * Customer Promoter, Customer My Coupons, Profile tab, and Checkout picker.
 */
const CouponTicket = forwardRef(function CouponTicket(
  {
    coupon,
    variant = 'user', // 'owner' | 'user'
    themeVariant = 'customer', // 'vendor' | 'influencer' | 'customer' | 'promoter'
    compact = false,
    topLabel,
    onCopy,
    copied: controlledCopied,
    actions,
    className = '',
  },
  ref
) {
  const [internalCopied, setInternalCopied] = useState(false);

  if (!coupon) return null;

  const storefrontDomain = getStorefrontDomain();

  const theme = TICKET_THEMES[themeVariant] || TICKET_THEMES.customer;
  const isCopied = controlledCopied !== undefined ? controlledCopied : internalCopied;
  const offer = parseOfferDisplay(coupon);
  const state = resolveTicketState(coupon, variant);

  const sharedByName =
    typeof coupon.sharedBy === 'string'
      ? coupon.sharedBy
      : coupon.sharedBy?.name || coupon.sharedBy?.companyName || coupon.sharedBy?.fullName || '';

  const resolvedTopLabel =
    topLabel ||
    (variant === 'user' && sharedByName
      ? `${sharedByName} offer`
      : variant === 'owner'
        ? `${themeVariant === 'influencer' ? 'Creator' : themeVariant === 'vendor' ? 'Store' : 'Promoter'} Coupon`
        : 'Exclusive Coupon');

  const isUserUsed = variant === 'user' && String(coupon.status || '').toLowerCase() === 'used';
  const expiryText =
    isUserUsed && coupon.usedAt
      ? `Used on ${formatCouponDate(coupon.usedAt, true)}`
      : coupon.expiresAt
        ? `Valid till ${formatCouponDate(coupon.expiresAt)}`
        : 'No expiry';

  const usagePct =
    state.usageLimit > 0 ? Math.min(100, Math.round((state.usedCount / state.usageLimit) * 100)) : 0;

  const handleCopyClick = async () => {
    if (typeof onCopy === 'function') {
      onCopy(coupon);
      return;
    }
    if (!coupon.code) return;
    const ok = await copyTextToClipboard(coupon.code);
    if (ok) {
      setInternalCopied(true);
      toast.success(`Coupon code "${coupon.code}" copied!`);
      setTimeout(() => setInternalCopied(false), 2000);
    } else {
      toast.error('Unable to copy code. Please copy it manually.');
    }
  };

  const renderedActions =
    typeof actions === 'function' ? actions({ coupon, isUsable: state.isUsable, isCopied }) : actions;

  return (
    <article
      ref={ref}
      data-coupon-code={coupon.code || ''}
      aria-label={`Coupon ${coupon.code || ''}: ${offer.rawText}`}
      className={`coupon-ticket-wrapper group ${state.isUsable ? '' : 'grayscale opacity-75'
        } ${className}`}
    >
      <div className="flex flex-col sm:flex-row items-stretch rounded-2xl overflow-hidden">
        {/* LEFT STUB (Desktop 28-30% width; Mobile full-width top stub) */}
        <div
          className={`coupon-ticket-stub relative sm:w-[30%] shrink-0 flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-1 ${compact ? 'px-3 py-1.5 sm:px-2.5 sm:py-2' : 'px-3.5 py-2 sm:px-3 sm:py-2.5'
            } ${theme.stubBg} shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]`}
        >
          {/* Subtle stub radial dots accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
              backgroundSize: '12px 12px',
            }}
          />

          <div className="relative z-10 flex items-center sm:flex-col gap-2 sm:gap-1 min-w-0 max-w-full text-left sm:text-center">
            <div className={`w-6 h-6 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0 ${theme.stubMuted}`}>
              <Ticket className="w-3 h-3" />
            </div>

            <div className="min-w-0 max-w-full">
              <span className={`block text-[8.5px] font-bold uppercase tracking-[0.16em] ${theme.stubMuted}`}>
                Use Code
              </span>
              <span
                className={`coupon-code-pill mt-0.5 inline-block max-w-full font-mono font-extrabold tracking-wider rounded-full border px-2 py-0.5 truncate ${compact ? 'text-[10.5px]' : 'text-[11px]'
                  } ${theme.codePill}`}
              >
                {coupon.code}
              </span>
            </div>
          </div>

          <button
            type="button"
            data-share-hide="true"
            onClick={handleCopyClick}
            aria-label={`Copy coupon code ${coupon.code}`}
            title="Copy coupon code"
            className={`relative z-10 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 cursor-pointer shrink-0 ${theme.copyBtn}`}
          >
            {isCopied ? (
              <>
                <Check className="w-2.5 h-2.5 text-emerald-300" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-2.5 h-2.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {/* RIGHT MAIN BODY + PERFORATED DIVIDER */}
        <div
          className={`coupon-ticket-main relative flex-1 min-w-0 border-t-2 sm:border-t-0 sm:border-l-2 border-dashed ${theme.divider} ${compact ? 'px-3 py-2 sm:px-3.5 sm:py-2' : 'px-3.5 py-2 sm:px-4 sm:py-2.5'
            } ${theme.mainBg} shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex flex-col justify-between gap-1 sm:gap-1.5`}
        >
          {/* Decorative corner sparkles */}
          <div aria-hidden="true" className={`pointer-events-none absolute bottom-1.5 right-2 ${theme.patternColor}`}>
            <Sparkles className={compact ? 'w-8 h-8' : 'w-9 h-9'} />
          </div>

          {/* Inactive / Used / Expired diagonal stamp */}
          {!state.isUsable && state.stampText && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 z-20 flex items-center justify-center"
            >
              <span
                className={`-rotate-12 border-2 px-2.5 py-0.5 rounded-md font-mono font-black tracking-[0.2em] text-[11px] shadow-sm ${theme.stampBorder}`}
              >
                {state.stampText}
              </span>
            </div>
          )}

          {/* Top bar: Label + Status Pill */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className={`text-[9.5px] font-bold uppercase tracking-[0.15em] truncate ${theme.topLabel}`}>
              {resolvedTopLabel}
            </span>

            <span
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border shrink-0 ${state.badgeClassOverride
                  ? state.badgeClassOverride
                  : state.isUsable
                    ? theme.statusActiveBadge
                    : theme.statusInactiveBadge
                }`}
            >
              {state.statusLabel}
            </span>
          </div>

          {/* Hero Offer Display + Constraint Sub-lines */}
          <div className="relative z-10 space-y-0.5">
            <div
              className={`flex items-baseline gap-1 flex-wrap leading-none ${!state.isUsable ? 'line-through decoration-2 opacity-80' : ''
                }`}
            >
              <span
                className={`font-serif font-black tracking-tight ${compact ? 'text-lg sm:text-xl' : 'text-[24px] sm:text-[32px]'
                  } ${theme.offerAccent}`}
              >
                {offer.headlineValue}
              </span>
              {offer.headlineSuffix && (
                <span
                  className={`font-serif font-black tracking-tight ${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
                    } ${theme.offerAccent}`}
                >
                  {offer.headlineSuffix}
                </span>
              )}
            </div>

            {offer.detailLines.length > 0 && (
              <div className={`space-y-0 ${compact ? 'text-[10.5px]' : 'text-[11px]'} font-medium ${theme.subText}`}>
                {offer.detailLines.map((line, idx) => (
                  <p key={idx} className="leading-tight">
                    {line}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Footer: Usage + Expiry single row, Progress bar (owner), & Actions */}
          <div className="relative z-10 space-y-1">
            {variant === 'owner' ? (
              <div className="space-y-1">
                <div className={`flex flex-wrap items-center justify-between gap-x-2.5 gap-y-0.5 text-[10.5px] font-medium ${theme.metaText}`}>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3 opacity-80 shrink-0" />
                    Used <strong>{state.usedCount}/{state.usageLimit}</strong> · {state.remaining} left
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 opacity-80 shrink-0" />
                    <span>{expiryText}</span>
                  </span>
                </div>
                <div className={`w-full h-1 rounded-full overflow-hidden ${theme.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all ${theme.progressFill}`}
                    style={{ width: `${usagePct}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className={`flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${theme.metaText}`}>
                <span className="inline-flex items-center gap-1 font-medium">
                  <Calendar className="w-3 h-3 opacity-80 shrink-0" />
                  <span>{expiryText}</span>
                </span>

                {sharedByName && !compact && (
                  <span className="inline-flex items-center gap-1 truncate max-w-[150px] opacity-90">
                    <UserCheck className="w-3 h-3 shrink-0" />
                    <span className="truncate">{sharedByName}</span>
                  </span>
                )}
              </div>
            )}

            {renderedActions && (
              <div
                data-share-hide="true"
                className="pt-0.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 [&_button]:!py-1.5 [&_button]:!text-[11px]"
              >
                {renderedActions}
              </div>
            )}

            {storefrontDomain && (
              <div
                className={`coupon-share-footer hidden items-center justify-between pt-1.5 mt-1 border-t border-dashed text-[10px] font-semibold ${theme.divider} ${theme.metaText}`}
              >
                <span>Shop at {storefrontDomain}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
});

export default CouponTicket;

/**
 * Matching ticket-shaped loading skeleton for OwnerCouponsView, UserCouponsList, and picker drawer.
 */
export function CouponTicketSkeleton({ compact = false }) {
  return (
    <div className="coupon-ticket-wrapper animate-pulse">
      <div className="flex flex-col sm:flex-row items-stretch rounded-2xl overflow-hidden">
        <div
          className={`coupon-ticket-stub sm:w-[30%] shrink-0 bg-stone-200 flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-1 ${compact ? 'px-3 py-2' : 'px-3.5 py-2 sm:py-2.5'
            }`}
        >
          <div className="w-6 h-6 rounded-md bg-stone-300" />
          <div className="w-16 h-4 rounded-full bg-stone-300" />
          <div className="w-12 h-4 rounded-full bg-stone-300" />
        </div>
        <div
          className={`coupon-ticket-main flex-1 border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-stone-300 bg-stone-100 flex flex-col justify-between gap-1.5 ${compact ? 'px-3 py-2 sm:px-3.5' : 'px-3.5 py-2 sm:px-4 sm:py-2.5'
            }`}
        >
          <div className="flex items-center justify-between">
            <div className="w-20 h-2.5 rounded bg-stone-200" />
            <div className="w-14 h-3.5 rounded-full bg-stone-200" />
          </div>
          <div className="space-y-1">
            <div className="w-28 h-6 rounded bg-stone-200" />
            <div className="w-36 h-2.5 rounded bg-stone-200" />
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="w-24 h-2.5 rounded bg-stone-200" />
            <div className="w-20 h-6 rounded-xl bg-stone-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
