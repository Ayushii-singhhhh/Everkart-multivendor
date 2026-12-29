// src/pages/admin/coupons/AdminCoupons.jsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Ticket,
  Plus,
  RefreshCw,
  Edit2,
  Power,
  Send,
  History,
  Copy,
  Check,
  X,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import couponService from '../../../services/couponService';
import { adminApi } from '../../../redux/admin/adminApi';
import {
  formatCouponOfferText,
  formatCouponDate,
  getCouponErrorMessage,
  mapCouponValidationErrors,
  normalizeCouponCode,
} from '../../../utils/couponUtils';
import { formatCurrency } from '../../../utils/formatters';
import { toast } from '../../../context/ToastContext';
import ShareCouponModal from '../../../components/coupons/ShareCouponModal';

const toLocalDatetimeInputValue = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const extractOwnerId = (owner) => {
  if (!owner || typeof owner !== 'object') return '';
  return String(owner.id?._id || owner.id || '');
};

const extractOwnerDisplay = (owner) => {
  if (!owner || !owner.role) {
    return { role: 'Admin', label: 'Platform / Admin' };
  }
  const roleLabel = owner.role.charAt(0).toUpperCase() + owner.role.slice(1);
  const name =
    owner.name ||
    owner.id?.companyName ||
    owner.id?.name ||
    owner.id?.email ||
    (extractOwnerId(owner) ? `#${extractOwnerId(owner).slice(-6)}` : '');
  return {
    role: roleLabel,
    label: name ? `${roleLabel}: ${name}` : roleLabel,
  };
};

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [page, setPage] = useState(1);
  const [isActiveFilter, setIsActiveFilter] = useState(''); // '' | 'true' | 'false'
  const [ownerRoleFilter, setOwnerRoleFilter] = useState(''); // '' | 'vendor' | 'influencer' | 'promoter'

  // Owner Pickers (cached on demand)
  const [ownerPools, setOwnerPools] = useState({ vendor: null, influencer: null, promoter: null });
  const [loadingOwnersFor, setLoadingOwnersFor] = useState('');

  // Row states
  const [copiedId, setCopiedId] = useState('');
  const [togglingId, setTogglingId] = useState('');

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    code: '',
    type: 'percentage',
    value: '10',
    usageLimit: '50',
    maxDiscount: '0',
    minOrderAmount: '0',
    expiresAt: '',
    ownerRole: '',
    ownerId: '',
  });
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createFieldErrors, setCreateFieldErrors] = useState({});

  // Edit Modal
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [editForm, setEditForm] = useState({
    usageLimit: '',
    isActive: true,
    expiresAt: '',
    minOrderAmount: '0',
    maxDiscount: '0',
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [editFieldErrors, setEditFieldErrors] = useState({});

  // Share Modal
  const [sharingCoupon, setSharingCoupon] = useState(null);

  // Usage Modal
  const [usageCoupon, setUsageCoupon] = useState(null);
  const [usageItems, setUsageItems] = useState([]);
  const [usagePagination, setUsagePagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [usagePage, setUsagePage] = useState(1);
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageError, setUsageError] = useState('');

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = { page, limit: 10 };
      if (isActiveFilter !== '') params.isActive = isActiveFilter;
      if (ownerRoleFilter !== '') params.ownerRole = ownerRoleFilter;

      const res = await couponService.getAdminCoupons(params);
      const data = res?.data || res || {};
      const items = Array.isArray(data.items) ? data.items : Array.isArray(data) ? data : [];
      const pag = data.pagination || { page, limit: 10, total: items.length, pages: 1 };

      setCoupons(items);
      setPagination({
        page: Number(pag.page || page),
        limit: Number(pag.limit || 10),
        total: Number(pag.total ?? items.length),
        pages: Math.max(1, Number(pag.pages || 1)),
      });
    } catch (err) {
      const msg = getCouponErrorMessage(err, 'Failed to load coupons.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, isActiveFilter, ownerRoleFilter]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const ensureOwnerPool = async (role) => {
    if (!role || ownerPools[role] !== null) return;
    setLoadingOwnersFor(role);
    try {
      let list = [];
      if (role === 'vendor') {
        const res = await adminApi.getVendors({ page: 1, limit: 100 });
        const raw = res?.data?.items || res?.data?.vendors || res?.data || res?.items || [];
        list = (Array.isArray(raw) ? raw : []).map((v) => ({
          id: String(v._id || v.id),
          label: `${v.companyName || v.vendorName || v.name || 'Vendor'} (${v.email || v._id})`,
        }));
      } else if (role === 'influencer') {
        const res = await adminApi.getInfluencers({ page: 1, limit: 100 });
        const raw = res?.data?.items || res?.data?.influencers || res?.data || res?.items || [];
        list = (Array.isArray(raw) ? raw : []).map((inf) => ({
          id: String(inf._id || inf.id),
          label: `${inf.name || inf.creatorName || 'Influencer'} (${inf.email || inf._id})`,
        }));
      } else if (role === 'promoter') {
        const res = await adminApi.getUsers({ page: 1, limit: 200 });
        const raw = res?.data?.items || res?.data?.users || res?.data || res?.items || [];
        list = (Array.isArray(raw) ? raw : [])
          .filter((u) => Boolean(u.isPromoter || String(u.role || '').toLowerCase() === 'promoter'))
          .map((u) => ({
            id: String(u._id || u.id),
            label: `${u.name || 'Promoter'} (${u.email || u._id})`,
          }));
      }
      setOwnerPools((prev) => ({ ...prev, [role]: list }));
    } catch (err) {
      toast.error(getCouponErrorMessage(err, `Failed to load ${role} list.`));
      setOwnerPools((prev) => ({ ...prev, [role]: [] }));
    } finally {
      setLoadingOwnersFor('');
    }
  };

  const handleCopyCode = async (coupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopiedId(coupon._id || coupon.code);
      toast.success(`Copied ${coupon.code}`);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      toast.error('Unable to copy code.');
    }
  };

  const handleToggleActive = async (coupon) => {
    const id = coupon._id || coupon.id;
    setTogglingId(id);
    try {
      await couponService.updateAdminCoupon(id, { isActive: !coupon.isActive });
      toast.success(`Coupon ${coupon.code} ${coupon.isActive ? 'disabled' : 'enabled'}.`);
      await loadCoupons();
    } catch (err) {
      toast.error(getCouponErrorMessage(err, 'Failed to update coupon status.'));
    } finally {
      setTogglingId('');
    }
  };

  // ---------------- CREATE HANDLERS ----------------
  const openCreateModal = () => {
    setCreateForm({
      code: '',
      type: 'percentage',
      value: '10',
      usageLimit: '50',
      maxDiscount: '0',
      minOrderAmount: '0',
      expiresAt: '',
      ownerRole: '',
      ownerId: '',
    });
    setCreateError('');
    setCreateFieldErrors({});
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    const errors = {};

    const trimmedCode = normalizeCouponCode(createForm.code);
    if (trimmedCode && !/^[A-Za-z0-9_-]{4,20}$/.test(trimmedCode)) {
      errors.code = 'Code must be 4-20 characters using letters, numbers, _ or -.';
    }

    const numVal = Number(createForm.value);
    if (createForm.type === 'percentage') {
      if (Number.isNaN(numVal) || numVal < 1 || numVal > 100) {
        errors.value = 'Percentage value must be between 1 and 100.';
      }
    } else if (Number.isNaN(numVal) || numVal < 1) {
      errors.value = 'Flat discount value must be at least ₹1.';
    }

    const limitNum = Number(createForm.usageLimit);
    if (!Number.isInteger(limitNum) || limitNum < 1) {
      errors.usageLimit = 'Usage limit must be a whole number >= 1.';
    }

    if (createForm.type === 'percentage' && createForm.maxDiscount !== '') {
      const maxD = Number(createForm.maxDiscount);
      if (Number.isNaN(maxD) || maxD < 0) {
        errors.maxDiscount = 'Max discount must be 0 or greater.';
      }
    }

    if (createForm.minOrderAmount !== '') {
      const minA = Number(createForm.minOrderAmount);
      if (Number.isNaN(minA) || minA < 0) {
        errors.minOrderAmount = 'Minimum order amount cannot be negative.';
      }
    }

    let expiresIso = null;
    if (createForm.expiresAt) {
      const dt = new Date(createForm.expiresAt);
      if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now()) {
        errors.expiresAt = 'Expiry date must be in the future.';
      } else {
        expiresIso = dt.toISOString();
      }
    }

    if (createForm.ownerRole && !String(createForm.ownerId || '').trim()) {
      errors['owner.id'] = `Please select or enter a ${createForm.ownerRole} ID.`;
    }

    if (Object.keys(errors).length > 0) {
      setCreateFieldErrors(errors);
      return;
    }

    const payload = {
      type: createForm.type,
      value: numVal,
      usageLimit: limitNum,
      minOrderAmount: Number(createForm.minOrderAmount || 0),
    };
    if (trimmedCode) payload.code = trimmedCode;
    if (createForm.type === 'percentage') {
      payload.maxDiscount = Number(createForm.maxDiscount || 0);
    }
    if (expiresIso) payload.expiresAt = expiresIso;
    if (createForm.ownerRole && createForm.ownerId.trim()) {
      payload.owner = {
        role: createForm.ownerRole,
        id: createForm.ownerId.trim(),
      };
    }

    setCreateSubmitting(true);
    try {
      const res = await couponService.createAdminCoupon(payload);
      toast.success(res?.message || 'Coupon created successfully.');
      setShowCreateModal(false);
      setPage(1);
      await loadCoupons();
    } catch (err) {
      const mapped = mapCouponValidationErrors(err);
      if (Object.keys(mapped).length > 0) setCreateFieldErrors(mapped);
      const msg = getCouponErrorMessage(err, 'Failed to create coupon.');
      setCreateError(msg);
    } finally {
      setCreateSubmitting(false);
    }
  };

  // ---------------- EDIT HANDLERS ----------------
  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setEditForm({
      usageLimit: String(coupon.usageLimit ?? 1),
      isActive: Boolean(coupon.isActive),
      expiresAt: toLocalDatetimeInputValue(coupon.expiresAt),
      minOrderAmount: String(coupon.minOrderAmount ?? 0),
      maxDiscount: String(coupon.maxDiscount ?? 0),
    });
    setEditError('');
    setEditFieldErrors({});
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingCoupon) return;
    setEditError('');
    const errors = {};

    const limitNum = Number(editForm.usageLimit);
    const usedCount = Number(editingCoupon.usedCount || 0);
    if (!Number.isInteger(limitNum) || limitNum < 1) {
      errors.usageLimit = 'Usage limit must be a whole number >= 1.';
    } else if (limitNum < usedCount) {
      errors.usageLimit = `New usageLimit (${limitNum}) cannot be lower than usedCount (${usedCount}).`;
    }

    let expiresIso = null;
    if (editForm.expiresAt) {
      const dt = new Date(editForm.expiresAt);
      if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now()) {
        errors.expiresAt = 'Expiry date must be in the future.';
      } else {
        expiresIso = dt.toISOString();
      }
    }

    if (Object.keys(errors).length > 0) {
      setEditFieldErrors(errors);
      return;
    }

    const payload = {
      usageLimit: limitNum,
      isActive: Boolean(editForm.isActive),
      minOrderAmount: Number(editForm.minOrderAmount || 0),
      expiresAt: expiresIso,
    };
    if (editingCoupon.type === 'percentage') {
      payload.maxDiscount = Number(editForm.maxDiscount || 0);
    }

    setEditSubmitting(true);
    try {
      const res = await couponService.updateAdminCoupon(editingCoupon._id || editingCoupon.id, payload);
      toast.success(res?.message || 'Coupon updated.');
      setEditingCoupon(null);
      await loadCoupons();
    } catch (err) {
      const mapped = mapCouponValidationErrors(err);
      if (Object.keys(mapped).length > 0) setEditFieldErrors(mapped);
      setEditError(getCouponErrorMessage(err, 'Failed to update coupon.'));
    } finally {
      setEditSubmitting(false);
    }
  };

  // ---------------- USAGE MODAL ----------------
  const fetchUsage = useCallback(async (couponId, targetPage = 1) => {
    setUsageLoading(true);
    setUsageError('');
    try {
      const res = await couponService.getAdminCouponUsage(couponId, { page: targetPage, limit: 10 });
      const data = res?.data || res || {};
      const items = Array.isArray(data.items) ? data.items : [];
      const pag = data.pagination || { page: targetPage, limit: 10, total: items.length, pages: 1 };
      setUsageItems(items);
      setUsagePagination({
        page: Number(pag.page || targetPage),
        limit: Number(pag.limit || 10),
        total: Number(pag.total ?? items.length),
        pages: Math.max(1, Number(pag.pages || 1)),
      });
    } catch (err) {
      setUsageError(getCouponErrorMessage(err, 'Failed to fetch usage history.'));
    } finally {
      setUsageLoading(false);
    }
  }, []);

  const openUsageModal = (coupon) => {
    setUsageCoupon(coupon);
    setUsagePage(1);
    setUsageItems([]);
    fetchUsage(coupon._id || coupon.id, 1);
  };

  const currentOwnerOptions = useMemo(() => {
    if (!createForm.ownerRole) return [];
    return ownerPools[createForm.ownerRole] || [];
  }, [createForm.ownerRole, ownerPools]);

  return (
    <div className="space-y-5 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#B7950B] font-bold block">
            Promotions & Discounts
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mt-0.5">
            <Ticket className="w-6 h-6 text-[#B7950B]" />
            <span>Coupons Management</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create coupons, assign to vendors/influencers/promoters, share with users, and audit usage history.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadCoupons}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-[#FF5A00] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#D4AF37]" />
            <span>Create Coupon</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <label className="font-semibold text-slate-600">Status:</label>
            <select
              value={isActiveFilter}
              onChange={(e) => {
                setIsActiveFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-slate-800 cursor-pointer"
            >
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="font-semibold text-slate-600">Owner Role:</label>
            <select
              value={ownerRoleFilter}
              onChange={(e) => {
                setOwnerRoleFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-slate-800 cursor-pointer"
            >
              <option value="">All Owners</option>
              <option value="vendor">Vendor</option>
              <option value="influencer">Influencer</option>
              <option value="promoter">Promoter</option>
            </select>
          </div>
        </div>

        <span className="text-xs font-mono text-slate-500">
          Total: <strong className="text-slate-900">{pagination.total}</strong> coupons
        </span>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadCoupons}
            className="px-3 py-1 rounded-lg bg-white border border-rose-200 font-semibold hover:bg-rose-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Coupons Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Value / Offer</th>
                <th className="py-3 px-4 text-center">Used / Limit</th>
                <th className="py-3 px-4">Expiry</th>
                <th className="py-3 px-4">Active Status</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && coupons.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#B7950B]" />
                    <span>Loading coupons...</span>
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center">
                    <Ticket className="w-9 h-9 text-stone-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-800">No coupons found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Adjust filters above or create a new coupon to get started.
                    </p>
                  </td>
                </tr>
              ) : (
                coupons.map((c) => {
                  const cid = c._id || c.id;
                  const ownerInfo = extractOwnerDisplay(c.owner);
                  const isToggling = togglingId === cid;

                  return (
                    <tr key={cid} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 bg-stone-100 border border-stone-200 px-2 py-0.5 rounded">
                            {c.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(c)}
                            title="Copy code"
                            className="p-1 text-slate-400 hover:text-slate-800 rounded cursor-pointer"
                          >
                            {copiedId === cid ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 capitalize font-semibold text-slate-700">
                        {c.type}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">
                          {c.type === 'percentage' ? `${c.value}%` : formatCurrency(c.value)}
                        </div>
                        <div className="text-[11px] text-slate-500">{formatCouponOfferText(c)}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800 tabular-nums">
                        {c.usedCount ?? 0} / {c.usageLimit}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {formatCouponDate(c.expiresAt, true)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            c.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {c.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-lg bg-stone-100 text-slate-700 font-medium text-[11px]">
                          {ownerInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Edit coupon"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(c)}
                            disabled={isToggling}
                            title={c.isActive ? 'Disable coupon' : 'Enable coupon'}
                            className={`p-1.5 rounded-lg cursor-pointer disabled:opacity-50 ${
                              c.isActive
                                ? 'text-amber-700 hover:bg-amber-50'
                                : 'text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {isToggling ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSharingCoupon(c)}
                            title="Share with users"
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openUsageModal(c)}
                            title="View usage history"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-stone-100 cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="px-4 py-3 border-t border-stone-100 flex items-center justify-between text-xs text-slate-600 bg-[#FAF9F7]">
            <span>
              Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.pages || loading}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ---------------- CREATE COUPON MODAL ---------------- */}
      {showCreateModal &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
            <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-stone-200 overflow-hidden my-auto">
              <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-[#FAF9F7]">
                <h3 className="text-sm font-bold text-slate-900">Create New Coupon</h3>
                <button
                  type="button"
                  onClick={() => !createSubmitting && setShowCreateModal(false)}
                  className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs">
                {createError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{createError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Coupon Code <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={createForm.code}
                      onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
                      placeholder="Auto 8-char if blank (e.g. SAVE10)"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white uppercase font-mono"
                    />
                    {createFieldErrors.code && (
                      <p className="text-[11px] text-rose-600 mt-1">{createFieldErrors.code}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Discount Type *
                    </label>
                    <select
                      value={createForm.type}
                      onChange={(e) => setCreateForm({ ...createForm, type: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white cursor-pointer"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="flat">Flat (₹)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {createForm.type === 'percentage' ? 'Discount Percentage (1-100) *' : 'Flat Discount (₹ >= 1) *'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={createForm.type === 'percentage' ? 100 : undefined}
                      value={createForm.value}
                      onChange={(e) => setCreateForm({ ...createForm, value: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                      required
                    />
                    {createFieldErrors.value && (
                      <p className="text-[11px] text-rose-600 mt-1">{createFieldErrors.value}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Usage Limit *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={createForm.usageLimit}
                      onChange={(e) => setCreateForm({ ...createForm, usageLimit: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                      required
                    />
                    {createFieldErrors.usageLimit && (
                      <p className="text-[11px] text-rose-600 mt-1">{createFieldErrors.usageLimit}</p>
                    )}
                  </div>

                  {createForm.type === 'percentage' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Max Discount Cap (₹, 0 = no cap)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={createForm.maxDiscount}
                        onChange={(e) => setCreateForm({ ...createForm, maxDiscount: e.target.value })}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                      />
                      {createFieldErrors.maxDiscount && (
                        <p className="text-[11px] text-rose-600 mt-1">{createFieldErrors.maxDiscount}</p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Min Order Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={createForm.minOrderAmount}
                      onChange={(e) => setCreateForm({ ...createForm, minOrderAmount: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    />
                    {createFieldErrors.minOrderAmount && (
                      <p className="text-[11px] text-rose-600 mt-1">{createFieldErrors.minOrderAmount}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Expires At <span className="text-slate-400 font-normal">(Optional, future)</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={createForm.expiresAt}
                      onChange={(e) => setCreateForm({ ...createForm, expiresAt: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    />
                    {createFieldErrors.expiresAt && (
                      <p className="text-[11px] text-rose-600 mt-1">{createFieldErrors.expiresAt}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Assign Owner
                    </label>
                    <select
                      value={createForm.ownerRole}
                      onChange={(e) => {
                        const role = e.target.value;
                        setCreateForm({ ...createForm, ownerRole: role, ownerId: '' });
                        if (role) ensureOwnerPool(role);
                      }}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white cursor-pointer"
                    >
                      <option value="">None (Admin shares directly)</option>
                      <option value="vendor">Vendor</option>
                      <option value="influencer">Influencer</option>
                      <option value="promoter">Promoter (User ID)</option>
                    </select>
                  </div>
                </div>

                {createForm.ownerRole && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 capitalize">
                      Select {createForm.ownerRole}{' '}
                      {createForm.ownerRole === 'promoter' ? '(User Account)' : ''} *
                    </label>
                    {loadingOwnersFor === createForm.ownerRole ? (
                      <div className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Loading {createForm.ownerRole}s...</span>
                      </div>
                    ) : currentOwnerOptions.length > 0 ? (
                      <select
                        value={createForm.ownerId}
                        onChange={(e) => setCreateForm({ ...createForm, ownerId: e.target.value })}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white cursor-pointer"
                        required
                      >
                        <option value="">Select a {createForm.ownerRole}</option>
                        {currentOwnerOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={createForm.ownerId}
                        onChange={(e) => setCreateForm({ ...createForm, ownerId: e.target.value })}
                        placeholder={`Enter ${createForm.ownerRole} MongoDB ObjectId`}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white font-mono"
                        required
                      />
                    )}
                    {(createFieldErrors['owner.id'] || createFieldErrors.owner) && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {createFieldErrors['owner.id'] || createFieldErrors.owner}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={createSubmitting}
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createSubmitting}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-[#FF5A00] hover:bg-black text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {createSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Creating...</span>
                      </>
                    ) : (
                      <span>Create Coupon</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ---------------- EDIT COUPON MODAL ---------------- */}
      {editingCoupon &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-stone-200 overflow-hidden my-auto">
              <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-[#FAF9F7]">
                <h3 className="text-sm font-bold text-slate-900">
                  Edit Coupon <span className="font-mono">{editingCoupon.code}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => !editSubmitting && setEditingCoupon(null)}
                  className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-5 space-y-4 text-xs">
                {editError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{editError}</span>
                  </div>
                )}

                {/* Read-only identity fields */}
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 grid grid-cols-2 gap-2.5 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Code (Locked)</span>
                    <span className="font-mono font-bold text-slate-900">{editingCoupon.code}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Type &amp; Value (Locked)</span>
                    <span className="font-bold text-slate-900 capitalize">
                      {editingCoupon.type}:{' '}
                      {editingCoupon.type === 'percentage'
                        ? `${editingCoupon.value}%`
                        : formatCurrency(editingCoupon.value)}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block">Owner (Locked)</span>
                    <span className="font-semibold text-slate-800">
                      {extractOwnerDisplay(editingCoupon.owner).label}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Usage Limit (used: {editingCoupon.usedCount ?? 0})
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={editForm.usageLimit}
                      onChange={(e) => setEditForm({ ...editForm, usageLimit: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                      required
                    />
                    {editFieldErrors.usageLimit && (
                      <p className="text-[11px] text-rose-600 mt-1">{editFieldErrors.usageLimit}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Min Order Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editForm.minOrderAmount}
                      onChange={(e) => setEditForm({ ...editForm, minOrderAmount: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    />
                  </div>

                  {editingCoupon.type === 'percentage' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Max Discount Cap (₹, 0 = no cap)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editForm.maxDiscount}
                        onChange={(e) => setEditForm({ ...editForm, maxDiscount: e.target.value })}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Expires At
                    </label>
                    <input
                      type="datetime-local"
                      value={editForm.expiresAt}
                      onChange={(e) => setEditForm({ ...editForm, expiresAt: e.target.value })}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    />
                    {editFieldErrors.expiresAt && (
                      <p className="text-[11px] text-rose-600 mt-1">{editFieldErrors.expiresAt}</p>
                    )}
                  </div>
                </div>

                <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={editForm.isActive}
                    onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                    className="rounded border-stone-300"
                  />
                  <span>Coupon is Active</span>
                </label>

                <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={editSubmitting}
                    onClick={() => setEditingCoupon(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-[#FF5A00] hover:bg-black text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {editSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Changes</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ---------------- USAGE HISTORY MODAL ---------------- */}
      {usageCoupon &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-stone-200 overflow-hidden my-auto">
              <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-[#FAF9F7]">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Usage History • <span className="font-mono">{usageCoupon.code}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {usageCoupon.usedCount ?? 0} of {usageCoupon.usageLimit} uses recorded
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUsageCoupon(null)}
                  className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                {usageError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{usageError}</span>
                  </div>
                )}

                <div className="border border-stone-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="py-2.5 px-3">Customer</th>
                        <th className="py-2.5 px-3">Order ID</th>
                        <th className="py-2.5 px-3 text-right">Discount</th>
                        <th className="py-2.5 px-3 text-right">Used On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {usageLoading ? (
                        <tr>
                          <td colSpan="4" className="py-10 text-center text-slate-400">
                            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1" />
                            Loading usage records...
                          </td>
                        </tr>
                      ) : usageItems.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="py-10 text-center text-slate-400">
                            No redemptions recorded for this coupon yet.
                          </td>
                        </tr>
                      ) : (
                        usageItems.map((u) => (
                          <tr key={u._id} className="hover:bg-stone-50">
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-900">
                                {u.userId?.name || 'Customer'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {u.userId?.email || '—'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-700">
                              {u.orderId?._id || u.orderId || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums">
                              {formatCurrency(u.discount || 0)}
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-500">
                              {formatCouponDate(u.createdAt, true)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {usagePagination.pages > 1 && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-500">
                      Page {usagePagination.page} of {usagePagination.pages}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={usagePage <= 1 || usageLoading}
                        onClick={() => {
                          const next = Math.max(1, usagePage - 1);
                          setUsagePage(next);
                          fetchUsage(usageCoupon._id || usageCoupon.id, next);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={usagePage >= usagePagination.pages || usageLoading}
                        onClick={() => {
                          const next = Math.min(usagePagination.pages, usagePage + 1);
                          setUsagePage(next);
                          fetchUsage(usageCoupon._id || usageCoupon.id, next);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ---------------- SHARE COUPON MODAL ---------------- */}
      <ShareCouponModal
        isOpen={Boolean(sharingCoupon)}
        coupon={sharingCoupon}
        onClose={() => setSharingCoupon(null)}
        onShare={(id, payload) => couponService.shareAdminCoupon(id, payload)}
      />
    </div>
  );
}
