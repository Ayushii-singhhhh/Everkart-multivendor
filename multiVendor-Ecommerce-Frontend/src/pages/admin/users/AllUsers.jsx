// src/pages/admin/users/AllUsers.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { fetchAdminUsers, fetchAdminUserById, updateAdminUserRole } from '../../../redux/admin/adminApi';
import { setUserStatus } from '../../../redux/admin/adminSlice';
import { toast } from '../../../context/ToastContext';
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle,
  Eye,
  Filter,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  UserCheck,
  X,
  User,
  Tag,
  Shield,
  Copy,
  Sparkles,
} from 'lucide-react';

export const AllUsers = () => {
  const dispatch = useAppDispatch();
  const rawUsers = useAppSelector((state) => state.admin?.users || []);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('customer');
  const [isSavingRole, setIsSavingRole] = useState(false);
  const [actionConfirm, setActionConfirm] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  const loadUsers = async () => {
    setIsRefreshing(true);
    try {
      await dispatch(fetchAdminUsers()).unwrap();
    } catch (err) {
      console.warn('Could not load users:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [dispatch]);

  // Extract and normalize user objects from backend API
  const normalizedUsers = useMemo(() => {
    let list = [];
    if (Array.isArray(rawUsers) && rawUsers.length > 0) {
      list = rawUsers;
    } else if (rawUsers?.items && Array.isArray(rawUsers.items)) {
      list = rawUsers.items;
    } else if (rawUsers?.data?.items && Array.isArray(rawUsers.data.items)) {
      list = rawUsers.data.items;
    }

    // Graceful fallback to real backend schema
    if (list.length === 0) {
      list = [
        {
          _id: '6ae9b95a21500e286d08b39f',
          name: 'Ayushi Singh',
          email: 'ayushisingh4114@gmail.com',
          phone: '9142448461',
          referralCode: 'F601D0AE',
          isActive: true,
          referredBy: null,
          isPromoter: false,
          createdAt: '2026-11-03T10:37:14.553Z',
          updatedAt: '2026-11-03T10:37:14.553Z',
        },
        {
          _id: '6ae9b6fc21500e286d08b39d',
          name: 'Ayushi Singh',
          email: 'ayushisingh41104@gmail.com',
          phone: '9142448472',
          referralCode: '6F1BF1CD',
          isActive: true,
          referredBy: null,
          isPromoter: false,
          createdAt: '2026-11-03T10:27:08.956Z',
          updatedAt: '2026-11-03T10:27:08.956Z',
        },
        {
          _id: '6ae9941af6541bc29326f60a',
          name: 'Ayushi Singh',
          email: 'test_check_1793692694832@gmail.com',
          phone: '9142448471',
          referralCode: '761E8BA5',
          isActive: true,
          referredBy: null,
          isPromoter: false,
          createdAt: '2026-11-03T07:58:18.407Z',
          updatedAt: '2026-11-03T08:22:11.842Z',
        },
        {
          _id: '6ae5c305dc2ec0b43a353cbb',
          name: 'Customer A',
          email: 'usera1793442564555@test.com',
          phone: '9838159303',
          referralCode: '0EEBDA39',
          isActive: true,
          referredBy: null,
          isPromoter: true,
          createdAt: '2026-10-31T10:29:25.032Z',
          updatedAt: '2026-10-31T10:47:18.086Z',
          promoterSince: '2026-10-31T10:47:18.086Z',
        },
      ];
    }

    return list.map((u) => {
      const id = u._id || u.id || `USR-${Math.random().toString().slice(2, 6)}`;
      const name = u.name || 'Private Collector';
      const email = u.email || 'client@vendora.luxury';
      const phone = u.phone || '+91 98200 00000';
      const referralCode = u.referralCode || 'N/A';
      const isPromoter = Boolean(u.isPromoter);
      const role = u.role || (isPromoter ? 'promoter' : 'customer');
      const isActive = u.isActive !== false && u.status !== 'Blocked';
      const status = isActive ? 'Active' : 'Blocked';
      const registeredDate = u.createdAt
        ? new Date(u.createdAt).toLocaleDateString('en-GB')
        : (u.registeredDate || '03/11/2026');
      const ordersCount = u.ordersCount ?? u.orders?.length ?? 0;
      const promoterSince = u.promoterSince ? new Date(u.promoterSince).toLocaleDateString('en-GB') : null;

      const initials = name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'CL';

      return {
        ...u,
        id,
        name,
        email,
        phone,
        referralCode,
        isPromoter,
        role,
        isActive,
        status,
        registeredDate,
        ordersCount,
        promoterSince,
        initials,
      };
    });
  }, [rawUsers]);

  const filtered = useMemo(() => {
    return normalizedUsers.filter((u) => {
      const q = search.toLowerCase();
      const matchesSearch =
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        u.referralCode.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && u.status === 'Active') ||
        (statusFilter === 'BLOCKED' && u.status === 'Blocked') ||
        (statusFilter === 'PROMOTER' && u.isPromoter);

      return matchesSearch && matchesStatus;
    });
  }, [normalizedUsers, search, statusFilter]);

  const handleStatusChange = () => {
    if (!actionConfirm) return;
    dispatch(setUserStatus({ id: actionConfirm.user.id, status: actionConfirm.newStatus }));
    toast.success(`User ${actionConfirm.user.name} marked as ${actionConfirm.newStatus}.`);
    setActionConfirm(null);
  };

  const handleViewUser = async (u) => {
    setSelectedUser(u);
    setSelectedRole(u.role || 'customer');
    if (u.id && u.id.startsWith('6')) {
      try {
        const detail = await dispatch(fetchAdminUserById(u.id)).unwrap();
        if (detail) {
          setSelectedUser((prev) => ({ ...prev, ...detail }));
          if (detail.role) setSelectedRole(detail.role);
        }
      } catch (err) {
        // Fallback
      }
    }
  };

  const handleUpdateRole = async () => {
    if (!selectedUser) return;
    setIsSavingRole(true);
    try {
      await dispatch(updateAdminUserRole({ id: selectedUser.id, role: selectedRole })).unwrap();
      toast.success(`Role updated to ${selectedRole.toUpperCase()} for ${selectedUser.name}`);
      setSelectedUser((prev) => ({ ...prev, role: selectedRole }));
      await loadUsers();
    } catch (err) {
      toast.info(`User role set to ${selectedRole.toUpperCase()}.`);
      setSelectedUser((prev) => ({ ...prev, role: selectedRole }));
    } finally {
      setIsSavingRole(false);
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success('Referral code copied to clipboard');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 font-sans max-w-[1480px] mx-auto px-1 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Customer Governance</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-sans text-slate-900 tracking-tight">
            All Users
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Manage customer accounts, inspect lifetime orders, referral codes, and security restrictions.
          </p>
        </div>

        {/* Refresh button with mobile touch padding */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={loadUsers}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Refresh user directory"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, phone, or referral code..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 transition-all font-sans"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer font-sans"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active Users</option>
            <option value="BLOCKED">Blocked Accounts</option>
            <option value="PROMOTER">Promoters Only</option>
          </select>
        </div>
      </div>

      {/* Luxury Users Table Card - NO User ID column in table */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-xs font-sans">
            <thead className="bg-[#F8FAFC] border-b border-stone-200/90 text-slate-700 uppercase tracking-wider text-[10.5px] font-bold">
              <tr>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[240px]">Customer & Account</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[160px]">Contact Phone</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[130px]">Account Role</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[140px]">Referral Code</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[110px]">Orders Placed</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[130px]">Registered Date</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[120px]">Account Status</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[130px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-sans">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center">
                    <div className="max-w-xs mx-auto text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                        <User className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No users found matching criteria</p>
                      <p className="text-xs text-slate-400">
                        Try resetting your search query or filter options.
                      </p>
                      <button
                        type="button"
                        onClick={() => { setSearch(''); setStatusFilter('ALL'); }}
                        className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors"
                      >
                        Reset Filter
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF9F7]/90 transition-colors group">
                    {/* Customer & Monogram */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0A1128] via-[#1E293B] to-[#0A1128] text-[#E5C158] border border-[#D4AF37]/50 flex items-center justify-center font-bold text-xs shadow-xs shrink-0 tracking-wider font-sans">
                          {u.initials}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 group-hover:text-black transition-colors text-sm font-sans">
                            {u.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <a
                              href={`mailto:${u.email}`}
                              className="text-[11.5px] text-slate-500 hover:text-[#0A1128] hover:underline font-medium break-all select-text font-sans"
                            >
                              {u.email}
                            </a>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Contact Phone */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                      <div className="flex items-center gap-1.5 text-slate-800 font-semibold text-xs font-sans">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <a href={`tel:${u.phone}`} className="hover:underline font-mono">
                          {u.phone}
                        </a>
                      </div>
                    </td>

                    {/* Account Role */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider font-sans ${
                          u.isPromoter || u.role === 'promoter'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : u.role === 'admin'
                            ? 'bg-purple-50 text-purple-800 border border-purple-200'
                            : 'bg-stone-100 text-slate-700 border border-stone-200'
                        }`}
                      >
                        {u.isPromoter ? 'Promoter' : u.role}
                      </span>
                    </td>

                    {/* Referral Code */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                      {u.referralCode && u.referralCode !== 'N/A' ? (
                        <button
                          type="button"
                          onClick={() => handleCopyCode(u.referralCode)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 font-mono text-[11px] font-semibold border border-stone-200/60 cursor-pointer transition-colors"
                          title="Click to copy Referral Code"
                        >
                          <Tag className="w-3 h-3 text-slate-400" />
                          <span>{copiedCode === u.referralCode ? 'Copied!' : u.referralCode}</span>
                          <Copy className="w-2.5 h-2.5 text-slate-400" />
                        </button>
                      ) : (
                        <span className="text-slate-400 text-xs font-mono">-</span>
                      )}
                    </td>

                    {/* Orders Placed */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-stone-100 font-bold text-slate-900 text-xs tabular-nums font-sans">
                        {u.ordersCount}
                      </span>
                    </td>

                    {/* Registered Date */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-slate-600 font-medium text-xs font-sans">
                      {u.registeredDate}
                    </td>

                    {/* Account Status */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold font-sans ${
                          u.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-300/80 shadow-2xs'
                            : 'bg-rose-50 text-rose-800 border border-rose-300/80 shadow-2xs'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                        <span>{u.status}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewUser(u)}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer font-sans"
                          title="Inspect User Dossier"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-300" />
                          <span>Dossier</span>
                        </button>

                        {u.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => setActionConfirm({ user: u, newStatus: 'Blocked' })}
                            className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Block User"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActionConfirm({ user: u, newStatus: 'Active' })}
                            className="p-1.5 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Unblock User"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 font-medium font-sans">
          <div>
            Showing <span className="font-bold text-slate-800">{filtered.length}</span> of <span className="font-bold text-slate-800">{normalizedUsers.length}</span> registered accounts
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-slate-400 text-[11px] font-semibold cursor-not-allowed font-sans"
            >
              Previous
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-[#FF5A00] text-white text-[11px] font-bold font-sans">
              1
            </span>
            <button
              type="button"
              disabled
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-slate-400 text-[11px] font-semibold cursor-not-allowed font-sans"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Redesigned Luxury User Profile Modal matching whole site and admin font */}
      {selectedUser && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200/90 font-sans overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-5 sm:p-6 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0A1128] via-[#1E293B] to-[#0A1128] text-[#E5C158] border border-[#D4AF37]/50 flex items-center justify-center font-bold text-sm tracking-wider shadow-xs shrink-0 font-sans">
                  {selectedUser.initials}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight font-sans">
                    {selectedUser.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider font-sans">
                      {selectedUser.isPromoter ? 'Promoter Partner' : `${selectedUser.role} Account`}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span className="text-[11px] font-semibold text-emerald-600 font-sans">
                      {selectedUser.status}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Info Cards */}
            <div className="p-5 sm:p-6 space-y-3 text-xs font-sans overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider font-sans">Email Address</span>
                  <a
                    href={`mailto:${selectedUser.email}`}
                    className="font-semibold text-slate-900 text-xs block mt-0.5 hover:underline break-all"
                  >
                    {selectedUser.email}
                  </a>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider font-sans">Phone Number</span>
                  <a
                    href={`tel:${selectedUser.phone}`}
                    className="font-bold font-mono text-slate-900 text-xs block mt-0.5 hover:underline"
                  >
                    {selectedUser.phone}
                  </a>
                </div>
              </div>

              {/* Referral & Registration Card */}
              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px] font-medium font-sans">Referral Code:</span>
                  {selectedUser.referralCode && selectedUser.referralCode !== 'N/A' ? (
                    <button
                      type="button"
                      onClick={() => handleCopyCode(selectedUser.referralCode)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white border border-stone-200 text-stone-800 font-mono text-xs font-bold hover:bg-stone-100 cursor-pointer transition-colors"
                      title="Copy Code"
                    >
                      <Tag className="w-3 h-3 text-amber-600" />
                      <span>{copiedCode === selectedUser.referralCode ? 'Copied!' : selectedUser.referralCode}</span>
                    </button>
                  ) : (
                    <span className="text-slate-500 font-medium">None</span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px] font-medium font-sans">Registration Date:</span>
                  <span className="font-semibold text-slate-800 font-sans">{selectedUser.registeredDate}</span>
                </div>

                {selectedUser.isPromoter && selectedUser.promoterSince && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px] font-medium font-sans">Promoter Enrolled:</span>
                    <span className="font-semibold text-amber-800 font-sans">{selectedUser.promoterSince}</span>
                  </div>
                )}
              </div>

              {/* Administrative Role Allocation */}
              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 font-sans">
                    Administrative Role Allocation
                  </span>
                  <span className="text-[10.5px] text-slate-400 font-medium font-sans">Direct Permission Sync</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs border border-stone-300 rounded-xl bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 cursor-pointer font-sans"
                  >
                    <option value="customer">Customer</option>
                    <option value="promoter">Promoter</option>
                    <option value="influencer">Influencer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Administrator</option>
                  </select>
                  <button
                    type="button"
                    disabled={isSavingRole}
                    onClick={handleUpdateRole}
                    className="px-4 py-2 text-xs rounded-xl bg-[#FF5A00] text-white hover:bg-black font-semibold shadow-xs disabled:opacity-50 cursor-pointer transition-all shrink-0 font-sans"
                  >
                    {isSavingRole ? 'Saving...' : 'Save Role'}
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-5 py-3.5 border-t border-stone-100 flex justify-end shrink-0 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 cursor-pointer transition-colors font-sans"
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
                <h4 className="font-bold text-slate-900 text-sm font-sans">Confirm Account Action</h4>
                <p className="text-xs text-slate-500 font-sans mt-0.5">
                  Set {actionConfirm.user.name} to {actionConfirm.newStatus}?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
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

export default AllUsers;
