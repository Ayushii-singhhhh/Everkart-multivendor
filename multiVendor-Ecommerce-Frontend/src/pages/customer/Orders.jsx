// src/pages/customer/Orders.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchOrders, cancelCustomerOrder, fetchCustomerSubOrders } from '../../redux/customer/customerSlice';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { isOrderDispatched } from '../../utils/orderItemStage';
import { getVariantImages, extractSingleImageUrl } from '../../utils/productImage';
import { getItemRefundAmount } from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';
import {
  Star,
  Search,
  Package,
  Truck,
  Clock,
  X,
  Check,
  Store,
  Gift,
} from 'lucide-react';

const getTrackingSteps = (isDelivered) => {
  const steps = [
    {
      key: 'placed',
      title: 'Order Placed',
      desc: 'Your order has been placed successfully.',
    },
    {
      key: 'processing',
      title: 'Processing',
      desc: 'Items are being prepared and verified at warehouse.',
    },
    {
      key: 'dispatched',
      title: 'Dispatched',
      desc: 'Your package has been dispatched from the fulfillment hub.',
    },
  ];
  if (isDelivered) {
    steps.push({
      key: 'delivered',
      title: 'Delivered',
      desc: 'Package delivered safely to your address.',
    });
  }
  return steps;
};

const getTrackingStepIndex = (order) => {
  if (!order) return 0;
  const rawStatus = String(order.status || order.orderStatus || '').toLowerCase();
  if (order.isDelivered || rawStatus === 'delivered' || rawStatus === 'completed') {
    return 3;
  }
  if (isOrderDispatched(order)) {
    return 2;
  }
  if (
    rawStatus === 'processing' ||
    rawStatus === 'warehouse' ||
    rawStatus === 'received' ||
    rawStatus === 'received_at_warehouse' ||
    rawStatus === 'in_warehouse' ||
    rawStatus === 'already_in_warehouse' ||
    rawStatus === 'sent_to_admin' ||
    rawStatus === 'confirmed'
  ) {
    return 1;
  }
  return 0; // Order Placed
};

