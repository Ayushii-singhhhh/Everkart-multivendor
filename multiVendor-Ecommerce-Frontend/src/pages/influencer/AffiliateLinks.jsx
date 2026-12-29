// src/pages/influencer/AffiliateLinks.jsx
import React, { useState, useEffect } from 'react';
import {
  Link2,
  Copy,
  Check,
  Plus,
  Trash2,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
  Award,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchInfluencerLink, fetchInfluencerSalesReport } from '../../redux/influencer/influencerApi';
import { formatCurrency } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

const INITIAL_LINKS = [];

export const AffiliateLinks = () => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  const referralLinkData = useAppSelector((state) => state.influencer?.referralLink);
  const salesReport = useAppSelector((state) => state.influencer?.salesReport);
  const profile = useAppSelector((state) => state.influencer?.profile);

  useEffect(() => {
    dispatch(fetchInfluencerLink());
    dispatch(fetchInfluencerSalesReport());
  }, [dispatch]);

  const referralCode = referralLinkData?.referralCode || profile?.referralCode || '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://vendora.in';
  const mainReferralUrl = referralLinkData?.referralUrl || (referralCode ? `${origin}/?inf=${referralCode}` : `${origin}/?inf=creator`);
  const couponCode = referralLinkData?.couponCode || (referralCode ? `${referralCode}20` : 'CREATOR20');
  const totalClicks = Number(salesReport?.totals?.clicks ?? referralLinkData?.totalClicks ?? 0);
  const registeredCustomers = Number(salesReport?.totals?.uniqueVisitors ?? salesReport?.lockedCustomersCount ?? 0);
  const totalCommission = Number(salesReport?.totals?.commission ?? 0);

  const [linksList, setLinksList] = useState([]);

  // Sync dynamic links from sales report when available
  useEffect(() => {
    if (salesReport?.byProduct && Array.isArray(salesReport.byProduct) && salesReport.byProduct.length > 0) {
      const dynamicLinks = salesReport.byProduct.map((p, idx) => {
        const prodId = p.productId || p._id || ('link-' + idx);
        return {
          id: String(prodId),
          name: p.product || p.productName || 'Attributed Product',
          targetUrl: origin + '/product/' + prodId,
          trackingUrl: origin + '/product/' + prodId + '?inf=' + referralCode,
          clicks: Number(p.clicks || p.views || 0),
          orders: Number(p.sales || p.units || p.orders || 0),
          commissionEarned: Number(p.earned || p.commission || 0),
          conversionRate: p.clicks ? Number(((p.sales / p.clicks) * 100).toFixed(1)) : 0,
          createdAt: 'Active',
          status: 'Active',
        };
      });
      setLinksList(dynamicLinks);
    }
  }, [salesReport, origin, referralCode]);
  const [copiedId, setCopiedId] = useState(null);
  const [copiedMain, setCopiedMain] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkName, setNewLinkName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleCopyMainLink = () => {
    navigator.clipboard.writeText(mainReferralUrl);
    setCopiedMain(true);
    toast.success('Main referral link copied to clipboard!', 'Link Copied');
    setTimeout(() => setCopiedMain(false), 2500);
  };

  const handleCopyCoupon = () => {
    navigator.clipboard.writeText(couponCode);
    setCopiedCoupon(true);
    toast.success('Exclusive 20% OFF discount coupon copied!', 'Coupon Copied');
    setTimeout(() => setCopiedCoupon(false), 2500);
  };

  const handleCopyLink = (trackingUrl, id) => {
    navigator.clipboard.writeText(trackingUrl);
    setCopiedId(id);
    toast.success('Affiliate tracking link copied!', 'Ready to Share');
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleGenerateLink = (e) => {
    e.preventDefault();
    if (!newLinkUrl.trim()) {
      toast.warning('Please enter a valid destination product URL');
      return;
    }

    setIsGenerating(true);
    setTimeout(() => {
      const cleanUrl = newLinkUrl.split('?')[0];
      const trackingUrl = `${cleanUrl}?inf=${referralCode}&campaign=${encodeURIComponent(newLinkName || 'custom')}`;
      const newEntry = {
        id: `link-${Date.now().toString().slice(-4)}`,
        name: newLinkName || 'Custom Product Campaign Link',
        targetUrl: cleanUrl,
        trackingUrl,
        clicks: 0,
        orders: 0,
        commissionEarned: 0,
        conversionRate: 0,
        createdAt: new Date().toISOString().split('T')[0],
        status: 'Active',
      };

      setLinksList([newEntry, ...linksList]);
      setNewLinkUrl('');
      setNewLinkName('');
      setIsGenerating(false);
      toast.success('New tracking link generated successfully!', 'Link Active');
    }, 400);
  };

  const handleDeleteLink = (id) => {
    setLinksList(linksList.filter((l) => l.id !== id));
    toast.info('Tracking link archived');
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#ECEEF5]">
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-snug">
            Affiliate Links & Custom Codes
          </h1>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Generate custom trackable product links and monitor performance, unique click-throughs, and order conversions.
          </p>
        </div>
      </div>

      {/* Primary Unique Referral Link & Coupon Code Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 rounded-2xl p-4 bg-gradient-to-br from-slate-900 via-[#141A29] to-slate-900 text-white shadow-md relative overflow-hidden flex flex-col justify-between">
          <div className="space-y-2 relative z-10">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FA2D48] text-white">
                Feature 02 · Permanent Lifetime Attribution
              </span>
              <span className="text-[11px] font-mono text-rose-400 font-bold">18% Flat Lifetime Royalty</span>
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
              Your Primary Creator Tracking Link
            </h2>
            <p className="text-xs text-slate-300">
              When followers visit Vendora using this link, their phone & email are permanently locked to your account.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                readOnly
                value={mainReferralUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white font-mono outline-none"
              />
              <button
                type="button"
                onClick={handleCopyMainLink}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-bold transition-all shadow-md shadow-rose-500/25 flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
              >
                {copiedMain ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMain ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-[#ECEEF5] shadow-xs flex flex-col justify-between space-y-3">
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Exclusive Discount Coupon</div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-2xl font-black text-[#FA2D48] tracking-widest">{couponCode}</span>
              <button
                type="button"
                onClick={handleCopyCoupon}
                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-[#FA2D48] text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
              >
                {copiedCoupon ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCoupon ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[10.5px] text-slate-500">20% off for followers · Auto-binds customer to you on checkout</p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
            <div>
              <div className="text-xs font-mono font-bold text-slate-900">{totalClicks.toLocaleString('en-IN')}</div>
              <div className="text-[10px] text-slate-400">Clicks</div>
            </div>
            <div>
              <div className="text-xs font-mono font-bold text-[#FA2D48]">{registeredCustomers.toLocaleString('en-IN')}</div>
              <div className="text-[10px] text-slate-400">Locked</div>
            </div>
            <div>
              <div className="text-xs font-mono font-bold text-[#FA2D48]">₹{totalCommission.toLocaleString('en-IN')}</div>
              <div className="text-[10px] text-slate-400">Earned</div>
            </div>
          </div>
        </div>
      </div>

      {/* Generator Tool Card */}
      <div className="rounded-2xl py-3 px-4 sm:px-6 bg-white border border-[#ECEEF5] shadow-xs space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-xl bg-[#FFF1F3] text-[#FA2D48]">
            <Plus className="w-3.5 h-3.5" />
          </span>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">Generate New Affiliate Link</h3>
            <p className="text-[10.5px] text-slate-500">Paste any store or product URL to append your tracking attribution</p>
          </div>
        </div>

        <form onSubmit={handleGenerateLink} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-0.5">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Campaign / Label Name</label>
            <input
              type="text"
              value={newLinkName}
              onChange={(e) => setNewLinkName(e.target.value)}
              placeholder="e.g. Instagram Reel Bio - Silk Dress"
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#ECEEF5] focus:border-[#FA2D48] rounded-xl text-xs text-slate-900 placeholder-slate-400 outline-none transition-colors"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Product or Category URL</label>
            <input
              type="url"
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              placeholder="https://vendora.luxury/product/..."
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#ECEEF5] focus:border-[#FA2D48] rounded-xl text-xs text-slate-900 placeholder-slate-400 outline-none transition-colors font-mono"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-bold tracking-wide transition-all cursor-pointer shadow-md shadow-rose-500/25 active:scale-95 disabled:opacity-50"
            >
              {isGenerating ? 'Generating...' : 'Create Link'}
            </button>
          </div>
        </form>
      </div>

      {/* Links Ledger Table */}
      <div className="rounded-3xl overflow-hidden bg-white border border-[#ECEEF5] shadow-xs">
        <div className="p-5 border-b border-[#ECEEF5] flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 tracking-tight">Active Tracking Links</h3>
          <span className="text-xs font-mono font-bold text-slate-500">{linksList.length} Generated Links</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8F9FD] border-b border-[#ECEEF5] text-[11px] uppercase tracking-wider text-slate-500 font-semibold font-mono">
                <th className="py-3.5 px-5">Campaign Name</th>
                <th className="py-3.5 px-4">Tracking Link</th>
                <th className="py-3.5 px-4 text-right">Clicks</th>
                <th className="py-3.5 px-4 text-right">Orders</th>
                <th className="py-3.5 px-4 text-right">Commission Earned</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF5]">
              {linksList.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400 font-medium text-xs">
                    No custom product links generated yet. Generate your first tracked link above or from Explore Products.
                  </td>
                </tr>
              ) : (
                linksList.map((l) => {
                const isCopied = copiedId === l.id;
                return (
                  <tr key={l.id} className="hover:bg-[#F8F9FD]/60 transition-colors">
                    <td className="py-4 px-5 font-medium text-slate-900 max-w-[220px]">
                      <div className="truncate font-bold text-xs">{l.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">Created: {l.createdAt}</div>
                    </td>

                    <td className="py-4 px-4 max-w-[240px]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[#FA2D48] font-semibold truncate max-w-[200px]">
                          {l.trackingUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(l.trackingUrl, l.id)}
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
                          title="Copy tracking link"
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5 text-[#FA2D48]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-right font-mono font-bold text-slate-700">
                      {l.clicks.toLocaleString('en-IN')}
                    </td>

                    <td className="py-4 px-4 text-right font-mono font-bold text-slate-900">
                      {l.orders}
                    </td>

                    <td className="py-4 px-4 text-right font-mono font-bold text-[#FA2D48]">
                      {formatCurrency(l.commissionEarned)}
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF1F3] text-[#FA2D48] border border-rose-200">
                        {l.status}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteLink(l.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Archive link"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AffiliateLinks;
