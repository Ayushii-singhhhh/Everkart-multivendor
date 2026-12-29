// src/components/coupons/CouponAppShareModal.jsx
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Share2,
  MessageCircle,
  Send,
  Mail,
  MessageSquare,
  Copy,
  Check,
  Info,
  Download,
} from 'lucide-react';
import { buildCouponShareData, copyTextToClipboard } from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';

/**
 * Desktop / fallback share dialog when `navigator.share` is unavailable or unsupported.
 * Provides direct share links for WhatsApp, Telegram, Email, SMS, Copy message, and Instagram hint.
 */
const APP_SHARE_MODAL_THEMES = {
  vendor: {
    iconBg: 'bg-[#E6F7F6] border-[#0EA5A4]/30',
    iconColor: 'text-[#0F766E]',
    copyBtn: 'bg-[#FF5A00] hover:bg-[#0D5F58] text-white',
  },
  influencer: {
    iconBg: 'bg-rose-50 border-rose-200',
    iconColor: 'text-[#FA2D48]',
    copyBtn: 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:opacity-95 text-white shadow-sm shadow-rose-500/20',
  },
  promoter: {
    iconBg: 'bg-amber-50 border-amber-200',
    iconColor: 'text-[#8C6226]',
    copyBtn: 'bg-stone-900 hover:bg-black text-white',
  },
  admin: {
    iconBg: 'bg-amber-50 border-amber-200',
    iconColor: 'text-[#B7950B]',
    copyBtn: 'bg-[#FF5A00] hover:bg-black text-white',
  },
};

export default function CouponAppShareModal({
  isOpen,
  coupon,
  imageFile,
  onClose,
  themeVariant = 'promoter',
}) {
  const [copied, setCopied] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');

  useEffect(() => {
    if (!isOpen || !imageFile) {
      setImagePreviewUrl('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [isOpen, imageFile]);

  if (!isOpen || !coupon) return null;

  const theme = APP_SHARE_MODAL_THEMES[themeVariant] || APP_SHARE_MODAL_THEMES.promoter;
  const { title, text, url } = buildCouponShareData(coupon);
  const caption = url ? `${text}\n${url}` : text;

  const shareLinks = [
    {
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(caption)}`,
      icon: MessageCircle,
      className: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200',
    },
    {
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
      icon: Send,
      className: 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200',
    },
    {
      label: 'Email',
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(caption)}`,
      icon: Mail,
      className: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200',
    },
    {
      label: 'SMS',
      href: `sms:?body=${encodeURIComponent(caption)}`,
      icon: MessageSquare,
      className: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200',
    },
  ];

  const handleCopyFullMessage = async () => {
    const ok = await copyTextToClipboard(caption);
    if (ok) {
      setCopied(true);
      toast.success('Copied');
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Unable to copy message. Please copy it manually.');
    }
  };

  const handleDownloadImage = () => {
    if (!imagePreviewUrl) {
      toast.error('Coupon image is not ready to download.');
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = imagePreviewUrl;
    anchor.download = imageFile?.name || `coupon-${coupon.code || 'voucher'}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-stone-200 w-full max-w-md max-h-[calc(100vh-32px)] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-stone-100 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${theme.iconBg}`}>
              <Share2 className={`w-4 h-4 ${theme.iconColor}`} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-stone-900 truncate">{title}</h3>
              <p className="text-[11px] text-stone-500">Choose an app to share your coupon</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-4 pb-4 space-y-4">
          {/* Captured Coupon Ticket Image Preview */}
          {imagePreviewUrl && (
            <div className="p-2.5 rounded-xl bg-stone-100/80 border border-stone-200 flex items-center justify-center">
              <img
                src={imagePreviewUrl}
                alt={title}
                className="w-full max-h-[35vh] object-contain rounded-lg"
              />
            </div>
          )}

          {/* Caption Preview Box */}
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
            <p className="text-xs text-stone-800 leading-relaxed break-words whitespace-pre-line">{caption}</p>
          </div>

          {/* Primary Actions: Download Image + Copy Message */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={!imagePreviewUrl}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all disabled:opacity-45 cursor-pointer ${theme.copyBtn}`}
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download image</span>
            </button>

            <button
              type="button"
              onClick={handleCopyFullMessage}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-900 text-xs font-bold transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
              <span>{copied ? 'Copied' : 'Copy message'}</span>
            </button>
          </div>

          {/* App Share Links Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {shareLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${item.className}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>

          {/* Attach Hint */}
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-pink-50/70 border border-pink-200/80 text-pink-900 text-[11px]">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-pink-600" />
            <span>Download the image and attach it in WhatsApp</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
