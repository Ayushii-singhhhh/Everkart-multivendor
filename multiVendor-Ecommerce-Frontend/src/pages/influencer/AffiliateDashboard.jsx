// src/pages/influencer/AffiliateDashboard.jsx
import React from 'react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/formatters';

export const AffiliateDashboard = () => {
  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="pb-2 border-b border-stone-200/80">
        <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">Creator Commission Ledger</h1>
        <p className="text-sm font-sans text-slate-500 font-normal mt-1">
          Dual earnings: direct sponsorship rates combined with performance affiliate revenue
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card>
          <span className="text-xs uppercase font-semibold text-text-secondary">Sponsorship Payouts</span>
          <p className="text-2xl font-poppins font-bold text-slate-900 mt-2 tabular-nums tracking-tight">{formatCurrency(34500)}</p>
          <span className="text-[11px] text-text-secondary">Completed Campaigns</span>
        </Card>

        <Card className="border-prime-gold/40">
          <span className="text-xs uppercase font-semibold text-text-secondary">Affiliate Referral Gross</span>
          <p className="text-2xl font-poppins font-bold text-amber-800 mt-2 tabular-nums tracking-tight">{formatCurrency(19200)}</p>
          <span className="text-[11px] text-status-success font-medium">10% Direct Attribution</span>
        </Card>

        <Card>
          <span className="text-xs uppercase font-semibold text-text-secondary">Shopping Incentive Bonus</span>
          <p className="text-2xl font-poppins font-bold text-slate-900 mt-2 tabular-nums tracking-tight">{formatCurrency(4800)}</p>
          <span className="text-[11px] text-text-secondary">Atelier Store Credit</span>
        </Card>
      </div>
    </div>
  );
};

export default AffiliateDashboard;

