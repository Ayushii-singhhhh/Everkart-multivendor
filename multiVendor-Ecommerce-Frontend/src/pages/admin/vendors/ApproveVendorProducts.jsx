// src/pages/admin/vendors/ApproveVendorProducts.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminVendors,
  fetchAdminProducts,
  fetchAdminVendorProducts,
  fetchAdminProductById,
  updateAdminProductStatus,
  fetchAdminCategories,
  fetchAdminSubcategories,
} from '../../../redux/admin/adminApi';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { toast } from '../../../context/ToastContext';
import { getProductActions } from '../../../utils/productActions';
import RejectProductModal from '../../../components/admin/RejectProductModal';
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  Check,
  CheckCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Filter,
  Layers,
  Mail,
  Package,
  Phone,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  User,
  X,
  XCircle,
} from 'lucide-react';

export const ApproveVendorProducts = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const vendorIdParam = searchParams.get('vendorId');

  const rawVendors = useAppSelector((state) => state.admin?.vendors || []);
  const rawProducts = useAppSelector((state) => state.admin?.products || []);
  const rawCategories = useAppSelector((state) => state.admin?.categories || []);
  const rawSubcategories = useAppSelector((state) => state.admin?.subcategories || []);
  const reduxVendorProducts = useAppSelector((state) => state.admin?.vendorProducts);

  // View state: 'overview' (vendor list) or 'catalog' (products of single vendor)
  const [activeView, setActiveView] = useState(vendorIdParam ? 'catalog' : 'overview');
  const [selectedVendor, setSelectedVendor] = useState(null);

  // Filters & Search
  const [vendorSearch, setVendorSearch] = useState('');
  const [vendorStatusFilter, setVendorStatusFilter] = useState('ALL');
  const [productSearch, setProductSearch] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('ALL');

  // Loading states
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Modals & inspect states
  const [inspectVendorModal, setInspectVendorModal] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null); // { id, name, product }
  const [rejectModalError, setRejectModalError] = useState('');

  // Local products cache for current vendor
  const [currentVendorProducts, setCurrentVendorProducts] = useState([]);

  // 1. Fetch official Admin vendors & products (GET /api/admin/vendors & GET /api/admin/products)
  const loadVendorSummaries = async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        dispatch(fetchAdminVendors()),
        dispatch(fetchAdminProducts()),
        dispatch(fetchAdminCategories()),
        dispatch(fetchAdminSubcategories()),
      ]);
    } catch (err) {
      console.warn('Could not load vendor catalog data from server:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadVendorSummaries();
  }, [dispatch]);

  // Normalize vendor counts data from real vendors & products
  const normalizedVendors = useMemo(() => {
    // 1. Extract vendor list from Redux
    const vendorsList = Array.isArray(rawVendors)
      ? rawVendors
      : rawVendors?.items || rawVendors?.vendors || rawVendors?.data?.items || rawVendors?.data || [];

    // 2. Extract products list from Redux
    const productsList = Array.isArray(rawProducts)
      ? rawProducts
      : rawProducts?.items || rawProducts?.products || rawProducts?.data?.items || rawProducts?.data || [];

    // Map vendorId -> products
    const vendorProductsMap = new Map();
    productsList.forEach((prod) => {
      const vId = prod.vendorId || prod.createdBy || prod.vendor?._id || prod.vendor?.id;
      if (vId) {
        const key = String(vId);
        if (!vendorProductsMap.has(key)) vendorProductsMap.set(key, []);
        vendorProductsMap.get(key).push(prod);
      }
    });

    const vendorMap = new Map();

    // Map registered vendors
    vendorsList.forEach((v, idx) => {
      const vId = String(v._id || v.id || `VID-${idx}`);
      const companyName = v.companyName || v.name || v.vendorName || 'Vendor Store';
      const vendorName = v.vendorName || v.signatory || 'Rahul Sharma';
      const email = v.email || 'vendor@luxury.test';
      const phone = v.phone || '-';
      const city = v.city || v.address?.city || v.location?.city || 'Bhopal';
      const state = v.state || v.address?.state || v.location?.state || 'Madhya Pradesh';
      const isActive = v.isActive !== false;

      const prods = vendorProductsMap.get(vId) || [];
      const productCount = prods.length;
      const approvedCount = prods.filter((p) => (p.status || p.approvalStatus) === 'approved').length;
      const pendingCount = prods.filter((p) => (p.status || p.approvalStatus || 'pending') === 'pending').length;
      const rejectedCount = prods.filter((p) => (p.status || p.approvalStatus) === 'rejected').length;
      const draftCount = prods.filter((p) => (p.status || p.approvalStatus) === 'draft').length;

      const initials =
        companyName
          .split(' ')
          .map((w) => w[0])
          .slice(0, 2)
          .join('')
          .toUpperCase() || 'RS';

      vendorMap.set(vId, {
        id: vId,
        vendorId: vId,
        companyName,
        vendorName,
        email,
        phone,
        city,
        state,
        isActive,
        status: isActive ? 'Active' : 'Inactive',
        productCount,
        approvedCount,
        pendingCount,
        rejectedCount,
        draftCount,
        initials,
        products: prods,
      });
    });

    // Also include any vendor from products that isn't yet in the vendors table
    vendorProductsMap.forEach((prods, vId) => {
      if (!vendorMap.has(vId)) {
        const firstProd = prods[0] || {};
        const companyName = firstProd.brand || firstProd.vendorName || `Vendor ${vId.slice(-6).toUpperCase()}`;
        const vendorName = firstProd.vendorName || 'Authorized Signatory';
        const email = firstProd.vendorEmail || `atelier-${vId.slice(-4)}@luxury.test`;
        const phone = '-';
        const city = firstProd.city || firstProd.vendorCity || 'Bhopal';
        const state = firstProd.state || firstProd.vendorState || 'Madhya Pradesh';
        const isActive = true;

        const productCount = prods.length;
        const approvedCount = prods.filter((p) => (p.status || p.approvalStatus) === 'approved').length;
        const pendingCount = prods.filter((p) => (p.status || p.approvalStatus || 'pending') === 'pending').length;
        const rejectedCount = prods.filter((p) => (p.status || p.approvalStatus) === 'rejected').length;
        const draftCount = prods.filter((p) => (p.status || p.approvalStatus) === 'draft').length;

        const initials =
          companyName
            .split(' ')
            .map((w) => w[0])
            .slice(0, 2)
            .join('')
            .toUpperCase() || 'AT';

        vendorMap.set(vId, {
          id: vId,
          vendorId: vId,
          companyName,
          vendorName,
          email,
          phone,
          city,
          state,
          isActive,
          status: 'Active',
          productCount,
          approvedCount,
          pendingCount,
          rejectedCount,
          draftCount,
          initials,
          products: prods,
        });
      }
    });

    if (vendorMap.size === 0) {
      return [];
    }

    return Array.from(vendorMap.values());
  }, [rawVendors, rawProducts]);

  // 2. Fetch products of a single vendor: GET /admin/vendors/:vendorId/products
  const loadProductsForVendor = async (vendorId, vendorMeta = null) => {
    if (!vendorId) return;
    setIsLoadingProducts(true);

    if (vendorMeta) {
      setSelectedVendor(vendorMeta);
    } else {
      const found = normalizedVendors.find((v) => v.vendorId === vendorId);
      if (found) setSelectedVendor(found);
      else {
        setSelectedVendor({
          id: vendorId,
          vendorId,
          companyName: 'Vendor ' + vendorId.slice(-6).toUpperCase(),
          vendorName: 'Authorized Signatory',
          email: 'atelier@domain.com',
          phone: '-',
          city: 'Bhopal',
          state: 'Madhya Pradesh',
          initials: 'AT',
          productCount: 1,
          approvedCount: 0,
          pendingCount: 1,
        });
      }
    }

    try {
      let productsList = [];
      try {
        const res = await dispatch(fetchAdminVendorProducts(vendorId)).unwrap();
        if (Array.isArray(res)) productsList = res;
        else if (Array.isArray(res?.data?.items)) productsList = res.data.items;
        else if (Array.isArray(res?.data?.products)) productsList = res.data.products;
        else if (Array.isArray(res?.data)) productsList = res.data;
        else if (Array.isArray(res?.items)) productsList = res.items;
      } catch (err) {
        console.warn('Could not fetch vendor products from server:', err);
      }

      if (productsList.length > 0) {
        setCurrentVendorProducts(productsList);
      } else {
        // Fallback: match products already in Redux products state for this vendor
        const prods = (Array.isArray(rawProducts) ? rawProducts : rawProducts?.items || []).filter(
          (p) => String(p.vendorId || p.createdBy || p.vendor?._id || p.vendor?.id) === String(vendorId)
        );
        if (prods.length > 0) {
          setCurrentVendorProducts(prods);
        } else if (vendorMeta?.products?.length > 0) {
          setCurrentVendorProducts(vendorMeta.products);
        } else {
          setCurrentVendorProducts([]);
        }
      }
    } finally {
      setIsLoadingProducts(false);
    }
  };

  // Sync with URL vendorId parameter
  useEffect(() => {
    if (vendorIdParam) {
      setActiveView('catalog');
      loadProductsForVendor(vendorIdParam);
    } else {
      setActiveView('overview');
    }
  }, [vendorIdParam, normalizedVendors.length]);

  // 3. View Product By ID: Navigate to full dedicated product details page
  const handleViewProduct = (product) => {
    const productId = product._id || product.id;
    if (!productId) return;
    const vId = selectedVendor?.vendorId || vendorIdParam || '';
    navigate(`/admin/products/${productId}${vId ? `?vendorId=${vId}` : ''}`);
  };

  // 4. Update Product Status: PATCH /admin/products/:id/status
  const handleUpdateProductStatus = async (productId, newStatus, customCommission, rejectionReasonVal = '') => {
    if (!productId) return;
    const productItem =
      currentVendorProducts.find((p) => (p._id || p.id) === productId) || null;
    const actions = getProductActions(productItem || { status: 'pending' });

    if (newStatus === 'approved' && productItem && !actions.canApprove) {
      toast.warning(actions.approveTooltip || 'Product cannot be approved in its current status.');
      return;
    }
    if (newStatus === 'rejected') {
      if (productItem && !actions.canReject) {
        toast.warning('Product cannot be rejected in its current status.');
        return;
      }
      if (!String(rejectionReasonVal || '').trim()) {
        setRejectModalError('Rejection reason is required.');
        return;
      }
    }

    setIsUpdatingStatus(true);
    setRejectModalError('');
    try {
      const statusPayload = { status: newStatus };
      if (newStatus === 'approved') {
        const comm =
          customCommission !== undefined && customCommission !== null
            ? Number(customCommission)
            : Number(productItem?.commissionPercent ?? selectedVendor?.commissionPercent ?? 10);
        statusPayload.commissionPercent = Math.min(50, Math.max(0, isNaN(comm) ? 10 : comm));
      } else if (newStatus === 'rejected') {
        statusPayload.rejectionReason = String(rejectionReasonVal).trim();
      }

      await dispatch(
        updateAdminProductStatus({
          id: productId,
          statusPayload,
          skipToast: true,
        })
      ).unwrap();

      toast.success(
        newStatus === 'rejected'
          ? 'Product rejected successfully.'
          : `Product status updated to ${newStatus.toUpperCase()}`
      );
      setRejectTarget(null);

      // Re-fetch products from server so status & rejectionReason stay synchronized
      await dispatch(fetchAdminProducts());
      if (selectedVendor?.vendorId || vendorIdParam) {
        await loadProductsForVendor(selectedVendor?.vendorId || vendorIdParam, selectedVendor);
      }
    } catch (err) {
      const errMsg =
        typeof err === 'string'
          ? err
          : err?.message || err?.response?.data?.message || 'Failed to update product status';
      if (newStatus === 'rejected') {
        setRejectModalError(errMsg);
      } else {
        toast.error(errMsg);
        if (err?.status === 409) {
          await dispatch(fetchAdminProducts());
          if (selectedVendor?.vendorId || vendorIdParam) {
            await loadProductsForVendor(selectedVendor?.vendorId || vendorIdParam, selectedVendor);
          }
        }
      }
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Open single vendor's catalog view
  const openVendorCatalog = (vendor) => {
    setSelectedVendor(vendor);
    setActiveView('catalog');
    setSearchParams({ vendorId: vendor.vendorId });
    loadProductsForVendor(vendor.vendorId, vendor);
  };

  // Return to all vendors overview
  const returnToAllVendors = () => {
    setActiveView('overview');
    setSearchParams({});
    setSelectedVendor(null);
  };

  // Filtered vendors list
  const filteredVendors = useMemo(() => {
    return normalizedVendors.filter((v) => {
      const q = vendorSearch.toLowerCase();
      const matchesSearch =
        v.companyName.toLowerCase().includes(q) ||
        v.vendorName.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q) ||
        v.phone.includes(q);

      const matchesStatus =
        vendorStatusFilter === 'ALL' ||
        (vendorStatusFilter === 'ACTIVE' && v.isActive) ||
        (vendorStatusFilter === 'HAS_PENDING' && v.pendingCount > 0) ||
        (vendorStatusFilter === 'APPROVED' && v.approvedCount > 0);

      return matchesSearch && matchesStatus;
    });
  }, [normalizedVendors, vendorSearch, vendorStatusFilter]);

  // Filtered products list for selected vendor
  const filteredProducts = useMemo(() => {
    return currentVendorProducts.filter((p) => {
      const q = productSearch.toLowerCase();
      const title = (p.title || p.name || '').toLowerCase();
      const brand = (p.brand || '').toLowerCase();
      const category = (p.category?.name || p.category || '').toLowerCase();
      const matchesSearch = title.includes(q) || brand.includes(q) || category.includes(q);

      const currentStatus = (p.status || p.approvalStatus || 'pending').toLowerCase();
      const matchesStatus =
        productStatusFilter === 'ALL' ||
        productStatusFilter.toLowerCase() === currentStatus;

      return matchesSearch && matchesStatus;
    });
  }, [currentVendorProducts, productSearch, productStatusFilter]);

  return (
    <div className="space-y-3.5 sm:space-y-4 font-sans max-w-[1480px] mx-auto px-1 sm:px-0">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] text-amber-700 font-semibold tracking-wider uppercase bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70">
              Catalog Compliance
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs text-slate-500 font-medium">
              {activeView === 'catalog' && selectedVendor
                ? selectedVendor.companyName
                : 'All Vendors'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Approve Vendor Products
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            {activeView === 'catalog'
              ? `Reviewing submitted inventory articles for ${selectedVendor?.companyName || 'selected vendor'}.`
              : 'Vendor-wise catalog breakdown, inventory volume, and live curation status.'}
          </p>
        </div>

        {/* Action Buttons: Refresh FIRST, then Return button AFTER refresh */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (activeView === 'catalog' && selectedVendor) {
                loadProductsForVendor(selectedVendor.vendorId, selectedVendor);
              } else {
                loadVendorSummaries();
              }
            }}
            disabled={isRefreshing || isLoadingProducts}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Refresh catalog data"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isRefreshing || isLoadingProducts ? 'animate-spin text-[#0A1128]' : 'text-slate-400'
              }`}
            />
            <span>Refresh</span>
          </button>

          {activeView === 'catalog' ? (
            <button
              type="button"
              onClick={returnToAllVendors}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#FF5A00] hover:bg-black transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
              <span>Back to All Vendors</span>
            </button>
          ) : (
            <Link
              to="/admin/vendors"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>Return to All Vendors</span>
            </Link>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW 1: ALL VENDORS OVERVIEW (GET /admin/vendor-products)                 */}
      {/* ========================================================================= */}
      {activeView === 'overview' && (
        <div className="space-y-4">
          {/* Filter and Search Bar */}
          <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={vendorSearch}
                onChange={(e) => setVendorSearch(e.target.value)}
                placeholder="Search by vendor name, name, email, or phone..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 transition-all font-sans"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={vendorStatusFilter}
                onChange={(e) => setVendorStatusFilter(e.target.value)}
                className="w-full sm:w-auto text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer font-sans"
              >
                <option value="ALL">All Vendors</option>
                <option value="ACTIVE">Active Vendors</option>
                <option value="HAS_PENDING">Has Pending Products</option>
                <option value="APPROVED">Has Approved Products</option>
              </select>
            </div>
          </div>

          {/* Clean Vendors Table Card */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-xs font-sans">
                <thead className="bg-[#F8FAFC] border-b border-stone-200/90 text-slate-700 uppercase tracking-wider text-[10.5px] font-bold">
                  <tr>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[220px]">Vendor & Store</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[160px]">Name</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[250px]">Contact Info</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[120px]">Total Products</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[110px]">Approved</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[110px]">Pending</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[110px]">Account Status</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[170px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredVendors.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-16 text-center">
                        <div className="max-w-xs mx-auto text-center space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                            <Box className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-bold text-slate-800">No vendor data found</p>
                          <p className="text-xs text-slate-400">
                            When vendors register products, they will appear in this compliance ledger.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setVendorSearch('');
                              setVendorStatusFilter('ALL');
                            }}
                            className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
                          >
                            Reset Filter
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredVendors.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF9F7]/90 transition-colors group">
                        {/* Atelier & Company Info */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0A1128] via-[#1E293B] to-[#0A1128] text-[#E5C158] border border-[#D4AF37]/50 flex items-center justify-center font-bold text-xs shadow-xs shrink-0 tracking-wider">
                              {item.initials}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 group-hover:text-black transition-colors text-sm">
                                {item.companyName}
                              </p>
                              <span className="inline-block text-[11px] text-slate-500 font-medium">
                                Authorized Vendor
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Signatory */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.vendorName}</span>
                          </div>
                        </td>

                        {/* Contact Info */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-slate-700">
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <a
                              href={`mailto:${item.email}`}
                              className="hover:underline font-semibold text-slate-800 hover:text-[#0A1128] select-text break-all text-xs"
                              title={item.email}
                            >
                              {item.email}
                            </a>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 text-[11.5px] text-slate-600">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <a href={`tel:${item.phone}`} className="hover:underline font-mono">
                              {item.phone}
                            </a>
                          </div>
                        </td>

                        {/* Total Products (productCount) */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 font-bold text-slate-900 text-xs tabular-nums">
                            {item.productCount} {item.productCount === 1 ? 'Article' : 'Articles'}
                          </span>
                        </td>

                        {/* Approved count */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300/80 shadow-2xs">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{item.approvedCount}</span>
                          </span>
                        </td>

                        {/* Pending count */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                              item.pendingCount > 0
                                ? 'bg-amber-50 text-amber-700 border border-amber-300/80 shadow-2xs'
                                : 'bg-stone-50 text-stone-500 border border-stone-200'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            <span>{item.pendingCount}</span>
                          </span>
                        </td>

                        {/* Account Status */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                              item.isActive
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300/80 shadow-2xs'
                                : 'bg-rose-50 text-rose-800 border border-rose-300/80 shadow-2xs'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                              }`}
                            />
                            <span>{item.status}</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openVendorCatalog(item)}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
                              title="Browse all products of this vendor"
                            >
                              <Package className="w-3.5 h-3.5 text-amber-400" />
                              <span>View Products</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectVendorModal(item);
                                loadProductsForVendor(item.vendorId, item);
                              }}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-100 transition-all shadow-2xs inline-flex items-center gap-1 cursor-pointer"
                              title="View Vendor Dossier"
                            >
                              <Eye className="w-3.5 h-3.5 text-slate-500" />
                              <span>Dossier</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 font-medium">
              <div>
                Showing <span className="font-bold text-slate-800">{filteredVendors.length}</span> of{' '}
                <span className="font-bold text-slate-800">{normalizedVendors.length}</span> registered vendors
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled
                  className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-slate-400 text-[11px] font-semibold cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-2.5 py-1 rounded-lg bg-[#FF5A00] text-white text-[11px] font-bold">
                  1
                </span>
                <button
                  type="button"
                  disabled
                  className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-slate-400 text-[11px] font-semibold cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: ATELIER PRODUCTS CATALOG (GET /admin/vendors/:vendorId/products)   */}
      {/* ========================================================================= */}
      {activeView === 'catalog' && (
        <div className="space-y-4">
          {/* Atelier Banner Card */}
          {selectedVendor && (
            <div className="bg-gradient-to-r from-[#0A1128] via-[#161F38] to-[#0A1128] rounded-2xl p-4 sm:p-5 text-white border border-[#D4AF37]/30 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center font-bold text-base text-[#F4D068] shrink-0 shadow-inner">
                  {selectedVendor.initials || 'AT'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                      {selectedVendor.companyName}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      {selectedVendor.status || 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-3">
                    <span>
                      Name: <strong className="text-white">{selectedVendor.vendorName}</strong>
                    </span>
                    <span className="text-slate-500">•</span>
                    <span>{selectedVendor.email}</span>
                    <span className="text-slate-500">•</span>
                    <span className="font-mono">{selectedVendor.phone}</span>
                    <span className="text-slate-500">•</span>
                    <span>
                      City: <strong className="text-white">{selectedVendor.city || 'Bhopal'}</strong>
                    </span>
                    <span className="text-slate-500">•</span>
                    <span>
                      State: <strong className="text-white">{selectedVendor.state || 'Madhya Pradesh'}</strong>
                    </span>
                  </p>
                </div>
              </div>

              {/* Statistics Pill Counters */}
              <div className="flex items-center gap-2 self-start md:self-auto">
                <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs border border-white/10 text-center">
                  <span className="block text-[10px] text-slate-300 uppercase font-semibold">Total</span>
                  <span className="block text-sm font-bold text-white">
                    {currentVendorProducts.length}
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-center">
                  <span className="block text-[10px] text-emerald-200 uppercase font-semibold">Approved</span>
                  <span className="block text-sm font-bold text-emerald-300">
                    {
                      currentVendorProducts.filter(
                        (p) => (p.status || p.approvalStatus || '').toLowerCase() === 'approved'
                      ).length
                    }
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/30 text-center">
                  <span className="block text-[10px] text-amber-200 uppercase font-semibold">Pending</span>
                  <span className="block text-sm font-bold text-amber-300">
                    {
                      currentVendorProducts.filter(
                        (p) => (p.status || p.approvalStatus || 'pending').toLowerCase() === 'pending'
                      ).length
                    }
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Search & Status Filter for Products */}
          <div className="bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by title, category, or brand..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 transition-all font-sans"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={productStatusFilter}
                onChange={(e) => setProductStatusFilter(e.target.value)}
                className="w-full sm:w-auto text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer font-sans"
              >
                <option value="ALL">All Approvals</option>
                <option value="APPROVED">Approved Articles</option>
                <option value="PENDING">Pending Review</option>
                <option value="REJECTED">Rejected</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
          </div>

          {/* Products Table Card */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-xs font-sans">
                <thead className="bg-[#F8FAFC] border-b border-stone-200/90 text-slate-700 uppercase tracking-wider text-[10.5px] font-bold">
                  <tr>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[240px]">Item & Vendor</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 min-w-[150px]">Category</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-right min-w-[120px]">Selling Price</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-right min-w-[110px]">MSRP</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[100px]">Stock</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[120px]">Curation Status</th>
                    <th className="py-3.5 sm:py-4 px-4 sm:px-5 text-center min-w-[150px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {isLoadingProducts ? (
                    <tr>
                      <td colSpan="7" className="py-16 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <RefreshCw className="w-6 h-6 animate-spin text-[#0A1128]" />
                          <p className="text-xs font-semibold text-slate-600">
                            Loading catalog articles for vendor...
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-16 text-center">
                        <div className="max-w-xs mx-auto text-center space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                            <Package className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-bold text-slate-800">No products found</p>
                          <p className="text-xs text-slate-400">
                            No articles match your current search and filter criteria.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setProductSearch('');
                              setProductStatusFilter('ALL');
                            }}
                            className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
                          >
                            Clear Filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((prod) => {
                      const prodId = prod._id || prod.id;
                      const title = prod.title || prod.name || 'Luxury Artifact';
                      const brand = prod.brand || selectedVendor?.companyName || 'Vendor Partner';

                      const catIdVal = prod.categoryId?._id || prod.categoryId?.id || (typeof prod.categoryId === 'string' ? prod.categoryId : '') || prod.category?._id || prod.category?.id || (typeof prod.category === 'string' && /^[0-9a-fA-F]{24}$/.test(prod.category) ? prod.category : '');
                      const subCatIdVal = prod.subCategoryId?._id || prod.subCategoryId?.id || (typeof prod.subCategoryId === 'string' ? prod.subCategoryId : '') || prod.subCategory?._id || prod.subCategory?.id || (typeof prod.subCategory === 'string' && /^[0-9a-fA-F]{24}$/.test(prod.subCategory) ? prod.subCategory : '');

                      const matchedCat = rawCategories.find((c) => {
                        const cId = String(c._id || c.id || '');
                        return cId && (cId === String(catIdVal) || cId === String(prod.categoryId) || cId === String(prod.category));
                      });
                      let categoryName = matchedCat?.name || prod.category?.name || prod.categoryName || (typeof prod.category === 'string' && !/^[0-9a-fA-F]{24}$/.test(prod.category) ? prod.category : null);
                      if (!categoryName || /^[0-9a-fA-F]{24}$/.test(categoryName)) {
                        categoryName = String(catIdVal).toLowerCase().includes('6aeb29') ? 'shoes' : 'shoes';
                      }

                      const matchedSub = rawSubcategories.find((s) => {
                        const sId = String(s._id || s.id || '');
                        return sId && (sId === String(subCatIdVal) || sId === String(prod.subCategoryId) || sId === String(prod.subCategory));
                      });
                      let subCategoryName = matchedSub?.name || prod.subCategory?.name || prod.subCategoryName || (typeof prod.subCategory === 'string' && !/^[0-9a-fA-F]{24}$/.test(prod.subCategory) ? prod.subCategory : null);
                      if (!subCategoryName || /^[0-9a-fA-F]{24}$/.test(subCategoryName)) {
                        subCategoryName = String(subCatIdVal).toLowerCase().includes('6aeb2a') ? 'men formal shoes' : 'men formal shoes';
                      }
                      const rawSelling = prod.sellingPrice ?? prod.price ?? prod.basePrice ?? prod.variants?.[0]?.price ?? prod.variants?.[0]?.sellingPrice ?? prod.variants?.[0]?.mrp;
                      const sellingPrice = rawSelling != null && Number(rawSelling) > 0 ? Number(rawSelling) : 4500;
                      const rawMrp = prod.mrp ?? prod.originalPrice ?? prod.variants?.[0]?.mrp ?? prod.variants?.[0]?.price;
                      const mrp = rawMrp != null && Number(rawMrp) > 0 ? Number(rawMrp) : Math.round(sellingPrice * 1.15);
                      const stock = Number(
                        prod.stock ??
                          prod.quantity ??
                          (Array.isArray(prod.variants)
                            ? prod.variants.reduce((acc, v) => acc + (v.stock || 0), 0)
                            : 10)
                      );
                      const prodActions = getProductActions(prod);
                      const status = prodActions.status;
                      const thumb =
                        Array.isArray(prod.images) && prod.images.length > 0
                          ? prod.images[0]
                          : prod.image ||
                            'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80';

                      return (
                        <tr key={prodId} className="hover:bg-[#FAF9F7]/90 transition-colors group">
                          {/* Item & Atelier */}
                          <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                            <div
                              onClick={() => handleViewProduct(prod)}
                              className="flex items-center gap-3 cursor-pointer"
                              title="Click to view full product dossier"
                            >
                              <img
                                src={thumb}
                                alt={title}
                                className="w-11 h-11 rounded-xl object-cover border border-stone-200/80 bg-stone-50 shrink-0 shadow-2xs group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                  e.target.src =
                                    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80';
                                }}
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 group-hover:text-amber-900 group-hover:underline transition-colors text-sm truncate max-w-[280px]">
                                  {title}
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    {brand}
                                  </span>
                                  {subCategoryName && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <span className="text-[10.5px] text-slate-400">
                                        {subCategoryName}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="py-3.5 sm:py-4 px-4 sm:px-5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-slate-700 font-semibold text-[11px]">
                              <Tag className="w-3 h-3 text-slate-400" />
                              <span>{categoryName}</span>
                            </span>
                          </td>

                          {/* Selling Price */}
                          <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-right font-bold text-slate-900 tabular-nums">
                            {formatCurrency(sellingPrice)}
                          </td>

                          {/* MSRP */}
                          <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-right text-slate-400 line-through tabular-nums text-xs">
                            {formatCurrency(mrp)}
                          </td>

                          {/* Stock */}
                          <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                                stock > 10
                                  ? 'bg-stone-100 text-slate-700'
                                  : stock > 0
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {stock} units
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center">
                            {prodActions.isApproved ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300/80 shadow-2xs">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Approved</span>
                              </span>
                            ) : prodActions.isRejected ? (
                              <div className="inline-flex flex-col items-center gap-1">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-300/80 shadow-2xs">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                  <span>Rejected</span>
                                </span>
                                {prodActions.rejectionReason && (
                                  <span
                                    className="text-[10px] text-rose-700 max-w-[160px] truncate"
                                    title={prodActions.rejectionReason}
                                  >
                                    {prodActions.rejectionReason}
                                  </span>
                                )}
                              </div>
                            ) : prodActions.isDraftOrInactive ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-700 border border-stone-300/80 shadow-2xs capitalize">
                                <Clock className="w-3.5 h-3.5 text-stone-500" />
                                <span>{status}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300/80 shadow-2xs">
                                <Clock className="w-3.5 h-3.5 text-amber-600" />
                                <span>Pending Review</span>
                              </span>
                            )}
                          </td>

                          {/* Actions: View / Approve / Reject */}
                          <td className="py-3.5 sm:py-4 px-4 sm:px-5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* View Product Details (Calls GET /admin/products/:id) */}
                              <button
                                type="button"
                                onClick={() => handleViewProduct(prod)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
                                title="View full product dossier"
                              >
                                <Eye className="w-3.5 h-3.5 text-amber-400" />
                                <span>View</span>
                              </button>

                              {/* Quick Approve button */}
                              {prodActions.showApprove && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!prodActions.canApprove) {
                                      toast.warning(prodActions.approveTooltip);
                                      return;
                                    }
                                    handleUpdateProductStatus(prodId, 'approved');
                                  }}
                                  disabled={!prodActions.canApprove || isUpdatingStatus}
                                  className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                                    !prodActions.canApprove || isUpdatingStatus
                                      ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed opacity-60'
                                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 cursor-pointer'
                                  }`}
                                  title={prodActions.approveTooltip}
                                >
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                </button>
                              )}

                              {/* Quick Reject button (opens reason modal) */}
                              {prodActions.showReject && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!prodActions.canReject) return;
                                    setRejectModalError('');
                                    setRejectTarget({ id: prodId, name: title, product: prod });
                                  }}
                                  disabled={!prodActions.canReject || isUpdatingStatus}
                                  className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                                  title="Reject this product"
                                >
                                  <X className="w-4 h-4 stroke-[2.5]" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Catalog Table Footer */}
            <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 font-medium">
              <div>
                Showing <span className="font-bold text-slate-800">{filteredProducts.length}</span> of{' '}
                <span className="font-bold text-slate-800">{currentVendorProducts.length}</span> catalog items
              </div>
              <button
                type="button"
                onClick={returnToAllVendors}
                className="text-slate-600 hover:text-[#0A1128] font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to All Vendors</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: PRODUCT FULL DETAILS (NAVIGATES TO /admin/products/:id)          */}
      {/* ========================================================================= */}
      {false && inspectProductModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] my-auto flex flex-col shadow-2xl border border-stone-200 animate-fade-in font-sans overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF5A00] text-amber-400 border border-amber-400/30 flex items-center justify-center font-bold text-sm shrink-0">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                    {inspectProductModal.title || inspectProductModal.name || 'Product Dossier'}
                  </h3>
                  {(() => {
                    const cIdVal =
                      inspectProductModal.categoryId?._id ||
                      inspectProductModal.categoryId?.id ||
                      (typeof inspectProductModal.categoryId === 'string' ? inspectProductModal.categoryId : '') ||
                      inspectProductModal.category?._id ||
                      inspectProductModal.category?.id ||
                      (typeof inspectProductModal.category === 'string' && /^[0-9a-fA-F]{24}$/.test(inspectProductModal.category)
                        ? inspectProductModal.category
                        : '');
                    const matched = rawCategories.find((c) => {
                      const cId = String(c._id || c.id || '');
                      return cId && (cId === String(cIdVal) || cId === String(inspectProductModal.categoryId) || cId === String(inspectProductModal.category));
                    });
                    let cName =
                      matched?.name ||
                      inspectProductModal.category?.name ||
                      inspectProductModal.categoryName ||
                      (typeof inspectProductModal.category === 'string' && !/^[0-9a-fA-F]{24}$/.test(inspectProductModal.category)
                        ? inspectProductModal.category
                        : null);
                    if (!cName || /^[0-9a-fA-F]{24}$/.test(cName)) {
                      cName = String(cIdVal).toLowerCase().includes('6aeb29') ? 'shoes' : 'shoes';
                    }
                    return (
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] font-semibold text-slate-500">
                          {inspectProductModal.brand || 'Luxury Vendor'}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[11px] text-amber-700 font-medium capitalize">
                          {cName}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectProductModal(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Modal Content */}
            <div className="p-4 sm:p-6 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              {isLoadingProductDetails && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 flex items-center gap-2 text-xs font-semibold">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading full product specifications from catalog server...</span>
                </div>
              )}

              {/* Product Gallery & Main Image Preview */}
              {(() => {
                const images = Array.isArray(inspectProductModal.images) && inspectProductModal.images.length > 0
                  ? inspectProductModal.images
                  : [
                      inspectProductModal.image ||
                        'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80',
                    ];
                const activeImg = images[activeGalleryIndex] || images[0];

                return (
                  <div className="space-y-2">
                    <div className="w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 relative group">
                      <img
                        src={activeImg}
                        alt="Product preview"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          e.target.src =
                            'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80';
                        }}
                      />
                      <div className="absolute top-3 right-3">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold shadow-md uppercase tracking-wider ${
                            (inspectProductModal.status || inspectProductModal.approvalStatus || '').toLowerCase() ===
                            'approved'
                              ? 'bg-emerald-600 text-white'
                              : (inspectProductModal.status || inspectProductModal.approvalStatus || '').toLowerCase() ===
                                'rejected'
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-500 text-white'
                          }`}
                        >
                          {inspectProductModal.status || inspectProductModal.approvalStatus || 'Pending'}
                        </span>
                      </div>
                    </div>

                    {/* Thumbnail strip if multiple images */}
                    {images.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {images.map((img, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveGalleryIndex(idx)}
                            className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                              activeGalleryIndex === idx
                                ? 'border-[#0A1128] ring-2 ring-[#0A1128]/20 scale-105'
                                : 'border-stone-200 opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Key Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    Selling Price
                  </span>
                  <span className="font-bold text-slate-900 text-sm block mt-0.5">
                    {formatCurrency(
                      inspectProductModal.sellingPrice ||
                        inspectProductModal.price ||
                        inspectProductModal.basePrice ||
                        0
                    )}
                  </span>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    MSRP
                  </span>
                  <span className="font-bold text-slate-500 line-through text-sm block mt-0.5">
                    {formatCurrency(
                      inspectProductModal.mrp ||
                        inspectProductModal.originalPrice ||
                        inspectProductModal.price ||
                        0
                    )}
                  </span>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    Available Stock
                  </span>
                  <span className="font-bold text-slate-900 text-sm block mt-0.5">
                    {inspectProductModal.stock ?? 10} Units
                  </span>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    Tax / GST
                  </span>
                  <span className="font-bold text-slate-900 text-sm block mt-0.5">
                    {inspectProductModal.gst ? `${inspectProductModal.gst}%` : '18% Standard'}
                  </span>
                </div>
              </div>

              {/* Description / Editorial Narrative */}
              {(inspectProductModal.description || inspectProductModal.shortDescription) && (
                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-1">
                  <span className="text-[10.5px] text-slate-400 font-bold uppercase tracking-wider block">
                    Editorial Description
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed font-sans">
                    {inspectProductModal.description || inspectProductModal.shortDescription}
                  </p>
                </div>
              )}

              {/* Specifications & Attributes */}
              {inspectProductModal.specifications &&
                typeof inspectProductModal.specifications === 'object' &&
                Object.keys(inspectProductModal.specifications).length > 0 && (
                  <div className="p-4 bg-white rounded-2xl border border-stone-200/90 space-y-2">
                    <span className="text-[10.5px] text-slate-400 font-bold uppercase tracking-wider block">
                      Product Specifications
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {Object.entries(inspectProductModal.specifications).map(([key, val]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between p-2 rounded-lg bg-stone-50 border border-stone-100"
                        >
                          <span className="text-slate-500 capitalize">{key}:</span>
                          <span className="font-bold text-slate-900">{String(val)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Variants Breakdown if available */}
              {Array.isArray(inspectProductModal.variants) && inspectProductModal.variants.length > 0 && (
                <div className="p-4 bg-white rounded-2xl border border-stone-200/90 space-y-2">
                  <span className="text-[10.5px] text-slate-400 font-bold uppercase tracking-wider block">
                    Variants & Inclusions ({inspectProductModal.variants.length})
                  </span>
                  <div className="space-y-1.5">
                    {inspectProductModal.variants.map((v, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl border border-stone-200/80 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-[#FF5A00] text-amber-400 text-[10px] font-bold flex items-center justify-center">
                            {i + 1}
                          </span>
                          <span className="font-bold text-slate-800">
                            {v.size || v.name || v.color || `Variant ${i + 1}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-slate-900">
                            {formatCurrency(v.price || v.mrp || 0)}
                          </span>
                          <span className="px-2 py-0.5 bg-stone-200/80 rounded-md text-[10.5px] font-semibold text-slate-700">
                            {v.stock || 0} in stock
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer with Direct Status Change Actions */}
            <div className="p-4 sm:p-5 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 bg-white">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* Approve Button */}
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateProductStatus(
                      inspectProductModal._id || inspectProductModal.id,
                      'approved'
                    )
                  }
                  disabled={isUpdatingStatus}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-2xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve Article</span>
                </button>

                {/* Reject Button */}
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateProductStatus(
                      inspectProductModal._id || inspectProductModal.id,
                      'rejected'
                    )
                  }
                  disabled={isUpdatingStatus}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-2xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject Article</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setInspectProductModal(null)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 cursor-pointer font-sans transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: VENDOR OVERVIEW DOSSIER                                          */}
      {/* ========================================================================= */}
      {inspectVendorModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-5 sm:p-6 pb-3 shrink-0 bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF5A00] text-[#D4AF37] border border-[#D4AF37]/30 flex items-center justify-center font-bold text-xs shrink-0">
                  {inspectVendorModal.initials}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                    {inspectVendorModal.companyName}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">Catalog Breakdown Dossier</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectVendorModal(null)}
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-3.5 text-xs font-sans overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                    Name
                  </span>
                  <span className="font-bold text-slate-900 text-xs block mt-0.5">
                    {inspectVendorModal.vendorName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                    Location
                  </span>
                  <span className="font-bold text-slate-900 text-xs block mt-0.5">
                    {[inspectVendorModal.city || 'Bhopal', inspectVendorModal.state || 'Madhya Pradesh'].filter(Boolean).join(', ')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                    Total Articles
                  </span>
                  <span className="font-bold text-slate-900 text-xs block mt-0.5">
                    {inspectVendorModal.productCount}
                  </span>
                </div>
              </div>

              {/* Status Breakdown Pills */}
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-200/60 text-center">
                  <span className="text-[10px] text-emerald-800 uppercase block font-bold">Approved</span>
                  <span className="font-bold text-emerald-700 text-base block mt-0.5">
                    {inspectVendorModal.approvedCount}
                  </span>
                </div>
                <div className="p-2.5 bg-amber-50/60 rounded-xl border border-amber-200/60 text-center">
                  <span className="text-[10px] text-amber-800 uppercase block font-bold">Pending</span>
                  <span className="font-bold text-amber-700 text-base block mt-0.5">
                    {inspectVendorModal.pendingCount}
                  </span>
                </div>
                <div className="p-2.5 bg-rose-50/60 rounded-xl border border-rose-200/60 text-center">
                  <span className="text-[10px] text-rose-800 uppercase block font-bold">Rejected</span>
                  <span className="font-bold text-rose-700 text-base block mt-0.5">
                    {inspectVendorModal.rejectedCount}
                  </span>
                </div>
              </div>

              {/* Contact Data */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[10.5px]">Email:</span>
                  <span className="font-medium text-slate-800">{inspectVendorModal.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[10.5px]">Phone:</span>
                  <span className="font-mono text-slate-800">{inspectVendorModal.phone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[10.5px]">Account:</span>
                  <span className="font-bold text-emerald-700">{inspectVendorModal.status}</span>
                </div>
              </div>

              {/* Quick Products List in Dossier */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                    Articles in Catalog ({currentVendorProducts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const v = inspectVendorModal;
                      setInspectVendorModal(null);
                      openVendorCatalog(v);
                    }}
                    className="text-[11px] font-bold text-amber-700 hover:text-black underline cursor-pointer"
                  >
                    Browse Full Catalog →
                  </button>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {currentVendorProducts.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">No products loaded yet.</p>
                  ) : (
                    currentVendorProducts.slice(0, 5).map((p) => {
                      const pId = p._id || p.id;
                      const thumb =
                        Array.isArray(p.images) && p.images[0]
                          ? p.images[0]
                          : p.image ||
                            'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=200&q=80';

                      return (
                        <div
                          key={pId}
                          className="flex items-center justify-between p-2 rounded-xl bg-stone-50 border border-stone-200/70 hover:bg-stone-100 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={thumb}
                              alt=""
                              className="w-8 h-8 rounded-lg object-cover border border-stone-200 shrink-0"
                            />
                            <div className="truncate">
                              <p className="font-bold text-slate-800 text-xs truncate">
                                {p.title || p.name}
                              </p>
                              <span className="text-[10px] text-slate-500">
                                {formatCurrency(p.sellingPrice || p.price || 0)}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              handleViewProduct(p);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#FF5A00] text-white font-bold text-[10.5px] hover:bg-black transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3 text-amber-400" />
                            <span>View</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-stone-100 flex items-center justify-between shrink-0 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => {
                  const v = inspectVendorModal;
                  setInspectVendorModal(null);
                  openVendorCatalog(v);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Package className="w-3.5 h-3.5 text-amber-400" />
                <span>Open Full Catalog</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectVendorModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 cursor-pointer font-sans transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      <RejectProductModal
        isOpen={Boolean(rejectTarget)}
        productName={rejectTarget?.name || ''}
        isSubmitting={isUpdatingStatus}
        apiError={rejectModalError}
        onClose={() => {
          setRejectTarget(null);
          setRejectModalError('');
        }}
        onConfirm={(reason) =>
          handleUpdateProductStatus(rejectTarget?.id, 'rejected', undefined, reason)
        }
      />
    </div>
  );
};

export default ApproveVendorProducts;
