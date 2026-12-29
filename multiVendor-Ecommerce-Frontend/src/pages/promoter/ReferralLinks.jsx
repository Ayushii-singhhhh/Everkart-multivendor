// src/pages/promoter/ReferralLinks.jsx
import React, { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { addReferralLink } from '../../redux/promoter/promoterSlice';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Copy, Check, Link as LinkIcon } from 'lucide-react';

export const ReferralLinks = () => {
  const dispatch = useAppDispatch();
  const links = useAppSelector((state) => state.promoter.links);
  const [copiedId, setCopiedId] = useState(null);
  const [campaignName, setCampaignName] = useState('');

  const handleCopy = (id, url) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateLink = (e) => {
    e.preventDefault();
    if (!campaignName) return;
    const code = `LUX-${campaignName.toUpperCase().replace(/\s+/g, '-')}-${Math.floor(100 + Math.random() * 900)}`;
    dispatch(
      addReferralLink({
        id: `ref-${Date.now()}`,
        code,
        url: `https://luxuryplatform.com/r/${code}`,
        campaign: campaignName,
        clicks: 0,
        earnings: 0,
      })
    );
    setCampaignName('');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="pb-2 border-b border-stone-200/80">
        <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">My Referral Links</h1>
        <p className="text-sm font-sans text-slate-500 font-normal mt-1">
          Generate attribution links to track 3-tier commissions across your luxury network
        </p>
      </div>

      <Card className="border-prime-gold/30">
        <h3 className="font-sans font-bold text-slate-900 text-sm mb-3">Create New Tracking Link</h3>
        <form onSubmit={handleCreateLink} className="flex gap-4">
          <input
            type="text"
            required
            value={campaignName}
            onChange={(e) => setCampaignName(e.target.value)}
            placeholder="e.g. Monaco Yacht Show 2026"
            className="flex-1 px-3 py-2 text-sm border rounded bg-surface focus:outline-none focus:border-prime-gold"
          />
          <Button type="submit" variant="gold" size="sm">
            Generate Code
          </Button>
        </form>
      </Card>

      <div className="space-y-3">
        {links.map((link) => (
          <Card key={link.id} className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-prime-blue">{link.code}</span>
                <Badge variant="gold">{link.campaign}</Badge>
              </div>
              <p className="text-xs text-text-secondary mt-1">{link.url}</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right text-xs">
                <span className="font-bold text-slate-900 block">{link.clicks} clicks</span>
                <span className="text-emerald-700 font-bold tabular-nums">{formatCurrency(link.earnings)} earned</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(link.id, link.url)}
                className="flex items-center gap-1.5"
              >
                {copiedId === link.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-status-success" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Link
                  </>
                )}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ReferralLinks;

