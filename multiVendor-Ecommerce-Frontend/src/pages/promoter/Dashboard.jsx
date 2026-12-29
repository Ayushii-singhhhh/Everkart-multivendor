// src/pages/promoter/Dashboard.jsx
import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchPromoterOverview, fetchPromoterWallet } from '../../redux/promoter/promoterSlice';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { MousePointerClick, Users, Wallet, TrendingUp, Sparkles, Network } from 'lucide-react';

export const PromoterDashboard = () => {
  const dispatch = useAppDispatch();
  const metrics = useAppSelector((state) => state.promoter.metrics);
  const wallets = useAppSelector((state) => state.promoter.wallets);

  useEffect(() => {
    dispatch(fetchPromoterOverview());
    dispatch(fetchPromoterWallet());
  }, [dispatch]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 select-none font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
              <Network className="w-3 h-3 text-amber-400" />
              Pillar 1 • 3-Tier Affiliate Network
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Promoter Analytics Terminal
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Monitor your luxury network engagement, click-through rates, and split-wallet rewards.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs uppercase tracking-wider font-bold">
            <span>Total Unique Clicks</span>
            <MousePointerClick className="w-4 h-4 text-slate-700" />
          </div>
          <p className="text-2xl sm:text-3xl font-sans font-black text-slate-900 mt-2.5 tabular-nums tracking-tight">
            {metrics.totalClicks.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-700 font-medium mt-1 block">Conversion: {metrics.conversionRate}</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-amber-300/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs uppercase tracking-wider font-bold">
            <span>Masked Downline Network</span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-sans font-black text-amber-800 mt-2.5 tabular-nums tracking-tight">
            {metrics.networkCount} Members
          </p>
          <span className="text-[11px] text-slate-500 mt-1 block">Privacy-Preserving 3-Tier Tree</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs uppercase tracking-wider font-bold">
            <span>Withdrawable Cash</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-sans font-black text-emerald-700 mt-2.5 tabular-nums tracking-tight">
            {formatCurrency(wallets.withdrawableEarnings)}
          </p>
          <span className="text-[11px] text-slate-500 mt-1 block">Direct Bank / UPI Payout</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs uppercase tracking-wider font-bold">
            <span>Shopping Credit Wallet</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-sans font-black text-slate-900 mt-2.5 tabular-nums tracking-tight">
            {formatCurrency(wallets.shoppingIncentiveBalance)}
          </p>
          <span className="text-[11px] text-amber-800 font-semibold mt-1 block">Storefront VIP Credit</span>
        </div>
      </div>
    </div>
  );
};

export default PromoterDashboard;
