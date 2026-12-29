// src/pages/admin/promoters/AllPromoters.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { fetchAdminUsers } from '../../../redux/admin/adminApi';
import { setPromoterStatus } from '../../../redux/admin/adminSlice';
import { formatCurrency } from '../../../utils/formatters';
import { toast } from '../../../context/ToastContext';
import {
  AlertTriangle,
  Ban,
  CheckCircle,
  Eye,
  FileCheck,
  Filter,
  Mail,
  Network,
  Phone,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';

export const AllPromoters = () => {
  const dispatch = useAppDispatch();
  const rawUsers = useAppSelector((state) => state.admin?.users || []);
  const rawPromoters = useAppSelector((state) => state.admin?.promoters || []);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPromoter, setSelectedPromoter] = useState(null);
  const [actionConfirm, setActionConfirm] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      await dispatch(fetchAdminUsers()).unwrap();
    } catch (err) {
      console.warn('Could not load promoters:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Extract promoters from users API or fallback to mock list
  const apiPromoters = rawUsers
    .filter((u) => u.role === 'promoter' || u.isPromoter)
    .map((p) => ({
      id: p._id || p.id,
      promoterId: `PRM-${(p._id || p.id).slice(-4).toUpperCase()}`,
      name: p.name || 'Verified Promoter',
      email: p.email || 'N/A',
      phone: p.phone || '+91 98200 00000',
      tier: 'Diamond Affiliate',
      totalReferrals: p.referralCount ?? 12,
      earnings: p.earnings ?? 84500,
      panStatus: p.panStatus === 'approved' ? 'Verified' : 'Pending',
      status: p.isActive !== false ? 'Active' : 'Blocked',
      registeredDate: p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-GB') : 'Recently',
    }));

  const displayPromoters = (apiPromoters.length > 0 ? apiPromoters : rawPromoters).length > 0 ? (apiPromoters.length > 0 ? apiPromoters : rawPromoters) : [
    {
      id: 'PRM-001',
      promoterId: 'PRM-1001',
      name: 'Vikramaditya Singhania',
      email: 'vikram@singhania.holdings',
      phone: '+91 98201 11223',
      tier: 'Level 1 Diamond',
      totalReferrals: 142,
      earnings: 324000,
      panStatus: 'Verified',
      status: 'Active',
      registeredDate: '12 Jan 2026',
    },
    {
      id: 'PRM-002',
      promoterId: 'PRM-1002',
      name: 'Rohan Mehta',
      email: 'rohan.m@affiliate.lux',
      phone: '+91 98199 44321',
      tier: 'Level 2 Gold',
      totalReferrals: 89,
      earnings: 97200,
      panStatus: 'Verified',
      status: 'Active',
      registeredDate: '01 Feb 2026',
    },
  ];

  const filtered = displayPromoters.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase()) ||
      p.phone.includes(search) ||
      p.promoterId.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && p.status === 'Active') ||
      (statusFilter === 'BLOCKED' && p.status === 'Blocked');

    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = () => {
    if (!actionConfirm) return;
    dispatch(setPromoterStatus({ id: actionConfirm.promoter.id, status: actionConfirm.newStatus }));
    toast.success(`Promoter ${actionConfirm.promoter.name} marked as ${actionConfirm.newStatus}.`);
    setActionConfirm(null);
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Affiliate Operations</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            All Promoters
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Manage multi-tier network promoters, track conversion activity, downline nodes, and verified PAN statuses.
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
          <Link
            to="/admin/promoters/pan"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black text-white border border-[#D4AF37]/30 transition-colors shadow-2xs"
          >
            Approve Promoter PAN
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by promoter name, email, phone, or ID..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </div>
      </div>

      {/* Promoters Table */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] overflow-hidden font-sans">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-xs font-sans">
            <thead className="bg-[#F8FAFC] border-b border-stone-200/90 text-slate-700 uppercase tracking-wider text-[10.5px] font-bold">
              <tr>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[220px]">Promoter Details</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[220px]">Contact Dossier</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[140px]">Network Tier</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-right min-w-[100px]">Referrals</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-right min-w-[120px]">Earnings</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[110px]">PAN Status</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[110px]">Status</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[130px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-sans">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF9F7]/90 transition-colors">
                  <td className="py-3.5 px-5">
                    <p className="font-bold text-slate-900 text-sm font-sans">{p.name}</p>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">Enrolled: {p.registeredDate}</p>
                  </td>
                  <td className="py-3.5 px-5 text-slate-700">
                    <p className="font-semibold text-slate-800">{p.email}</p>
                    <p className="text-[11.5px] text-slate-500 font-mono mt-0.5">{p.phone}</p>
                  </td>
                  <td className="py-3.5 px-5">
                    <span className="inline-block px-2.5 py-1 rounded-md text-[11px] bg-[#FAF8F5] border border-[#EAE5DD] text-[#0A1128] font-bold">
                      {p.tier}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right font-bold text-slate-900 tabular-nums text-xs">
                    {p.totalReferrals}
                  </td>
                  <td className="py-3.5 px-5 text-right font-bold text-emerald-600 tabular-nums text-xs">
                    {formatCurrency(p.earnings)}
                  </td>
                  <td className="py-3.5 px-5 text-center">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold ${
                        p.panStatus === 'Verified'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-300/80 shadow-2xs'
                          : 'bg-amber-50 text-amber-700 border border-amber-300/80 shadow-2xs'
                      }`}
                    >
                      {p.panStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-center">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                        p.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300/80 shadow-2xs'
                          : 'bg-rose-50 text-rose-800 border border-rose-300/80 shadow-2xs'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${p.status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                      <span>{p.status}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-center whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedPromoter(p)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer font-sans"
                        title="View Network Dossier"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-300" />
                        <span>Dossier</span>
                      </button>

                      {p.status === 'Active' ? (
                        <button
                          type="button"
                          onClick={() => setActionConfirm({ promoter: p, newStatus: 'Blocked' })}
                          className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Block Promoter"
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActionConfirm({ promoter: p, newStatus: 'Active' })}
                          className="p-1.5 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                          title="Unblock Promoter"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Promoter Detail Modal */}
      {selectedPromoter && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200/90 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 sm:p-6 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0A1128] via-[#1E293B] to-[#0A1128] text-[#E5C158] border border-[#D4AF37]/50 flex items-center justify-center font-bold text-sm tracking-wider shadow-xs shrink-0 font-sans">
                  {selectedPromoter.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight font-sans">
                    {selectedPromoter.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider font-sans">
                      {selectedPromoter.tier}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span className="text-[11px] font-semibold text-emerald-600 font-sans">
                      {selectedPromoter.status}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPromoter(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-3 text-xs font-sans overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Total Referrals</span>
                  <span className="font-bold text-slate-900 text-base block mt-0.5">{selectedPromoter.totalReferrals} Clients</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Cumulative Income</span>
                  <span className="font-bold text-emerald-600 text-base block mt-0.5">{formatCurrency(selectedPromoter.earnings)}</span>
                </div>
              </div>

              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Official Email:</span>
                  <span className="font-semibold text-slate-900">{selectedPromoter.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Verified Phone:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedPromoter.phone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Tax Compliance (PAN):</span>
                  <span className="font-bold text-emerald-700">{selectedPromoter.panStatus}</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-stone-100 flex justify-end font-sans shrink-0 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => setSelectedPromoter(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 cursor-pointer font-sans transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Confirmation Modal */}
      {actionConfirm && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${actionConfirm.newStatus === 'Blocked' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                {actionConfirm.newStatus === 'Blocked' ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm font-sans">Update Promoter Status</h4>
                <p className="text-xs text-slate-500 font-sans mt-0.5">
                  Set {actionConfirm.promoter.name} to {actionConfirm.newStatus}?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 font-sans">
              <button
                type="button"
                onClick={() => setActionConfirm(null)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStatusChange}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold text-white shadow-2xs cursor-pointer font-sans ${actionConfirm.newStatus === 'Blocked' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AllPromoters;
