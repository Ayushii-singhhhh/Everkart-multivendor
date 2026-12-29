// src/pages/admin/shipments/ProductShipments.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminShipments,
  createAdminShipment,
  updateAdminShipmentStatus,
  cancelAdminShipment,
  fetchAdminWarehouse,
} from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit2,
  ExternalLink,
  Eye,
  Filter,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';

export const ProductShipments = () => {
  const dispatch = useAppDispatch();
  const rawShipments = useAppSelector((state) => state.admin?.shipments || []);
  const rawWarehouse = useAppSelector((state) => state.admin?.warehouse || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingShipment, setEditingShipment] = useState(null);
  const [viewingShipment, setViewingShipment] = useState(null);
  const [cancellingShipment, setCancellingShipment] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Create Shipment Form (Mapped directly to Postman specs)
  const [createForm, setCreateForm] = useState({
    orderId: '',
    itemId: '',
    courier: 'Delhivery',
    trackingId: `AWB${Date.now().toString().slice(-6)}`,
    trackingUrl: 'https://www.delhivery.com/track',
    weight: 500,
    length: 20,
    width: 15,
    height: 10,
  });
  const [createError, setCreateError] = useState('');

  // Edit status form
  const [editStatus, setEditStatus] = useState('delivered');
  const [statusNote, setStatusNote] = useState('Delivered to client concierge');

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchAdminShipments()).unwrap(),
        dispatch(fetchAdminWarehouse({ stage: 'ready' })).unwrap(),
      ]);
    } catch (err) {
      console.warn('Could not load shipments:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Normalized shipments
  const normalizedShipments = useMemo(() => {
    return rawShipments.map((s) => {
      const id = s._id || s.id || `SHP-${Math.random().toString().slice(2, 6)}`;
      const orderNumber =
        s.orderNumber ||
        (typeof s.orderId === 'object' ? s.orderId?.orderNumber : null) ||
        (typeof s.orderId === 'string' && s.orderId.startsWith('ORD-') ? s.orderId : null) ||
        s.shipmentNumber ||
        'ORD-CONSIGNMENT';
      const shipmentNumber = s.shipmentNumber || id;
      const rawOrderId = typeof s.orderId === 'object' ? (s.orderId?._id || '') : (s.orderId || '');
      const trackingId = s.trackingId || s.trackingNumber || `AWB${String(id).slice(-6)}`;
      const courier = s.courier || s.courierName || 'Delhivery';
      const vendor = s.vendor || (s.items?.[0]?.vendorId ? 'Verified Vendor' : 'Vendor HQ');
      const status = s.status || 'In Transit';
      const destination = s.destination || 'Client Delivery Address';
      const eta = s.eta || (status.toLowerCase() === 'delivered' ? 'Delivered' : '48 Hours');
      const dispatchDate = s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-GB') : 'Today';
      const deliveredDate = s.deliveredAt ? new Date(s.deliveredAt).toLocaleDateString('en-GB') : null;
      const items = Array.isArray(s.items) ? s.items : [];
      const primaryItem = items[0] || null;
      const paymentMode = s.paymentMode || (s.codAmount ? 'COD' : 'Prepaid');
      const codAmount = Number(s.codAmount || primaryItem?.total || 0);

      return {
        ...s,
        id,
        orderNumber,
        shipmentNumber,
        rawOrderId,
        trackingId,
        courier,
        vendor,
        status,
        destination,
        eta,
        dispatchDate,
        deliveredDate,
        items,
        primaryItem,
        paymentMode,
        codAmount,
      };
    });
  }, [rawShipments]);

  const displayShipments = normalizedShipments;

  // Filtered shipments
  const filteredShipments = useMemo(() => {
    return displayShipments.filter((s) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        s.orderNumber.toLowerCase().includes(q) ||
        s.shipmentNumber.toLowerCase().includes(q) ||
        s.trackingId.toLowerCase().includes(q) ||
        s.courier.toLowerCase().includes(q) ||
        (s.primaryItem?.name && s.primaryItem.name.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === 'ALL' || s.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [displayShipments, searchQuery, statusFilter]);

  // Handle Create Shipment (POST /api/admin/shipments)
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createForm.orderId.trim()) {
      setCreateError('Order ID is required.');
      return;
    }
    if (!createForm.itemId.trim()) {
      setCreateError('Item ID is required. Please select or enter an item.');
      return;
    }

    setIsSubmitting(true);
    setCreateError('');

    try {
      const payload = {
        orderId: createForm.orderId.trim(),
        itemIds: [createForm.itemId.trim()],
        courier: createForm.courier.trim(),
        trackingId: createForm.trackingId.trim(),
        trackingUrl: createForm.trackingUrl.trim() || undefined,
        package: {
          weight: Number(createForm.weight) || 500,
          length: Number(createForm.length) || 20,
          width: Number(createForm.width) || 15,
          height: Number(createForm.height) || 10,
        },
      };

      await dispatch(createAdminShipment(payload)).unwrap();
      toast.success(`Shipment created with AWB ${createForm.trackingId}.`);
      setShowCreateModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create shipment.');
      setCreateError(err.message || 'Creation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Update Status (PATCH /api/admin/shipments/:id/status)
  const handleUpdateStatusSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await dispatch(
        updateAdminShipmentStatus({
          shipmentId: editingShipment.id,
          payload: { status: editStatus, note: statusNote },
        })
      ).unwrap();
      toast.success(`Shipment status updated to ${editStatus}.`);
      setEditingShipment(null);
      await loadData();
    } catch (err) {
      toast.error(err?.message || typeof err === 'string' ? String(err) : 'Failed to update status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Cancel Shipment (POST /api/admin/shipments/:id/cancel)
  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      toast.error('Cancellation reason is required.');
      return;
    }
    try {
      await dispatch(
        cancelAdminShipment({
          shipmentId: cancellingShipment.id,
          payload: { reason: cancelReason.trim() },
        })
      ).unwrap();
      toast.warning('Shipment cancelled successfully.');
      setCancellingShipment(null);
      await loadData();
    } catch (err) {
      toast.error(err?.message || typeof err === 'string' ? String(err) : 'Failed to cancel shipment.');
    }
  };

  const getShipmentBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'in transit':
      case 'shipped':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'packed':
        return 'bg-[#FAF8F5] border border-[#EAE5DD] text-[#0A1128] border-stone-200';
      case 'failed':
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium">Logistics & Dispatch</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Product Shipment Section
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Monitor armored transit, courier AWB tracking, dispatch manifests, and client delivery handovers.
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
            onClick={() => {
              setCreateError('');
              setCreateForm({
                orderId: '',
                itemId: '',
                courier: 'Delhivery',
                trackingId: `AWB${Date.now().toString().slice(-6)}`,
                trackingUrl: 'https://www.delhivery.com/track',
                weight: 500,
                length: 20,
                width: 15,
                height: 10,
              });
              setShowCreateModal(true);
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black text-white border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Shipment</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order, Courier, or AWB tracking..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="In Transit">In Transit</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Shipments Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">AWB & Courier</th>
                <th className="py-3 px-4">Order Reference</th>
                <th className="py-3 px-4">Dispatched Items</th>
                <th className="py-3 px-4">Payment & Value</th>
                <th className="py-3 px-4">Dispatched Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredShipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Package className="w-9 h-9 mx-auto mb-2 opacity-40 text-slate-400" />
                    <p className="font-semibold text-slate-600 text-sm">No shipments found</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Consignments appear once orders are assigned to courier manifests.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-slate-900">{s.trackingId}</p>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-semibold">
                        <Truck className="w-3 h-3 text-[#0A1128]" />
                        {s.courier}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <p className="font-bold text-slate-900 tracking-tight">{s.orderNumber}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{s.shipmentNumber}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      {s.primaryItem ? (
                        <div className="flex items-center gap-2.5">
                          {s.primaryItem.image && (
                            <img
                              src={s.primaryItem.image}
                              alt={s.primaryItem.name}
                              className="w-9 h-9 rounded-lg object-cover border border-stone-200 shrink-0 bg-stone-50"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate max-w-[200px]">
                              {s.primaryItem.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Qty: {s.primaryItem.quantity || 1}
                              {s.primaryItem.attributes?.size ? ` • ${s.primaryItem.attributes.size}` : ''}
                              {s.items.length > 1 ? ` (+${s.items.length - 1} items)` : ''}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Consignment Pack</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900 font-mono">
                        ₹{Number(s.codAmount || s.primaryItem?.total || 0).toLocaleString('en-IN')}
                      </p>
                      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-slate-700 border border-stone-200">
                        {s.paymentMode}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-medium">
                      {s.dispatchDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border capitalize ${getShipmentBadge(
                          s.status
                        )}`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingShipment(s)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors cursor-pointer"
                          title="View Consignment Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingShipment(s);
                            setEditStatus(s.status === 'in_transit' ? 'delivered' : 'picked_up');
                          }}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors cursor-pointer"
                          title="Update Status"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {s.status.toLowerCase() !== 'delivered' && s.status.toLowerCase() !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancellingShipment(s);
                              setCancelReason('');
                            }}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Cancel Shipment"
                          >
                            <Ban className="w-4 h-4" />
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
      </div>

      {/* Create Shipment Modal */}
      {showCreateModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#0A1128]" />
                <h3 className="font-bold text-slate-900 text-base">
                  Create Armored Shipment
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-3 mx-5 mt-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2 shrink-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form id="shipment-create-form" onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              {Array.isArray(rawWarehouse) && rawWarehouse.length > 0 && (
                <div className="p-3 bg-teal-50/70 border border-teal-200/60 rounded-xl space-y-1.5">
                  <label className="block text-teal-900 font-bold text-[11px]">
                    Select from Ready Warehouse Stock (Optional Auto-fill)
                  </label>
                  <select
                    onChange={(e) => {
                      const selected = rawWarehouse.find((w) => String(w._id || w.id || w.itemId) === e.target.value);
                      if (selected) {
                        const oId = selected.orderId || selected.order?._id || selected.order?.id || '';
                        const itId = selected.itemId || selected._id || selected.id || '';
                        setCreateForm((prev) => ({
                          ...prev,
                          orderId: String(oId),
                          itemId: String(itId),
                        }));
                      }
                    }}
                    className="w-full px-3 py-1.5 bg-white border border-teal-200 rounded-lg text-xs"
                  >
                    <option value="">-- Choose ready stock item --</option>
                    {rawWarehouse.map((w, idx) => (
                      <option key={w._id || w.id || idx} value={w._id || w.id || w.itemId}>
                        {w.product?.name || w.name || w.productName || 'Item'} (Order: {w.orderNumber || w.orderId || 'Ref'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Order ID Reference <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={createForm.orderId}
                    onChange={(e) => setCreateForm({ ...createForm, orderId: e.target.value })}
                    placeholder="e.g. ORD-88192 or MongoDB ID"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Item ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={createForm.itemId}
                    onChange={(e) => setCreateForm({ ...createForm, itemId: e.target.value })}
                    placeholder="e.g. MongoDB Item ID"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Courier Provider <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={createForm.courier}
                    onChange={(e) => setCreateForm({ ...createForm, courier: e.target.value })}
                    placeholder="e.g. Delhivery, BlueDart, DTDC"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Tracking AWB ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={createForm.trackingId}
                    onChange={(e) => setCreateForm({ ...createForm, trackingId: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Tracking URL
                </label>
                <input
                  type="text"
                  value={createForm.trackingUrl}
                  onChange={(e) => setCreateForm({ ...createForm, trackingUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                />
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <span className="font-semibold text-slate-700 block">Package Metrics</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block">Weight (g)</label>
                    <input
                      type="number"
                      value={createForm.weight}
                      onChange={(e) => setCreateForm({ ...createForm, weight: e.target.value })}
                      className="w-full p-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">L (cm)</label>
                    <input
                      type="number"
                      value={createForm.length}
                      onChange={(e) => setCreateForm({ ...createForm, length: e.target.value })}
                      className="w-full p-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">W (cm)</label>
                    <input
                      type="number"
                      value={createForm.width}
                      onChange={(e) => setCreateForm({ ...createForm, width: e.target.value })}
                      className="w-full p-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">H (cm)</label>
                    <input
                      type="number"
                      value={createForm.height}
                      onChange={(e) => setCreateForm({ ...createForm, height: e.target.value })}
                      className="w-full p-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>
            </form>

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
                form="shipment-create-form"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                {isSubmitting ? 'Creating...' : 'Issue Shipment'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Status Modal */}
      {editingShipment && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Update Shipment Stage</h3>
              <button
                type="button"
                onClick={() => setEditingShipment(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateStatusSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">New Stage</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                >
                  <option value="picked_up">Picked Up</option>
                  <option value="in_transit">In Transit</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Audit Note</label>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingShipment(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Updating...' : 'Update Status'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Cancel Shipment Modal */}
      {cancellingShipment && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Cancel Shipment</h4>
                <p className="text-xs text-slate-500">
                  Cancel dispatch for AWB {cancellingShipment.trackingId}?
                </p>
              </div>
            </div>

            <form onSubmit={handleCancelSubmit} className="space-y-3 text-xs font-sans">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Reason for Cancellation <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Client requested address correction before pickup..."
                  rows={3}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white text-xs outline-none"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancellingShipment(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
                >
                  Confirm Cancellation
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Viewing Shipment Detail Modal */}
      {viewingShipment && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#0A1128]" />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Shipment Manifest: {viewingShipment.shipmentNumber}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Order Ref: {viewingShipment.orderNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingShipment(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              {/* Courier & Tracking banner */}
              <div className="bg-[#FAF9F7] p-3.5 rounded-xl border border-stone-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Courier Logistics
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${getShipmentBadge(
                      viewingShipment.status
                    )}`}
                  >
                    {viewingShipment.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{viewingShipment.courier}</p>
                    <p className="font-mono text-slate-600 text-xs">AWB: {viewingShipment.trackingId}</p>
                  </div>
                  {viewingShipment.trackingUrl && (
                    <a
                      href={viewingShipment.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-800 font-semibold inline-flex items-center gap-1 text-[11px]"
                    >
                      <span>Track Courier</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Items Manifest */}
              <div>
                <h4 className="font-bold text-slate-900 mb-2 uppercase tracking-wider text-[10px]">
                  Consignment Line Items ({viewingShipment.items.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto divide-y divide-stone-100 border border-stone-200 rounded-xl p-3">
                  {viewingShipment.items.length === 0 ? (
                    <p className="text-slate-400 py-2">No item breakdown in payload</p>
                  ) : (
                    viewingShipment.items.map((item, idx) => (
                      <div key={item.itemId || idx} className="pt-2 first:pt-0 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0 bg-stone-50"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          )}
                          <div>
                            <p className="font-semibold text-slate-900">{item.name || 'Luxury Item'}</p>
                            <p className="text-[11px] text-slate-500">
                              Qty: {item.quantity || 1}
                              {item.attributes?.size ? ` • Size: ${item.attributes.size}` : ''}
                            </p>
                          </div>
                        </div>
                        <p className="font-bold font-mono text-slate-900">
                          ₹{Number(item.total || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Financial & Delivery Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Payment Mode</span>
                  <p className="font-bold text-slate-900 uppercase">{viewingShipment.paymentMode}</p>
                  <p className="font-mono text-slate-600 font-semibold mt-0.5">
                    ₹{Number(viewingShipment.codAmount || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Dispatched Date</span>
                  <p className="font-bold text-slate-900">{viewingShipment.dispatchDate}</p>
                  {viewingShipment.deliveredDate && (
                    <p className="text-emerald-700 font-semibold text-[11px] mt-0.5">
                      Delivered: {viewingShipment.deliveredDate}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setViewingShipment(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] text-white hover:bg-black transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ProductShipments;
