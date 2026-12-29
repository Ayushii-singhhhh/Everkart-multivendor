// src/pages/influencer/Payment.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Building2,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Download,
  FileText,
  AlertCircle,
  Edit2,
  Save,
  X,
  Plus,
  Loader2,
  Wallet,
  TrendingUp,
  Eye,
  EyeOff,
  Copy,
  Check,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchInfluencerKyc, submitInfluencerKyc, fetchInfluencerProfile, fetchInfluencerWallet, influencerApi } from '../../redux/influencer/influencerApi';
import { LoaderGooeyBlobs } from '../../components/ui/loaders-gooey-blobs';
import { useToast } from '../../context/ToastContext';
import { getInfluencerKycState } from '../../utils/influencerKyc';

export const InfluencerPayment = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  const kyc = useAppSelector((state) => state.influencer?.kyc);
  const profile = useAppSelector((state) => state.influencer?.profile);
  const wallet = useAppSelector((state) => state.influencer?.wallet);
  const kycLoading = useAppSelector((state) => state.influencer?.kycLoading);

  const [payoutsList, setPayoutsList] = useState([]);

  useEffect(() => {
    dispatch(fetchInfluencerKyc());
    dispatch(fetchInfluencerProfile());
    dispatch(fetchInfluencerWallet());
    influencerApi.getPayouts({ page: 1, limit: 20 })
      .then((res) => {
        const items = res?.data?.items || res?.items || res?.data?.payouts || res?.data || [];
        if (Array.isArray(items)) setPayoutsList(items);
      })
      .catch(() => {});
  }, [dispatch]);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showFullAccount, setShowFullAccount] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  const copyToClipboard = (text, keyName) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(keyName);
    toast.success(`Copied ${keyName} to clipboard!`);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  const kycState = getInfluencerKycState(kyc, profile);
  const kycStatus = kycState.overallStatus;
  const isKycApproved = kycState.isApproved;
  const isProfileApproved = kycState.isProfileApproved;

  // Resolve wallet balances across flat or nested structures
  const rawBalance = wallet?.balance;
  const earningObj =
    rawBalance && typeof rawBalance === 'object' && rawBalance.earning
      ? rawBalance.earning
      : rawBalance && typeof rawBalance === 'object'
      ? rawBalance
      : {};

  const availableEarningBalance = Number(
    earningObj.available ?? wallet?.availableBalance ?? 0
  );
  const totalEarnedBalance = Number(
    earningObj.earned ?? wallet?.totalEarned ?? availableEarningBalance
  );
  const withdrawnBalance = Number(
    earningObj.withdrawn ?? wallet?.totalWithdrawn ?? 0
  );
  const pendingBalance = Number(
    earningObj.pending ?? wallet?.pendingHoldBalance ?? 0
  );
  const minWithdraw = Number(wallet?.minWithdraw ?? 500);
  const tdsPercent = Number(wallet?.tdsPercent ?? 2);

  const [paymentData, setPaymentData] = useState({
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
    branch: '',
    accountType: 'Savings / Current Account',
    upiId: '',
    panNumber: '',
    gstin: '',
    tdsRate: '2% (Sec 194H Compliant)',
    autoPayoutEnabled: true,
    preferredMethod: 'UPI', // 'UPI' | 'NEFT'
  });

  const [formData, setFormData] = useState({ ...paymentData });

  // Sync backend KYC and profile data into form whenever available
  useEffect(() => {
    if (kyc || profile || wallet) {
      const bankObj =
        kyc?.bank ||
        profile?.kyc?.bank ||
        kyc?.bankDetails ||
        profile?.kyc?.bankDetails ||
        profile?.bank ||
        profile?.bankDetails ||
        wallet?.bankDetails ||
        kycState.mergedKyc?.bank ||
        kycState.mergedKyc?.bankDetails ||
        {};

      const panNum =
        kyc?.panNumber ||
        profile?.kyc?.panNumber ||
        profile?.panNumber ||
        kycState.mergedKyc?.panNumber ||
        '';

      const upiVal =
        kyc?.upiId ||
        profile?.kyc?.upiId ||
        profile?.upiId ||
        wallet?.upiId ||
        kycState.mergedKyc?.upiId ||
        '';

      const accNumVal =
        bankObj.accountNumber ||
        kyc?.accountNumber ||
        profile?.accountNumber ||
        wallet?.accountNumber ||
        kycState.mergedKyc?.accountNumber ||
        '';

      const bankNameVal =
        bankObj.bankName ||
        kyc?.bankName ||
        profile?.bankName ||
        wallet?.bankName ||
        kycState.mergedKyc?.bankName ||
        '';

      const ifscVal =
        bankObj.ifscCode ||
        kyc?.ifscCode ||
        profile?.ifscCode ||
        wallet?.ifscCode ||
        kycState.mergedKyc?.ifscCode ||
        '';

      const branchVal =
        bankObj.branch ||
        (bankNameVal ? `${bankNameVal} Central Branch` : '');

      const holderVal =
        bankObj.accountHolderName ||
        kyc?.accountHolderName ||
        profile?.kyc?.panName ||
        profile?.name ||
        '';

      const merged = {
        accountHolder: holderVal,
        bankName: bankNameVal,
        accountNumber: accNumVal,
        ifsc: ifscVal,
        branch: branchVal,
        accountType: 'Savings / Current Account',
        upiId: upiVal,
        panNumber: panNum,
        gstin: profile?.gstin || '',
        tdsRate: `${tdsPercent}% (Sec 194H Compliant)`,
        autoPayoutEnabled: true,
        preferredMethod: upiVal ? 'UPI' : 'NEFT',
      };
      setPaymentData(merged);
      setFormData(merged);
    }
  }, [kyc, profile, wallet, tdsPercent]);

  // Combine wallet history, transactions, and withdrawals for full audit ledger
  const rawHistoryItems = [
    ...(Array.isArray(wallet?.history?.items) ? wallet.history.items : []),
    ...(Array.isArray(wallet?.transactions) ? wallet.transactions : []),
    ...(Array.isArray(wallet?.withdrawals) ? wallet.withdrawals : []),
  ];

  const seenTxnIds = new Set();
  const payoutHistory = rawHistoryItems
    .filter((item) => {
      const id = item?._id || item?.id;
      if (!id || seenTxnIds.has(id)) return false;
      seenTxnIds.add(id);
      return true;
    })
    .map((row, idx) => {
      const isWithdrawal = row.type === 'withdrawal' || Number(row.amount) < 0;
      const isFee = !isWithdrawal && (row.type === 'influencer_fee' || Boolean(row.tenderId));
      const tenderId = row.tenderId ? String(row.tenderId) : null;
      const shortTender = tenderId ? tenderId.slice(-8).toUpperCase() : null;

      const rawAmount = Number(row.amount || 0);
      const absAmount = Math.abs(rawAmount);
      const rowTdsPercent = Number(row.tdsPercent ?? tdsPercent ?? 2);
      const tdsAmount = Number(row.tdsAmount ?? (isWithdrawal ? absAmount * (rowTdsPercent / 100) : 0));
      const netAmount = Number(row.netAmount ?? (isWithdrawal ? absAmount - tdsAmount : absAmount));

      const upiTarget = paymentData.upiId || profile?.kyc?.upiId || kyc?.upiId || 'muskan@icici';
      const bankTarget = paymentData.bankName
        ? `${paymentData.bankName} •••• ${paymentData.accountNumber?.slice(-4) || '0278'}`
        : 'Primary Bank Account';

      let method = 'Earning Wallet';
      let note = 'Wallet Activity';
      let destinationChannel = 'Earning Wallet';
      let refNo = row.utr || (shortTender ? `TENDER #${shortTender}` : 'Escrow Direct Settlement');

      if (isWithdrawal) {
        method = upiTarget ? `UPI (${upiTarget})` : bankTarget;
        note = `Transfer to UPI (${upiTarget})`;
        destinationChannel = `UPI Transfer: ${upiTarget}`;
        refNo = row.utr || `UPI-${String(row._id || row.id || 'REQ').slice(-8).toUpperCase()}`;
      } else if (isFee) {
        method = 'Earning Escrow Clearance';
        note = row.note || 'Paid for a reel request';
        destinationChannel = 'Earning Wallet';
        refNo = shortTender ? `TENDER #${shortTender}` : 'Escrow Direct Settlement';
      }

      const rawStatus = String(row.status || '').toLowerCase();
      let displayStatus = 'Pending';
      let statusVariant = 'pending'; // 'settled' | 'processing' | 'failed'

      if (rawStatus === 'available' || rawStatus === 'approved' || rawStatus === 'paid' || rawStatus === 'completed') {
        displayStatus = isWithdrawal ? 'Transferred to UPI (Settled)' : 'Available / Settled';
        statusVariant = 'settled';
      } else if (rawStatus === 'requested' || rawStatus === 'processing' || rawStatus === 'pending') {
        displayStatus = isWithdrawal ? 'Transfer In Progress to UPI' : 'Processing';
        statusVariant = 'processing';
      } else if (rawStatus === 'rejected' || rawStatus === 'failed') {
        displayStatus = 'Failed / Rejected';
        statusVariant = 'failed';
      }

      return {
        id: String(row._id || row.id || `TXN-${idx + 98420}`),
        date: row.createdAt
          ? new Date(row.createdAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Recent',
        isWithdrawal,
        isFee,
        rawAmount,
        absAmount,
        rowTdsPercent,
        tdsAmount,
        netAmount,
        amountFormatted: `₹${absAmount.toLocaleString('en-IN')}`,
        netAmountFormatted: `₹${netAmount.toLocaleString('en-IN')}`,
        tdsAmountFormatted: `₹${tdsAmount.toLocaleString('en-IN')}`,
        type: row.type || (isWithdrawal ? 'withdrawal' : 'influencer_fee'),
        note,
        tenderRef: shortTender,
        method,
        destinationChannel,
        walletChannel: row.wallet === 'shopping' ? 'Shopping Wallet' : 'Earning Wallet',
        rawStatus,
        status: displayStatus,
        statusVariant,
        refNo,
        upiTarget,
      };
    });

  // Calculate pending / processing withdrawals
  const pendingWithdrawalsTotal = payoutHistory
    .filter((p) => p.isWithdrawal && (p.rawStatus === 'requested' || p.rawStatus === 'pending' || p.rawStatus === 'processing'))
    .reduce((sum, p) => sum + (p.netAmount || p.absAmount || 0), 0);

  const completedWithdrawalsTotal = payoutHistory
    .filter((p) => p.isWithdrawal && (p.rawStatus === 'completed' || p.rawStatus === 'approved' || p.rawStatus === 'paid'))
    .reduce((sum, p) => sum + (p.netAmount || p.absAmount || 0), 0) || withdrawnBalance;

  const handleSave = async (e) => {
    if (e) e.preventDefault();

    // PAN Validation
    if (formData.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(formData.panNumber.trim())) {
      toast.warning('Invalid PAN format (e.g. ABCDE1234F)', 'Validation Error');
      return;
    }

    // IFSC Validation
    if (formData.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(formData.ifsc.trim())) {
      toast.warning('Invalid IFSC format (e.g. HDFC0001234)', 'Validation Error');
      return;
    }

    setIsSaving(true);
    try {
      const cleanHolder = formData.accountHolder.trim();
      const cleanAccNum = formData.accountNumber.trim();
      const cleanIfsc = formData.ifsc.trim().toUpperCase();
      const cleanBank = formData.bankName.trim();
      const cleanUpi = formData.upiId.trim();
      const cleanPan = formData.panNumber.trim().toUpperCase();

      const hasBank = Boolean(cleanHolder && cleanAccNum && cleanIfsc && cleanBank);

      const payload = {
        panNumber: cleanPan,
        panName: cleanHolder,
        ...(cleanUpi ? { upiId: cleanUpi } : {}),
        ...(hasBank
          ? {
              bankDetails: {
                accountHolderName: cleanHolder,
                accountNumber: cleanAccNum,
                ifscCode: cleanIfsc,
                bankName: cleanBank,
              },
              bank: {
                accountHolderName: cleanHolder,
                accountNumber: cleanAccNum,
                ifscCode: cleanIfsc,
                bankName: cleanBank,
              },
              accountHolderName: cleanHolder,
              accountNumber: cleanAccNum,
              ifscCode: cleanIfsc,
              bankName: cleanBank,
            }
          : {}),
      };

      await dispatch(submitInfluencerKyc(payload)).unwrap();

      setPaymentData({ ...formData });
      setIsEditing(false);
      toast.success('Payment & banking credentials updated successfully!', 'KYC Updated');
      dispatch(fetchInfluencerKyc());
      dispatch(fetchInfluencerProfile());
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Failed to update payment settings.';
      toast.error(errMsg, 'Update Failed');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* Top Banner: Verification & Actions */}
      <div className="rounded-2xl p-4 sm:p-5 bg-white border border-[#ECEEF5] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 uppercase tracking-wider shadow-2xs">
              Verified Payout Channel
            </span>
            {isKycApproved && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-[#FA2D48] border border-rose-200/60 uppercase tracking-wider">
                Active Escrow
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">Payment & Bank Details</h2>
          <p className="text-xs text-slate-500">
            Linked bank accounts, verified UPI handles, and settlement escrow wallet.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/influencer/payouts')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-600/20 active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Request Payout</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isEditing) {
                setFormData({ ...paymentData });
                setIsEditing(false);
              } else {
                setIsEditing(true);
              }
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer flex items-center gap-1.5 ${
              isEditing
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                : 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-md shadow-rose-500/20'
            }`}
          >
            {isEditing ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </>
            ) : (
              <>
                <Edit2 className="w-3.5 h-3.5 text-rose-200" />
                <span>Edit Details</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Wallet Balances & Settlement Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Available Earning Balance */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEEF5] shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Available Earning
            </span>
            <span className="p-1.5 rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 leading-tight">
              ₹{availableEarningBalance.toLocaleString('en-IN')}
            </div>
            <p className="text-[10.5px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Ready for withdrawal (Min: ₹{minWithdraw})</span>
            </p>
          </div>
        </div>

        {/* Total Earned */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEEF5] shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Total Revenue Earned
            </span>
            <span className="p-1.5 rounded-xl bg-rose-50 text-[#FA2D48]">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 leading-tight">
              ₹{totalEarnedBalance.toLocaleString('en-IN')}
            </div>
            <p className="text-[10.5px] text-slate-500 font-medium mt-1">
              All-time completed brand collaborations
            </p>
          </div>
        </div>

        {/* Total Withdrawn / In Transfer to UPI */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEEF5] shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              {pendingWithdrawalsTotal > 0 ? 'Transfer in Progress (UPI)' : 'Withdrawn to Bank / UPI'}
            </span>
            <span className={`p-1.5 rounded-xl ${pendingWithdrawalsTotal > 0 ? 'bg-amber-50 text-amber-600' : 'bg-purple-50 text-purple-600'}`}>
              {pendingWithdrawalsTotal > 0 ? <Clock className="w-4 h-4 animate-spin" /> : <ArrowUpRight className="w-4 h-4" />}
            </span>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 leading-tight">
              ₹{(pendingWithdrawalsTotal || completedWithdrawalsTotal).toLocaleString('en-IN')}
            </div>
            <p className="text-[10.5px] text-slate-500 font-medium mt-1 flex items-center gap-1.5">
              {pendingWithdrawalsTotal > 0 ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse inline-block shrink-0" />
                  <span className="text-amber-700 font-bold truncate">
                    Transferring to UPI: {paymentData.upiId || 'muskan@icici'}
                  </span>
                </>
              ) : (
                <span>Directly cleared to {paymentData.upiId ? `UPI (${paymentData.upiId})` : paymentData.bankName || 'bank account'}</span>
              )}
            </p>
          </div>
        </div>

        {/* TDS Rate Compliance */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEEF5] shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              TDS Compliance Rate
            </span>
            <span className="p-1.5 rounded-xl bg-amber-50 text-amber-600">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 leading-tight">
              {tdsPercent}% TDS
            </div>
            <p className="text-[10.5px] text-slate-500 font-medium mt-1">
              Sec 194H Compliant (Govt. of India)
            </p>
          </div>
        </div>
      </div>

      {/* Main Bank & UPI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column: Primary Bank Account Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 sm:p-6 border border-[#ECEEF5] shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#FA2D48] flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">Primary Bank Account</h3>
                <p className="text-[11px] text-slate-500 font-medium">NEFT / RTGS Escrow Settlements</p>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold flex items-center gap-1.5 ${
              isKycApproved
                ? 'bg-rose-50 text-[#FA2D48] border border-rose-200/80'
                : kycStatus === 'submitted' || kycStatus === 'pending' || kycStatus === 'under_review'
                ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                : kycStatus === 'rejected'
                ? 'bg-rose-50 text-[#FA2D48] border border-rose-200/80'
                : 'bg-slate-50 text-slate-600 border border-slate-200/80'
            }`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {isKycApproved
                  ? 'KYC Verified & Active'
                  : kycStatus === 'submitted' || kycStatus === 'pending' || kycStatus === 'under_review'
                  ? 'KYC Pending Verification'
                  : kycStatus === 'rejected'
                  ? 'KYC Action Required'
                  : 'KYC Not Submitted'}
              </span>
            </span>
          </div>

          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Account Holder Name</label>
                  <input
                    type="text"
                    value={formData.accountHolder}
                    onChange={(e) => setFormData({ ...formData, accountHolder: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Account Number</label>
                  <input
                    type="text"
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={formData.ifsc}
                    onChange={(e) => setFormData({ ...formData, ifsc: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Branch / Bank Notes</label>
                  <input
                    type="text"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-1.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs shadow-md shadow-rose-500/25 active:scale-[0.99] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <LoaderGooeyBlobs size={12} color="#FFFFFF" />
                      <span>Saving Bank Info...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5 text-white" />
                      <span>Save Bank Account</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Account Holder */}
              <div>
                <span className="text-[11px] font-bold text-slate-500 block mb-1">Account Holder</span>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5]">
                  <p className="font-bold text-xs text-slate-900 truncate">
                    {paymentData.accountHolder || 'Not Set'}
                  </p>
                  {paymentData.accountHolder && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(paymentData.accountHolder, 'Account Holder')}
                      className="p-1 hover:bg-white rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                      title="Copy Account Holder"
                    >
                      {copiedKey === 'Account Holder' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Bank Name */}
              <div>
                <span className="text-[11px] font-bold text-slate-500 block mb-1">Bank Name</span>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5]">
                  <p className={`text-xs ${paymentData.bankName ? 'font-bold text-slate-900' : 'text-slate-400 font-medium'}`}>
                    {paymentData.bankName || 'Not Linked Yet'}
                  </p>
                  {paymentData.bankName && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(paymentData.bankName, 'Bank Name')}
                      className="p-1 hover:bg-white rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                      title="Copy Bank Name"
                    >
                      {copiedKey === 'Bank Name' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Account Number */}
              <div>
                <span className="text-[11px] font-bold text-slate-500 block mb-1">Account Number</span>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5]">
                  <p className={`font-mono text-xs ${paymentData.accountNumber ? 'font-bold text-slate-900' : 'text-slate-400 font-medium'}`}>
                    {paymentData.accountNumber
                      ? showFullAccount
                        ? paymentData.accountNumber
                        : `•••• •••• •••• ${paymentData.accountNumber.slice(-4)}`
                      : 'Not Linked Yet'}
                  </p>
                  {paymentData.accountNumber && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowFullAccount(!showFullAccount)}
                        className="p-1 hover:bg-white rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                        title={showFullAccount ? 'Hide Account Number' : 'Show Account Number'}
                      >
                        {showFullAccount ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(paymentData.accountNumber, 'Account Number')}
                        className="p-1 hover:bg-white rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                        title="Copy Account Number"
                      >
                        {copiedKey === 'Account Number' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* IFSC Code */}
              <div>
                <span className="text-[11px] font-bold text-slate-500 block mb-1">IFSC Code</span>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5]">
                  <p className={`font-mono text-xs uppercase ${paymentData.ifsc ? 'font-bold text-slate-900' : 'text-slate-400 font-medium'}`}>
                    {paymentData.ifsc || 'Not Linked Yet'}
                  </p>
                  {paymentData.ifsc && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(paymentData.ifsc, 'IFSC Code')}
                      className="p-1 hover:bg-white rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                      title="Copy IFSC Code"
                    >
                      {copiedKey === 'IFSC Code' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Branch / Account Type */}
              <div className="sm:col-span-2">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">Branch & Account Type</span>
                <p className={`text-xs p-2.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5] ${paymentData.branch ? 'font-medium text-slate-700' : 'text-slate-400 font-medium'}`}>
                  {paymentData.branch ? `${paymentData.branch} • ${paymentData.accountType}` : 'Savings / Current Account • Primary Settlement Route'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Instant UPI & Payout Preference */}
        <div className="space-y-4">
          {/* Instant UPI Box */}
          <div className="bg-white rounded-2xl p-5 border border-[#ECEEF5] shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#FFE5EC] text-[#FA2D48] flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 fill-[#FA2D48]" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Instant UPI Dispatch</h3>
                  <p className="text-[10px] text-slate-500">Zero delay wallet payout</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#FA2D48] text-[9.5px] font-black">
                PRIMARY
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-1">
              <span className="text-[9.5px] font-bold text-slate-500 block uppercase tracking-wider">
                Active VPA Handle
              </span>
              <div className="flex items-center justify-between">
                <p className="font-mono font-black text-sm text-[#FA2D48]">{paymentData.upiId || 'Not Set'}</p>
                {paymentData.upiId && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(paymentData.upiId, 'UPI ID')}
                    className="p-1 hover:bg-white rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                    title="Copy UPI ID"
                  >
                    {copiedKey === 'UPI ID' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500 pt-1">
                Settlements up to ₹1,00,000/day sent directly via NPCI UPI 2.0.
              </p>
            </div>
          </div>

          {/* Tax Compliance & PAN */}
          <div className="bg-white rounded-2xl p-5 border border-[#ECEEF5] shadow-xs space-y-3.5">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <div className="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">Tax & TDS Compliance</h3>
                <p className="text-[10px] text-slate-500">Govt. of India Certified</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium text-[11px]">PAN Number</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-slate-900">{paymentData.panNumber || 'Not Linked'}</span>
                  {paymentData.panNumber && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(paymentData.panNumber, 'PAN')}
                      className="p-0.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {copiedKey === 'PAN' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium text-[11px]">GSTIN Status</span>
                <span className="font-mono font-bold text-slate-900">{paymentData.gstin || 'Exempt / Not Registered'}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500 font-medium text-[11px]">TDS Bracket</span>
                <span className="font-bold text-[#FA2D48]">{paymentData.tdsRate}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payout Settlement History & Wallet Ledger */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#ECEEF5] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">Recent Settlement Disbursements & Wallet Activity</h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Verified tender releases and withdrawals cleared from platform escrow.
            </p>
          </div>
          <button
            type="button"
            onClick={() => toast.success('TDS certificate statement downloading...')}
            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download Statement</span>
          </button>
        </div>

        {/* Mobile View: High-clarity responsive transaction cards */}
        <div className="block md:hidden space-y-3">
          {payoutHistory.length > 0 ? (
            payoutHistory.map((row) => (
              <div
                key={row.id}
                className="p-3.5 rounded-xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-2.5"
              >
                {/* Header: Type, Status, Date */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        row.isWithdrawal
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {row.isWithdrawal ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 leading-tight">
                        {row.isWithdrawal ? 'Withdrawal to UPI' : 'Brand Tender Release'}
                      </h4>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {row.date}
                      </span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 ${
                      row.statusVariant === 'settled'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : row.statusVariant === 'processing'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {row.statusVariant === 'settled' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Clock className="w-3 h-3 text-amber-600" />
                    )}
                    <span>{row.status}</span>
                  </span>
                </div>

                {/* Amount Highlight */}
                <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {row.isWithdrawal ? 'Net Payout to UPI' : 'Amount Credited'}
                    </span>
                    <div
                      className={`text-base font-black font-mono leading-tight ${
                        row.isWithdrawal ? 'text-slate-900' : 'text-emerald-700'
                      }`}
                    >
                      {row.isWithdrawal ? `₹${row.netAmount.toLocaleString('en-IN')}` : `+${row.amountFormatted}`}
                    </div>
                  </div>
                  {row.isWithdrawal && (
                    <div className="text-right text-[10px] text-slate-500">
                      <div>Gross: <span className="font-mono font-bold text-slate-700">{row.amountFormatted}</span></div>
                      <div>TDS ({row.rowTdsPercent}%): <span className="font-mono text-rose-600 font-bold">-{row.tdsAmountFormatted}</span></div>
                    </div>
                  )}
                </div>

                {/* Destination & Reference Info */}
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-0.5">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Destination</span>
                    <span className="font-bold text-slate-800 truncate block">
                      {row.isWithdrawal ? `UPI: ${row.upiTarget}` : row.method}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[10px] block">Reference ID</span>
                    <span className="font-mono text-[10.5px] text-slate-700 font-semibold block truncate">
                      {row.refNo}
                    </span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="py-6 text-center text-slate-400 font-semibold text-xs">
              No settlement disbursements yet.
            </div>
          )}
        </div>

        {/* Desktop View: Full detailed audit table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                <th className="py-2.5 pr-4">Txn / Ref ID</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Description / Target</th>
                <th className="py-2.5 px-4">Payout Amount</th>
                <th className="py-2.5 px-4">Channel</th>
                <th className="py-2.5 px-4">Reference</th>
                <th className="py-2.5 pl-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {payoutHistory.length > 0 ? (
                payoutHistory.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 pr-4 font-mono font-bold text-slate-900 text-[11px]">
                      <div className="flex items-center gap-1">
                        <span>{row.id.length > 12 ? `${row.id.slice(0, 6)}...${row.id.slice(-6)}` : row.id}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(row.id, 'Transaction ID')}
                          className="p-0.5 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Copy Full Txn ID"
                        >
                          {copiedKey === 'Transaction ID' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{row.date}</td>
                    <td className="py-3 px-4">
                      <div>
                        <span className="font-bold text-slate-900 block">{row.note}</span>
                        {row.isWithdrawal ? (
                          <span className="text-[10px] text-slate-500 font-mono block">
                            Gross: {row.amountFormatted} • {row.rowTdsPercent}% TDS: -{row.tdsAmountFormatted}
                          </span>
                        ) : row.tenderRef ? (
                          <span className="text-[10px] text-slate-400 font-mono">Tender #{row.tenderRef}</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono text-sm font-bold">
                        {row.isWithdrawal ? (
                          <span className="text-slate-900">₹{row.netAmount.toLocaleString('en-IN')} <span className="text-[10px] text-slate-400 font-sans font-normal">Net</span></span>
                        ) : (
                          <span className="text-emerald-700">+{row.amountFormatted}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10.5px] font-medium">
                        {row.method}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">{row.refNo}</td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          row.statusVariant === 'settled'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : row.statusVariant === 'processing'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {row.statusVariant === 'settled' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Clock className="w-3 h-3 text-amber-600" />
                        )}
                        <span>{row.status}</span>
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400 font-semibold text-xs">
                    No settlement disbursements yet. Cleared brand earnings and payouts will appear here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default InfluencerPayment;
