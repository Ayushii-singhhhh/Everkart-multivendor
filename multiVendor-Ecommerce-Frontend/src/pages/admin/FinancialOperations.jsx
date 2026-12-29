// src/pages/admin/FinancialOperations.jsx
import React, { useState } from 'react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { formatCurrency } from '../../utils/formatters';
import { Landmark, ArrowUpRight, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';

const PENDING_RELEASES = [
  {
    id: 'ESC-4401',
    vendor: 'Maison Laurent Geneva',
    amount: 142000,
    ordersCount: 8,
    clearedDate: '2026-10-27',
    inspectionStatus: '100% UNBOXING CLEARED',
    status: 'CLEARED',
  },
  {
    id: 'ESC-4402',
    vendor: 'Valmont Skincare Atelier',
    amount: 28500,
    ordersCount: 22,
    clearedDate: '2026-10-28',
    inspectionStatus: '100% UNBOXING CLEARED',
    status: 'CLEARED',
  },
  {
    id: 'ESC-4403',
    vendor: 'Cartier Mayfair Vault',
    amount: 495000,
    ordersCount: 1,
    clearedDate: '2026-11-04',
    inspectionStatus: '15-DAY ESCROW HOLD ACTIVE',
    status: 'IN_HOLD',
  },
];

export const FinancialOperations = () => {
  const [releases, setReleases] = useState(PENDING_RELEASES);
  const [disbursedIds, setDisbursedIds] = useState([]);

  const handleDisburse = (id) => {
    setDisbursedIds((prev) => [...prev, id]);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
              <Landmark className="w-3 h-3 text-amber-400" />
              Treasury & Settlements
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-semibold tracking-wide bg-emerald-50 text-emerald-800 border border-emerald-200">
              Smart Escrow Vault Live
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Financial Operations & Escrow Releases
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Supervise smart contract escrow disbursements, bank wire releases, and multi-tier platform treasury solvency.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {releases.map((esc) => {
          const isDisbursed = disbursedIds.includes(esc.id);

          return (
            <div
              key={esc.id}
              className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:border-stone-300 transition-all"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-slate-700 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                    {esc.id}
                  </span>
                  <Badge variant={esc.status === 'CLEARED' ? 'success' : 'warning'}>
                    {esc.inspectionStatus}
                  </Badge>
                  {isDisbursed && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-sans font-bold bg-emerald-100 text-emerald-800">
                      WIRE SENT
                    </span>
                  )}
                </div>
                <h3 className="font-sans font-bold text-slate-900 text-base sm:text-lg mt-1">
                  {esc.vendor}
                </h3>
                <p className="text-xs font-sans text-slate-500 mt-0.5">
                  {esc.ordersCount} fulfilled orders • 15-day hold elapsed on {esc.clearedDate}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="font-sans font-black text-slate-900 text-lg sm:text-xl tabular-nums tracking-tight">
                  {formatCurrency(esc.amount)}
                </span>
                <button
                  type="button"
                  disabled={isDisbursed}
                  onClick={() => handleDisburse(esc.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-sans font-bold transition-all active:scale-95 cursor-pointer ${
                    isDisbursed
                      ? 'bg-stone-100 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-black text-white shadow-xs'
                  }`}
                >
                  {isDisbursed ? 'Wire Disbursed' : 'Disburse Escrow Wire'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FinancialOperations;
