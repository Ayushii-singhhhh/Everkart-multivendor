// src/components/vendor/HireByAdminModal.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Sparkles,
  Package,
  Layers,
  Calendar,
  AlertCircle,
  Clock,
  Check,
} from 'lucide-react';
import { vendorApi } from '../../redux/vendor/vendorApi';
import { toast } from '../../context/ToastContext';

export const HireByAdminModal = ({ onClose }) => {
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [budget, setBudget] = useState('');
  const [brief, setBrief] = useState('');
  const [deliveryDays, setDeliveryDays] = useState(7);
  const [preferredPlatform, setPreferredPlatform] = useState('any');

  const [approvedProducts, setApprovedProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const res = await vendorApi.getProducts({
          status: 'approved',
          isActive: true,
          page: 1,
          limit: 20,
        });
        const items = res?.data?.items || res?.data?.products || (Array.isArray(res?.data) ? res.data : []);
        if (isMounted) setApprovedProducts(items);
      } catch (err) {
        console.warn('Could not load approved products for hire-by-admin:', err);
      } finally {
        if (isMounted) setLoadingProducts(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  // Lock body scroll while modal is mounted
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Esc key closes modal if not submitting
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isSubmitting]);

  const toggleProduct = (pid) => {
    setSelectedProductIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  return typeof document !== 'undefined' && createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-sans"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden relative z-[110]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 pb-3.5 bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 border border-amber-200/80 flex items-center justify-center shadow-2xs shrink-0">
              <Sparkles className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Hire by Admin Matchmaking
              </h3>
              <p className="text-slate-500 text-xs">
                Request admin-assisted influencer curation &amp; campaign coordination
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Note Banner */}
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-amber-900 text-[11px] leading-relaxed">
            <p className="font-bold mb-0.5 flex items-center gap-1.5 text-amber-800">
              <Clock className="w-3.5 h-3.5" /> Feature Preview • Backend Endpoint Pending
            </p>
            This managed hiring workflow is being connected to the admin service. You can configure your campaign requirements below.
          </div>

          {/* 1. Products Selection */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Products to Feature</span>
            </label>
            {loadingProducts ? (
              <div className="p-3 bg-stone-50 rounded-xl text-center text-slate-400">
                Loading catalogue...
              </div>
            ) : approvedProducts.length === 0 ? (
              <div className="p-3 bg-stone-50 rounded-xl text-slate-500 text-[11px]">
                No approved products available.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto p-1 bg-stone-50/60 rounded-xl border border-stone-200">
                {approvedProducts.map((p) => {
                  const pid = p._id || p.id;
                  const isSelected = selectedProductIds.includes(pid);
                  return (
                    <div
                      key={pid}
                      onClick={() => toggleProduct(pid)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-2 select-none ${
                        isSelected
                          ? 'bg-[#E6F7F6] border-[#0EA5A4]'
                          : 'bg-white border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <p className="font-bold text-[11px] text-slate-900 truncate flex-1">{p.name}</p>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#0EA5A4] shrink-0" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Budget and Platform */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Allocated Campaign Budget (₹)*
              </label>
              <input
                type="number"
                min="500"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g. 25000"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-slate-900 font-bold focus:outline-none focus:border-[#0EA5A4]"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Preferred Platform
              </label>
              <select
                value={preferredPlatform}
                onChange={(e) => setPreferredPlatform(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-slate-900 font-semibold focus:outline-none focus:border-[#0EA5A4] cursor-pointer"
              >
                <option value="any">Any Platform (Best Reach)</option>
                <option value="instagram">Instagram Reels</option>
                <option value="youtube">YouTube Shorts / Video</option>
                <option value="facebook">Facebook Reels</option>
              </select>
            </div>
          </div>

          {/* 3. Campaign Brief (Required, max 500) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-700 font-bold">
                Campaign Brief &amp; Target Audience*
              </label>
              <span className="text-[10px] text-slate-400">{brief.length}/500</span>
            </div>
            <textarea
              value={brief}
              maxLength={500}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Explain target demographic, niche (luxury, beauty, fashion), key talking points..."
              rows={3}
              className="w-full p-2.5 rounded-xl border border-stone-200 bg-white text-slate-900 focus:outline-none focus:border-[#0EA5A4]"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-stone-100 flex items-center justify-between bg-stone-50/50">
          <span className="text-[11px] text-slate-400 italic">
            Endpoint not configured in backend yet
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-stone-200 text-slate-600 font-bold hover:bg-stone-100 cursor-pointer transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              disabled={true}
              title="Backend endpoint is not documented yet"
              className="px-4 py-2 rounded-xl bg-stone-300 text-stone-500 font-bold cursor-not-allowed text-xs"
            >
              Coming Soon
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default HireByAdminModal;
