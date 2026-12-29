// src/pages/admin/orders/AllOrdersConsolidated.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { fetchAdminOrders, fetchAdminOrderById } from '../../../redux/admin/adminApi';
import { formatCurrency } from '../../../utils/formatters';
import { isOrderDispatched } from '../../../utils/orderItemStage';
import { toast } from '../../../context/ToastContext';
import {
  Building,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Eye,
  Filter,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShoppingCart,
  Truck,
  User,
  X,
  Gift,
} from 'lucide-react';

export const AllOrdersConsolidated = () => {
  const dispatch = useAppDispatch();
  const rawOrders = useAppSelector((state) => state.admin?.orders || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [viewingOrder, setViewingOrder] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadOrders = async () => {
    setIsRefreshing(true);
    try {
      await dispatch(fetchAdminOrders()).unwrap();
    } catch (err) {
      console.warn('Could not load orders:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [dispatch]);

  // Normalize orders directly from Redux API
  const normalizedOrders = useMemo(() => {
    return (rawOrders || []).map((o) => {
      const id = o._id || o.id || `ORD-${Math.random().toString().slice(2, 6)}`;
      const orderNumber = o.orderNumber || id;
      const customerName = o.userId?.name || o.customerName || 'VIP Client';
      const customerEmail = o.userId?.email || o.customerEmail || '';
      const vendor = o.vendor?.companyName || o.vendor || 'Vendor Direct';
      const amount = Number(o.summary?.finalPrice ?? o.totalAmount ?? o.amount ?? 0);
      const rawStatus = String(o.status || o.orderStatus || 'Processing').toLowerCase().trim();
      const paymentMethod = o.payment?.method || o.paymentMethod || 'COD';
      const paymentStatus = o.payment?.status || o.paymentStatus || 'cod';
      const orderDate = o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-GB') : 'Today';
      const isGift = Boolean(o.isGift || o.giftMessage || o.giftData?.isGift);
      const giftTo = o.giftTo || o.giftData?.to || '';
      const giftMessage = o.giftMessage || o.giftData?.message || '';
      const giftFrom = o.giftFrom || o.giftData?.from || '';

      const rawItems =
        o.items ||
        o.orderItems ||
        o.products ||
        o.subOrders?.flatMap((so) => so.items || []) ||
        o.vendorOrders?.flatMap((vo) => vo.items || []) ||
        [];
      const items = Array.isArray(rawItems) ? rawItems : [];
      const dispatched = isOrderDispatched({ ...o, items });
      const status =
        rawStatus === 'delivered' || rawStatus === 'completed'
          ? 'delivered'
          : rawStatus === 'cancelled' || rawStatus === 'failed'
          ? rawStatus
          : dispatched
          ? 'dispatched'
          : o.status || o.orderStatus || 'Processing';

      return {
        ...o,
        id,
        orderNumber,
        customerName,
        customerEmail,
        vendor,
        amount,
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

  const handleOpenOrder = async (order) => {
    setViewingOrder(order);
    const orderId = order._id || order.id || order.orderNumber;
    if (orderId) {
      try {
        const res = await dispatch(fetchAdminOrderById(orderId)).unwrap();
        const fullOrder = res?.data?.order || res?.data || res?.order || res;
        if (fullOrder && typeof fullOrder === 'object') {
          const rawItems =
            fullOrder.items ||
            fullOrder.orderItems ||
            fullOrder.products ||
            fullOrder.subOrders?.flatMap((so) => so.items || []) ||
            fullOrder.vendorOrders?.flatMap((vo) => vo.items || []) ||
            [];
          setViewingOrder((prev) => ({
            ...prev,
            ...fullOrder,
            items: Array.isArray(rawItems) && rawItems.length > 0 ? rawItems : prev.items,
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
        o.vendor.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter.toLowerCase() === 'dispatched' || statusFilter.toLowerCase() === 'shipped'
          ? ['dispatched', 'shipped', 'in_transit'].includes(o.status.toLowerCase())
          : o.status.toLowerCase() === statusFilter.toLowerCase());

      const matchesPayment =
        paymentFilter === 'ALL' ||
        o.paymentStatus.toLowerCase().includes(paymentFilter.toLowerCase()) ||
        o.paymentMethod.toLowerCase().includes(paymentFilter.toLowerCase());

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [displayOrders, searchQuery, statusFilter, paymentFilter]);

  // Total GMV
  const totalGMV = useMemo(() => {
    return displayOrders.reduce((sum, o) => sum + Number(o.amount || 0), 0);
  }, [displayOrders]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Order ID', 'Customer', 'Email', 'Vendor', 'Amount (INR)', 'Payment Status', 'Order Status', 'Order Date'];
    const rows = filteredOrders.map((o) => [
      o.id,
      `"${o.customerName}"`,
      o.customerEmail,
      `"${o.vendor || '-'}"`,
      o.amount,
      o.paymentStatus,
      o.status,
      o.orderDate,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `all_orders_consolidated_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Orders exported to CSV.');
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'dispatched':
      case 'shipped':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'processing':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium">Global Audit Ledger</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            All Consolidated Orders
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Complete transaction history across customer orders, vendor direct sales, and COD reconciliations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadOrders}
            disabled={isRefreshing}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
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
            placeholder="Search by client name, email, or vendor..."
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
            <option value="Processing">Processing</option>
            <option value="dispatched">Dispatched</option>
            <option value="Delivered">Delivered</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Payment Types</option>
            <option value="Paid">Paid (Razorpay)</option>
            <option value="COD">COD Escrow</option>
          </select>
        </div>
      </div>

      {/* Consolidated Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Client & Order Ref</th>
                <th className="py-3 px-4">Fulfilling Vendor</th>
                <th className="py-3 px-4 text-right">Escrow GMV</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Order Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <ShoppingCart className="w-9 h-9 mx-auto mb-2 opacity-40 text-slate-400" />
                    <p className="font-semibold text-slate-600 text-sm">No consolidated orders found</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Customer transactions will appear here across all vendor stores.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <p className="font-mono text-slate-900">{o.orderNumber}</p>
                        {o.isGift && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <Gift className="w-2.5 h-2.5 text-amber-700" />
                            Gift
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700 font-semibold text-[11px]">{o.customerName}</p>
                      <p className="text-[10px] text-slate-400 font-normal">{o.customerEmail}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {o.vendor}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                      {formatCurrency(o.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-stone-100 text-slate-700 border border-stone-200">
                        {o.paymentMethod || o.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {o.orderDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border capitalize ${getStatusBadge(o.status)}`}>
                        {String(o.status || '').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenOrder(o)}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors cursor-pointer"
                        title="Inspect Order"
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

      {/* Inspect Order Modal with Complete Products Manifest */}
      {viewingOrder && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 text-base">
                    Order Overview: {viewingOrder.orderNumber}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-stone-200">
                    {viewingOrder.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Placed on {viewingOrder.orderDate} • Customer: {viewingOrder.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1 font-sans">
              {/* Order Metadata Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-stone-50 rounded-xl border border-stone-200/60">
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Client</span>
                  <span className="font-bold text-slate-800 truncate block">{viewingOrder.customerName}</span>
                  {viewingOrder.customerEmail && (
                    <span className="text-[10px] text-slate-500 truncate block">{viewingOrder.customerEmail}</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Total Value</span>
                  <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(viewingOrder.amount)}</span>
                  <span className="text-[10px] text-slate-500 block">Total order revenue</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Payment</span>
                  <span className="font-bold text-emerald-700 uppercase block">{viewingOrder.paymentStatus}</span>
                  <span className="text-[10px] text-slate-500 block">{viewingOrder.paymentMethod}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10.5px]">Fulfillment Status</span>
                  <span className="font-bold text-slate-800 capitalize block">{viewingOrder.status}</span>
                  <span className="text-[10px] text-slate-500 block">{viewingOrder.vendor}</span>
                </div>
              </div>

              {/* Gift Note Dossier for Packing Team */}
              {viewingOrder.isGift && (
                <div className="p-3.5 rounded-xl border border-amber-300 bg-[#FFFDF5] space-y-2">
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
                    {viewingOrder.giftTo && (
                      <p className="font-sans font-bold not-italic text-stone-900 text-[11px]">
                        To: {viewingOrder.giftTo}
                      </p>
                    )}
                    <p className="leading-relaxed whitespace-pre-wrap text-stone-800">
                      "{viewingOrder.giftMessage}"
                    </p>
                    {viewingOrder.giftFrom && (
                      <p className="font-sans font-bold not-italic text-stone-900 text-[11px] text-right">
                        — From: {viewingOrder.giftFrom}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* All Products in this Order */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between pb-1.5 border-b border-stone-100">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-[#0A1128]" />
                    <span>Products in this Order ({viewingOrder.items?.length || 0})</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Line item manifest & status
                  </span>
                </div>

                {!viewingOrder.items || viewingOrder.items.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-stone-200 text-center text-slate-400 text-xs">
                    No individual line items recorded for this order dossier.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {viewingOrder.items.map((item, idx) => {
                      const itemId = item._id || item.id || `item-${idx}`;
                      const productObj = item.product && typeof item.product === 'object' ? item.product : {};
                      const title = productObj.title || productObj.name || item.title || item.name || 'Product Article';
                      const rawImg = productObj.thumbnail || productObj.images?.[0] || item.thumbnail || item.image;
                      const imgUrl = rawImg || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=300&q=80';
                      const price = Number(item.price || item.unitPrice || item.sellingPrice || productObj.sellingPrice || 0);
                      const qty = Number(item.quantity || item.qty || 1);
                      const lineTotal = price * qty;
                      const variantInfo =
                        item.variant?.attributes?.size ||
                        item.variant?.size ||
                        item.variant?.name ||
                        (item.attributes ? Object.values(item.attributes).join(', ') : null) ||
                        item.size ||
                        'Standard Edition';
                      const vendorName = item.vendor?.companyName || item.vendor?.name || item.vendorName || viewingOrder.vendor || '';
                      const itemStatus = item.status || viewingOrder.status;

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
                              <span className="font-medium bg-stone-100 px-1.5 py-0.5 rounded text-[10px] text-slate-700">
                                {variantInfo}
                              </span>
                              {vendorName && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="truncate">{vendorName}</span>
                                </>
                              )}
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

                          <div className="shrink-0 ml-1">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold capitalize bg-stone-100 text-slate-700 border border-stone-200">
                              {itemStatus}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-stone-100 flex items-center justify-between shrink-0 bg-[#FAF9F7]">
              <span className="text-xs text-slate-500 font-medium">
                Total Order Amount: <strong className="text-slate-900 font-bold">{formatCurrency(viewingOrder.amount)}</strong>
              </span>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
              >
                Close Overview
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AllOrdersConsolidated;
