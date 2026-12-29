// src/pages/admin/orders/OrdersWorkflow.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  adminApi,
  fetchAdminOrders,
  fetchAdminOrderById,
  updateAdminOrderItemStatus,
  receiveOrderAtWarehouse,
  createAdminShipment,
  updateAdminVendorOrderTracking,
  addAdminVendorOrderEvent,
} from '../../../redux/admin/adminApi';
import { fetchVendorOrders } from '../../../redux/vendor/vendorApi';
import { formatCurrency } from '../../../utils/formatters';
import { isItemAdminOwned, getAdminItemStage, isOrderDispatched } from '../../../utils/orderItemStage';
import { toast } from '../../../context/ToastContext';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  Warehouse,
  X,
  Building2,
  Send,
  ShieldAlert,
  Gift,
} from 'lucide-react';

/**
 * Portal-based hover/focus tooltip for the "Dispatch Order" button when items
 * still require overview confirmation. Stays inside viewport, avoids table headers,
 * wraps text cleanly, and eliminates native `title` double-tooltips.
 */
const DispatchOrderTooltipButton = ({ onClick, readiness, theadRef }) => {
  const triggerRef = useRef(null);
  const [coords, setCoords] = useState(null);

  const updatePosition = () => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const theadBottom = theadRef?.current?.getBoundingClientRect().bottom ?? 0;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const gap = 8;
    const maxTooltipW = Math.min(260, viewportW - 24);
    const right = Math.max(12, Math.min(viewportW - rect.right, viewportW - maxTooltipW - 12));

    const spaceBelow = viewportH - rect.bottom - gap;
    const spaceAbove = rect.top - theadBottom - gap;
    const openAbove = spaceBelow < 130 && spaceAbove > spaceBelow && spaceAbove >= 90;

    setCoords({
      right,
      maxWidth: maxTooltipW,
      top: openAbove ? undefined : rect.bottom + gap,
      bottom: openAbove ? viewportH - rect.top + gap : undefined,
    });
  };

  useEffect(() => {
    if (!coords) return undefined;
    const close = () => setCoords(null);
    window.addEventListener('scroll', close, { passive: true, capture: true });
    window.addEventListener('resize', close, { passive: true });
    return () => {
      window.removeEventListener('scroll', close, { capture: true });
      window.removeEventListener('resize', close);
    };
  }, [coords]);

  return (
    <div
      className="relative inline-block shrink-0"
      onMouseEnter={updatePosition}
      onMouseLeave={() => setCoords(null)}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={onClick}
        onFocus={updatePosition}
        onBlur={() => setCoords(null)}
        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 border border-stone-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-all"
      >
        <Truck className="w-3 h-3 shrink-0" />
        <span>Dispatch Order</span>
      </button>

      {coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: coords.top !== undefined ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
              right: `${coords.right}px`,
              maxWidth: `${coords.maxWidth}px`,
            }}
            className="z-[9999] w-max p-2.5 px-3 bg-slate-900 text-white text-[10.5px] rounded-xl shadow-2xl border border-slate-700/70 text-left leading-relaxed whitespace-normal break-words pointer-events-none"
          >
            <p className="font-bold text-amber-300 mb-1 flex items-start gap-1">
              <ShieldAlert className="w-3 h-3 shrink-0 mt-0.5" />
              <span>Click to Open Order Overview:</span>
            </p>
            {readiness.isPaymentLocked && (
              <p className="text-rose-300 mb-1">{readiness.paymentLockReason}</p>
            )}
            {readiness.pendingItemsList.length > 0 ? (
              <ul className="space-y-0.5 text-stone-300">
                {readiness.pendingItemsList.slice(0, 4).map((pi, pIdx) => (
                  <li key={pIdx} className="break-words">
                    • {pi.title}: {pi.step}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-stone-300">
                Open order to review line items &amp; confirm before dispatch
              </p>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export const OrdersWorkflow = () => {
  const dispatch = useAppDispatch();
  const theadRef = useRef(null);
  const rawOrders = useAppSelector((state) => state.admin?.orders || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingModal, setTrackingModal] = useState(null);
  const [trackingForm, setTrackingForm] = useState({
    courier: '',
    trackingId: '',
    status: 'in_transit',
    location: 'Central Sorting Hub',
    note: 'Consignment in secure transit',
  });
  const [dispatchModalOrder, setDispatchModalOrder] = useState(null);
  const [dispatchCourierData, setDispatchCourierData] = useState({
    courier: '',
    trackingId: '',
  });
  const [isSubmittingTracking, setIsSubmittingTracking] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actingItemId, setActingItemId] = useState(null);
  const [isDispatching, setIsDispatching] = useState(false);
  const [warehouseReadyIds, setWarehouseReadyIds] = useState(() => new Set());
  const [warehouseIncomingIds, setWarehouseIncomingIds] = useState(() => new Set());

  const extractWarehouseItemIdSet = (res) => {
    const ids = new Set();
    const list =
      res?.data?.items ||
      res?.data?.warehouse ||
      res?.data?.orders ||
      (Array.isArray(res?.data) ? res.data : null) ||
      res?.items ||
      res?.warehouse ||
      res?.orders ||
      (Array.isArray(res) ? res : []);
    if (!Array.isArray(list)) return ids;

    const addId = (val) => {
      if (val && typeof val !== 'object') ids.add(String(val));
      else if (val && typeof val === 'object' && (val._id || val.id)) ids.add(String(val._id || val.id));
    };

    list.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      addId(entry.itemId);
      addId(entry.orderItemId);
      if (Array.isArray(entry.items)) {
        entry.items.forEach((it) => {
          addId(it?.itemId);
          addId(it?.orderItemId);
          addId(it?._id);
          addId(it?.id);
        });
      } else if (Array.isArray(entry.orderItems)) {
        entry.orderItems.forEach((it) => {
          addId(it?.itemId);
          addId(it?.orderItemId);
          addId(it?._id);
          addId(it?.id);
        });
      } else {
        addId(entry._id);
        addId(entry.id);
      }
    });
    return ids;
  };

  const loadWarehouseLookup = async () => {
    try {
      const [readyRes, incomingRes] = await Promise.all([
        adminApi.getWarehouseList({ stage: 'ready', limit: 200 }, { skipToast: true }).catch(() => null),
        adminApi.getWarehouseList({ stage: 'incoming', limit: 200 }, { skipToast: true }).catch(() => null),
      ]);
      if (readyRes) setWarehouseReadyIds(extractWarehouseItemIdSet(readyRes));
      if (incomingRes) setWarehouseIncomingIds(extractWarehouseItemIdSet(incomingRes));
    } catch (_) {}
  };

  const warehouseLookup = useMemo(
    () => ({ readyIds: warehouseReadyIds, incomingIds: warehouseIncomingIds }),
    [warehouseReadyIds, warehouseIncomingIds]
  );

  const loadOrders = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([dispatch(fetchAdminOrders()).unwrap(), loadWarehouseLookup()]);
    } catch (err) {
      console.warn('Could not load orders:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const refreshOrderData = async (orderId) => {
    const tasks = [loadOrders()];

    if (orderId) {
      tasks.push(
        dispatch(fetchAdminOrderById(orderId))
          .unwrap()
          .then((res) => {
            const fullOrder = res?.data?.order || res?.data || res?.order || res;
            if (fullOrder && typeof fullOrder === 'object') {
              const rawItems =
                fullOrder.items ||
                fullOrder.orderItems ||
                fullOrder.products ||
                fullOrder.subOrders?.flatMap((so) => so.items || []) ||
                fullOrder.vendorOrders?.flatMap((vo) => vo.items || []) ||
                [];
              setSelectedOrder((prev) => {
                if (!prev) return prev;
                const prevId = prev._id || prev.id || prev.orderNumber;
                if (String(prevId) !== String(orderId) && String(fullOrder._id || fullOrder.id) !== String(prevId)) {
                  return prev;
                }
                return {
                  ...prev,
                  ...fullOrder,
                  items: Array.isArray(rawItems) && rawItems.length > 0 ? rawItems : prev.items,
                };
              });
            }
          })
          .catch(() => {})
      );
    }

    if (typeof window !== 'undefined' && localStorage.getItem('vendor_token')) {
      tasks.push(
        dispatch(
          fetchVendorOrders({
            page: 1,
            limit: 50,
            _config: { skipToast: true, skipAuthRedirect: true },
          })
        ).catch(() => {})
      );
    }

    await Promise.all(tasks);
  };

  useEffect(() => {
    loadOrders();
    const handleFocus = () => {
      loadOrders();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [dispatch]);

  // Normalize order schemas purely from Redux API
  const normalizedOrders = useMemo(() => {
    return (rawOrders || []).map((o) => {
      const id = o._id || o.id || `ORD-${Math.random().toString().slice(2, 6)}`;
      const orderNumber = o.orderNumber || id;
      const customerName = o.userId?.name || o.customerName || 'VIP Client';
      const customerEmail = o.userId?.email || o.customerEmail || '';
      const customerPhone = o.userId?.phone || o.customerPhone || '';
      const amount = Number(o.summary?.finalPrice ?? o.totalAmount ?? o.amount ?? 0);
      const rawItems =
        o.items ||
        o.orderItems ||
        o.products ||
        o.subOrders?.flatMap((so) => so.items || []) ||
        o.vendorOrders?.flatMap((vo) => vo.items || []) ||
        [];
      const items = Array.isArray(rawItems) ? rawItems : [];
      const totalQuantity = Number(
        o.summary?.totalQuantity ?? (items.length > 0 ? items.reduce((acc, it) => acc + Number(it.quantity || it.qty || 1), 0) : 1)
      );
      const rawStatus = String(o.status || o.orderStatus || 'placed').toLowerCase().trim();
      const dispatched = isOrderDispatched({ ...o, items });
      const status =
        rawStatus === 'delivered' || rawStatus === 'completed'
          ? 'delivered'
          : rawStatus === 'cancelled' || rawStatus === 'payment_failed' || rawStatus === 'failed'
          ? rawStatus
          : dispatched
          ? 'dispatched'
          : rawStatus;
      const paymentMethod = o.payment?.method || o.paymentMethod || 'COD';
      const paymentStatus = o.payment?.status || o.paymentStatus || 'cod';
      const orderDate = o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-GB') : 'Today';
      const isGift = Boolean(o.isGift || o.giftMessage || o.giftData?.isGift);
      const giftTo = o.giftTo || o.giftData?.to || '';
      const giftMessage = o.giftMessage || o.giftData?.message || '';
      const giftFrom = o.giftFrom || o.giftData?.from || '';

      return {
        ...o,
        id,
        orderNumber,
        customerName,
        customerEmail,
        customerPhone,
        amount,
        totalQuantity,
        status,
        paymentMethod,
        paymentStatus,
        orderDate,
        items,
        isGift,
        giftTo,
        giftMessage,
        giftFrom,
      };
    });
  }, [rawOrders]);

  const handleOpenOrderDossier = async (order) => {
    setSelectedOrder(order);
    const orderId = order._id || order.id || order.orderNumber;
    if (orderId) {
      try {
        const [res] = await Promise.all([
          dispatch(fetchAdminOrderById(orderId)).unwrap(),
          loadWarehouseLookup(),
        ]);
        const fullOrder = res?.data?.order || res?.data || res?.order || res;
        if (fullOrder && typeof fullOrder === 'object') {
          const rawItems =
            fullOrder.items ||
            fullOrder.orderItems ||
            fullOrder.products ||
            fullOrder.subOrders?.flatMap((so) => so.items || []) ||
            fullOrder.vendorOrders?.flatMap((vo) => vo.items || []) ||
            [];
          const mergedItems = Array.isArray(rawItems) && rawItems.length > 0 ? rawItems : order.items;
          const rawStatus = String(fullOrder.status || fullOrder.orderStatus || order.status || 'placed').toLowerCase().trim();
          const dispatched = isOrderDispatched({ ...fullOrder, items: mergedItems });
          setSelectedOrder((prev) => ({
            ...prev,
            ...fullOrder,
            status:
              rawStatus === 'delivered' || rawStatus === 'completed'
                ? 'delivered'
                : dispatched && rawStatus !== 'cancelled'
                ? 'dispatched'
                : rawStatus,
            items: mergedItems,
          }));
        }
      } catch (err) {
        console.warn('Could not fetch deep order details:', err);
      }
    }
  };

  const displayOrders = normalizedOrders;

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return displayOrders.filter((o) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q);

      const oStatus = String(o.status || '').toLowerCase();
      const fStatus = String(statusFilter || 'ALL').toLowerCase();
      const matchesStatus =
        statusFilter === 'ALL' ||
        (fStatus === 'dispatched'
          ? ['dispatched', 'shipped', 'in_transit'].includes(oStatus)
          : oStatus === fStatus);

      const matchesPayment =
        paymentFilter === 'ALL' ||
        o.paymentStatus.toLowerCase().includes(paymentFilter.toLowerCase()) ||
        o.paymentMethod.toLowerCase().includes(paymentFilter.toLowerCase());

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [displayOrders, searchQuery, statusFilter, paymentFilter]);

  // Overall GMV & KPI summaries
  const metrics = useMemo(() => {
    const totalCount = displayOrders.length;
    const totalGmv = displayOrders.reduce((sum, o) => sum + Number(o.amount || 0), 0);
    const awaitingConfirmation = displayOrders.filter((o) => o.status === 'placed').length;
    const completed = displayOrders.filter((o) => o.status === 'delivered').length;
    return { totalCount, totalGmv, awaitingConfirmation, completed };
  }, [displayOrders]);

  // CSV Export handler
  const handleExportCSV = () => {
    if (filteredOrders.length === 0) {
      toast.info('No orders available to export.');
      return;
    }
    const headers = [
      'Order Ref',
      'Customer',
      'Email',
      'Phone',
      'Total Amount (INR)',
      'Payment Method',
      'Payment Status',
      'Fulfillment Status',
      'Order Date',
    ];
    const rows = filteredOrders.map((o) => [
      `"${o.orderNumber}"`,
      `"${o.customerName}"`,
      `"${o.customerEmail}"`,
      `"${o.customerPhone || '-'}"`,
      o.amount,
      `"${o.paymentMethod}"`,
      `"${o.paymentStatus}"`,
      `"${o.status}"`,
      `"${o.orderDate}"`,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `orders_manifest_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Orders CSV manifest downloaded successfully.');
  };

  // Readiness checker for Combined Dispatch
  const getOrderReadiness = (order) => {
    const isDispatched = isOrderDispatched(order);
    const rawItems = Array.isArray(order?.items) ? order.items : [];
    const activeItems = rawItems.filter((it) => String(it.status || '').toLowerCase() !== 'cancelled');
    if (activeItems.length === 0) {
      return {
        isDispatched,
        isReady: false,
        isPaymentLocked: false,
        paymentLockReason: '',
        pendingItemsList: [],
        pendingSellers: [],
        readyItemIds: [],
        totalActive: 0,
        readyCount: 0,
      };
    }

    // Check payment rule: ONLINE order must be paid
    const pMethod = String(order.paymentMethod || '').toUpperCase();
    const pStatus = String(order.paymentStatus || '').toLowerCase();
    const isOnline = pMethod.includes('ONLINE') || pMethod.includes('RAZORPAY') || pMethod.includes('CARD') || pMethod.includes('UPI');
    const isPaymentLocked = isOnline && pStatus !== 'paid' && pStatus !== 'completed' && pStatus !== 'success';
    const paymentLockReason = isPaymentLocked ? `Payment ${pStatus || 'pending'} (Online order requires successful payment before dispatch)` : '';

    const pendingItemsList = [];
    const readyItemIds = [];

    activeItems.forEach((it, idx) => {
      const stage = getAdminItemStage(it, order, warehouseLookup);
      const title = it.product?.title || it.title || it.name || `Item #${idx + 1}`;
      const ownerLabel = isItemAdminOwned(it)
        ? 'Admin Inventory'
        : it.vendor?.companyName || it.vendor?.name || it.vendorName || 'Vendor Partner';

      if (stage === 'confirmed' || stage === 'in_warehouse' || stage === 'dispatched') {
        const idVal = it._id || it.itemId || it.id;
        if (idVal) readyItemIds.push(idVal);
      } else {
        let stepText = 'Confirmation pending';
        if (stage === 'waiting_vendor') stepText = 'Waiting for vendor warehouse step';
        if (stage === 'incoming') stepText = 'Incoming (needs warehouse receipt)';
        if (stage === 'admin_pending') stepText = 'Needs admin confirmation';
        pendingItemsList.push({ title, step: stepText, stage, vendor: ownerLabel });
      }
    });

    const isReady = !isDispatched && !isPaymentLocked && pendingItemsList.length === 0 && readyItemIds.length > 0;
    const pendingSellers = [...new Set(pendingItemsList.map((p) => p.vendor))];

    return {
      isDispatched,
      isReady,
      isPaymentLocked,
      paymentLockReason,
      pendingItemsList,
      pendingSellers,
      readyItemIds,
      totalActive: activeItems.length,
      readyCount: readyItemIds.length,
    };
  };

  const getIncomingCount = (order) => {
    const rawItems = Array.isArray(order?.items) ? order.items : [];
    return rawItems.filter((it) => getAdminItemStage(it, order, warehouseLookup) === 'incoming').length;
  };

  // Admin Confirm line item
  const handleConfirmItem = async (orderId, itemId) => {
    setActingItemId(itemId);
    try {
      await dispatch(
        updateAdminOrderItemStatus({
          orderId,
          orderItemId: itemId,
          payload: { status: 'confirmed' },
          config: { skipToast: true },
        })
      ).unwrap();
      toast.success('Line item confirmed for fulfillment');
      await refreshOrderData(orderId);
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Failed to confirm item status';
      if (errMsg.toLowerCase().includes('already confirmed')) {
        toast.info(errMsg);
        await refreshOrderData(orderId);
      } else {
        toast.error(errMsg);
      }
    } finally {
      setActingItemId(null);
    }
  };

  // Mark a specific item as received at warehouse -> confirms item for dispatch
  const handleMarkItemReceived = async (orderId, itemId) => {
    setActingItemId(itemId);
    try {
      await dispatch(
        receiveOrderAtWarehouse({
          orderId,
          payload: { itemIds: [itemId] },
          config: { skipToast: true },
        })
      ).unwrap();
      toast.success('Item received & confirmed for dispatch!');
      await refreshOrderData(orderId);
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Failed to receive item';
      if (errMsg.toLowerCase().includes('already received')) {
        toast.info(errMsg);
        await refreshOrderData(orderId);
      } else {
        toast.error(errMsg);
      }
    } finally {
      setActingItemId(null);
    }
  };

  // Mark all incoming items for an order as received
  const handleReceiveAllIncoming = async (order) => {
    const orderId = order._id || order.id;
    const incomingItems = (order.items || []).filter((it) => getAdminItemStage(it, order, warehouseLookup) === 'incoming');
    if (incomingItems.length === 0) {
      toast.info('No incoming vendor items to receive.');
      return;
    }
    const itemIds = incomingItems.map((it) => it._id || it.itemId || it.id).filter(Boolean);
    try {
      await dispatch(
        receiveOrderAtWarehouse({
          orderId,
          payload: { itemIds },
          config: { skipToast: true },
        })
      ).unwrap();
      toast.success(`Received ${itemIds.length} item(s) at Central Warehouse!`);
      await refreshOrderData(orderId);
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to receive items');
    }
  };

  // Open Combined Dispatch Modal
  const openDispatchModal = (order) => {
    setDispatchModalOrder(order);
    setDispatchCourierData({
      courier: '',
      trackingId: '',
    });
  };

  // Execute Combined Dispatch for parent order
  const handleExecuteCombinedDispatch = async (e) => {
    e?.preventDefault();
    if (!dispatchModalOrder || isDispatching) return;
    if (!dispatchCourierData.courier?.trim()) {
      toast.error('Courier name is mandatory.');
      return;
    }
    if (!dispatchCourierData.trackingId?.trim()) {
      toast.error('Tracking / AWB ID is mandatory.');
      return;
    }

    const orderId = dispatchModalOrder._id || dispatchModalOrder.id;
    const readiness = getOrderReadiness(dispatchModalOrder);
    if (readiness.isPaymentLocked) {
      toast.error(readiness.paymentLockReason);
      return;
    }
    const itemIds =
      readiness.readyItemIds.length > 0
        ? readiness.readyItemIds
        : (dispatchModalOrder.items || []).map((it) => it._id || it.itemId || it.id).filter(Boolean);

    setIsDispatching(true);
    try {
      await dispatch(
        createAdminShipment({
          orderId,
          itemIds,
          courier: dispatchCourierData.courier.trim(),
          trackingId: dispatchCourierData.trackingId.trim(),
          _config: { skipToast: true },
        })
      ).unwrap();
      toast.success(`Consolidated Order #${dispatchModalOrder.orderNumber || orderId} Dispatched!`);
      setDispatchModalOrder(null);
      await refreshOrderData(orderId);
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to dispatch shipment');
    } finally {
      setIsDispatching(false);
    }
  };

  // Handle Tracking & Dispatch Event
  const handleSaveTrackingEvent = async (e) => {
    e.preventDefault();
    if (!trackingModal) return;
    setIsSubmittingTracking(true);
    try {
      const orderId = trackingModal._id || trackingModal.id;
      if (trackingForm.courier && trackingForm.trackingId) {
        await dispatch(
          updateAdminVendorOrderTracking({
            vendorOrderId: orderId,
            payload: { courier: trackingForm.courier, trackingId: trackingForm.trackingId },
          })
        ).unwrap();
      }
      await dispatch(
        addAdminVendorOrderEvent({
          vendorOrderId: orderId,
          payload: {
            status: trackingForm.status,
            location: trackingForm.location,
            note: trackingForm.note,
          },
        })
      ).unwrap();
      toast.success('Logistics milestone event registered.');
      setTrackingModal(null);
      loadOrders();
    } catch (err) {
      toast.error(err?.message || 'Failed to update tracking milestone');
    } finally {
      setIsSubmittingTracking(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'shipped':
      case 'dispatched':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'confirmed':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'processing':
      case 'warehouse':
      case 'received':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'payment_failed':
      case 'cancelled':
      case 'failed':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'placed':
      default:
        return 'bg-sky-50 text-sky-700 border-sky-200';
    }
  };

  const getPaymentBadge = (method, status) => {
    const s = String(status || '').toLowerCase();
    const m = String(method || '').toUpperCase();
    if (s === 'failed') {
      return { label: `Failed (${m})`, cls: 'bg-rose-50 text-rose-700 border-rose-200' };
    }
    if (s === 'paid' || s === 'completed' || s === 'success') {
      return { label: `Paid (${m})`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    if (s === 'cod') {
      return { label: 'Pay COD', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    return { label: `${m} • ${status || 'Pending'}`, cls: 'bg-stone-50 text-slate-700 border-stone-200' };
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] text-amber-700 font-semibold tracking-wider uppercase bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70">
              Logistics Pipeline
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs text-slate-500 font-medium">Order Fulfillment</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Order Fulfillment Workflow
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Audit customer orders, verify warehouse intake, and coordinate central dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Export orders manifest to CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadOrders}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Orders</p>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{metrics.totalCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Gross Order Volume</p>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{formatCurrency(metrics.totalGmv)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Awaiting Intake / Confirmation</p>
          <p className="text-xl sm:text-2xl font-bold text-amber-600 mt-1">{metrics.awaitingConfirmation}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Delivered Orders</p>
          <p className="text-xl sm:text-2xl font-bold text-emerald-600 mt-1">{metrics.completed}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-stone-200/80 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, email, or order..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/20 font-sans transition-all"
          />
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer font-sans"
            >
              <option value="ALL">All Stages</option>
              <option value="placed">Placed (Pending Action)</option>
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing</option>
              <option value="dispatched">Dispatched</option>
              <option value="delivered">Delivered</option>
              <option value="payment_failed">Payment Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer font-sans"
          >
            <option value="ALL">All Payments</option>
            <option value="paid">Paid (Online / Razorpay)</option>
            <option value="cod">Cash on Delivery (COD)</option>
            <option value="failed">Failed Payments</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs font-sans">
            <thead ref={theadRef} className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Client &amp; Order Ref</th>
                <th className="py-3 px-4">Order Date</th>
                <th className="py-3 px-4 text-right">Order Value</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Fulfillment Status</th>
                <th className="py-3 px-4 pr-5 sm:pr-6 min-w-[200px] text-center whitespace-nowrap">Fulfillment Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <ShoppingBag className="w-9 h-9 mx-auto mb-2 opacity-40 text-slate-400" />
                    <p className="font-semibold text-slate-600 text-sm">No customer orders found</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Orders placed by clients will stream directly into this queue from the backend.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => {
                  const payBadge = getPaymentBadge(o.paymentMethod, o.paymentStatus);
                  const readiness = getOrderReadiness(o);
                  const incomingCount = getIncomingCount(o);

                  return (
                    <tr key={o.id} className="hover:bg-stone-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <p className="font-mono font-bold text-slate-900 tracking-tight">{o.orderNumber}</p>
                          {o.isGift && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              <Gift className="w-2.5 h-2.5 text-amber-700" />
                              Gift
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-slate-800 text-[11px] mt-0.5">{o.customerName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {[o.customerPhone, o.customerEmail].filter(Boolean).join(' • ')}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        {o.orderDate}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums">
                        <p className="font-bold text-slate-900 text-sm font-mono">{formatCurrency(o.amount)}</p>
                        <p className="text-[10px] text-slate-400 font-normal">
                          {o.totalQuantity} {o.totalQuantity === 1 ? 'item' : 'items'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${payBadge.cls}`}>
                          {payBadge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border capitalize ${getStatusColor(
                            o.status
                          )}`}
                        >
                          {String(o.status || '').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 pr-5 sm:pr-6 min-w-[200px] text-center">
                        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                          {/* 1. Admin Warehouse Receiving quick shortcut */}
                          {incomingCount > 0 && (
                            <button
                              type="button"
                              onClick={() => handleReceiveAllIncoming(o)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 hover:bg-amber-600 text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 shadow-xs cursor-pointer active:scale-95 transition-all"
                              title="Stock arriving from vendor. Click to Mark as Received at Central Warehouse."
                            >
                              <Warehouse className="w-3.5 h-3.5 shrink-0" />
                              <span>Receive ({incomingCount})</span>
                            </button>
                          )}

                          {/* 2. Dispatch Order / Order Overview Trigger (opens Order Overview dossier modal) */}
                          {readiness.isDispatched ? (
                            <button
                              type="button"
                              onClick={() => handleOpenOrderDossier(o)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-all"
                              title="Order Dispatched. Click to view Order Overview details."
                            >
                              <Truck className="w-3 h-3 text-blue-600 shrink-0" />
                              <span>Dispatched</span>
                            </button>
                          ) : readiness.isReady ? (
                            <button
                              type="button"
                              onClick={() => handleOpenOrderDossier(o)}
                              className="px-3 py-1 rounded-lg text-[11px] font-bold bg-[#FF5A00] hover:bg-[#E04F00] text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs cursor-pointer active:scale-95 transition-all"
                              title="All items confirmed. Click to review Order Overview & Dispatch."
                            >
                              <Truck className="w-3.5 h-3.5 shrink-0" />
                              <span>Dispatch Order</span>
                            </button>
                          ) : (
                            <DispatchOrderTooltipButton
                              onClick={() => handleOpenOrderDossier(o)}
                              readiness={readiness}
                              theadRef={theadRef}
                            />
                          )}

                          {/* 3. Tracking Info */}
                          <button
                            type="button"
                            onClick={() => {
                              setTrackingModal(o);
                              setTrackingForm({
                                courier: o.shipment?.courier || '',
                                trackingId: o.shipment?.trackingId || '',
                                status: o.status === 'dispatched' ? 'in_transit' : 'in_transit',
                                location: 'Central Fulfillment Hub',
                                note: 'Consignment in transit',
                              });
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-black hover:bg-stone-100 shrink-0 transition-colors cursor-pointer"
                            title="Update Tracking Timeline"
                          >
                            <Truck className="w-3.5 h-3.5" />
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
      </div>

      {/* Order Detail Modal with Complete Products List */}
      {selectedOrder && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 font-sans">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-4 sm:p-5 pb-3.5 shrink-0 bg-white">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Order Overview: {selectedOrder.orderNumber}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-200">
                    {selectedOrder.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Placed on {selectedOrder.orderDate} • Customer: {selectedOrder.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 text-xs overflow-y-auto flex-1 font-sans overscroll-contain">
              {/* Order Metadata Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-stone-50 rounded-xl border border-stone-200/60 shrink-0">
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Client</span>
                  <span className="font-bold text-slate-800 truncate block">{selectedOrder.customerName}</span>
                  {selectedOrder.customerPhone && (
                    <span className="text-[10px] text-slate-500 font-mono block">{selectedOrder.customerPhone}</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Total Value</span>
                  <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(selectedOrder.amount)}</span>
                  <span className="text-[10px] text-slate-500 block">{selectedOrder.totalQuantity} items total</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Payment</span>
                  <span className="font-bold text-emerald-700 uppercase block">{selectedOrder.paymentStatus}</span>
                  <span className="text-[10px] text-slate-500 block">{selectedOrder.paymentMethod}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Fulfillment Stage</span>
                  <span className="font-bold text-slate-800 capitalize block">{selectedOrder.status}</span>
                  <span className="text-[10px] text-slate-500 block">Hub verified</span>
                </div>
              </div>

              {/* Gift Note Dossier for Packing Team */}
              {selectedOrder.isGift && (
                <div className="p-3.5 rounded-xl border border-amber-300 bg-[#FFFDF5] space-y-2 shrink-0">
                  <div className="flex items-center justify-between pb-1.5 border-b border-amber-200/80">
                    <span className="font-bold text-amber-900 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                      <Gift className="w-3.5 h-3.5 text-amber-700" />
                      <span>Gift Packing Note (Include in Dispatch Box)</span>
                    </span>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                      Special Gift Handling
                    </span>
                  </div>
                  <div className="bg-[#FAF6EC] p-3 rounded-lg border border-amber-200/60 font-serif italic text-stone-800 text-xs space-y-1">
                    {selectedOrder.giftTo && (
                      <p className="font-sans font-bold not-italic text-stone-900 text-[11px]">
                        To: {selectedOrder.giftTo}
                      </p>
                    )}
                    <p className="leading-relaxed whitespace-pre-wrap text-stone-800">
                      "{selectedOrder.giftMessage}"
                    </p>
                    {selectedOrder.giftFrom && (
                      <p className="font-sans font-bold not-italic text-stone-900 text-[11px] text-right">
                        — From: {selectedOrder.giftFrom}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* All Products in this Order */}
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-stone-100">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-[#0A1128]" />
                    <span>Products in this Order ({selectedOrder.items?.length || 0})</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Line item manifest &amp; status
                  </span>
                </div>

                {!selectedOrder.items || selectedOrder.items.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-stone-200 text-center text-slate-400 text-xs">
                    No individual line items recorded for this order dossier.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {selectedOrder.items.map((item, idx) => {
                      const itemId = item._id || item.id || item.itemId || `item-${idx}`;
                      const productObj = (item.product && typeof item.product === 'object' ? item.product : null) ||
                        (item.productId && typeof item.productId === 'object' ? item.productId : null) ||
                        (item.variant?.product && typeof item.variant?.product === 'object' ? item.variant.product : null) ||
                        {};
                      const title =
                        productObj.title ||
                        productObj.name ||
                        item.title ||
                        item.name ||
                        item.productName ||
                        'Product Article';
                      const rawImg =
                        productObj.thumbnail ||
                        productObj.images?.[0] ||
                        productObj.image ||
                        item.thumbnail ||
                        item.image ||
                        item.img;
                      const imgUrl = rawImg || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=300&q=80';
                      const price = Number(item.price || item.unitPrice || item.sellingPrice || productObj.sellingPrice || productObj.price || 0);
                      const qty = Number(item.quantity || item.qty || 1);
                      const lineTotal = price * qty;
                      const vendorName =
                        item.vendor?.companyName ||
                        item.vendor?.name ||
                        item.vendorName ||
                        productObj.vendor?.companyName ||
                        productObj.vendor?.name ||
                        selectedOrder.vendor ||
                        '';

                      const itemStage = getAdminItemStage(item, selectedOrder, warehouseLookup);
                      const isAdmin = isItemAdminOwned(item);
                      const isActing = actingItemId === itemId;

                      return (
                        <div
                          key={itemId}
                          className="flex items-center gap-3 p-2.5 rounded-xl border border-stone-200/80 bg-white hover:bg-stone-50/60 transition-colors"
                        >
                          <img
                            src={imgUrl}
                            alt={title}
                            className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                            onError={(e) => {
                              e.currentTarget.src = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=300&q=80';
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <h5 className="font-bold text-slate-900 text-xs truncate" title={title}>
                              {title}
                            </h5>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              {isAdmin ? (
                                <span className="font-mono text-purple-800 bg-purple-50 px-1.5 py-0.5 rounded text-[10px] border border-purple-200 truncate">
                                  Admin Inventory
                                </span>
                              ) : (
                                vendorName && (
                                  <span className="font-mono text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded text-[10px] border border-teal-200 truncate">
                                    {vendorName}
                                  </span>
                                )
                              )}
                              <span>Qty: {qty}</span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-extrabold text-slate-900 text-xs tabular-nums">
                              {formatCurrency(lineTotal)}
                            </div>
                            <div className="text-[10.5px] text-slate-400 tabular-nums">
                              {formatCurrency(price)} × {qty}
                            </div>
                          </div>

                          <div className="shrink-0 ml-1 flex items-center gap-1.5">
                            {/* Badges & Actions according to stage */}
                            {itemStage === 'dispatched' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                Dispatched
                              </span>
                            )}

                            {itemStage === 'confirmed' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Confirmed ✓
                              </span>
                            )}

                            {itemStage === 'waiting_vendor' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
                                Waiting for vendor
                              </span>
                            )}

                            {itemStage === 'cancelled' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Cancelled
                              </span>
                            )}

                            {itemStage === 'admin_pending' && (
                              <>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                  Admin Article
                                </span>
                                <button
                                  type="button"
                                  disabled={isActing}
                                  onClick={() => handleConfirmItem(selectedOrder._id || selectedOrder.id, itemId)}
                                  className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                                  title="Confirm admin line item"
                                >
                                  {isActing ? 'Saving...' : 'Confirm'}
                                </button>
                              </>
                            )}

                            {itemStage === 'in_warehouse' && (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                                Already in Warehouse ✓
                              </span>
                            )}

                            {itemStage === 'incoming' && (
                              <>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  Incoming
                                </span>
                                <button
                                  type="button"
                                  disabled={isActing}
                                  onClick={() => handleMarkItemReceived(selectedOrder._id || selectedOrder.id, itemId)}
                                  className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                                  title="Mark received at warehouse"
                                >
                                  {isActing ? 'Receiving...' : 'Received'}
                                </button>
                              </>
                            )}

                            {itemStage === 'received' && (
                              <>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                                  Received at Hub
                                </span>
                                <button
                                  type="button"
                                  disabled={isActing}
                                  onClick={() => handleConfirmItem(selectedOrder._id || selectedOrder.id, itemId)}
                                  className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                                  title="Confirm line item"
                                >
                                  {isActing ? 'Saving...' : 'Confirm'}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Dossier Footer with Dispatch Readiness */}
            {(() => {
              const dossierReadiness = getOrderReadiness(selectedOrder);
              return (
                <div className="px-5 py-4 border-t border-stone-200 bg-[#FAF9F7] shrink-0 space-y-3 font-sans">
                  {dossierReadiness.isDispatched ? (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2.5 text-blue-800 text-xs">
                      <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                      <div>
                        <p className="font-bold">Combined Consignment Dispatched to Client</p>
                        <p className="text-[11px] text-blue-600">
                          Dispatched via {selectedOrder.shipment?.courier || 'Courier'} • AWB: {selectedOrder.shipment?.trackingId || 'In Transit'}
                        </p>
                      </div>
                    </div>
                  ) : dossierReadiness.isReady ? (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-emerald-900 text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-bold">All Items Verified &amp; Confirmed!</p>
                          <p className="text-[11px] text-emerald-700">All {dossierReadiness.readyCount} items are confirmed and ready for dispatch.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const ord = selectedOrder;
                          setSelectedOrder(null);
                          openDispatchModal(ord);
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#FF5A00] hover:bg-[#E04F00] text-white flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer active:scale-95 transition-all"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Dispatch Order Now</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1.5">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                        <p className="font-bold">Combined Dispatch Locked</p>
                      </div>

                      {dossierReadiness.isPaymentLocked && (
                        <p className="text-[11px] text-red-600 font-semibold bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
                          ⚠️ {dossierReadiness.paymentLockReason}
                        </p>
                      )}

                      {dossierReadiness.pendingItemsList.length > 0 && (
                        <div className="space-y-1 pt-1">
                          <p className="text-[11px] font-semibold text-amber-800">Pending Actions per Line Item:</p>
                          <ul className="space-y-0.5 list-disc list-inside text-[11px] text-amber-900/90 pl-1">
                            {dossierReadiness.pendingItemsList.map((pi, pidx) => (
                              <li key={pidx} className="truncate">
                                <span className="font-semibold text-slate-800">{pi.title}</span> ({pi.vendor}):{' '}
                                <span className="font-medium text-amber-700">{pi.step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <p className="text-[10px] text-amber-600 pt-1 border-t border-amber-200/60">
                        Admin Rule: Dispatch requires all order items to be confirmed and online payments verified.
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500 font-medium">
                      Total Order Amount: <strong className="text-slate-900 font-bold">{formatCurrency(selectedOrder.amount)}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-200 hover:bg-stone-300 text-slate-800 transition-colors cursor-pointer"
                    >
                      Close Dossier
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>,
        document.body
      )}

      {/* Combined Dispatch Confirmation Modal */}
      {dispatchModalOrder && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FF5A00]/10 text-[#0F766E] flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Dispatch Order
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Order Ref: {dispatchModalOrder.orderNumber} • Client: {dispatchModalOrder.customerName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDispatchModalOrder(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteCombinedDispatch} className="p-5 space-y-4 text-xs overflow-y-auto flex-1 font-sans">
              {/* Courier Selection */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Logistics Courier / Carrier <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={dispatchCourierData.courier}
                  onChange={(e) => setDispatchCourierData({ ...dispatchCourierData, courier: e.target.value })}
                  placeholder="e.g. Delhivery, BlueDart, DTDC, DHL"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none text-xs font-medium"
                  required
                />
              </div>

              {/* Tracking ID */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Tracking / AWB Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={dispatchCourierData.trackingId}
                  onChange={(e) => setDispatchCourierData({ ...dispatchCourierData, trackingId: e.target.value })}
                  placeholder="Enter courier AWB number"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none font-mono text-xs font-bold"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDispatchModalOrder(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDispatching}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FF5A00] hover:bg-[#E04F00] text-white flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isDispatching ? 'Dispatching...' : 'Confirm Dispatch'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Tracking Modal */}
      {trackingModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#0A1128]" />
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Logistics Timeline</h3>
                  <p className="text-[11px] text-slate-500">{trackingModal.orderNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTrackingModal(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTrackingEvent} className="p-5 space-y-3.5 text-xs font-sans">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Courier</label>
                <input
                  type="text"
                  value={trackingForm.courier}
                  onChange={(e) => setTrackingForm({ ...trackingForm, courier: e.target.value })}
                  placeholder="e.g. Delhivery"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Tracking / AWB</label>
                <input
                  type="text"
                  value={trackingForm.trackingId}
                  onChange={(e) => setTrackingForm({ ...trackingForm, trackingId: e.target.value })}
                  placeholder="AWB..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white font-mono text-xs font-bold"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTrackingModal(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTracking}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50"
                >
                  Save Milestone
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default OrdersWorkflow;
