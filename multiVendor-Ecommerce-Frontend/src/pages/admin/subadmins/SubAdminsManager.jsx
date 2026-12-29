// src/pages/admin/subadmins/SubAdminsManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminSubadmins,
  createAdminSubadmin,
  updateAdminSubadmin,
  deleteAdminSubadmin,
  fetchAdminSubadminById,
} from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';
import Input from '../../../components/ui/Input';
import {
  ShieldCheck,
  UserPlus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Key,
  Mail,
  Phone,
  User,
  X,
  AlertTriangle,
  Lock,
  Copy,
  Check,
  CheckCircle2,
  Calendar,
  Sparkles,
  Shield,
  Layers,
} from 'lucide-react';

export const SubAdminsManager = () => {
  const dispatch = useAppDispatch();
  const rawSubadmins = useAppSelector((state) => state.admin?.subadmins || []);
  const isActionLoading = useAppSelector((state) => state.admin?.loading || false);

  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSubadmin, setEditingSubadmin] = useState(null);
  const [viewingSubadmin, setViewingSubadmin] = useState(null);
  const [deletingSubadmin, setDeletingSubadmin] = useState(null);

  // Create form state
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [createShowPassword, setCreateShowPassword] = useState(false);
  const [createErrors, setCreateErrors] = useState({});
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

  // Edit / Force Password Reset form state
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    password: '', // Optional forced new password
  });
  const [editShowPassword, setEditShowPassword] = useState(false);
  const [editErrors, setEditErrors] = useState({});
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Password mask preview for table items
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  // Load subadmins strictly from API
  const loadSubadmins = async () => {
    setIsRefreshing(true);
    try {
      await dispatch(fetchAdminSubadmins()).unwrap();
    } catch (err) {
      console.warn('Could not fetch subadmins from API:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    try {
      // Clear any legacy local mock entries
      localStorage.removeItem('vendora_local_subadmins');
    } catch {}
    loadSubadmins();
  }, [dispatch]);

  // Normalize sub-admins list strictly from API data (no mock / no local storage)
  const normalizedSubadmins = useMemo(() => {
    let list = [];
    if (Array.isArray(rawSubadmins) && rawSubadmins.length > 0) {
      list = rawSubadmins;
    } else if (rawSubadmins?.items && Array.isArray(rawSubadmins.items)) {
      list = rawSubadmins.items;
    } else if (rawSubadmins?.subadmins && Array.isArray(rawSubadmins.subadmins)) {
      list = rawSubadmins.subadmins;
    } else if (rawSubadmins?.data && Array.isArray(rawSubadmins.data)) {
      list = rawSubadmins.data;
    }

    return list.map((item, idx) => ({
      _id: item._id || item.id || `subadmin-${idx + 1}`,
      id: item._id || item.id || `subadmin-${idx + 1}`,
      name: item.name || 'Staff Member',
      email: item.email || '',
      phone: item.phone || item.contact || 'Not provided',
      role: item.role || 'SUB_ADMIN',
      status: item.status || (item.isActive !== false ? 'Active' : 'Inactive'),
      createdAt: (() => {
        if (!item.createdAt) return '-';
        const d = new Date(item.createdAt);
        return !isNaN(d.getTime())
          ? d.toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : '-';
      })(),
      lastLogin: (() => {
        if (!item.lastLogin) return 'Never';
        const d = new Date(item.lastLogin);
        return !isNaN(d.getTime())
          ? d.toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : item.lastLogin || 'Never';
      })(),
      initialPassword: item.password || item.initialPassword || null,
    }));
  }, [rawSubadmins]);

  // Filtered by search query
  const filteredSubadmins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return normalizedSubadmins;
    return normalizedSubadmins.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phone && s.phone.toLowerCase().includes(q))
    );
  }, [normalizedSubadmins, searchQuery]);

  // Helper to generate a random strong temporary password
  const generateRandomPassword = (targetForm = 'create') => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let pass = '';
    for (let i = 0; i < 10; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (targetForm === 'create') {
      setCreateForm((prev) => ({ ...prev, password: pass }));
      setCreateShowPassword(true);
    } else {
      setEditForm((prev) => ({ ...prev, password: pass }));
      setEditShowPassword(true);
    }
  };

  // Validate create form (Joi match: name 2-60 chars, valid email, required password, 10-digit phone)
  const validateCreate = () => {
    const errs = {};
    if (!createForm.name || createForm.name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    } else if (createForm.name.trim().length > 60) {
      errs.name = 'Full name cannot exceed 60 characters.';
    }

    if (!createForm.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) {
      errs.email = 'Please provide a valid official email address.';
    }

    if (!createForm.password || createForm.password.length < 6) {
      errs.password = 'Initial password is required (minimum 6 characters).';
    }

    if (createForm.phone && createForm.phone.trim()) {
      const digitsOnly = createForm.phone.replace(/\D/g, '');
      if (digitsOnly.length !== 10) {
        errs.phone = 'Mobile number must be exactly 10 digits.';
      }
    }

    setCreateErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Handle Create Sub-Admin (POST /admin/create-subadmins)
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!validateCreate()) return;

    setIsSubmittingCreate(true);
    try {
      const payload = {
        name: createForm.name.trim(),
        email: createForm.email.trim().toLowerCase(),
        password: createForm.password,
      };
      if (createForm.phone && createForm.phone.trim()) {
        payload.phone = createForm.phone.trim();
      }

      await dispatch(createAdminSubadmin(payload)).unwrap();
      toast.success(`Sub-Admin ${payload.name} created successfully! Initial password provisioned.`);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', password: '', phone: '' });
      loadSubadmins();
    } catch (err) {
      const errStr = typeof err === 'string' ? err : err?.message || 'Failed to create sub-admin on server.';
      toast.error(errStr, 'Creation Failed');
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (subadmin) => {
    setEditingSubadmin(subadmin);
    setEditForm({
      name: subadmin.name || '',
      phone: subadmin.phone === 'Not provided' ? '' : subadmin.phone || '',
      password: '',
    });
    setEditErrors({});
  };

  // Handle Edit / Reset Password (PATCH /admin/update-subadmins/:id)
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingSubadmin) return;

    const errs = {};
    if (editForm.name && editForm.name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (editForm.password && editForm.password.length < 6) {
      errs.password = 'New password must be at least 6 characters.';
    }
    if (editForm.phone && editForm.phone.trim()) {
      const digitsOnly = editForm.phone.replace(/\D/g, '');
      if (digitsOnly.length !== 10) {
        errs.phone = 'Mobile number must be exactly 10 digits.';
      }
    }
    if (Object.keys(errs).length > 0) {
      setEditErrors(errs);
      return;
    }

    setIsSubmittingEdit(true);
    try {
      const payload = {};
      if (editForm.name && editForm.name.trim()) payload.name = editForm.name.trim();
      if (editForm.phone !== undefined) payload.phone = editForm.phone.trim();
      if (editForm.password && editForm.password.trim()) payload.password = editForm.password.trim();

      await dispatch(updateAdminSubadmin({ id: editingSubadmin.id, data: payload })).unwrap();
      toast.success(`Sub-admin ${editingSubadmin.name} updated successfully.`);
      setEditingSubadmin(null);
      loadSubadmins();
    } catch (err) {
      const errStr = typeof err === 'string' ? err : err?.message || 'Failed to update sub-admin on server.';
      toast.error(errStr, 'Update Failed');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Handle Delete Sub-Admin (DELETE /admin/delete-subadmins/:id)
  const handleDeleteConfirm = async () => {
    if (!deletingSubadmin) return;
    try {
      await dispatch(deleteAdminSubadmin(deletingSubadmin.id)).unwrap();
      toast.success(`Sub-admin ${deletingSubadmin.name} account deleted.`);
      setDeletingSubadmin(null);
      loadSubadmins();
    } catch (err) {
      const errStr = typeof err === 'string' ? err : err?.message || 'Failed to delete sub-admin on server.';
      toast.error(errStr, 'Deletion Failed');
      setDeletingSubadmin(null);
    }
  };

  // Copy temporary password or email to clipboard
  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.info('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto px-1 sm:px-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] text-amber-700 font-semibold tracking-wider uppercase bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70">
              Staff Management
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs text-slate-500 font-medium">Operations & Support Team</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Sub-Admin Operations & Staff Roster
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Manage staff accounts, assign administrative privileges, and reset access credentials.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={loadSubadmins}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateForm({ name: '', email: '', password: '', phone: '' });
              setCreateErrors({});
              setShowCreateModal(true);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-amber-400" />
            <span>+ Provision Sub-Admin</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Sub-Admins</p>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{normalizedSubadmins.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Staff</p>
          <p className="text-xl sm:text-2xl font-bold text-emerald-600 mt-1">
            {normalizedSubadmins.filter((s) => s.status === 'Active').length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Access Scope</p>
          <p className="text-xs font-bold text-[#875E0A] mt-2 bg-[#FAF3E0] px-2 py-1 rounded-lg inline-block border border-[#D4AF37]/40">
            Operations Sub-Admin
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Governance</p>
          <p className="text-xs font-bold text-slate-700 mt-2 flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            <span>Super Admin Control</span>
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sub-admin by name, email, or phone..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 transition-all font-sans"
          />
        </div>
        <div className="text-xs font-semibold text-slate-400 hidden sm:block">
          Showing {filteredSubadmins.length} of {normalizedSubadmins.length} Staff Members
        </div>
      </div>

      {/* Sub-Admins Table Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] overflow-hidden font-sans">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-xs font-sans">
            <thead className="bg-[#F8FAFC] border-b border-stone-200/90 text-slate-700 uppercase tracking-wider text-[10.5px] font-bold">
              <tr>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[240px]">Sub-Admin Staff</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[220px]">Login Email</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[150px]">Phone Number</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[130px]">Enrolled Date</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[110px]">Account Status</th>
                <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[180px]">Administrative Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-sans">
              {filteredSubadmins.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center">
                    <div className="max-w-xs mx-auto text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                        <Shield className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No sub-admins found</p>
                      <p className="text-xs text-slate-400">
                        Click "+ Provision Sub-Admin" to grant restricted administrative privileges.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSubadmins.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#FAF9F7]/90 transition-colors">
                    <td className="py-3.5 px-4 sm:px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#FF5A00] text-amber-400 border border-amber-400/30 flex items-center justify-center font-bold text-xs shrink-0">
                          {sub.name
                            .split(' ')
                            .map((w) => w[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-sm font-sans truncate">{sub.name}</p>
                          <p className="text-[11px] font-mono text-slate-400 truncate">ID: {sub.id}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 sm:px-5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-800 text-xs truncate">{sub.email}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(sub.email, `email-${sub.id}`)}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                          title="Copy Email"
                        >
                          {copiedId === `email-${sub.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 sm:px-5 text-slate-600 font-mono text-xs">
                      {sub.phone}
                    </td>

                    <td className="py-3.5 px-4 sm:px-5 text-slate-500 text-xs">
                      {sub.createdAt}
                    </td>

                    <td className="py-3.5 px-4 sm:px-5 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{sub.status}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 sm:px-5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingSubadmin(sub)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-stone-100 transition-colors cursor-pointer"
                          title="View Dossier"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(sub)}
                          className="p-1.5 rounded-lg text-amber-700 hover:text-amber-900 hover:bg-amber-50 transition-colors cursor-pointer"
                          title="Edit Details / Reset Password"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSubadmin(sub)}
                          className="p-1.5 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete Sub-Admin"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: PROVISION SUB-ADMIN (POST /admin/create-subadmins)               */}
      {/* ========================================================================= */}
      {showCreateModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF5A00] text-amber-400 border border-amber-400/30 flex items-center justify-center font-bold text-sm shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                    Provision New Sub-Admin
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Create an authorized staff account with administrative privileges
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Body */}
            <form id="create-subadmin-form" onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              {/* Full Name */}
              <Input
                label="Full Name"
                required
                name="name"
                placeholder="e.g. Vikram Malhotra"
                value={createForm.name}
                onChange={(e) => {
                  setCreateForm({ ...createForm, name: e.target.value });
                  if (createErrors.name) setCreateErrors({ ...createErrors, name: '' });
                }}
                leftIcon={User}
                maxLength={60}
                error={createErrors.name}
                helperText="Between 2 and 60 characters"
                variant="light"
              />

              {/* Email Address */}
              <Input
                label="Official Email Address"
                required
                type="email"
                name="email"
                placeholder="e.g. vikram@starchainlabs.in"
                value={createForm.email}
                onChange={(e) => {
                  setCreateForm({ ...createForm, email: e.target.value });
                  if (createErrors.email) setCreateErrors({ ...createErrors, email: '' });
                }}
                leftIcon={Mail}
                validation="email"
                error={createErrors.email}
                helperText="Used as administrator login username"
                variant="light"
              />

              {/* Password */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">
                    Initial Password <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => generateRandomPassword('create')}
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Generate Strong Password</span>
                  </button>
                </div>
                <Input
                  type="password"
                  name="password"
                  placeholder="Enter initial password for sub-admin..."
                  value={createForm.password}
                  onChange={(e) => {
                    setCreateForm({ ...createForm, password: e.target.value });
                    if (createErrors.password) setCreateErrors({ ...createErrors, password: '' });
                  }}
                  leftIcon={Lock}
                  required
                  error={createErrors.password}
                  helperText="The staff member will use this initial password to sign in."
                  variant="light"
                />
              </div>

              {/* Phone (Optional with 10-digit validation) */}
              <Input
                label="Contact Phone Number"
                name="phone"
                type="tel"
                validation="phone"
                placeholder="e.g. 9820112345"
                value={createForm.phone}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setCreateForm({ ...createForm, phone: digitsOnly });
                  if (createErrors.phone) setCreateErrors({ ...createErrors, phone: '' });
                }}
                leftIcon={Phone}
                error={createErrors.phone}
                helperText="Optional • Exactly 10-digit mobile number"
                variant="light"
              />
            </form>

            {/* Actions */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-subadmin-form"
                disabled={isSubmittingCreate}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
              >
                {isSubmittingCreate ? 'Provisioning...' : 'Provision Sub-Admin'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT & FORCE PASSWORD RESET (PATCH /admin/update-subadmins/:id)  */}
      {/* ========================================================================= */}
      {editingSubadmin && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm shrink-0">
                  <Edit2 className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                    Update Sub-Admin Details
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Manage details and force password reset for {editingSubadmin.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSubadmin(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form id="edit-subadmin-form" onSubmit={handleEditSubmit} className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              <Input
                label="Full Name"
                required
                name="name"
                placeholder="e.g. Vikram Malhotra"
                value={editForm.name}
                onChange={(e) => {
                  setEditForm({ ...editForm, name: e.target.value });
                  if (editErrors.name) setEditErrors({ ...editErrors, name: '' });
                }}
                leftIcon={User}
                maxLength={60}
                error={editErrors.name}
                variant="light"
              />

              <Input
                label="Contact Phone Number"
                name="phone"
                type="tel"
                validation="phone"
                placeholder="e.g. 9820112345"
                value={editForm.phone}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setEditForm({ ...editForm, phone: digitsOnly });
                  if (editErrors.phone) setEditErrors({ ...editErrors, phone: '' });
                }}
                leftIcon={Phone}
                error={editErrors.phone}
                helperText="Optional • Exactly 10-digit mobile number"
                variant="light"
              />

              {/* Force Password Reset section */}
              <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-amber-700" />
                    <span className="font-bold text-amber-950 text-xs">Reset Staff Password</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => generateRandomPassword('edit')}
                    className="text-[10.5px] font-bold text-amber-800 hover:underline cursor-pointer"
                  >
                    Generate Random
                  </button>
                </div>
                <p className="text-[11px] text-amber-800/80 leading-relaxed">
                  If the staff member is locked out, you can set a new password below. Leave blank to keep existing password unchanged.
                </p>
                <Input
                  type="password"
                  name="edit-password"
                  placeholder="Enter new password (min 6 characters)..."
                  value={editForm.password}
                  onChange={(e) => {
                    setEditForm({ ...editForm, password: e.target.value });
                    if (editErrors.password) setEditErrors({ ...editErrors, password: '' });
                  }}
                  leftIcon={Lock}
                  error={editErrors.password}
                  variant="light"
                />
              </div>
            </form>

            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingSubadmin(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-subadmin-form"
                disabled={isSubmittingEdit}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isSubmittingEdit ? 'Saving...' : 'Save Updates'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: VIEW SUB-ADMIN DOSSIER (GET /admin/subadmins/:id)                */}
      {/* ========================================================================= */}
      {viewingSubadmin && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF5A00] text-amber-400 border border-amber-400/30 flex items-center justify-center font-bold text-sm shrink-0">
                  {viewingSubadmin.name
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight font-sans">
                    {viewingSubadmin.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.2 rounded border border-amber-200">
                      SUB_ADMIN
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span className="text-[11px] font-semibold text-emerald-600">Active</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingSubadmin(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs font-sans overflow-y-auto flex-1">
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Record ID:</span>
                  <span className="font-mono font-bold text-slate-900">{viewingSubadmin.id}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Official Email:</span>
                  <span className="font-semibold text-slate-900">{viewingSubadmin.email}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Contact Phone:</span>
                  <span className="font-mono text-slate-800">{viewingSubadmin.phone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Enrolled On:</span>
                  <span className="font-semibold text-slate-800">{viewingSubadmin.createdAt}</span>
                </div>
              </div>

              {/* Permissions scope */}
              <div className="p-3.5 bg-[#FAF9F7] rounded-xl border border-stone-200 space-y-1.5">
                <span className="font-bold text-slate-800 block text-xs">Assigned Permission Scope</span>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Authorized operations staff member with delegated administrative access to platform management features.
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-stone-100 bg-white flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewingSubadmin(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: DELETE CONFIRMATION (DELETE /admin/subadmins/:id)                */}
      {/* ========================================================================= */}
      {deletingSubadmin && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Delete Sub-Admin Account</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Permanently revoke administrative access for <span className="font-bold text-slate-800">{deletingSubadmin.name}</span>?
                </p>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 bg-stone-50 p-2.5 rounded-xl border border-stone-200">
              This action is immediate. The sub-admin's login token and permissions will be terminated immediately.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSubadmin(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shadow-xs"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default SubAdminsManager;

