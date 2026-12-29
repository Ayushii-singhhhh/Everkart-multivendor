// src/pages/vendor/Orders.jsx
import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchVendorOrders,
  updateVendorOrderItemStatus,
  sendItemToWarehouse,
  markItemAlreadyInWarehouse,
} from '../../redux/vendor/vendorSlice';
import { formatCurrency } from '../../utils/formatters';
import { getVendorItemStage, isOrderDispatched } from '../../utils/orderItemStage';
import {
  Package,
  Calendar,
  Truck,
  RefreshCw,
  Search,
  User,
  MapPin,
  CheckCircle2,
  Building2,
  Warehouse,
  ShieldCheck,
} from 'lucide-react';
import { toast } from '../../context/ToastContext';

export const VendorOrders = () => {
  const dispatch = useAppDispatch();
  const orders = useAppSelector((state) => state.vendor?.orders || []);
  const loading = useAppSelector((state) => state.vendor?.loading);

  const [selectedStatusTab, setSelectedStatusTab] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [actingItemId, setActingItemId] = useState(null);

  const loadOrders = async () => {
    try {
      await dispatch(fetchVendorOrders({ page: 1, limit: 50 })).unwrap();
    } catch (_) {}
  };

  useEffect(() => {
    loadOrders();
    const handleFocus = () => {
      loadOrders();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [dispatch]);

  // Single-click chain: Confirm (if placed/pending) -> Already in Warehouse OR Send to Admin
  const handleWarehouseAction = async (orderId, item, actionType) => {
    const itemId = item._id || item.itemId || item.id;
    const rawItemStatus = String(item.status || '').toLowerCase().trim();
    setActingItemId(itemId);

    let confirmedInChain = rawItemStatus === 'confirmed';

    try {
      // Step 1: Confirm item if not already confirmed (backend returns 409 without confirm)
      if (!confirmedInChain && (rawItemStatus === 'placed' || rawItemStatus === 'pending' || !rawItemStatus)) {
        await dispatch(
          updateVendorOrderItemStatus({
            orderId,
            itemId,
            payload: { status: 'confirmed' },
            config: { skipToast: true },
          })
        ).unwrap();
        confirmedInChain = true;
      }

      // Step 2: Execute warehouse step
      if (actionType === 'already_in_warehouse') {
        await dispatch(
          markItemAlreadyInWarehouse({
            orderId,
            itemIds: [itemId],
            config: { skipToast: true },
          })
        ).unwrap();
        toast.success('Item marked as In Warehouse ✓');
      } else {
        await dispatch(
          sendItemToWarehouse({
            orderId,
            itemIds: [itemId],
            config: { skipToast: true },
          })
        ).unwrap();
        toast.success('Item marked as Sent to Admin ✓');
      }

      await loadOrders();
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Failed to update item warehouse status';
      const lowerErr = errMsg.toLowerCase();

      if (lowerErr.includes('already in the warehouse') || lowerErr.includes('already in warehouse')) {
        toast.info(errMsg);
        await loadOrders();
      } else {
        toast.error(errMsg);
        if (confirmedInChain) {
          await loadOrders();
        }
      }
    } finally {
      setActingItemId(null);
    }
  };

  // Cancel item with reason prompt
  const handleCancelItem = async (orderId, itemId) => {
    const reason = window.prompt(
      'Please enter the cancellation reason (mandatory for inventory reconciliation):',
      'Item out of stock / quality assurance check'
    );
    if (!reason || !reason.trim()) return;

    setActingItemId(itemId);
    try {
      await dispatch(
        updateVendorOrderItemStatus({
          orderId,
          itemId,
          payload: { status: 'cancelled', reason: reason.trim() },
          config: { skipToast: true },
        })
      ).unwrap();
      toast.success('Order item cancelled');
      await loadOrders();
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to cancel order item');
    } finally {
      setActingItemId(null);
    }
  };

  // Compute effective order-level status strictly from API order/item response
  const getOrderEffectiveStatus = (ord) => {
    const rawOrderStatus = String(ord?.status || ord?.orderStatus || 'placed').toLowerCase().trim();
    if (rawOrderStatus === 'delivered' || rawOrderStatus === 'completed') return 'delivered';
    if (rawOrderStatus === 'cancelled' || rawOrderStatus === 'rejected' || rawOrderStatus === 'failed') return 'cancelled';
    if (isOrderDispatched(ord)) return 'dispatched';

    const itemsList = Array.isArray(ord?.items) && ord.items.length > 0 ? ord.items : [ord];
    const activeItems = itemsList.filter((it) => getVendorItemStage(it, ord) !== 'cancelled');
    if (activeItems.length === 0) return rawOrderStatus;

    const stages = activeItems.map((it) => getVendorItemStage(it, ord));
    if (stages.every((st) => st === 'dispatched')) return 'dispatched';
    if (stages.every((st) => st === 'received')) return 'received_at_warehouse';
    if (stages.every((st) => st === 'in_warehouse')) return 'in_warehouse';
    if (stages.some((st) => st === 'sent_to_admin')) return 'sent_to_admin';
    if (stages.some((st) => ['confirmed', 'in_warehouse', 'sent_to_admin', 'received'].includes(st)) || rawOrderStatus === 'confirmed') {
      return 'confirmed';
    }
    return rawOrderStatus || 'placed';
  };

  // Filter orders
  const filteredOrders = orders.filter((ord) => {
    const orderNum = String(ord.orderNumber || ord._id || ord.id || '').toLowerCase();
    const customer = String(ord.userId?.name || ord.customerName || ord.shippingAddress?.fullName || '').toLowerCase();
    const query = searchTerm.toLowerCase();
    const matchesSearch = orderNum.includes(query) || customer.includes(query);

    const status = getOrderEffectiveStatus(ord);
    const matchesStatus =
      selectedStatusTab === 'ALL' ||
      (selectedStatusTab === 'PLACED' && (status === 'placed' || status === 'pending')) ||
      (selectedStatusTab === 'CONFIRMED' && ['confirmed', 'in_warehouse', 'sent_to_admin', 'received_at_warehouse', 'warehouse'].includes(status)) ||
      (selectedStatusTab === 'SHIPPED' && ['shipped', 'dispatched', 'in_transit'].includes(status)) ||
      (selectedStatusTab === 'DELIVERED' && status === 'delivered');

    return matchesSearch && matchesStatus;
  });

  // Strict Status Pill Badge
  const renderStatusBadge = (status = '') => {
    const s = String(status || '').toLowerCase().trim();
    if (s === 'delivered') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#047857]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          Delivered
        </span>
      );
    }
    if (s === 'dispatched' || s === 'shipped' || s === 'in_transit') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-blue-200">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
          Dispatched
        </span>
      );
    }
    if (s === 'in_warehouse' || s === 'warehouse') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white">
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
          In Warehouse ✓
        </span>
      );
    }
    if (s === 'sent_to_admin') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
          Sent to Admin
        </span>
      );
    }
    if (s === 'received_at_warehouse' || s === 'received') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
          Received at Hub
        </span>
      );
    }
    if (s === 'confirmed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E6F7F6] text-[#0F766E] border border-[#0EA5A4]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0EA5A4]" />
          Confirmed
        </span>
      );
    }
    if (s === 'cancelled' || s === 'rejected' || s === 'failed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FEF2F2] text-[#B91C1C]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
          Cancelled
        </span>
      );
    }
    // Default: Placed (New) / Pending Action
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFFBEB] text-[#B45309] border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
        Placed (New)
      </span>
    );
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 pb-8 font-sans text-[#0F172A] antialiased">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
            Customer Orders &amp; Fulfillments
          </h1>
          <p className="text-[11px] sm:text-xs text-[#64748B] mt-0.5">
            Monitor client orders, confirm stock, and route packages to Admin Central Fulfillment Hub
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="p-2 rounded-lg border border-[#D8DEE9] hover:bg-white bg-white text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer self-start sm:self-auto shadow-xs"
          title="Refresh orders"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0EA5A4]' : ''}`} />
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="space-y-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-[#E5E9F0] text-xs font-semibold overflow-x-auto shadow-xs">
          {[
            { id: 'ALL', label: 'All Orders', count: orders.length },
            {
              id: 'PLACED',
              label: 'Placed (New)',
              count: orders.filter((o) => {
                const s = getOrderEffectiveStatus(o);
                return s === 'placed' || s === 'pending';
              }).length,
            },
            {
              id: 'CONFIRMED',
              label: 'Confirmed',
              count: orders.filter((o) =>
                ['confirmed', 'in_warehouse', 'sent_to_admin', 'received_at_warehouse', 'warehouse'].includes(
                  getOrderEffectiveStatus(o)
                )
              ).length,
            },
            {
              id: 'SHIPPED',
              label: 'Dispatched',
              count: orders.filter((o) =>
                ['shipped', 'dispatched', 'in_transit'].includes(getOrderEffectiveStatus(o))
              ).length,
            },
            {
              id: 'DELIVERED',
              label: 'Delivered',
              count: orders.filter((o) => getOrderEffectiveStatus(o) === 'delivered').length,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStatusTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer text-xs whitespace-nowrap ${
                selectedStatusTab === tab.id
                  ? 'bg-[#E6F7F6] text-[#0F766E] shadow-2xs font-bold border border-[#0EA5A4]/30'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-[#475569]">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-[#E5E9F0] shadow-xs">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by order #, customer name..."
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#F4F6FA] border border-[#D8DEE9] rounded-xl focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4] outline-none transition-all placeholder:text-[#94A3B8] text-[#0F172A]"
            />
          </div>

          <div className="text-xs text-[#475569] font-medium shrink-0">
            Showing <span className="font-bold text-[#0F172A] tabular-nums">{filteredOrders.length}</span> orders
          </div>
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white rounded-2xl border border-[#E5E9F0] shadow-xs">
          <Package className="w-12 h-12 text-[#94A3B8] mx-auto mb-3" />
          <h3 className="font-bold text-base text-[#0F172A]">No Orders in Queue</h3>
          <p className="text-xs text-[#475569] max-w-sm mx-auto mt-1 mb-2">
            {searchTerm || selectedStatusTab !== 'ALL'
              ? 'No orders match your active filter parameters.'
              : 'New orders placed by customers for your catalog items will appear here in real-time.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((ord) => {
            const orderId = ord._id || ord.id;
            const orderNum = ord.orderNumber || orderId;
            const dateStr = new Date(ord.createdAt || Date.now()).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            const customerName =
              ord.userId?.name || ord.customerName || ord.shippingAddress?.fullName || 'Direct Customer';
            const customerPhone = ord.userId?.phone || ord.shippingAddress?.phone || '';
            const status = (ord.status || 'placed').toLowerCase();
            const effectiveOrderStatus = getOrderEffectiveStatus(ord);

            const itemsList = Array.isArray(ord.items) && ord.items.length > 0 ? ord.items : [ord];
            const orderTotal = itemsList.reduce(
              (sum, it) => sum + (Number(it.price || it.sellingPrice || it.total || 0) * Number(it.quantity || 1)),
              0
            );

            return (
              <div
                key={orderId}
                className="bg-white rounded-2xl p-5 border border-[#E5E9F0] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] hover:border-[#0EA5A4]/30 transition-all space-y-4"
              >
                {/* Order Top Meta */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span className="font-mono text-xs font-bold text-[#0F172A] bg-[#F4F6FA] px-2.5 py-1 rounded-lg border border-[#E5E9F0]">
                      {orderNum}
                    </span>
                    {ord.subOrderNumber && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#0F766E] bg-[#E6F7F6] px-2.5 py-1 rounded-lg border border-[#0EA5A4]/30">
                        <Building2 className="w-3 h-3 text-[#0F766E]" />
                        <span>Sub-Order: {ord.subOrderNumber}</span>
                      </span>
                    )}
                    {renderStatusBadge(effectiveOrderStatus)}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{dateStr}</span>
                  </div>
                </div>

                {/* Items & Client Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-2.5">
                    <p className="text-xs uppercase tracking-wider font-semibold text-[#475569]">
                      Items Ordered
                    </p>
                    <div className="space-y-2.5">
                      {itemsList.map((item, idx) => {
                        const itemId = item._id || item.itemId || item.id;
                        const itemStatus = String(item.status || status || 'placed').toLowerCase();
                        const itemStage = getVendorItemStage(item, ord);
                        const isActing = actingItemId === itemId;
                        const canAct = itemStage === 'placed' || itemStage === 'confirmed';

                        return (
                          <div
                            key={itemId || idx}
                            className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt=""
                                  className="w-12 h-12 rounded-xl object-cover bg-slate-100 shrink-0 border border-[#E5E9F0]"
                                />
                              )}
                              <div>
                                <p className="text-xs font-semibold text-[#0F172A] line-clamp-1">
                                  {item.name || item.productName || item.title || 'Catalog Product Item'}
                                </p>
                                <p className="text-xs text-[#475569] mt-0.5">
                                  Qty: <span className="font-bold text-[#0F172A] tabular-nums">{item.quantity || 1}</span> • Total: {formatCurrency((item.price || item.total || 0) * (item.quantity || 1))}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span className="text-[10px] uppercase font-semibold text-[#475569] bg-white px-2 py-0.5 rounded border border-[#E5E9F0]">
                                    STATUS: {itemStatus.replace(/_/g, ' ')}
                                  </span>
                                  {itemStage === 'in_warehouse' && (
                                    <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                      WAREHOUSE: IN WAREHOUSE ✓
                                    </span>
                                  )}
                                  {itemStage === 'sent_to_admin' && (
                                    <span className="text-[10px] uppercase font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                      WAREHOUSE: SENT TO ADMIN ✓
                                    </span>
                                  )}
                                  {itemStage === 'received' && (
                                    <span className="text-[10px] uppercase font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                                      WAREHOUSE: RECEIVED AT HUB ✓
                                    </span>
                                  )}
                                  {itemStage === 'dispatched' && (
                                    <span className="text-[10px] uppercase font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                      SHIPMENT: DISPATCHED ✓
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Item Action Controls */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5E9F0]">
                              {canAct && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isActing}
                                    onClick={() => handleWarehouseAction(orderId, item, 'already_in_warehouse')}
                                    className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold transition-colors cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                                    title="Confirm & mark stock as already in Admin Central Warehouse"
                                  >
                                    {isActing ? 'Updating...' : 'Already in Warehouse'}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isActing}
                                    onClick={() => handleWarehouseAction(orderId, item, 'send_to_admin')}
                                    className="px-3 py-1.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                                    title="Confirm & dispatch package to Admin Central Warehouse"
                                  >
                                    {isActing ? 'Updating...' : 'Send to Admin'}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isActing}
                                    onClick={() => handleCancelItem(orderId, itemId)}
                                    className="px-2.5 py-1.5 rounded-xl text-[#B91C1C] hover:bg-[#FEF2F2] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}

                              {itemStage === 'in_warehouse' && (
                                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>In Warehouse ✓</span>
                                </div>
                              )}

                              {itemStage === 'sent_to_admin' && (
                                <div className="px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>Sent to Admin ✓</span>
                                </div>
                              )}

                              {itemStage === 'received' && (
                                <div className="px-3.5 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                                  <Warehouse className="w-3.5 h-3.5" />
                                  <span>Received at Warehouse ✓</span>
                                </div>
                              )}

                              {itemStage === 'dispatched' && (
                                <div className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>Dispatched ✓</span>
                                </div>
                              )}

                              {itemStage === 'cancelled' && (
                                <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                                  Cancelled
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Customer Info Card */}
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0] space-y-2.5 text-xs flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-[#475569]">
                        Delivery Recipient
                      </p>
                      <p className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span>{customerName}</span>
                      </p>
                      {customerPhone && (
                        <p className="text-[#475569] text-xs font-mono">{customerPhone}</p>
                      )}
                      {ord.shippingAddress?.city && (
                        <p className="text-[#475569] text-xs flex items-center gap-1.5 pt-2 border-t border-[#E5E9F0]">
                          <MapPin className="w-3.5 h-3.5 text-[#0EA5A4] shrink-0" />
                          <span>
                            {ord.shippingAddress.city}, {ord.shippingAddress.state}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#E5E9F0] text-xs text-[#94A3B8]">
                      Payment: <span className="font-semibold text-[#0F172A] uppercase">{ord.paymentMethod || ord.payment?.method || 'Prepaid'}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Total & Info */}
                <div className="pt-3 border-t border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#475569] font-medium">My Items Total:</span>
                    <span className="font-bold text-base text-[#0F172A] tabular-nums">
                      {formatCurrency(ord.totalAmount || orderTotal || 0)}
                    </span>
                  </div>

                  <div className="text-xs text-[#64748B] flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>Courier dispatch to customer is managed centrally by Admin</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VendorOrders;
