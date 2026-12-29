// src/pages/vendor/Settlements.jsx
import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchVendorWallet, fetchVendorSettlements } from '../../redux/vendor/vendorSlice';
import { vendorApi } from '../../redux/vendor/vendorApi';
import { formatCurrency } from '../../utils/formatters';
import {
  FileText,
  IndianRupee,
  CheckCircle2,
  Clock,
  Download,
  AlertCircle,
  HelpCircle,
  TrendingDown,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  Building2,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export const Settlements = () => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  const wallet = useAppSelector((state) => state.vendor?.wallet || { balance: 0 });
  const settlements = useAppSelector((state) => state.vendor?.settlements || []);
  const kyc = useAppSelector((state) => state.vendor?.kyc);
  const profile = useAppSelector((state) => state.vendor?.profile);

  const [selectedBatch, setSelectedBatch] = useState(null);
  const [payoutsList, setPayoutsList] = useState([]);

  useEffect(() => {
    dispatch(fetchVendorWallet());
    dispatch(fetchVendorSettlements());
    vendorApi.getPayouts({ page: 1, limit: 20 })
      .then((res) => {
        const list = res?.data?.items || res?.items || res?.data?.payouts || res?.data || [];
        if (Array.isArray(list)) setPayoutsList(list);
      })
      .catch(() => {});
  }, [dispatch]);

  const displayList = Array.isArray(settlements) ? settlements : [];

  // Calculate totals for KPI summary from real API list
  const totalGross = displayList.reduce((acc, s) => acc + (s.gross || 0), 0);
  const totalReturns = displayList.reduce((acc, s) => acc + (s.returns || 0), 0);
  const totalAdjustments = displayList.reduce((acc, s) => acc + (s.adjustments || 0), 0);
  const totalNet = displayList.reduce((acc, s) => acc + (s.netPayable || s.gross || 0), 0);

  // CSV Export for Statements
  const handleExportCSV = (batch) => {
    if (displayList.length === 0) {
      toast.info('No settlement data to export');
      return;
    }
    const headers = ['Batch ID', 'Period', 'Gross Sales', 'Returns', 'Platform Fee', 'Adjustments', 'TDS', 'Net Payable', 'Status'];
    const rows = batch
      ? [[batch.batchId, batch.period, batch.gross, batch.returns, batch.platformFee, batch.adjustments, batch.tds, batch.netPayable, batch.status]]
      : displayList.map((s) => [s.batchId, s.period, s.gross, s.returns, s.platformFee, s.adjustments, s.tds, s.netPayable, s.status]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `settlement_statement_${batch ? batch.batchId : 'summary'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Settlement statement exported as CSV.');
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 pb-8 font-sans text-[#0F172A] antialiased">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
            Payment & Settlement Reports
          </h1>
          <p className="text-[11px] sm:text-xs text-[#64748B] mt-0.5">
            Detailed statement reporting configured sales, customer returns, platform fees, adjustments, and net payable disbursements
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportCSV(null)}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#D8DEE9] hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            title="Download full settlement report as CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#0EA5A4]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 1. FINANCIAL SUMMARY KPI CARDS (4-Grid)                              */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Card 1: Total Balance */}
        <div className="bg-white rounded-xl py-2.5 px-3.5 sm:py-3 sm:px-4 border border-[#E5E9F0] shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-7 h-7 rounded-lg bg-[#ECFDF5] text-[#047857] flex items-center justify-center">
              <IndianRupee className="w-3.5 h-3.5" />
            </div>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-[#ECFDF5] text-[#047857]">
              Active Balance
            </span>
          </div>
          <div className="mt-1.5">
            <span className="text-[11px] font-medium text-[#64748B] block leading-tight">Total Wallet Balance</span>
            <p className="text-lg sm:text-xl font-bold text-[#047857] tabular-nums tracking-tight leading-tight mt-0.5">
              {formatCurrency(wallet.balance || 0)}
            </p>
            <span className="text-[10px] text-[#94A3B8] leading-tight block mt-0.5">From GET /api/vendor/wallet</span>
          </div>
        </div>

        {/* Card 2: Gross Sales */}
        <div className="bg-white rounded-xl py-2.5 px-3.5 sm:py-3 sm:px-4 border border-[#E5E9F0] shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-7 h-7 rounded-lg bg-[#E6F7F6] text-[#0EA5A4] flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-[#E6F7F6] text-[#0F766E]">
              Total Volume
            </span>
          </div>
          <div className="mt-1.5">
            <span className="text-[11px] font-medium text-[#64748B] block leading-tight">Settled Gross Sales</span>
            <p className="text-lg sm:text-xl font-bold text-[#0F172A] tabular-nums tracking-tight leading-tight mt-0.5">
              {formatCurrency(totalGross)}
            </p>
            <span className="text-[10px] text-[#94A3B8] leading-tight block mt-0.5">Aggregated product revenue</span>
          </div>
        </div>

        {/* Card 3: Deductions (Returns & Fee) */}
        <div className="bg-white rounded-xl py-2.5 px-3.5 sm:py-3 sm:px-4 border border-[#E5E9F0] shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-7 h-7 rounded-lg bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center">
              <TrendingDown className="w-3.5 h-3.5" />
            </div>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-[#FEF2F2] text-[#DC2626]">
              Deductions
            </span>
          </div>
          <div className="mt-1.5">
            <span className="text-[11px] font-medium text-[#64748B] block leading-tight">Returns & Adjustments</span>
            <p className="text-lg sm:text-xl font-bold text-[#DC2626] tabular-nums tracking-tight leading-tight mt-0.5">
              -{formatCurrency(totalReturns + totalAdjustments)}
            </p>
            <span className="text-[10px] text-[#94A3B8] leading-tight block mt-0.5">Returns: {formatCurrency(totalReturns)}</span>
          </div>
        </div>

        {/* Card 4: Net Disbursed */}
        <div className="bg-white rounded-xl py-2.5 px-3.5 sm:py-3 sm:px-4 border border-[#E5E9F0] shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-7 h-7 rounded-lg bg-[#F8FAFC] text-[#475569] flex items-center justify-center border border-[#E5E9F0]">
              <FileText className="w-3.5 h-3.5 text-[#0EA5A4]" />
            </div>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-[#F8FAFC] text-[#475569]">
              Net Transferred
            </span>
          </div>
          <div className="mt-1.5">
            <span className="text-[11px] font-medium text-[#64748B] block leading-tight">Total Settled Payouts</span>
            <p className="text-lg sm:text-xl font-bold text-[#0F172A] tabular-nums tracking-tight leading-tight mt-0.5">
              {formatCurrency(totalNet)}
            </p>
            <span className="text-[10px] text-[#047857] leading-tight block mt-0.5 font-medium">Net bank transfers</span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. STATEMENTS LIST & AUDIT DRILLDOWN                                 */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-xl border border-[#E5E9F0] shadow-xs overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-sm sm:text-base text-[#0F172A]">Settlement Batch Statements</h2>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Weekly statutory accounting reconciliations for vendor payouts
            </p>
          </div>
        </div>

        {displayList.length === 0 ? (
          <div className="py-16 text-center space-y-2 p-6">
            <FileText className="w-10 h-10 text-stone-300 mx-auto" />
            <h4 className="font-bold text-stone-900 text-sm">No Settlement Records Yet</h4>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              Settlement statements will populate here automatically as orders are fulfilled and escrow balances are cleared by Admin.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[#475569] font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Batch ID</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">Gross Sales</th>
                  <th className="py-3 px-4">Returns</th>
                  <th className="py-3 px-4">Platform Fee</th>
                  <th className="py-3 px-4">Net Payable</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {displayList.map((batch) => (
                  <tr key={batch.batchId || batch._id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-4 font-bold text-[#0F172A]">{batch.batchId}</td>
                    <td className="py-3.5 px-4 text-[#475569]">{batch.period}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#0F172A]">{formatCurrency(batch.gross)}</td>
                    <td className="py-3.5 px-4 font-mono text-[#DC2626]">-{formatCurrency(batch.returns)}</td>
                    <td className="py-3.5 px-4 font-mono text-[#475569]">-{formatCurrency(batch.platformFee)}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#047857]">{formatCurrency(batch.netPayable)}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                        {batch.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 3. PAYOUT DISBURSEMENTS (GET /api/vendor/payouts)                    */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl border border-[#E5E9F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E5E9F0] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#0F172A]">Disbursed Payouts</h3>
            <p className="text-[11px] text-[#64748B]">Live payout settlements from GET /api/vendor/payouts</p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
            {payoutsList.length} Records
          </span>
        </div>
        {payoutsList.length === 0 ? (
          <div className="py-10 text-center text-xs text-stone-500">No disbursed payouts recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[#475569] font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Payout ID</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Mode / Reference</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {payoutsList.map((p) => {
                  const pid = p._id || p.id;
                  return (
                    <tr key={pid} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">#{String(pid).slice(-8).toUpperCase()}</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#047857]">{formatCurrency(p.netAmount || p.amount || 0)}</td>
                      <td className="py-3 px-4 text-[#475569]">{p.reference || p.utr || p.mode || 'Bank / UPI'}</td>
                      <td className="py-3 px-4 text-[#64748B]">{p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : '-'}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                          {p.status || 'paid'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settlements;
