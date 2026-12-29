// src/pages/influencer/EarningsPayouts.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  IndianRupee,
  Clock,
  CheckCircle2,
  Building2,
  ShieldCheck,
  FileText,
  Loader2,
  AlertCircle,
  ShoppingBag,
  TrendingUp,
  Percent,
  XCircle,
  ExternalLink,
  Sparkles,
  ArrowUpRight,
  Lock,
  AlertTriangle,
  ArrowRight,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchInfluencerWallet,
  fetchInfluencerCommissionHistory,
  fetchInfluencerKyc,
  requestInfluencerWithdrawal,
} from '../../redux/influencer/influencerApi';
import { formatCurrency } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { getInfluencerKycState } from '../../utils/influencerKyc';

const PAYOUT_HISTORY = [];

export const EarningsPayouts = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  const wallet = useAppSelector((state) => state.influencer?.wallet);
  const kyc = useAppSelector((state) => state.influencer?.kyc);
  const profile = useAppSelector((state) => state.influencer?.profile);
  const commissionHistory = useAppSelector((state) => state.influencer?.commissionHistory);

  // Centralized KYC State resolution
  const kycState = useMemo(() => getInfluencerKycState(kyc, profile), [kyc, profile]);
  const {
    isApproved: isKycApproved,
    isPending: isKycPending,
    isRejected: isKycRejected,
    isNotSubmitted: isKycNotSubmitted,
  } = kycState;

  useEffect(() => {
    dispatch(fetchInfluencerWallet());
    dispatch(fetchInfluencerCommissionHistory());
    dispatch(fetchInfluencerKyc());
  }, [dispatch]);

  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeLedgerTab, setActiveLedgerTab] = useState('commission'); // 'commission' | 'payouts'
  const [commissionFilter, setCommissionFilter] = useState('all'); // 'all' | 'pending' | 'available' | 'reversed'

  const commTotals = commissionHistory?.totals || {
    earned: 0,
    pending: 0,
    available: 0,
    reversed: 0,
  };

  const byProductList = Array.isArray(commissionHistory?.byProduct)
    ? commissionHistory.byProduct
    : [];

  const rawEntries = Array.isArray(commissionHistory?.entries?.items)
    ? commissionHistory.entries.items
    : Array.isArray(commissionHistory?.items)
    ? commissionHistory.items
    : [];

  const filteredEntries =
    commissionFilter === 'all'
      ? rawEntries
      : rawEntries.filter((item) => String(item.status).toLowerCase() === commissionFilter);

  const rawBalance = wallet?.balance;
  const earningObj =
    rawBalance && typeof rawBalance === 'object' && rawBalance.earning
      ? rawBalance.earning
      : rawBalance && typeof rawBalance === 'object'
      ? rawBalance
      : {};

  const availableBalance = Number(
    earningObj.available ??
    wallet?.availableBalance ??
    0
  );
  const onHoldBalance = Number(
    earningObj.pending ??
    wallet?.pendingHoldBalance ??
    0
  );
  const totalPaidOut = Number(
    earningObj.withdrawn ??
    wallet?.totalWithdrawn ??
    0
  );
  const totalEarned = Number(
    earningObj.earned ??
    wallet?.totalEarned ??
    0
  );
  const minWithdraw = Number(wallet?.minWithdraw ?? 500);

  const bankObj =
    kyc?.bank ||
    profile?.kyc?.bank ||
    kyc?.bankDetails ||
    profile?.kyc?.bankDetails ||
    profile?.bank ||
    profile?.bankDetails ||
    wallet?.bankDetails ||
    {};
  const destinationBank = bankObj.bankName || 'Bank Account';
  const destinationAccount = bankObj.accountNumber || '';
  const destinationIfsc = bankObj.ifscCode || '';
  const destinationUpi = kyc?.upiId || profile?.kyc?.upiId || profile?.upiId || wallet?.upiId || '';

  const rawHistoryItems =
    Array.isArray(wallet?.withdrawals) && wallet.withdrawals.length > 0
      ? wallet.withdrawals
      : Array.isArray(wallet?.history?.items) && wallet.history.items.length > 0
      ? wallet.history.items
      : Array.isArray(wallet?.transactions) && wallet.transactions.length > 0
      ? wallet.transactions
      : [];

  const historyList = rawHistoryItems.map((w, idx) => {
    const isWithdrawal = w.type === 'withdrawal' || Number(w.amount) < 0;
    const absAmount = Math.abs(Number(w.amount || 0));
    const tdsPercentVal = Number(w.tdsPercent || wallet?.tdsPercent || 2);
    const tdsDeducted = Number(w.tdsAmount ?? (isWithdrawal ? absAmount * (tdsPercentVal / 100) : 0));
    const netPaid = Number(w.netAmount ?? (isWithdrawal ? absAmount - tdsDeducted : absAmount));

    const method = isWithdrawal
      ? destinationUpi
        ? `UPI (${destinationUpi})`
        : 'Direct IMPS / NEFT'
      : w.method || (w.wallet === 'earning' ? 'Earning Wallet' : 'Direct Credit');

    const bankAccount = isWithdrawal
      ? destinationUpi
        ? `UPI: ${destinationUpi}`
        : destinationAccount
        ? `${destinationBank} •••• ${destinationAccount.slice(-4)}`
        : 'Primary Payout Channel'
      : w.note || (w.tenderId ? `Tender #${String(w.tenderId).slice(-8).toUpperCase()}` : 'Earning Release');

    const rawStatus = String(w.status || '').toLowerCase();
    const status =
      rawStatus === 'available' || rawStatus === 'approved' || rawStatus === 'paid' || rawStatus === 'completed'
        ? 'Paid'
        : rawStatus === 'requested' || rawStatus === 'pending' || rawStatus === 'processing'
        ? 'Pending'
        : 'Processing';

    return {
      id: String(w._id || w.id || `WDR-${idx + 4400}`),
      date: w.createdAt ? new Date(w.createdAt).toISOString().split('T')[0] : 'Recent',
      amount: absAmount,
      tdsDeducted,
      netPaid,
      method,
      bankAccount,
      status,
      utr: isWithdrawal
        ? w.utr || `UPI-TXN-${String(w._id || w.id || 'REQ').slice(-8).toUpperCase()}`
        : w.tenderId
        ? `Tender: ${String(w.tenderId).slice(-8).toUpperCase()}`
        : w.utr || 'Under Clearance',
    };
  });

  const pendingScheduledPayouts = rawHistoryItems
    .filter((w) => (w.type === 'withdrawal' || Number(w.amount) < 0) && (String(w.status).toLowerCase() === 'requested' || String(w.status).toLowerCase() === 'pending'))
    .reduce((sum, w) => sum + (Number(w.netAmount) || Math.abs(Number(w.amount || 0))), 0);

  const handleWithdrawRequest = async (e) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);

    if (!isKycApproved) {
      toast.warning(
        'KYC compliance verification is required before initiating payouts. Please complete your PAN and Bank verification.',
        'KYC Compliance Required'
      );
      return;
    }

    if (!amount || amount < minWithdraw) {
      toast.warning(`Minimum withdrawal amount is ₹${minWithdraw.toLocaleString('en-IN')}`, 'Validation Error');
      return;
    }

    if (amount > availableBalance) {
      toast.error(`Withdrawal amount cannot exceed available balance of ${formatCurrency(availableBalance)}`, 'Insufficient Funds');
      return;
    }

    setIsSubmitting(true);
    try {
      await dispatch(
        requestInfluencerWithdrawal({
          amount,
          notes: 'Standard influencer weekly payout disbursement',
        })
      ).unwrap();

      toast.success(
        `Withdrawal request for ${formatCurrency(amount)} submitted! Awaiting clearance with 5% TDS compliance.`,
        'Payout Queued'
      );
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      dispatch(fetchInfluencerWallet());
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Withdrawal request failed. Please check your bank details.';
      toast.error(errMsg, 'Payout Error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestPayoutClick = () => {
    if (!isKycApproved) {
      if (isKycRejected) {
        toast.error('Your KYC was rejected. Please update your compliance documents to initiate payouts.', 'KYC Action Required');
        navigate('/influencer/kyc?action=resubmit');
        return;
      }
      if (isKycPending) {
        toast.info('Your KYC is currently under review by Admin (24-48 hours). Payouts unlock once verified.', 'KYC Under Review');
        navigate('/influencer/kyc');
        return;
      }
      toast.warning('Please complete your KYC compliance first to withdraw commission earnings.', 'KYC Required');
      navigate('/influencer/kyc?action=upload');
      return;
    }
    setShowWithdrawModal(true);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ECEEF5]">
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-snug flex items-center gap-2">
            <span>My Earnings</span>
            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#FA2D48] text-[10px] font-bold tracking-wide border border-rose-200/60">
              Auto-Escrow
            </span>
          </h1>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Wallet balance, settlements, and commission history.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRequestPayoutClick}
          className="group relative px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FA2D48] hover:from-[#E01E38] hover:to-[#E01E38] text-white text-xs font-bold tracking-wide shadow-md shadow-rose-500/25 hover:shadow-lg hover:shadow-rose-500/35 flex items-center gap-2 transition-all duration-200 cursor-pointer active:scale-95 self-start sm:self-auto shrink-0"
        >
          <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Wallet className="w-3.5 h-3.5 text-white" />
          </div>
          <span>Request Payout</span>
          <ArrowUpRight className="w-3.5 h-3.5 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          {!isKycApproved && (
            <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping ml-0.5" title="KYC Verification Required" />
          )}
        </button>
      </div>

      {/* KYC Alert Banner when not approved */}
      {!isKycApproved && (
        <div
          className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs ${
            isKycRejected
              ? 'bg-rose-50 border border-rose-300 text-rose-950'
              : isKycPending
              ? 'bg-amber-50 border border-amber-300 text-amber-950'
              : 'bg-rose-50/70 border border-rose-200 text-slate-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isKycRejected
                  ? 'bg-rose-100 text-[#FA2D48]'
                  : isKycPending
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-rose-100 text-[#FA2D48]'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold">
                {isKycRejected
                  ? 'KYC Verification Rejected'
                  : isKycPending
                  ? 'KYC Verification Pending Approval'
                  : 'Complete KYC to Unlock Wallet Withdrawals'}
              </h4>
              <p className="text-[11px] opacity-80 mt-0.5">
                {isKycRejected
                  ? 'Your documents were rejected. Please update your details to unlock payouts.'
                  : isKycPending
                  ? 'Your documents are under review. Once approved, you can initiate payouts.'
                  : 'Submit PAN and bank details to unlock instant withdrawals.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate(
                isKycRejected
                  ? '/influencer/kyc?action=resubmit'
                  : isKycPending
                  ? '/influencer/kyc'
                  : '/influencer/kyc?action=upload'
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs ${
              isKycRejected
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : isKycPending
                ? 'bg-amber-700 hover:bg-amber-800 text-white'
                : 'bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:from-[#E01E38] hover:to-[#FA2D48] text-white shadow-rose-500/25'
            }`}
          >
            <span>{isKycPending ? 'View KYC Status' : 'Complete KYC'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Cash Position Bento Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tile 1: Ready to Withdraw */}
        <div className="group relative rounded-3xl p-5 bg-gradient-to-br from-white via-white to-rose-50/30 border border-rose-100/80 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 overflow-hidden space-y-3">
          <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-rose-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between text-xs">
            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#FA2D48] font-bold uppercase tracking-wider text-[10px] border border-rose-200/60">
              Ready to Withdraw
            </span>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-[#FA2D48] text-white flex items-center justify-center shadow-sm shadow-rose-500/25 group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 tracking-tight">
              {formatCurrency(availableBalance)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Cleared rewards ready for instant payout</span>
            </p>
          </div>
        </div>

        {/* Tile 2: Earned on Hold */}
        <div className="group relative rounded-3xl p-5 bg-gradient-to-br from-white via-white to-amber-50/30 border border-amber-100/80 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 overflow-hidden space-y-3">
          <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-amber-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between text-xs">
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold uppercase tracking-wider text-[10px] border border-amber-200/60">
              In Escrow Hold
            </span>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center shadow-sm shadow-amber-500/25 group-hover:scale-110 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 tracking-tight">
              {formatCurrency(onHoldBalance)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-amber-600" />
              <span>Matures post 7-day buyer return window</span>
            </p>
          </div>
        </div>

        {/* Tile 3: Total Paid Out */}
        <div className="group relative rounded-3xl p-5 bg-gradient-to-br from-white via-white to-indigo-50/20 border border-indigo-100/80 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 overflow-hidden space-y-3">
          <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between text-xs">
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold uppercase tracking-wider text-[10px] border border-indigo-200/60">
              Lifetime Paid Out
            </span>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/25 group-hover:scale-110 transition-transform">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 tracking-tight">
              {formatCurrency(totalPaidOut)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Directly transferred to bank account / UPI
            </p>
          </div>
        </div>

        {/* Tile 4: In Progress Payouts */}
        <div className="group relative rounded-3xl p-5 bg-gradient-to-br from-white via-white to-amber-50/40 border border-amber-200/80 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 overflow-hidden space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold uppercase tracking-wider text-[10px] border border-amber-200">
              {pendingScheduledPayouts > 0 ? 'UPI Queue / In Progress' : 'Scheduled Queue'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center shadow-sm shadow-amber-700/20 group-hover:scale-110 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 tracking-tight">
              {formatCurrency(pendingScheduledPayouts)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {pendingScheduledPayouts > 0
                ? `Transfer in progress to UPI (${destinationUpi || 'muskan@icici'})`
                : 'Bi-weekly automated settlement cycle'}
            </p>
          </div>
        </div>
      </div>

      {/* Compliance & Commission Flow Notice */}
      <div className="rounded-3xl p-5 bg-[#F8F9FD] border border-[#ECEEF5] flex items-start gap-3.5">
        <div className="p-2.5 rounded-2xl bg-[#FFF1F3] text-[#FA2D48] shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div className="text-xs space-y-1 text-slate-700">
          <h4 className="font-bold text-slate-900">Automated TDS & Settlement Guidelines:</h4>
          <p className="text-slate-500 leading-relaxed">
            Payout requests are processed every Tuesday & Friday via automated IMPS / NEFT. A mandatory 5% TDS deduction is applied as per Section 194H of the Indian Income Tax Act. Please ensure your PAN and Bank Account details in <strong className="text-slate-900">Profile & KYC</strong> are verified.
          </p>
        </div>
      </div>

      {/* Smooth Animated Tab Selector: Commission History vs Payout Disbursements */}
      <div className="relative flex items-center gap-1.5 p-1.5 bg-slate-100/80 backdrop-blur-xs border border-slate-200/80 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setActiveLedgerTab('commission')}
          className={`relative z-10 px-5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 select-none ${
            activeLedgerTab === 'commission' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeLedgerTab === 'commission' && (
            <motion.div
              layoutId="activeLedgerTabBg"
              className="absolute inset-0 bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FA2D48] rounded-xl shadow-md shadow-rose-500/25"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <span className="relative z-20 flex items-center gap-2">
            <Percent className="w-3.5 h-3.5" />
            <span>Commission History (by Product)</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveLedgerTab('payouts')}
          className={`relative z-10 px-5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 select-none ${
            activeLedgerTab === 'payouts' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeLedgerTab === 'payouts' && (
            <motion.div
              layoutId="activeLedgerTabBg"
              className="absolute inset-0 bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FA2D48] rounded-xl shadow-md shadow-rose-500/25"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <span className="relative z-20 flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>Disbursement &amp; Wire Ledger</span>
          </span>
        </button>
      </div>

      {/* VIEW 1: COMMISSION HISTORY (INFLUENCER_COMMISSION_API_CHANGES.md Section 2.3) */}
      {activeLedgerTab === 'commission' && (
        <div className="space-y-4">
          {/* Totals Summary Bento */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white border border-[#ECEEF5] shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Total Earned
              </span>
              <span className="text-lg font-black text-slate-900 font-mono mt-0.5 block">
                {formatCurrency(commTotals.earned)}
              </span>
              <span className="text-[10px] text-slate-500">Pending + Available</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-[#ECEEF5] shadow-xs">
              <span className="text-[10px] uppercase font-bold text-amber-600 block tracking-wider">
                In Escrow Hold
              </span>
              <span className="text-lg font-black text-amber-600 font-mono mt-0.5 block">
                {formatCurrency(commTotals.pending)}
              </span>
              <span className="text-[10px] text-slate-500">Matures post-delivery</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-[#ECEEF5] shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#FA2D48] block tracking-wider">
                Available in Wallet
              </span>
              <span className="text-lg font-black text-[#FA2D48] font-mono mt-0.5 block">
                {formatCurrency(commTotals.available)}
              </span>
              <span className="text-[10px] text-slate-500">Ready for UPI payout</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-[#ECEEF5] shadow-xs">
              <span className="text-[10px] uppercase font-bold text-rose-500 block tracking-wider">
                Reversed Orders
              </span>
              <span className="text-lg font-black text-rose-500 font-mono mt-0.5 block">
                {formatCurrency(commTotals.reversed)}
              </span>
              <span className="text-[10px] text-slate-500">Returns/cancellations</span>
            </div>
          </div>

          {/* Table A: Commission By Product Breakdown */}
          <div className="rounded-3xl overflow-hidden bg-white border border-[#ECEEF5] shadow-xs">
            <div className="p-4 sm:p-5 border-b border-[#ECEEF5] flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  Commission Breakdown By Product
                </h3>
                <p className="text-[11px] text-slate-500">
                  Performance and commission tier earnings per promoted product link.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#FA2D48] bg-rose-50 px-2.5 py-1 rounded-full">
                {byProductList.length} Active Products
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8F9FD] border-b border-[#ECEEF5] text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold font-mono">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-3 text-center">Comm %</th>
                    <th className="py-3 px-3 text-center">Sales</th>
                    <th className="py-3 px-3 text-center">Units</th>
                    <th className="py-3 px-4 text-right">Total Earned</th>
                    <th className="py-3 px-4 text-right">In Hold</th>
                    <th className="py-3 px-4 text-right">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEF5]">
                  {byProductList.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400 font-medium text-xs">
                        No product commission breakdowns recorded yet.
                      </td>
                    </tr>
                  ) : (
                    byProductList.map((bp, i) => (
                    <tr key={bp.productId || i} className="hover:bg-[#F8F9FD]/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {bp.product}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF1F3] text-[#FA2D48]">
                          {bp.rate}%
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-700">
                        {bp.sales}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono text-slate-600">
                        {bp.units}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900">
                        {formatCurrency(bp.earned)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-600">
                        {formatCurrency(bp.pending)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#FA2D48]">
                        {formatCurrency(bp.available)}
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table B: Detailed Commission Entries Ledger with Status Filters */}
          <div className="rounded-3xl overflow-hidden bg-white border border-[#ECEEF5] shadow-xs">
            <div className="p-4 sm:p-5 border-b border-[#ECEEF5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  Order Commission Log
                </h3>
                <p className="text-[11px] text-slate-500">
                  Individual commissions attributed to your unique referral tracking link.
                </p>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1 bg-[#F8F9FD] p-1 rounded-xl border border-[#ECEEF5] self-start sm:self-auto">
                {[
                  { id: 'all', label: 'All Orders' },
                  { id: 'available', label: 'Released' },
                  { id: 'pending', label: 'On Hold' },
                  { id: 'reversed', label: 'Reversed' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCommissionFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      commissionFilter === f.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8F9FD] border-b border-[#ECEEF5] text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold font-mono">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-2 text-center">Qty</th>
                    <th className="py-3 px-3 text-right">Base Sale</th>
                    <th className="py-3 px-2 text-center">Rate</th>
                    <th className="py-3 px-4 text-right">Commission</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Release Window</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEF5]">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-10 text-center text-slate-400 font-medium text-xs">
                        No commission entries found for this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((ent, i) => {
                    const status = String(ent.status).toLowerCase();
                    const statusBadge =
                      status === 'available' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-[#FA2D48] border border-rose-200">
                          Released
                        </span>
                      ) : status === 'pending' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          In Escrow Hold
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          Reversed
                        </span>
                      );

                    return (
                      <tr key={ent._id || i} className="hover:bg-[#F8F9FD]/60 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#FA2D48]">
                          {ent.orderId?.orderNumber || `ORD-${String(ent._id).slice(-8).toUpperCase()}`}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 truncate max-w-[200px]">
                          {ent.productName || 'Promoted Item'}
                        </td>
                        <td className="py-3 px-2 text-center font-mono">
                          {ent.quantity || 1}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-600">
                          {formatCurrency(ent.baseAmount || 0)}
                        </td>
                        <td className="py-3 px-2 text-center font-bold font-mono text-slate-800">
                          {ent.rate}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black text-[#FA2D48]">
                          +{formatCurrency(ent.amount)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {statusBadge}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-500">
                          {ent.releaseAt ? new Date(ent.releaseAt).toLocaleDateString('en-IN') : status === 'available' ? 'Credited' : 'Post Delivery'}
                        </td>
                      </tr>
                    );
                  }))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: PAYOUT & DISBURSEMENT HISTORY LEDGER */}
      {activeLedgerTab === 'payouts' && (
        <div className="rounded-3xl overflow-hidden bg-white border border-[#ECEEF5] shadow-xs">
          <div className="p-5 border-b border-[#ECEEF5] flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Disbursement &amp; Settlement History
              </h3>
              <p className="text-[11px] text-slate-500">
                Official record of IMPS / NEFT and UPI wire payouts with 5% TDS certificates.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500">Bank Wire Ledger</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8F9FD] border-b border-[#ECEEF5] text-[11px] uppercase tracking-wider text-slate-500 font-semibold font-mono">
                  <th className="py-3.5 px-5">Transaction ID</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Gross Requested</th>
                  <th className="py-3.5 px-4">TDS (5%)</th>
                  <th className="py-3.5 px-4">Net Disbursed</th>
                  <th className="py-3.5 px-4">Bank Destination</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-5 text-right">UTR Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF5]">
                {historyList.length > 0 ? (
                  historyList.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8F9FD]/60 transition-colors">
                      <td className="py-4 px-5 font-mono font-bold text-[#FA2D48]">
                        {p.id}
                      </td>
                      <td className="py-4 px-4 font-mono text-slate-600">
                        {p.date}
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-slate-900">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="py-4 px-4 font-mono text-rose-600 font-semibold">
                        -{formatCurrency(p.tdsDeducted)}
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-[#FA2D48]">
                        {formatCurrency(p.netPaid)}
                      </td>
                      <td className="py-4 px-4 text-slate-700">
                        {p.bankAccount}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF1F3] text-[#FA2D48] border border-rose-200">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right font-mono text-slate-500">
                        {p.utr}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-slate-400">
                      <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2 opacity-60" />
                      <p className="text-sm font-semibold text-slate-600">No withdrawal payouts yet</p>
                      <p className="text-xs text-slate-400 mt-0.5">Your completed and scheduled payout disbursements will appear here.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Withdrawal Request Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setShowWithdrawModal(false)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-[#ECEEF5] p-6 space-y-5 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF5]">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#FA2D48]" />
                <h3 className="text-lg font-bold text-slate-900">Request Commission Payout</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                className="text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Available Balance:</span>
              <span className="text-base font-bold font-mono text-[#FA2D48]">
                {formatCurrency(availableBalance)}
              </span>
            </div>

            <form onSubmit={handleWithdrawRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Withdrawal Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="500"
                    max={availableBalance}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="Enter amount (min ₹500)"
                    className="w-full pl-8 pr-4 py-2.5 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-slate-900 font-mono text-sm outline-none focus:border-[#FA2D48]"
                    required
                  />
                </div>
                <div className="flex justify-between items-center text-[10.5px] text-slate-500 mt-1 font-mono">
                  <span>Min ₹500</span>
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(String(availableBalance))}
                    className="text-[#FA2D48] hover:underline font-bold cursor-pointer"
                  >
                    Withdraw All
                  </button>
                </div>
              </div>

              {/* Destination Bank & UPI Preview */}
              <div className="p-3.5 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] text-xs text-slate-600 space-y-1.5">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">
                  Disbursement Destination
                </span>
                <p className="text-slate-900 font-bold">{destinationBank}</p>
                <p className="font-mono text-[11px] text-slate-600">A/C: {destinationAccount} • IFSC: {destinationIfsc}</p>
                <p className="font-mono text-[11px] text-[#FA2D48] font-semibold">UPI ID: {destinationUpi}</p>
                <div className="flex justify-between text-[10.5px] text-slate-500 pt-1 border-t border-slate-200/80">
                  <span>Gross: {formatCurrency(Number(withdrawAmount || 0))}</span>
                  <span>TDS (5%): -{formatCurrency(Number(withdrawAmount || 0) * 0.05)}</span>
                  <span className="font-bold text-[#FA2D48]">Net: {formatCurrency(Number(withdrawAmount || 0) * 0.95)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-bold tracking-wide transition-all cursor-pointer shadow-md shadow-rose-500/25 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  'Confirm Bank Transfer'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EarningsPayouts;
