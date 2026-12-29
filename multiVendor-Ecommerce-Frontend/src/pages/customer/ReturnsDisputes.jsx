// src/pages/customer/ReturnsDisputes.jsx
import React, { useState, useEffect, useCallback } from 'react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { customerApi } from '../../redux/customer/customerApi';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { getItemRefundAmount } from '../../utils/couponUtils';
import {
  ShieldAlert,
  CheckCircle2,
  RotateCcw,
  LifeBuoy,
  Loader2,
  Package,
  Clock,
} from 'lucide-react';

export const ReturnsDisputes = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('returns'); // 'returns' | 'tickets'
  const [loading, setLoading] = useState(true);

  const [orders, setOrders] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [tickets, setTickets] = useState([]);

  // Return form state
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [reason, setReason] = useState('Item damaged or defective');
  const [notes, setNotes] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  // Support ticket form state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('order');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, refRes, tktRes] = await Promise.all([
        customerApi.getOrders({ page: 1, limit: 20 }).catch(() => null),
        customerApi.getRefunds({ page: 1, limit: 20 }).catch(() => null),
        customerApi.getSupportTickets({ page: 1, limit: 20 }).catch(() => null),
      ]);

      const ordList = ordRes?.data?.items || ordRes?.items || ordRes?.data?.orders || ordRes?.data || [];
      const refList = refRes?.data?.items || refRes?.items || refRes?.data?.refunds || refRes?.data || [];
      const tktList = tktRes?.data?.items || tktRes?.items || tktRes?.data?.tickets || tktRes?.data || [];

      const safeOrders = Array.isArray(ordList) ? ordList : [];
      setOrders(safeOrders);
      setRefunds(Array.isArray(refList) ? refList : []);
      setTickets(Array.isArray(tktList) ? tktList : []);

      if (safeOrders.length > 0 && !selectedOrderId) {
        const firstOrder = safeOrders[0];
        setSelectedOrderId(firstOrder._id || firstOrder.id || '');
        const items = firstOrder.items || [];
        if (items.length > 0) {
          setSelectedItemId(items[0]._id || items[0].id || '');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedOrderId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const currentOrder = orders.find((o) => (o._id || o.id) === selectedOrderId);
  const currentOrderItems = Array.isArray(currentOrder?.items) ? currentOrder.items : [];

  const handleOrderChange = (newOrderId) => {
    setSelectedOrderId(newOrderId);
    const ord = orders.find((o) => (o._id || o.id) === newOrderId);
    const firstItem = ord?.items?.[0];
    setSelectedItemId(firstItem?._id || firstItem?.id || '');
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrderId || !selectedItemId) {
      toast.warning('Please select an order and item to return.');
      return;
    }
    setSubmittingReturn(true);
    try {
      await customerApi.requestOrderItemReturn(selectedOrderId, selectedItemId, {
        reason: notes.trim() ? `${reason}: ${notes.trim()}` : reason,
      });
      toast.success('Return request submitted successfully.');
      setNotes('');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Unable to submit return request.');
    } finally {
      setSubmittingReturn(false);
    }
  };

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) {
      toast.warning('Please enter both a subject and a message.');
      return;
    }
    setSubmittingTicket(true);
    try {
      await customerApi.createSupportTicket({
        subject: ticketSubject.trim(),
        category: ticketCategory,
        message: ticketMessage.trim(),
        orderId: selectedOrderId || undefined,
      });
      toast.success('Support ticket created successfully.');
      setTicketSubject('');
      setTicketMessage('');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to create support ticket.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="warning">Escrow Protection & Concierge</Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-prime-blue">
            Returns, Refunds & Support Tickets
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Request item returns, track refund settlements, or raise a support ticket directly with our concierge team.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-stone-100 p-1 border border-stone-200 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('returns')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'returns'
                ? 'bg-[#FF5A00] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Returns & Refunds ({refunds.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'tickets'
                ? 'bg-[#FF5A00] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Support Tickets ({tickets.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'returns' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <h2 className="text-base font-bold text-prime-blue mb-4">Request Item Return</h2>
              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-stone-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading your orders...</span>
                </div>
              ) : orders.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <Package className="w-8 h-8 text-stone-300 mx-auto" />
                  <p className="text-xs text-stone-500">No orders found to request a return.</p>
                </div>
              ) : (
                <form onSubmit={handleReturnSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-text-primary mb-1">
                        Select Order
                      </label>
                      <select
                        value={selectedOrderId}
                        onChange={(e) => handleOrderChange(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-black/10 rounded-lg focus:border-prime-gold focus:outline-none bg-surface"
                      >
                        {orders.map((ord) => {
                          const oid = ord._id || ord.id;
                          return (
                            <option key={oid} value={oid}>
                              #{ord.orderNumber || String(oid).slice(-8).toUpperCase()} — {formatCurrency(ord.totalAmount || ord.grandTotal || 0)} ({ord.status || 'placed'})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-text-primary mb-1">
                        Select Item
                      </label>
                      <select
                        value={selectedItemId}
                        onChange={(e) => setSelectedItemId(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-black/10 rounded-lg focus:border-prime-gold focus:outline-none bg-surface"
                      >
                        {currentOrderItems.length === 0 ? (
                          <option value="">No items in order</option>
                        ) : (
                          currentOrderItems.map((it) => {
                            const iid = it._id || it.id;
                            const title = it.productName || it.product?.name || it.name || 'Order Item';
                            return (
                              <option key={iid} value={iid}>
                                {title} (Qty: {it.quantity || 1})
                              </option>
                            );
                          })
                        )}
                      </select>
                    </div>
                  </div>

                  {(() => {
                    const selectedItem = currentOrderItems.find(
                      (it) => String(it._id || it.id) === String(selectedItemId)
                    );
                    if (!selectedItem) return null;
                    const itemTotal =
                      Number(selectedItem.total ?? Number(selectedItem.price || 0) * Number(selectedItem.quantity || 1)) || 0;
                    const itemCouponDiscount = Number(selectedItem.couponDiscount || 0);
                    const refundable = getItemRefundAmount(selectedItem);
                    return (
                      <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5 text-stone-600">
                          <span>Item Total: <strong className="text-stone-900">{formatCurrency(itemTotal)}</strong></span>
                          {itemCouponDiscount > 0 && (
                            <span className="ml-3 text-emerald-700 font-semibold">
                              Coupon Discount: -{formatCurrency(itemCouponDiscount)}
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-stone-900">
                          Refundable Amount: {formatCurrency(refundable)}
                        </span>
                      </div>
                    );
                  })()}

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-text-primary mb-1">
                      Return Reason
                    </label>
                    <select
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-black/10 rounded-lg focus:border-prime-gold focus:outline-none bg-surface"
                    >
                      <option value="Item damaged or defective">Item damaged or defective</option>
                      <option value="Wrong item or size delivered">Wrong item or size delivered</option>
                      <option value="Quality or authenticity concern">Quality or authenticity concern</option>
                      <option value="Missing accessories or certification">Missing accessories or certification</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-text-primary mb-1">
                      Additional Details
                    </label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Describe specific discrepancies, seal conditions, or damage..."
                      className="w-full px-3 py-2 text-xs border border-black/10 rounded-lg focus:border-prime-gold focus:outline-none bg-surface"
                    />
                  </div>

                  <Button type="submit" variant="danger" disabled={submittingReturn} className="w-full">
                    {submittingReturn ? 'Submitting Return Request...' : 'Submit Return Request'}
                  </Button>
                </form>
              )}
            </Card>

            <Card>
              <h2 className="text-base font-bold text-prime-blue mb-3">My Refunds</h2>
              {refunds.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">No refund records found.</p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {refunds.map((ref) => {
                    const rid = ref._id || ref.id;
                    return (
                      <div key={rid} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-semibold text-stone-900">
                            Refund #{String(rid).slice(-8).toUpperCase()}
                          </p>
                          <p className="text-stone-500">{ref.reason || 'Return refund'}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-stone-900">
                            {formatCurrency(
                              ref.refundAmount !== undefined
                                ? ref.refundAmount
                                : ref.couponDiscount
                                ? getItemRefundAmount(ref)
                                : ref.amount || 0
                            )}
                          </p>
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                            {ref.status || 'pending'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="p-4 bg-[#FF5A00] text-white space-y-3">
              <div className="flex items-center gap-2 text-prime-gold text-xs font-bold uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>Escrow Protection Guarantee</span>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">
                When a return or refund request is lodged within the eligible return window, vendor escrow payout is held until administrative review is completed.
              </p>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <h2 className="text-base font-bold text-prime-blue mb-4">Create Support Ticket</h2>
            <form onSubmit={handleTicketSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-primary mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="e.g. Delivery delay or refund query"
                  className="w-full px-3 py-2 text-xs border border-black/10 rounded-lg focus:border-prime-gold focus:outline-none bg-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-primary mb-1">
                  Category
                </label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-black/10 rounded-lg focus:border-prime-gold focus:outline-none bg-surface"
                >
                  <option value="order">Order & Delivery</option>
                  <option value="refund">Refund & Return</option>
                  <option value="payment">Payment & Wallet</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-primary mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  placeholder="Describe your issue in detail..."
                  className="w-full px-3 py-2 text-xs border border-black/10 rounded-lg focus:border-prime-gold focus:outline-none bg-surface"
                />
              </div>
              <Button type="submit" disabled={submittingTicket} className="w-full">
                {submittingTicket ? 'Submitting...' : 'Submit Support Ticket'}
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-2">
            <h2 className="text-base font-bold text-prime-blue mb-4">My Support Tickets</h2>
            {tickets.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-stone-300 mx-auto" />
                <p className="text-xs text-stone-500">No support tickets raised yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {tickets.map((t) => {
                  const tid = t._id || t.id;
                  return (
                    <div key={tid} className="py-3.5 flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <p className="font-bold text-stone-900">{t.subject || 'Support Request'}</p>
                        <p className="text-stone-600 line-clamp-2">{t.message || t.description}</p>
                        <span className="inline-flex items-center gap-1 text-[10px] text-stone-400">
                          <Clock className="w-3 h-3" />
                          {t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : 'Recent'}
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-stone-100 text-stone-700 shrink-0">
                        {t.status || 'open'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default ReturnsDisputes;
