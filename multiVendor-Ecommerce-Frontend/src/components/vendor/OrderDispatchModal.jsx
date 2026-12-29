// src/components/vendor/OrderDispatchModal.jsx
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch } from '../../hooks/reduxHooks';
import {
  updateVendorVendorOrderTracking,
  addVendorVendorOrderEvent,
  updateVendorOrderItemStatus,
  fetchVendorOrders,
} from '../../redux/vendor/vendorSlice';
import { useToast } from '../../context/ToastContext';
import { X, Truck, Loader2, CheckCircle2, MapPin, Building2, Send } from 'lucide-react';

export const OrderDispatchModal = ({ isOpen, onClose, order, onDispatched }) => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  const [courier, setCourier] = useState('Delhivery');
  const [trackingId, setTrackingId] = useState(`TRK${Date.now().toString().slice(-8)}`);
  const [trackingUrl, setTrackingUrl] = useState('');
  const [hubLocation, setHubLocation] = useState('Central Luxury Sorting Hub');
  const [dispatchNote, setDispatchNote] = useState('Handed over to insured courier transit');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !order) return null;

  const orderId = order._id || order.id;
  const orderNum = order.orderNumber || orderId;

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!courier.trim() || !trackingId.trim()) {
      toast.warning('Courier and Tracking AWB are required');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Update item status to confirmed (Guide rule: Only 'confirmed', or 'cancelled' with reason. Never 'shipped'.)
      const firstItemId = order.items?.[0]?.itemId || order.items?.[0]?._id;
      if (firstItemId) {
        await dispatch(
          updateVendorOrderItemStatus({
            orderId,
            itemId: firstItemId,
            payload: { status: 'confirmed' },
          })
        ).unwrap().catch(() => {});
      }

      // 2. Add tracking metadata
      await dispatch(
        updateVendorVendorOrderTracking({
          id: orderId,
          payload: {
            courier: courier.trim(),
            trackingId: trackingId.trim(),
            trackingUrl: trackingUrl.trim() || `https://track.courier.com/${trackingId.trim()}`,
          },
        })
      ).unwrap().catch(() => {});

      // 3. Add initial dispatch timeline event
      await dispatch(
        addVendorVendorOrderEvent({
          id: orderId,
          payload: {
            label: 'Consignment Handed Over to Courier',
            location: hubLocation.trim(),
            note: dispatchNote.trim(),
          },
        })
      ).unwrap().catch(() => {});

      toast.success(
        `Consignment for ${orderNum} dispatched via ${courier} (AWB: ${trackingId})`,
        'Dispatch Successful'
      );

      if (onDispatched) onDispatched();
      dispatch(fetchVendorOrders({ page: 1, limit: 50 }));
      onClose();
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Dispatch update failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans">
      <div className="w-full max-w-lg bg-white rounded-2xl p-6 sm:p-7 shadow-2xl border border-[#E5E9F0]">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0] mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E6F7F6] text-[#0EA5A4] flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#0F172A]">
                Dispatch Order Consignment
              </h3>
              <p className="text-xs text-[#94A3B8] font-mono">Reference: {orderNum}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#0F172A] p-1.5 rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleDispatch} className="space-y-4 text-xs">
          <div>
            <label className="block text-[13px] font-medium text-[#475569] mb-1">
              Select Logistics Courier Partner <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              value={courier}
              onChange={(e) => setCourier(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D8DEE9] rounded-xl bg-white text-[#0F172A] outline-none cursor-pointer text-xs focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4]"
            >
              <option value="Delhivery">Delhivery Direct Express</option>
              <option value="BlueDart">Blue Dart Apex (Secured Air)</option>
              <option value="DTDC">DTDC Secure Transit</option>
              <option value="FedEx">FedEx International Priority</option>
              <option value="BVC Logistics">BVC Armored Courier</option>
            </select>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#475569] mb-1">
              Air Waybill / Tracking Number (AWB) <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              type="text"
              required
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="e.g. DELH1793445054"
              className="w-full px-3.5 py-2.5 border border-[#D8DEE9] rounded-xl outline-none text-xs font-mono text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#475569] mb-1">
              Live Courier Tracking URL (Optional)
            </label>
            <input
              type="url"
              value={trackingUrl}
              onChange={(e) => setTrackingUrl(e.target.value)}
              placeholder="https://track.delhivery.com/..."
              className="w-full px-3.5 py-2.5 border border-[#D8DEE9] rounded-xl outline-none text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-medium text-[#475569] mb-1">
                Dispatch Hub / Origin
              </label>
              <input
                type="text"
                value={hubLocation}
                onChange={(e) => setHubLocation(e.target.value)}
                placeholder="e.g. Mumbai Sorting Center"
                className="w-full px-3 py-2 border border-[#D8DEE9] rounded-xl outline-none text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#475569] mb-1">
                Security Dispatch Note
              </label>
              <input
                type="text"
                value={dispatchNote}
                onChange={(e) => setDispatchNote(e.target.value)}
                placeholder="Insured tamper-evident pouch"
                className="w-full px-3 py-2 border border-[#D8DEE9] rounded-xl outline-none text-xs text-[#0F172A] focus:ring-2 focus:ring-[#0EA5A4]/20 focus:border-[#0EA5A4]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-60 active:scale-95"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5 text-white" />
              )}
              <span>Confirm & Dispatch</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default OrderDispatchModal;

