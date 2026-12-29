// src/pages/admin/CommissionEngine.jsx
import React, { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { updateLocalCommission } from '../../redux/admin/adminSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Sliders, Percent, Check } from 'lucide-react';

export const CommissionEngine = () => {
  const dispatch = useAppDispatch();
  const tiers = useAppSelector((state) => state.admin.commissionTiers);
  const [tierState, setTierState] = useState(tiers);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(updateLocalCommission(tierState));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
              <Sliders className="w-3 h-3 text-amber-400" />
              Pillar 5 • Revenue Architecture
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Dynamic Commission & Margin Engine
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Configure dynamic 3-Tier multi-level affiliate commission distribution rates and protocol overhead.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-stone-200/90 shadow-xs max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-slate-900">Tier 1: Direct Referral Rate (%)</span>
                <span className="text-amber-700 tabular-nums">{tierState.tier1}%</span>
              </div>
              <input
                type="number"
                step="0.5"
                min="1"
                max="30"
                value={tierState.tier1}
                onChange={(e) => setTierState({ ...tierState, tier1: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 text-sm font-sans font-semibold border border-stone-200 rounded-xl bg-[#FAF9F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Direct commission paid to the immediate promoter who referred the customer.
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-slate-900">Tier 2: Secondary Network Rate (%)</span>
                <span className="text-amber-700 tabular-nums">{tierState.tier2}%</span>
              </div>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="10"
                value={tierState.tier2}
                onChange={(e) => setTierState({ ...tierState, tier2: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 text-sm font-sans font-semibold border border-stone-200 rounded-xl bg-[#FAF9F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Override commission paid to the sponsor who introduced the promoter.
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-slate-900">Tier 3: Tertiary Network Rate (%)</span>
                <span className="text-amber-700 tabular-nums">{tierState.tier3}%</span>
              </div>
              <input
                type="number"
                step="0.5"
                min="0.1"
                max="5"
                value={tierState.tier3}
                onChange={(e) => setTierState({ ...tierState, tier3: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 text-sm font-sans font-semibold border border-stone-200 rounded-xl bg-[#FAF9F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Top-tier ecosystem incentive maintaining long-term downline growth.
              </p>
            </div>
          </div>

          <div className="p-4 bg-[#FAF9F7] rounded-xl border border-stone-200 text-xs text-slate-600 flex items-center justify-between font-sans">
            <span className="font-medium">Total Downstream Affiliate Load:</span>
            <span className="font-black text-slate-900 tabular-nums text-sm">
              {(tierState.tier1 + tierState.tier2 + tierState.tier3).toFixed(1)}% of order subtotal
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? (
              <span className="text-xs text-emerald-700 font-bold inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Commission rules deployed to smart settlement logic.</span>
              </span>
            ) : <span />}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-sans font-bold text-white bg-slate-900 hover:bg-black transition-all shadow-xs active:scale-95 cursor-pointer ml-auto"
            >
              Deploy Commission Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CommissionEngine;
