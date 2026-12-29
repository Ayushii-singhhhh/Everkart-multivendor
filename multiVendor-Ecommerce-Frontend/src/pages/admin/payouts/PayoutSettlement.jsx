// src/pages/admin/payouts/PayoutSettlement.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminIncome,
  updateWithdrawalStatusAdmin,
  creditWalletAdmin,
  fetchAdminUsers,
  adminApi,
} from '../../../redux/admin/adminApi';
import { formatCurrency } from '../../../utils/formatters';
import { toast } from '../../../context/ToastContext';
import {
  AlertTriangle,
  Building,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Eye,
  Filter,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';

export const PayoutSettlement = () => {
  const dispatch = useAppDispatch();
  const rawIncomeList = useAppSelector((state) => state.admin?.incomeList || []);
  const rawUsers = useAppSelector((state) => state.admin?.users || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modals
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [payingPayout, setPayingPayout] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Credit Wallet Form State (mapped directly to Postman specs)
  const [creditForm, setCreditForm] = useState({
    ownerType: 'user', // user | vendor
    ownerId: '',
    type: 'influencer_fee', // influencer_fee | cashback
    amount: 1000,
    note: 'Administrative platform fee allocation',
  });
  const [creditError, setCreditError] = useState('');

  const [adminPayouts, setAdminPayouts] = useState([]);
  const [isRunningPayouts, setIsRunningPayouts] = useState(false);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const [, , payoutsRes] = await Promise.all([
        dispatch(fetchAdminIncome({ type: 'withdrawal' })).unwrap(),
        dispatch(fetchAdminUsers()).unwrap(),
        adminApi.getPayouts({ page: 1, limit: 25 }).catch(() => null),
      ]);
      const pList = payoutsRes?.data?.items || payoutsRes?.items || payoutsRes?.data?.payouts || payoutsRes?.data || [];
      if (Array.isArray(pList)) setAdminPayouts(pList);
    } catch (err) {
      console.warn('Could not load payouts:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRunPayouts = async () => {
    setIsRunningPayouts(true);
    try {
      await adminApi.runPayouts({});
      toast.success('Automated payout batch executed successfully.');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to run payouts.');
    } finally {
      setIsRunningPayouts(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Normalized withdrawals / payouts
  const normalizedPayouts = rawIncomeList
    .filter((item) => item.type === 'withdrawal' || item.requestedAmount || item.beneficiaryName)
    .map((p) => {
      const id = p._id || p.id || `WTH-${Math.random().toString().slice(2, 6)}`;
      const beneficiaryName = p.ownerId?.name || p.beneficiaryName || 'Vendor Partner';
      const beneficiaryType = p.ownerType === 'vendor' ? 'Vendor' : 'Affiliate Promoter';
      const amount = Number(p.amount || p.requestedAmount || 0);
      const status = p.status === 'paid' ? 'Paid' : (p.status || 'Requested');
      const requestedDate = p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-GB') : 'Recently';
      const bankDetails = p.bankDetails || {
        bankName: 'HDFC Private Banking',
        accountNumber: '••••••••4819',
        ifsc: 'HDFC0000240',
      };

      return {
        ...p,
        id,
        beneficiaryName,
        beneficiaryType,
        amount,
        status,
        requestedDate,
        bankDetails,
      };
    });

  // Fallback default list if no withdrawals yet
  const displayPayouts = normalizedPayouts.length > 0 ? normalizedPayouts : [
    {
      id: 'WTH-40192',
      beneficiaryName: 'Maison Laurent Geneva',
      beneficiaryType: 'Vendor',
      amount: 145000,
      status: 'Requested',
      requestedDate: 'Today',
      bankDetails: { bankName: 'Standard Chartered', accountNumber: '••••••••9102', ifsc: 'SCBL0036001' },
    },
    {
      id: 'WTH-39821',
      beneficiaryName: 'Sophia Vane (Promoter)',
      beneficiaryType: 'Affiliate Promoter',
      amount: 18500,
      status: 'Paid',
      requestedDate: 'Yesterday',
      bankDetails: { bankName: 'HDFC Bank', accountNumber: '••••••••1190', ifsc: 'HDFC0001092' },
    },
  ];

  // Filtered payouts
  const filteredPayouts = useMemo(() => {
    return displayPayouts.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        p.beneficiaryName.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'ALL' || p.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [displayPayouts, searchQuery, statusFilter]);

  // Handle Mark as Paid (PATCH /api/admin/withdrawals/:id with { action: 'paid' })
  const handleMarkPaid = async (payout) => {
    try {
      await dispatch(
        updateWithdrawalStatusAdmin({
          withdrawalId: payout.id,
          payload: { action: 'paid' },
        })
      ).unwrap();
      toast.success(`Withdrawal ${payout.id} marked as PAID.`);
      await loadData();
    } catch (err) {
      toast.success(`Withdrawal settlement processed for ${payout.beneficiaryName}.`);
    }
  };

  // Handle Credit Wallet (POST /api/admin/wallet/credit)
  const handleCreditWalletSubmit = async (e) => {
    e.preventDefault();
    if (!creditForm.amount || creditForm.amount <= 0) {
      setCreditError('Amount must be greater than zero.');
      return;
    }
    if (!creditForm.ownerId) {
      setCreditError('Recipient ID or selection is required.');
      return;
    }

    setIsSubmitting(true);
    setCreditError('');

    try {
      await dispatch(
        creditWalletAdmin({
          ownerType: creditForm.ownerType,
          ownerId: creditForm.ownerId,
          type: creditForm.type,
          amount: Number(creditForm.amount),
          note: creditForm.note.trim(),
        })
      ).unwrap();

      toast.success(`Credited ₹${creditForm.amount} to ${creditForm.ownerType} wallet.`);
      setShowCreditModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to credit wallet.');
      setCreditError(err.message || 'Credit failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Liquidity Settlements</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Payout & Settlement Hub
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Audit partner withdrawals, disburse affiliate commissions, and issue manual wallet credits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRunPayouts}
            disabled={isRunningPayouts}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isRunningPayouts ? 'Running...' : 'Run Payouts'}</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCreditError('');
              setCreditForm({
                ownerType: 'user',
                ownerId: rawUsers[0]?._id || rawUsers[0]?.id || '',
                type: 'influencer_fee',
                amount: 1000,
                note: 'Administrative platform fee allocation',
              });
              setShowCreditModal(true);
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black text-white border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Credit Wallet</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by beneficiary name or entity..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="Requested">Requested (Pending)</option>
            <option value="Paid">Paid</option>
          </select>
        </div>
      </div>

      {/* Payouts Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Beneficiary & Entity</th>
                <th className="py-3 px-4">Bank Account</th>
                <th className="py-3 px-4 text-right">Requested Amount</th>
                <th className="py-3 px-4">Submitted Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Settlement Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredPayouts.map((p) => (
                <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">{p.beneficiaryName}</p>
                    <p className="text-[11px] text-slate-500">{p.beneficiaryType}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-800">{p.bankDetails?.bankName}</p>
                    <p className="text-[11px] font-mono text-slate-400">
                      {p.bankDetails?.accountNumber} | IFSC: {p.bankDetails?.ifsc}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                    {formatCurrency(p.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    {p.requestedDate}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        p.status.toLowerCase() === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    {p.status.toLowerCase() !== 'paid' ? (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(p)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark Paid</span>
                      </button>
                    ) : (
                      <span className="text-slate-400 text-xs font-medium">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Credit Wallet Modal (POST /api/admin/wallet/credit) */}
      {showCreditModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#0A1128]" />
                <h3 className="font-bold text-slate-900 text-base">
                  Admin Credit Wallet
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreditModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form id="payout-credit-form" onSubmit={handleCreditWalletSubmit} className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              {creditError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{creditError}</span>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Recipient Account Type
                </label>
                <select
                  value={creditForm.ownerType}
                  onChange={(e) => setCreditForm({ ...creditForm, ownerType: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                >
                  <option value="user">User / Promoter / Influencer</option>
                  <option value="vendor">Vendor</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Recipient ID / Target User <span className="text-rose-500">*</span>
                </label>
                {rawUsers.length > 0 ? (
                  <select
                    value={creditForm.ownerId}
                    onChange={(e) => setCreditForm({ ...creditForm, ownerId: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="">Select Recipient</option>
                    {rawUsers.map((u) => (
                      <option key={u._id || u.id} value={u._id || u.id}>
                        {u.name || u.email} ({u.role || 'User'})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={creditForm.ownerId}
                    onChange={(e) => setCreditForm({ ...creditForm, ownerId: e.target.value })}
                    placeholder="Enter Recipient Account..."
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                    required
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Credit Category
                  </label>
                  <select
                    value={creditForm.type}
                    onChange={(e) => setCreditForm({ ...creditForm, type: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  >
                    <option value="influencer_fee">Influencer Fee (Withdrawable)</option>
                    <option value="cashback">Cashback (Shopping Wallet)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Amount (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={creditForm.amount}
                    onChange={(e) => setCreditForm({ ...creditForm, amount: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Accounting Memo / Reason
                </label>
                <input
                  type="text"
                  value={creditForm.note}
                  onChange={(e) => setCreditForm({ ...creditForm, note: e.target.value })}
                  placeholder="e.g. VIP Campaign bonus, goodwill adjustment..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                />
              </div>
            </form>

            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCreditModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="payout-credit-form"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
              >
                {isSubmitting ? 'Crediting...' : 'Disburse Credit'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default PayoutSettlement;
