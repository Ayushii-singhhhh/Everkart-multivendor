// src/components/influencer/InfluencerCard.jsx
import React, { useState } from 'react';
import {
  CheckCircle2,
  Send,
  Eye,
  Ban,
  CheckCircle,
  MapPin,
  Trash2,
  ShieldCheck,
  Check,
  X,
  Clock,
} from 'lucide-react';
import {
  InstagramIcon,
  YoutubeIcon,
  FacebookIcon,
} from '../common/SocialIcons';

/**
 * Reusable & Compact Influencer Card Component
 * Used in:
 * - Vendor Panel: /vendor/influencers (mode="vendor", shows "Connect" button)
 * - Admin Panel: /admin/influencers (mode="admin", shows "View/Inspect", "Block/Unblock", "Delete", "Approve/Reject")
 */
export const InfluencerCard = ({
  influencer,
  mode = 'vendor', // 'vendor' | 'admin'
  onConnect,
  onView,
  onStatusChange,
  onDelete,
  onAccountApproval,
}) => {
  const [imageError, setImageError] = useState(false);

  const inf = influencer || {};
  const name = typeof inf.name === 'string' && inf.name.trim() ? inf.name.trim() : 'Creator';
  const initial = name.charAt(0).toUpperCase();

  const profileImg =
    typeof inf.profileImage === 'string' && inf.profileImage.trim()
      ? inf.profileImage
      : typeof inf.avatar === 'string' && inf.avatar.trim()
      ? inf.avatar
      : '';

  const hasCustomImage = Boolean(profileImg) && !imageError;

  // Strict string checks for social links
  const social =
    inf.socialLinks && typeof inf.socialLinks === 'object' && !Array.isArray(inf.socialLinks)
      ? inf.socialLinks
      : {};
  const instagram = typeof social.instagram === 'string' && social.instagram.trim() ? social.instagram.trim() : null;
  const youtube = typeof social.youtube === 'string' && social.youtube.trim() ? social.youtube.trim() : null;
  const facebook = typeof social.facebook === 'string' && social.facebook.trim() ? social.facebook.trim() : null;
  const hasAnySocial = Boolean(instagram || youtube || facebook);

  // Followers formatting
  const rawFollowersCount =
    inf.followersCount !== undefined
      ? inf.followersCount
      : typeof inf.followers === 'number'
      ? inf.followers
      : typeof inf.followers === 'object' && inf.followers !== null
      ? Object.values(inf.followers).reduce((acc, v) => acc + (Number(v) || 0), 0)
      : null;

  const followers =
    typeof rawFollowersCount === 'number'
      ? rawFollowersCount >= 1000000
        ? `${(rawFollowersCount / 1000000).toFixed(1)}M`
        : rawFollowersCount >= 1000
        ? `${(rawFollowersCount / 1000).toFixed(0)}K`
        : String(rawFollowersCount)
      : typeof inf.followers === 'string'
      ? inf.followers
      : '0';

  const isActive = inf.isActive !== false && inf.status !== 'Blocked';

  // Admin Account & KYC Status resolution
  const rawApproval = String(inf.approvalStatus || '').toLowerCase();
  const isAccountPending = rawApproval === 'pending';
  const isAccountApproved = rawApproval === 'approved';
  const isAccountRejected = rawApproval === 'rejected';

  const rawKyc = String(inf.kycStatus || inf.kyc?.status || (inf.isKycVerified ? 'approved' : '')).toLowerCase();
  const isKycApproved = rawKyc === 'approved' || rawKyc === 'verified' || inf.isKycVerified === true;

  const locationText = [inf.city, inf.state, inf.country].filter(Boolean).join(', ') || inf.location || 'India';

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 hover:border-[#0EA5A4]/60 p-4 sm:p-4.5 flex flex-col justify-between shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group font-sans h-full">
      {/* 1. Top Section: Avatar with Badge underneath + Name with Location beside it */}
      <div>
        <div className="flex items-start gap-3">
          {/* Avatar Column with Verified / Active Badge directly underneath */}
          <div className="flex flex-col items-center shrink-0">
            <div className="w-10 h-10 rounded-full ring-2 ring-[#0EA5A4]/20 shadow-2xs overflow-hidden bg-gradient-to-tr from-[#0EA5A4] to-[#0F766E] flex items-center justify-center">
              {hasCustomImage ? (
                <img
                  src={profileImg}
                  alt={name}
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white font-bold text-sm select-none">
                  {initial}
                </span>
              )}
            </div>

            {/* Small Verified / Status badge right below profile circle */}
            <div className="mt-1">
              {mode === 'admin' ? (
                <span
                  className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                      : 'bg-rose-50 text-rose-700 border-rose-200/80'
                  }`}
                >
                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                  <span>{isActive ? 'Active' : 'Blocked'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#0F766E] bg-[#E6F7F6] px-1.5 py-0.2 rounded-full border border-[#0EA5A4]/30">
                  <CheckCircle2 className="w-2.5 h-2.5 text-[#0EA5A4]" />
                  <span>Verified</span>
                </span>
              )}
            </div>
          </div>

          {/* Name & Location (Location displayed right beside / with name) */}
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <h3
                className="font-bold text-xs sm:text-[13px] text-slate-900 group-hover:text-[#0F766E] transition-colors leading-snug break-words"
                title={name}
              >
                {name}
              </h3>
              {locationText && (
                <span
                  className="inline-flex items-center gap-0.5 text-[10.5px] text-slate-400 font-medium break-words leading-tight"
                  title={locationText}
                >
                  <MapPin className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                  <span>{locationText}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Admin Account & KYC tags if present in admin mode */}
        {mode === 'admin' && (rawApproval || isKycApproved) && (
          <div className="flex items-center gap-1.5 mt-2 pt-1.5 border-t border-stone-100 overflow-hidden">
            {rawApproval && (
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold shrink-0 ${
                  isAccountApproved
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : isAccountRejected
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {isAccountApproved ? <Check className="w-2.5 h-2.5" /> : isAccountRejected ? <X className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                <span>Account: {isAccountApproved ? 'Approved' : isAccountRejected ? 'Rejected' : 'Pending'}</span>
              </span>
            )}
            {isKycApproved && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
                <ShieldCheck className="w-2.5 h-2.5" />
                <span>KYC Cleared</span>
              </span>
            )}
          </div>
        )}

        {/* 2. Middle Section: Slim Followers and Rate / Video Stat Blocks */}
        <div className="grid grid-cols-2 gap-2 mt-3 mb-3">
          <div className="bg-stone-50/80 border border-stone-200/70 rounded-xl py-1.5 px-2.5 text-center flex flex-col justify-center min-w-0">
            <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider truncate">
              Followers
            </span>
            <span className="text-xs sm:text-[13px] font-bold text-slate-900 tabular-nums truncate mt-0.5">
              {followers}
            </span>
          </div>

          <div className="bg-stone-50/80 border border-stone-200/70 rounded-xl py-1.5 px-2.5 text-center flex flex-col justify-center min-w-0">
            <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider truncate">
              Rate / Video
            </span>
            <span className="text-xs sm:text-[13px] font-bold text-[#0F766E] tabular-nums truncate mt-0.5">
              {inf.chargePerVideo > 0 ? `₹${Number(inf.chargePerVideo).toLocaleString('en-IN')}` : 'Custom'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Bottom Section: Social Icons + Action Controls */}
      <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2 mt-auto">
        {/* Social Icons */}
        <div className="flex items-center gap-1.5 min-w-0">
          {instagram && (
            <a
              href={instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="w-6.5 h-6.5 rounded-lg bg-[#FAF5F8] text-[#C13584] hover:bg-[#C13584] hover:text-white border border-[#F3E8EE] flex items-center justify-center transition-all cursor-pointer shadow-2xs"
              title="Instagram profile"
              aria-label="Instagram profile"
            >
              <InstagramIcon className="w-3 h-3" />
            </a>
          )}
          {youtube && (
            <a
              href={youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="w-6.5 h-6.5 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white border border-[#FEE2E2] flex items-center justify-center transition-all cursor-pointer shadow-2xs"
              title="YouTube channel"
              aria-label="YouTube channel"
            >
              <YoutubeIcon className="w-3 h-3" />
            </a>
          )}
          {facebook && (
            <a
              href={facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="w-6.5 h-6.5 rounded-lg bg-[#EFF6FF] text-[#1877F2] hover:bg-[#1877F2] hover:text-white border border-[#DBEAFE] flex items-center justify-center transition-all cursor-pointer shadow-2xs"
              title="Facebook page"
              aria-label="Facebook page"
            >
              <FacebookIcon className="w-3 h-3" />
            </a>
          )}
          {!hasAnySocial && (
            <span className="text-[10px] text-slate-400 font-medium italic">
              No socials
            </span>
          )}
        </div>

        {/* Action Buttons */}
        {mode === 'admin' ? (
          <div className="flex items-center gap-1 shrink-0">
            {/* Quick row approve / reject if pending */}
            {isAccountPending && onAccountApproval && (
              <>
                <button
                  type="button"
                  onClick={() => onAccountApproval(inf, 'approved')}
                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 transition-colors cursor-pointer"
                  title="Approve Account"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onAccountApproval(inf, 'rejected')}
                  className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer"
                  title="Reject Account"
                >
                  <X className="w-3 h-3" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onView && onView(inf)}
              className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 border border-stone-200 transition-colors cursor-pointer"
              title="Inspect Dossier"
            >
              <Eye className="w-3 h-3" />
            </button>

            {isActive ? (
              <button
                type="button"
                onClick={() => onStatusChange && onStatusChange(inf, 'Blocked')}
                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 border border-amber-200 transition-colors cursor-pointer"
                title="Block Creator"
              >
                <Ban className="w-3 h-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStatusChange && onStatusChange(inf, 'Active')}
                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 border border-emerald-200 transition-colors cursor-pointer"
                title="Unblock Creator"
              >
                <CheckCircle className="w-3 h-3" />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(inf)}
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                title="Remove Creator"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onConnect && onConnect(inf)}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#0EA5A4] hover:from-[#115E59] hover:to-[#0F766E] text-white text-xs font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer shrink-0 flex items-center gap-1.5 active:scale-[0.98]"
          >
            <span>Connect</span>
            <Send className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};

export default InfluencerCard;