export const Orders = () => {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const rawOrders = useAppSelector((state) => state.customer.orders || []);
  const subOrdersByOrder = useAppSelector((state) => state.customer.subOrdersByOrder || {});
  const ordersLoading = useAppSelector((state) => state.customer.loading);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTrackingModalOrder, setActiveTrackingModalOrder] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchOrders());
    }
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    if (activeTrackingModalOrder) {
      const orderId = activeTrackingModalOrder._id || activeTrackingModalOrder.id;
      if (orderId) {
        dispatch(fetchCustomerSubOrders(orderId));
      }
    }
  }, [activeTrackingModalOrder, dispatch]);

  const handleCancelOrder = async (orderId) => {
    if (window.confirm('Are you sure you want to cancel this order?')) {
      try {
        await dispatch(cancelCustomerOrder({ orderId, reason: 'Customer requested cancellation' })).unwrap();
        toast.success('Order cancelled successfully');
        dispatch(fetchOrders());
      } catch (err) {
        toast.error(err?.message || 'Failed to cancel order');
      }
    }
  };

  // Normalize backend orders
  const normalizedOrders = (rawOrders || []).map((order, idx) => {
    const id = order.orderNumber || order._id || order.id || `ORD-${idx + 1000}`;
    const realDbId = order._id || order.id || order.orderNumber;
    const itemsList = Array.isArray(order.items) ? order.items : [];
    const firstItem = itemsList[0];
    const item = order.item || firstItem?.name || firstItem?.title || 'Luxury Acquisition';
    const productId =
      (typeof order.productId === 'string' ? order.productId : order.productId?._id) ||
      (typeof firstItem?.productId === 'string' ? firstItem.productId : firstItem?.productId?._id) ||
      (typeof firstItem?.product === 'string' ? firstItem.product : firstItem?.product?._id) ||
      firstItem?.variantId?.product?._id ||
      (typeof firstItem?.variantId?.product === 'string' ? firstItem?.variantId?.product : null) ||
      (firstItem?.id && !String(firstItem.id).startsWith('item-') ? firstItem.id : null) ||
      firstItem?._id ||
      '';
    const getOrderItemImg = (entry) => {
      if (!entry) return '';
      const vObj =
        (entry.variant && typeof entry.variant === 'object' ? entry.variant : null) ||
        (entry.variantId && typeof entry.variantId === 'object' ? entry.variantId : null);
      const pObj =
        (entry.product && typeof entry.product === 'object' ? entry.product : null) ||
        (entry.productId && typeof entry.productId === 'object' ? entry.productId : null);
      const variantOrProduct = getVariantImages(vObj, pObj)[0];
      if (variantOrProduct) return variantOrProduct;
      return (
        extractSingleImageUrl(entry.image) ||
        extractSingleImageUrl(entry.img) ||
        extractSingleImageUrl(entry.thumbnail) ||
        (Array.isArray(entry.images) ? extractSingleImageUrl(entry.images[0]) : '') ||
        ''
      );
    };

    const image =
      extractSingleImageUrl(order.image) ||
      getOrderItemImg(firstItem) ||
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80';
    const amount = order.summary?.finalPrice ?? order.amount ?? order.totalAmount ?? 0;

    const rawStatus = String(order.status || order.orderStatus || 'PLACED').toLowerCase();
    const isDelivered = rawStatus === 'delivered' || rawStatus === 'completed';
    const isCancelled = rawStatus === 'cancelled';
    const isDispatched = !isDelivered && !isCancelled && isOrderDispatched(order);
    const isProcessing =
      !isDelivered &&
      !isCancelled &&
      !isDispatched &&
      ['processing', 'warehouse', 'received', 'received_at_warehouse', 'in_warehouse', 'already_in_warehouse', 'sent_to_admin', 'confirmed'].includes(rawStatus);

    let statusLabel = 'Order Placed';
    let statusSubtext = 'Your order has been placed successfully';

    if (isDelivered) {
      statusLabel = `Delivered on ${formatDate(order.date || order.createdAt)}`;
      statusSubtext = 'Your package has been safely delivered';
    } else if (isCancelled) {
      statusLabel = `Cancelled on ${formatDate(order.date || order.createdAt)}`;
      statusSubtext = 'Your order was cancelled';
    } else if (isDispatched) {
      statusLabel = 'Dispatched';
      statusSubtext = 'Package has been dispatched from fulfillment hub';
    } else if (isProcessing) {
      statusLabel = 'Processing';
      statusSubtext = 'Items are being processed and routed to the central hub';
    } else {
      statusLabel = 'Order Placed';
      statusSubtext = 'Your order has been placed successfully';
    }

    const paymentMethod = order.payment?.method || order.paymentMethod || 'ONLINE';
    const paymentStatus = order.payment?.status || order.paymentStatus || 'paid';
    const totalQty = order.summary?.totalQuantity ?? itemsList.reduce((acc, it) => acc + (Number(it.quantity) || 1), 0);

    const specs =
      order.specs ||
      `${totalQty} ${totalQty === 1 ? 'Item' : 'Items'} • ${paymentMethod} (${String(paymentStatus).toUpperCase()})`;

    const isGift = Boolean(order.isGift || order.giftMessage || order.giftData?.isGift);
    const giftTo = order.giftTo || order.giftData?.to || '';
    const giftMessage = order.giftMessage || order.giftData?.message || '';
    const giftFrom = order.giftFrom || order.giftData?.from || '';

    return {
      ...order,
      id,
      realDbId,
      item,
      productId,
      image,
      amount,
      rawStatus,
      status: rawStatus.toUpperCase(),
      isDispatched,
      isDelivered,
      isCancelled,
      isProcessing,
      statusLabel,
      statusSubtext,
      paymentMethod,
      paymentStatus,
      totalQty,
      specs,
      items: itemsList,
      isGift,
      giftTo,
      giftMessage,
      giftFrom,
    };
  });

  const filteredOrders = normalizedOrders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.item.toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q) ||
      (o.brand && o.brand.toLowerCase().includes(q))
    );
  });

  const activeSubOrders = activeTrackingModalOrder
    ? subOrdersByOrder[activeTrackingModalOrder.realDbId || activeTrackingModalOrder.id] || []
    : [];

  return (
    <div className="w-full bg-[#FAF9F6] min-h-screen py-6 sm:py-10 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-500 font-sans">
          <Link to="/" className="hover:text-black transition-colors">Home</Link>
          <span>›</span>
          <Link to="/customer/profile" className="hover:text-black transition-colors">My Account</Link>
          <span>›</span>
          <span className="text-[#2A160E] font-semibold">My Orders</span>
        </div>

        {/* Page Title & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-950 tracking-tight font-sans">
              My Orders
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Track your orders, live shipment status and deliveries
            </p>
          </div>

          {/* Orders Search Bar */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your orders here..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-stone-900 transition-colors shadow-2xs placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Orders List Container */}
        {ordersLoading && filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200/90 p-12 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-stone-900 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-gray-500">Loading your orders from server...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200/90 p-12 text-center space-y-3">
            <Package className="w-12 h-12 text-gray-400 mx-auto" />
            <h3 className="text-base font-bold text-gray-900 font-sans">No Orders Found</h3>
            <p className="text-xs text-gray-500">
              {searchQuery ? `No orders match "${searchQuery}"` : "You haven't placed any orders yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const orderItems = Array.isArray(order.items) && order.items.length > 0
                ? order.items
                : [{ name: order.item, image: order.image, quantity: 1, status: order.rawStatus }];

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-stone-200/90 hover:border-stone-300 shadow-2xs hover:shadow-md transition-all overflow-hidden"
                >
                  {/* Order Card Header */}
                  <div className="px-4 sm:px-5 py-3 bg-[#FAF8F4] border-b border-stone-200/70 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-xs font-mono font-bold text-[#1E0D05]">
                        #{order.id}
                      </span>
                      <span className="text-[11px] text-stone-500">
                        Placed {formatDate(order.date || order.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {order.paymentMethod} • {order.paymentStatus}
                      </span>
                      {order.isGift && (
                        <span className="inline-flex items-center gap-1 font-bold text-[10px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                          <Gift className="w-2.5 h-2.5 text-amber-700" />
                          Gift Order
                        </span>
                      )}
                      {(order.coupon?.code || Number(order.summary?.couponDiscount || order.couponDiscount || 0) > 0) && (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          Coupon {order.coupon?.code || ''}
                          {Number(order.summary?.couponDiscount ?? order.couponDiscount ?? 0) > 0
                            ? ` (-${formatCurrency(order.summary?.couponDiscount ?? order.couponDiscount)})`
                            : ''}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            order.isDelivered
                              ? 'bg-emerald-600'
                              : order.isDispatched
                              ? 'bg-blue-600 animate-pulse'
                              : order.isCancelled
                              ? 'bg-rose-600'
                              : order.isProcessing
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        <span className="text-xs font-bold text-stone-900">
                          {order.statusLabel}
                        </span>
                      </div>
                      <span className="text-sm sm:text-base font-bold text-[#1E0D05] tabular-nums font-sans">
                        {formatCurrency(order.amount)}
                      </span>
                    </div>
                  </div>

                  {/* Order Items List */}
                  <div className="p-4 sm:p-5 divide-y divide-stone-100">
                    {orderItems.map((it, iIdx) => {
                      const itName = it.name || it.title || order.item;
                      const itVarObj =
                        (it.variant && typeof it.variant === 'object' ? it.variant : null) ||
                        (it.variantId && typeof it.variantId === 'object' ? it.variantId : null);
                      const itProdObj =
                        (it.product && typeof it.product === 'object' ? it.product : null) ||
                        (it.productId && typeof it.productId === 'object' ? it.productId : null);
                      const itImg =
                        getVariantImages(itVarObj, itProdObj)[0] ||
                        extractSingleImageUrl(it.image) ||
                        extractSingleImageUrl(it.img) ||
                        extractSingleImageUrl(it.thumbnail) ||
                        order.image;
                      const itQty = it.quantity || 1;
                      const itStatusRaw = String(it.status || order.rawStatus || 'placed').toLowerCase().trim();
                      const itStatus =
                        ['shipped', 'dispatched', 'in_transit', 'out_for_delivery'].includes(itStatusRaw) ||
                        (order.isDispatched && itStatusRaw !== 'cancelled' && itStatusRaw !== 'delivered')
                          ? 'DISPATCHED'
                          : itStatusRaw.toUpperCase();
                      const itProdId =
                        (typeof it.productId === 'string' ? it.productId : it.productId?._id) ||
                        order.productId ||
                        '';

                      return (
                        <div
                          key={it._id || it.itemId || iIdx}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Link
                              to={itProdId ? `/customer/product/${itProdId}` : '#'}
                              className="w-14 h-14 rounded-xl overflow-hidden bg-stone-50 border border-stone-200/80 shrink-0 block"
                            >
                              <img
                                src={itImg}
                                alt={itName}
                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                              />
                            </Link>
                            <div className="min-w-0">
                              <Link
                                to={itProdId ? `/customer/product/${itProdId}` : '#'}
                                className="text-xs sm:text-sm font-semibold text-stone-900 hover:text-[#0F766E] transition-colors line-clamp-1 block"
                              >
                                {itName}
                              </Link>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                                <span>Qty: {itQty}</span>
                                {it.attributes?.size && <span>• Size: {it.attributes.size}</span>}
                                {it.attributes?.color && <span>• {it.attributes.color}</span>}
                                {Number(it.couponDiscount || 0) > 0 && (
                                  <span className="text-emerald-700 font-semibold">
                                    • Coupon Discount: -{formatCurrency(it.couponDiscount)} (Refundable: {formatCurrency(getItemRefundAmount(it))})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-stone-100 text-stone-700 border border-stone-200 shrink-0">
                            {itStatus}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Order Footer Actions */}
                  <div className="px-4 sm:px-5 py-3 bg-stone-50/70 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-stone-500">
                      {order.statusSubtext}
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                      {!order.isDelivered && !order.isCancelled && !order.isDispatched && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order.realDbId || order.id)}
                          className="text-[11px] font-medium text-stone-500 hover:text-rose-600 transition-colors cursor-pointer underline underline-offset-2"
                        >
                          Cancel Order
                        </button>
                      )}

                      {order.isDelivered && order.productId && (
                        <Link
                          to={`/customer/product/${order.productId}#reviews`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 fill-blue-600 text-blue-600" />
                          <span>Rate &amp; Review</span>
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => setActiveTrackingModalOrder(order)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] hover:text-[#115E59] bg-[#E6F7F6] hover:bg-[#d4f2f0] border border-[#0EA5A4]/30 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer shadow-2xs"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Track your order</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Track Your Order Modal */}
      {activeTrackingModalOrder && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-4 shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Track your order
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Order Ref: {activeTrackingModalOrder.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTrackingModalOrder(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs overflow-y-auto flex-1 font-sans">
              {/* Current Status Card */}
              {(() => {
                const isDelivered = activeTrackingModalOrder.isDelivered;
                const steps = getTrackingSteps(isDelivered);
                const stepIdx = getTrackingStepIndex(activeTrackingModalOrder);
                const currentStepObj = steps[Math.min(stepIdx, steps.length - 1)] || steps[0];
                return (
                  <div className={`p-4 rounded-xl border ${
                    isDelivered
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : activeTrackingModalOrder.isDispatched
                      ? 'bg-blue-50/70 border-blue-200 text-blue-900'
                      : 'bg-[#FAF9F7] border-stone-200 text-stone-800'
                  } space-y-2`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] uppercase tracking-wider font-bold text-slate-500">
                        Current Status
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        isDelivered
                          ? 'bg-emerald-600 text-white'
                          : activeTrackingModalOrder.isDispatched
                          ? 'bg-blue-600 text-white'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {activeTrackingModalOrder.statusLabel}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-900">
                        {activeTrackingModalOrder.statusSubtext}
                      </p>
                      {(activeTrackingModalOrder.shipment?.courier ||
                        activeTrackingModalOrder.shipment?.trackingId ||
                        activeSubOrders.some((s) => s.shipment?.trackingId || s.trackingId)) && (
                        <p className="text-[11px] font-mono text-blue-800 bg-white/80 border border-blue-200 rounded-lg px-2.5 py-1 inline-block mt-1">
                          Courier:{' '}
                          <strong>
                            {activeTrackingModalOrder.shipment?.courier ||
                              activeSubOrders.find((s) => s.shipment?.courier || s.courier)?.shipment?.courier ||
                              activeSubOrders.find((s) => s.courier)?.courier ||
                              'Assigned'}
                          </strong>
                          {(activeTrackingModalOrder.shipment?.trackingId ||
                            activeSubOrders.find((s) => s.shipment?.trackingId || s.trackingId)) && (
                            <>
                              {' • '}AWB:{' '}
                              <strong>
                                {activeTrackingModalOrder.shipment?.trackingId ||
                                  activeSubOrders.find((s) => s.shipment?.trackingId || s.trackingId)?.shipment?.trackingId ||
                                  activeSubOrders.find((s) => s.trackingId)?.trackingId}
                              </strong>
                            </>
                          )}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500 mt-1">
                        Placed on {formatDate(activeTrackingModalOrder.date || activeTrackingModalOrder.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Gift Note details if this was a gift order */}
              {activeTrackingModalOrder.isGift && (
                <div className="p-3.5 rounded-xl border border-amber-300 bg-[#FFFDF5] space-y-1.5">
                  <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs uppercase tracking-wider">
                    <Gift className="w-3.5 h-3.5 text-amber-700" />
                    <span>Attached Gift Note</span>
                  </div>
                  <div className="bg-[#FAF6EC] p-3 rounded-lg border border-amber-200/60 font-serif italic text-stone-800 text-xs space-y-1">
                    {activeTrackingModalOrder.giftTo && (
                      <p className="font-sans font-bold not-italic text-stone-900 text-[11px]">
                        To: {activeTrackingModalOrder.giftTo}
                      </p>
                    )}
                    <p className="leading-relaxed whitespace-pre-wrap text-stone-800">
                      "{activeTrackingModalOrder.giftMessage}"
                    </p>
                    {activeTrackingModalOrder.giftFrom && (
                      <p className="font-sans font-bold not-italic text-stone-900 text-[11px] text-right">
                        — From: {activeTrackingModalOrder.giftFrom}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* 3-4 Step Order Journey Timeline */}
              <div className="space-y-3 pt-1">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-700" />
                  <span>Order Status Timeline</span>
                </h4>

                {(() => {
                  const isDelivered = activeTrackingModalOrder.isDelivered;
                  const steps = getTrackingSteps(isDelivered);
                  const currentIdx = getTrackingStepIndex(activeTrackingModalOrder);

                  return (
                    <div className="pl-3 border-l-2 border-stone-200 space-y-5 font-sans text-xs relative">
                      {steps.map((step, idx) => {
                        const isDispatchedStepDone =
                          step.key === 'dispatched' &&
                          (activeTrackingModalOrder.isDispatched ||
                            isDelivered ||
                            activeSubOrders.some((s) =>
                              ['dispatched', 'shipped', 'in_transit', 'delivered'].includes(
                                String(s.status || '').toLowerCase()
                              )
                            ));
                        const isCompleted =
                          idx < currentIdx ||
                          (idx === currentIdx && (isDelivered || isDispatchedStepDone));
                        const isCurrent = idx === currentIdx && !isCompleted;

                        return (
                          <div key={step.key} className="relative pl-4">
                            {/* Circle Indicator */}
                            <div
                              className={`absolute -left-[19px] top-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all ${
                                isCompleted
                                  ? 'bg-emerald-500 ring-4 ring-emerald-50 text-white'
                                  : isCurrent
                                  ? 'bg-blue-600 ring-4 ring-blue-100 animate-pulse'
                                  : 'bg-stone-300 ring-4 ring-stone-100'
                              }`}
                            >
                              {isCompleted && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                            </div>

                            <div className="space-y-0.5">
                              <p
                                className={`font-bold text-sm ${
                                  isCompleted
                                    ? 'text-emerald-950 font-semibold'
                                    : isCurrent
                                    ? 'text-blue-950 font-bold'
                                    : 'text-slate-400 font-medium'
                                }`}
                              >
                                {step.title}
                              </p>
                              <p className={`text-[11.5px] leading-relaxed ${isCurrent ? 'text-slate-700' : 'text-slate-500'}`}>
                                {step.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Vendor Sub-Orders Breakdown */}
              {activeSubOrders.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-stone-100">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5 text-slate-700" />
                    <span>Vendor Consignments ({activeSubOrders.length})</span>
                  </h4>
                  <div className="space-y-3">
                    {activeSubOrders.map((sub, sIdx) => {
                      const sellerName =
                        sub.seller ||
                        sub.vendor?.companyName ||
                        sub.vendor?.name ||
                        sub.vendorName ||
                        `Seller ${sIdx + 1}`;
                      const subOrderRef =
                        sub.vendorOrderNumber || sub.subOrderNumber || sub.id || sub._id || `SUB-${sIdx + 1}`;
                      const rawSubStatus = String(sub.status || 'placed').toLowerCase();
                      const isSubDispatched =
                        ['dispatched', 'shipped', 'in_transit', 'out_for_delivery'].includes(rawSubStatus) ||
                        (activeTrackingModalOrder.isDispatched &&
                          rawSubStatus !== 'delivered' &&
                          rawSubStatus !== 'cancelled');
                      const subStatus = isSubDispatched ? 'dispatched' : rawSubStatus;
                      const subTotal = sub.summary?.total ?? sub.total ?? 0;
                      const subItems = Array.isArray(sub.items) ? sub.items : [];

                      return (
                        <div
                          key={sub.id || sub._id || sIdx}
                          className="bg-stone-50/90 border border-stone-200/90 rounded-xl p-3 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-stone-900 text-xs capitalize">
                                  {sellerName}
                                </span>
                                {subTotal > 0 && (
                                  <span className="text-[11px] font-mono font-bold text-[#0F766E]">
                                    {formatCurrency(subTotal)}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10.5px] text-stone-500 font-mono block mt-0.5">
                                {subOrderRef}
                              </span>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border shrink-0 ${
                                subStatus === 'dispatched'
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {subStatus}
                            </span>
                          </div>

                          {subItems.length > 0 && (
                            <div className="space-y-2 pt-2 border-t border-stone-200/70">
                              {subItems.map((si, siIdx) => (
                                <div key={si.itemId || si._id || siIdx} className="flex items-center justify-between gap-2.5">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                  {(() => {
                                    const siVarObj =
                                      (si.variant && typeof si.variant === 'object' ? si.variant : null) ||
                                      (si.variantId && typeof si.variantId === 'object' ? si.variantId : null);
                                    const siProdObj =
                                      (si.product && typeof si.product === 'object' ? si.product : null) ||
                                      (si.productId && typeof si.productId === 'object' ? si.productId : null);
                                    const siImgUrl =
                                      getVariantImages(siVarObj, siProdObj)[0] ||
                                      extractSingleImageUrl(si.image) ||
                                      extractSingleImageUrl(si.img) ||
                                      extractSingleImageUrl(si.thumbnail);
                                    return siImgUrl ? (
                                      <img
                                        src={siImgUrl}
                                        alt={si.name}
                                        className="w-9 h-9 rounded-lg object-cover border border-stone-200 shrink-0 bg-white"
                                      />
                                    ) : null;
                                  })()}
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-stone-900 truncate">{si.name}</p>
                                      <p className="text-[10.5px] text-stone-500">
                                        Qty: {si.quantity || 1}
                                        {si.attributes?.size ? ` • ${si.attributes.size}` : ''}
                                        {si.attributes?.color ? ` • ${si.attributes.color}` : ''}
                                      </p>
                                      {Number(si.couponDiscount || 0) > 0 && (
                                        <p className="text-[10px] text-emerald-700 font-medium">
                                          Coupon Discount: -{formatCurrency(si.couponDiscount)} • Net refundable: {formatCurrency(getItemRefundAmount(si))}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  {si.total != null && (
                                    <span className="text-xs font-mono font-semibold text-stone-800 shrink-0">
                                      {formatCurrency(si.total)}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>
                  Total: <strong className="text-slate-900">{formatCurrency(activeTrackingModalOrder.amount)}</strong>
                </span>
                {(activeTrackingModalOrder.coupon?.code || Number(activeTrackingModalOrder.summary?.couponDiscount || activeTrackingModalOrder.couponDiscount || 0) > 0) && (
                  <span className="text-emerald-700 font-semibold">
                    Coupon ({activeTrackingModalOrder.coupon?.code || 'APPLIED'}): -{formatCurrency(activeTrackingModalOrder.summary?.couponDiscount ?? activeTrackingModalOrder.couponDiscount ?? 0)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveTrackingModalOrder(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] text-white hover:bg-black transition-colors cursor-pointer"
              >
                Close Tracking
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Orders;
