import {
  DollarSign, Eye,
  Filter, Percent,
  PieChart,
  RefreshCw,
  Search,
  Settings, TrendingUp, X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from '../../../context/ToastContext';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  creditWalletAdmin,
  fetchAdminIncome,
  fetchAdminIncomeSummary,
  fetchAdminUsers,
  fetchCommissionRates,
  setCommissionRate,
} from '../../../redux/admin/adminApi';
import { formatCurrency } from '../../../utils/formatters';

export const ThreeLevelIncome = () => {
  const dispatch = useAppDispatch();
  const rawIncomeList = useAppSelector((state) => state.admin?.incomeList || []);
  const incomeSummary = useAppSelector((state) => state.admin?.incomeSummary);
  const commissionRates = useAppSelector((state) => state.admin?.commissionRates || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [inspectingRecord, setInspectingRecord] = useState(null);

  // Commission Rates Modal State
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [ratePercent, setRatePercent] = useState(10);
  const [isSubmittingRate, setIsSubmittingRate] = useState(false);

  // Credit Incentive Modal State
  const rawUsers = useAppSelector((state) => state.admin?.users || []);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [creditForm, setCreditForm] = useState({
    ownerId: '',
    type: 'influencer_fee',
    amount: 1000,
    note: 'Special affiliate incentive credit',
  });
  const [isSubmittingCredit, setIsSubmittingCredit] = useState(false);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchAdminIncome()).unwrap(),
        dispatch(fetchAdminIncomeSummary()).unwrap(),
        dispatch(fetchCommissionRates()).unwrap(),
        dispatch(fetchAdminUsers()).unwrap(),
      ]);
    } catch (err) {
      console.warn('Could not load income/commission data:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Normalize distribution records from API
  const distributionRecords = useMemo(() => {
    return rawIncomeList.map((rec) => {
      const id = rec._id || rec.id || `INC-${Math.random().toString().slice(2, 6)}`;
      const orderId = rec.orderId?._id || rec.orderId || '-';
      const beneficiary =
        rec.ownerName ||
        rec.ownerId?.name ||
        rec.beneficiary ||
        (rec.ownerRole ? `${rec.ownerRole.charAt(0).toUpperCase() + rec.ownerRole.slice(1)}` : 'Account Owner');
      const ownerRole = rec.ownerRole || rec.ownerType || 'promoter';
      const user =
        rec.sourceUserId?.name ||
        rec.orderId?.userId?.name ||
        rec.user ||
        'Customer';

      let level = 'Direct';
      let levelNum = null;
      if (rec.level) {
        level = `Level ${rec.level}`;
        levelNum = Number(rec.level);
      } else if (rec.type === 'vendor_sale') {
        level = 'Vendor Sale';
      } else if (rec.type === 'influencer_fee') {
        level = 'Creator Fee';
      } else if (rec.type === 'commission' || rec.type === 'referral') {
        level = 'Level 1';
        levelNum = 1;
      } else {
        level = rec.type || 'Direct';
      }

      const amount = Number(rec.amount || rec.commission || 0);
      const baseAmount = Number(rec.baseAmount || rec.amount || 0);
      const productName = rec.productName || '';
      const variantDesc = rec.variant?.attributes?.size || rec.variant?.value || '';
      const date = rec.createdAt ? new Date(rec.createdAt).toLocaleDateString('en-GB') : 'Recently';
      const status = rec.status || 'Pending';

      return {
        ...rec,
        id,
        orderId,
        beneficiary,
        ownerRole,
        user,
        level,
        levelNum,
        amount,
        baseAmount,
        productName,
        variantDesc,
        date,
        status,
      };
    });
  }, [rawIncomeList]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return distributionRecords.filter((rec) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        rec.orderId.toLowerCase().includes(q) ||
        rec.beneficiary.toLowerCase().includes(q) ||
        rec.user.toLowerCase().includes(q) ||
        rec.productName.toLowerCase().includes(q);

      const matchesLevel =
        levelFilter === 'ALL' ||
        rec.level === levelFilter ||
        (levelFilter === 'vendor_sale' && rec.type === 'vendor_sale') ||
        (levelFilter === 'commission' && (rec.type === 'commission' || rec.level.includes('Level')));

      const matchesStatus =
        statusFilter === 'ALL' || rec.status.toLowerCase().includes(statusFilter.toLowerCase());

      return matchesSearch && matchesLevel && matchesStatus;
    });
  }, [distributionRecords, searchQuery, levelFilter, statusFilter]);

  // Commission Rates from API
  const l1Rate = useMemo(() => {
    return commissionRates.find((r) => r.level === 1)?.percent ?? 10;
  }, [commissionRates]);

  const l2Rate = useMemo(() => {
    return commissionRates.find((r) => r.level === 2)?.percent ?? 3;
  }, [commissionRates]);

  const l3Rate = useMemo(() => {
    return commissionRates.find((r) => r.level === 3)?.percent ?? 2;
  }, [commissionRates]);

  // Real Subtotals from API Summary or calculated from Records
  const level1Total = useMemo(() => {
    const fromSummary = incomeSummary?.commissionByLevel?.find((l) => l.level === 1)?.total;
    if (fromSummary !== undefined) return Number(fromSummary);
    return distributionRecords
      .filter((r) => r.level === 'Level 1' || r.levelNum === 1)
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }, [distributionRecords, incomeSummary]);

  const level2Total = useMemo(() => {
    const fromSummary = incomeSummary?.commissionByLevel?.find((l) => l.level === 2)?.total;
    if (fromSummary !== undefined) return Number(fromSummary);
    return distributionRecords
      .filter((r) => r.level === 'Level 2' || r.levelNum === 2)
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }, [distributionRecords, incomeSummary]);

  const level3Total = useMemo(() => {
    const fromSummary = incomeSummary?.commissionByLevel?.find((l) => l.level === 3)?.total;
    if (fromSummary !== undefined) return Number(fromSummary);
    return distributionRecords
      .filter((r) => r.level === 'Level 3' || r.levelNum === 3)
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }, [distributionRecords, incomeSummary]);

  const grandTotal = useMemo(() => {
    if (incomeSummary?.byTypeStatus && Array.isArray(incomeSummary.byTypeStatus)) {
      return incomeSummary.byTypeStatus.reduce((sum, item) => sum + Number(item.total || 0), 0);
    }
    return distributionRecords.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }, [incomeSummary, distributionRecords]);

  // Handle Set Commission Rate
  const handleSaveCommissionRate = async (e) => {
    e.preventDefault();
    setIsSubmittingRate(true);
    try {
      await dispatch(
        setCommissionRate({
          level: selectedLevel,
          payload: { percent: Number(ratePercent) },
        })
      ).unwrap();
      toast.success(`Level ${selectedLevel} commission rate updated to ${ratePercent}%.`);
      setShowConfigModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update commission rate.');
    } finally {
      setIsSubmittingRate(false);
    }
  };

  // Handle Direct Credit Wallet / Incentive (POST /api/admin/wallet/credit)
  const handleSaveCredit = async (e) => {
    e.preventDefault();
    if (!creditForm.ownerId) {
      toast.error('Please select an affiliate user.');
      return;
    }
    setIsSubmittingCredit(true);
    try {
      await dispatch(
        creditWalletAdmin({
          ownerType: 'user',
          ownerId: creditForm.ownerId,
          type: creditForm.type,
          amount: Number(creditForm.amount) || 1000,
          note: creditForm.note || 'Affiliate incentive distribution',
        })
      ).unwrap();
      toast.success(`Successfully allocated ₹${creditForm.amount} credit.`);
      setShowCreditModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Credit operation failed');
    } finally {
      setIsSubmittingCredit(false);
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Affiliate Financial Engine</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Three-Level Income Distribution
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Audit downline commissions across Level 1 (Direct), Level 2 (Tier 2 Override), and Level 3 (Tertiary).
          </p>
        </div>

        <div className="flex items-center gap-2">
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
            onClick={() => setShowCreditModal(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-white border border-stone-200 hover:bg-stone-50 transition-all flex items-center gap-1.5 shadow-2xs"
          >
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Credit Wallet</span>
          </button>
          <button
            type="button"
            onClick={() => setShowConfigModal(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
          >
            <Settings className="w-4 h-4" />
            <span>Configure Commission Rates</span>
          </button>
        </div>
      </div>

      {/* KPI Cards: Level 1, Level 2, Level 3 & Grand Total */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Level 1 Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FAF8F5] border border-[#EAE5DD] text-[#0A1128]">
              Level 1 (Direct)
            </span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Direct Link ({l1Rate}%)
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(level1Total)}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2 font-medium">
            <span>Primary Promoter Network</span>
          </div>
        </div>

        {/* Level 2 Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-600">
              Level 2 (Override)
            </span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Sub-Tier ({l2Rate}%)
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(level2Total)}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2 font-medium">
            <span>Secondary Downline</span>
          </div>
        </div>

        {/* Level 3 Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-600">
              Level 3 (Tertiary)
            </span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Community ({l3Rate}%)
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(level3Total)}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2 font-medium">
            <span>Extended Network</span>
          </div>
        </div>

        {/* Grand Total */}
        <div className="bg-gradient-to-br from-[#111625] to-[#1D2436] rounded-2xl p-5 text-white shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-300">Total Network Payout</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {formatCurrency(grandTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            Disbursed Across Platform Matrix
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order, beneficiary, product, or customer..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Classifications</option>
            <option value="Level 1">Level 1 (Direct)</option>
            <option value="Level 2">Level 2 (Secondary)</option>
            <option value="Level 3">Level 3 (Tertiary)</option>
            <option value="vendor_sale">Vendor Sales</option>
            <option value="influencer_fee">Creator Fees</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="settled">Settled / Completed</option>
          </select>
        </div>
      </div>

      {/* Distribution Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Order & Article</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4">Beneficiary</th>
                <th className="py-3 px-4">Purchased By</th>
                <th className="py-3 px-4 text-right">Credit Amount</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-center">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center">
                    <div className="max-w-xs mx-auto text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                        <PieChart className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No income records found</p>
                      <p className="text-xs text-slate-400">
                        As orders are completed through affiliate promoter links, commission records will be computed and displayed here.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-sans">
                      <div className="font-mono font-medium text-slate-900 text-xs">
                        {rec.orderId}
                      </div>
                      {rec.productName && (
                        <div className="text-[11px] text-slate-500 font-sans truncate max-w-[200px] mt-0.5">
                          {rec.productName} {rec.variantDesc ? `• ${rec.variantDesc}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.level === 'Level 1'
                            ? 'bg-[#FAF8F5] border border-[#EAE5DD] text-[#0A1128]'
                            : rec.level === 'Level 2'
                            ? 'bg-blue-50 text-blue-700'
                            : rec.level === 'Level 3'
                            ? 'bg-emerald-50 text-emerald-700'
                            : rec.type === 'vendor_sale'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {rec.level}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{rec.beneficiary}</div>
                      <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400 mt-0.5">
                        {rec.ownerRole}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {rec.user}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="font-bold text-emerald-600 tabular-nums text-xs">
                        +{formatCurrency(rec.amount)}
                      </div>
                      <span
                        className={`inline-block px-1.5 py-0.2 rounded text-[9.5px] uppercase font-bold tracking-wider mt-0.5 ${
                          rec.status === 'pending'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px] font-mono">
                      {rec.date}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => setInspectingRecord(rec)}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors cursor-pointer"
                        title="Audit Ledger Record"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configure Commission Rates Modal */}
      {showConfigModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#0A1128]" />
                <h3 className="font-bold text-slate-900 text-base">
                  Set Commission Percentage
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form id="commission-config-form" onSubmit={handleSaveCommissionRate} className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Commission Tier Level <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedLevel}
                  onChange={(e) => {
                    const lvl = Number(e.target.value);
                    setSelectedLevel(lvl);
                    if (lvl === 1) setRatePercent(10);
                    else if (lvl === 2) setRatePercent(3);
                    else if (lvl === 3) setRatePercent(2);
                  }}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                >
                  <option value={1}>Level 1 - Direct Referral Sponsor</option>
                  <option value={2}>Level 2 - Secondary Downline Override</option>
                  <option value={3}>Level 3 - Tertiary Extended Community</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Commission Percentage (%) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={ratePercent}
                    onChange={(e) => setRatePercent(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none font-bold text-slate-900"
                    required
                  />
                  <Percent className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Calculated automatically on gross merchandise value (GMV) of qualifying orders.
                </p>
              </div>
            </form>

            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="commission-config-form"
                disabled={isSubmittingRate}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
              >
                {isSubmittingRate ? 'Saving...' : 'Update Commission Rate'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Inspect Record Modal */}
      {inspectingRecord && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#D4AF37]" />
                <h3 className="font-bold text-slate-900 text-sm">Ledger Audit Detail</h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingRecord(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-stone-50 rounded-xl space-y-2 border border-stone-200/70">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Order Reference:</span>
                  <span className="font-mono font-bold text-slate-900">{inspectingRecord.orderId}</span>
                </div>
                {inspectingRecord.productName && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Article:</span>
                    <span className="font-semibold text-slate-800 text-right">
                      {inspectingRecord.productName} {inspectingRecord.variantDesc ? `(${inspectingRecord.variantDesc})` : ''}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Beneficiary:</span>
                  <span className="font-bold text-slate-800">
                    {inspectingRecord.beneficiary} ({inspectingRecord.ownerRole})
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Purchased By:</span>
                  <span className="font-semibold text-slate-800">{inspectingRecord.user}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Classification:</span>
                  <span className="font-bold text-slate-800">{inspectingRecord.level}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Audit Status:</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      inspectingRecord.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {inspectingRecord.status}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-stone-200">
                  <span className="text-slate-700 font-bold">Credit Amount:</span>
                  <span className="font-bold text-emerald-600 text-sm">+{formatCurrency(inspectingRecord.amount)}</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectingRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Credit Wallet Modal */}
      {showCreditModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-base">
                  Direct Wallet Credit / Incentive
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

            <form id="wallet-credit-form" onSubmit={handleSaveCredit} className="p-5 space-y-3.5 text-xs font-sans overflow-y-auto flex-1">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Recipient User / Promoter <span className="text-rose-500">*</span>
                </label>
                <select
                  value={creditForm.ownerId}
                  onChange={(e) => setCreditForm({ ...creditForm, ownerId: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  required
                >
                  <option value="">Select Recipient</option>
                  {rawUsers.map((u) => (
                    <option key={u._id || u.id} value={u._id || u.id}>
                      {u.name || 'Member'} ({u.email || u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Credit Classification
                  </label>
                  <select
                    value={creditForm.type}
                    onChange={(e) => setCreditForm({ ...creditForm, type: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  >
                    <option value="influencer_fee">Influencer / Creator Fee</option>
                    <option value="cashback">Promotional Cashback</option>
                    <option value="commission">Downline Commission</option>
                    <option value="referral">Referral Bonus</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Amount (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={creditForm.amount}
                    onChange={(e) => setCreditForm({ ...creditForm, amount: e.target.value })}
                    min="1"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Allocation Audit Note
                </label>
                <input
                  type="text"
                  value={creditForm.note}
                  onChange={(e) => setCreditForm({ ...creditForm, note: e.target.value })}
                  placeholder="Reason or audit memo"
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
                form="wallet-credit-form"
                disabled={isSubmittingCredit}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] text-white hover:bg-black transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {isSubmittingCredit ? 'Crediting...' : 'Confirm Wallet Credit'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ThreeLevelIncome;
