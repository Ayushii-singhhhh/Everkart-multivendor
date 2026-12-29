// src/pages/promoter/Wallets.jsx
import { ArrowUpRight, ShoppingBag, Wallet } from 'lucide-react';
import React, { useEffect } from 'react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchPromoterKYC, fetchPromoterWallet } from '../../redux/promoter/promoterSlice';
import { formatCurrency } from '../../utils/formatters';

export const Wallets = () => {
  const dispatch = useAppDispatch();
  const wallets = useAppSelector((state) => state.promoter.wallets);

  useEffect(() => {
    dispatch(fetchPromoterWallet());
    dispatch(fetchPromoterKYC());
  }, [dispatch]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
              <Wallet className="w-3 h-3 text-amber-400" />
              Dual-Wallet Architecture
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Split Wallets & Settlements
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Separate withdrawable fiat/crypto commissions from internal shopping bonus incentives.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Wallet 1: Withdrawable */}
        <div className="bg-white rounded-2xl p-6 border border-emerald-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Wallet A • Direct Wire / UPI Payout
            </span>
            <Badge variant="success">Cleared</Badge>
          </div>
          <div>
            <span className="text-3xl sm:text-4xl font-sans font-black text-emerald-700 tabular-nums tracking-tight block">
              {formatCurrency(wallets.withdrawableEarnings)}
            </span>
            <p className="text-xs text-slate-500 mt-1">
              Available immediately after 15-day order escrow buffer matures.
            </p>
          </div>
          <button
            type="button"
            className="w-full py-2.5 px-4 rounded-xl text-xs font-sans font-bold text-white bg-slate-900 hover:bg-black transition-all shadow-xs cursor-pointer active:scale-95"
          >
            Request Settlement Payout
          </button>
        </div>

        {/* Wallet 2: Shopping Incentive */}
        <div className="bg-white rounded-2xl p-6 border border-amber-300/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Wallet B • Luxury Shopping Balance
            </span>
            <Badge variant="gold">VIP Store Credit</Badge>
          </div>
          <div>
            <span className="text-3xl sm:text-4xl font-sans font-black text-amber-800 tabular-nums tracking-tight block">
              {formatCurrency(wallets.shoppingIncentiveBalance)}
            </span>
            <p className="text-xs text-slate-500 mt-1">
              Bonus reward credits applicable exclusively towards Atelier pieces.
            </p>
          </div>
          <button
            type="button"
            className="w-full py-2.5 px-4 rounded-xl text-xs font-sans font-bold text-slate-900 bg-amber-400 hover:bg-amber-500 transition-all shadow-xs cursor-pointer active:scale-95"
          >
            Spend in Storefront
          </button>
        </div>
      </div>
    </div>
  );
};

export default Wallets;
