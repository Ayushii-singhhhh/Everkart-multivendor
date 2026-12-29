// src/pages/promoter/Reports.jsx
import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchPromoterIncome } from '../../redux/promoter/promoterSlice';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

export const Reports = () => {
  const dispatch = useAppDispatch();
  const reports = useAppSelector((state) => state.promoter?.reports || []);

  useEffect(() => {
    dispatch(fetchPromoterIncome());
  }, [dispatch]);
  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="pb-2 border-b border-stone-200/80">
        <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">Performance Reports</h1>
        <p className="text-sm font-sans text-slate-500 font-normal mt-1">
          Detailed conversion funnels, regional attribution, and top performing luxury drops
        </p>
      </div>

      <Card className="space-y-4">
        <h3 className="font-sans font-bold text-slate-900 text-sm">Monthly Commission Accrual</h3>
        <div className="h-48 flex items-end gap-6 pt-8 pb-2 border-b border-black/[0.06]">
          {[
            { month: 'Jun', val: 45 },
            { month: 'Jul', val: 60 },
            { month: 'Aug', val: 55 },
            { month: 'Sep', val: 80 },
            { month: 'Oct', val: 95 },
          ].map((bar) => (
            <div key={bar.month} className="flex-1 flex flex-col items-center gap-2">
              <div
                style={{ height: `${bar.val}%` }}
                className="w-full max-w-[48px] bg-[#FF5A00] hover:bg-prime-gold transition-colors rounded-t"
              />
              <span className="text-xs text-text-secondary font-medium">{bar.month}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-text-secondary">
          Highest performing campaign: <strong className="text-prime-blue">VIP Drop Autumn</strong> (34 conversions).
        </p>
      </Card>
    </div>
  );
};

export default Reports;

