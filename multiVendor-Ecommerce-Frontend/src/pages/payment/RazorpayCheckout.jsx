// src/pages/payment/RazorpayCheckout.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  RefreshCw,
  Copy,
  ExternalLink,
  ChevronRight,
  Sparkles,
  ShoppingBag,
  MapPin,
  Terminal,
  Zap,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import {
  createOrderAsync,
  verifyPaymentAsync,
  getPaymentStatusAsync,
  retryPaymentAsync,
  paymentService,
} from '../../redux/payment/paymentApi';
import { clearPaymentState } from '../../redux/payment/paymentSlice';
import { fetchCustomerAddresses } from '../../redux/customer/customerSlice';
import { clearCart, clearAppliedCoupon } from '../../redux/cart/cartSlice';
import couponService from '../../services/couponService';
import CheckoutCouponBox from '../../components/coupons/CheckoutCouponBox';
import { getCouponErrorMessage } from '../../utils/couponUtils';
import { launchRazorpayCheckout } from '../../utils/razorpay';
import { formatCurrency } from '../../utils/formatters';
import { API_BASE_URL } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import GiftMessage from '../../components/customer/GiftMessage';

export const RazorpayCheckout = () => {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAuth();
  const addresses = useAppSelector((state) => state.customer.addresses) || [];
  const cartItems = useAppSelector((state) => state.cart.items) || [];
  const cartTotal = useAppSelector((state) => state.cart.total) || 0;

  // Stored token
  const defaultToken = localStorage.getItem('customer_token') || localStorage.getItem('auth_token') || '';
  const [token, setToken] = useState(defaultToken);
  const [tokenInfo, setTokenInfo] = useState('');

  // Order configuration
  const [source, setSource] = useState('direct'); // 'direct' | 'cart'
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [existingOrderId, setExistingOrderId] = useState('');

  // Gift message state
  const [giftData, setGiftData] = useState({
    isGift: false,
    to: '',
    message: '',
    from: '',
  });

  // Variant picker from live catalog
  const [availableVariants, setAvailableVariants] = useState([]);
  const [loadingVariants, setLoadingVariants] = useState(false);

  // Coupon & API preview summary
  const [directAppliedCoupon, setDirectAppliedCoupon] = useState(null);
  const [previewSummary, setPreviewSummary] = useState(null);
  const [couponError, setCouponError] = useState('');

  // Status & Logs
  const [statusMessage, setStatusMessage] = useState('Ready to test Razorpay online payments.');
  const [statusKind, setStatusKind] = useState('info'); // 'info' | 'success' | 'error' | 'pending'
  const [logs, setLogs] = useState([]);
  const [lastCreatedOrderId, setLastCreatedOrderId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [countdown, setCountdown] = useState('');

  // 1. Initialize addresses and token on mount
  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchCustomerAddresses());
    }
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
      const validId = defaultAddr._id || defaultAddr.id;
      if (validId && /^[0-9a-fA-F]{24}$/.test(String(validId))) {
        setSelectedAddressId(validId);
      }
    }
  }, [addresses, selectedAddressId]);

  // Decode token expiry
  useEffect(() => {
    if (!token) {
      setTokenInfo('');
      return;
    }
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (payload.exp) {
          const expDate = new Date(payload.exp * 1000);
          const isExpired = expDate < new Date();
          setTokenInfo(
            `Token expires ${expDate.toLocaleTimeString()} (${payload.email || user?.email || 'Active User'})${isExpired ? ' [EXPIRED]' : ''}`
          );
        }
      }
    } catch {
      setTokenInfo('');
    }
  }, [token, user]);

  // Expiry countdown timer (15 minutes window)
  useEffect(() => {
    if (!expiresAt) {
      setCountdown('');
      return;
    }
    const updateCountdown = () => {
      const now = new Date().getTime();
      const target = new Date(expiresAt).getTime();
      const diff = target - now;
      if (diff <= 0) {
        setCountdown('Order payment window expired (15m). Stock released.');
      } else {
        const mins = Math.floor(diff / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);
        setCountdown(`Payment time left: ${mins}m ${secs < 10 ? '0' : ''}${secs}s`);
      }
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const addLog = (title, data) => {
    const time = new Date().toLocaleTimeString();
    const formatted = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    setLogs((prev) => [`[${time}] ${title}\n${formatted}`, ...prev.slice(0, 49)]);
  };

  // 2. Fetch live variants from store
  const handleFindVariants = async () => {
    setLoadingVariants(true);
    try {
      const res = await paymentService.previewOrder({ source: 'cart' }).catch(() => null);
      // Fallback: fetch products from customer catalog
      const apiUrl = `${API_BASE_URL.replace(/\/+$/, '')}/products?limit=8`;
      const response = await fetch(apiUrl).catch(() => null);
      let items = [];
      if (response && response.ok) {
        const json = await response.json();
        items = json.data?.items || json.data?.products || [];
      } else {
        // Direct call to API endpoint if available
        const liveApiUrl = (import.meta.env.VITE_API_BASE_URL || 'https://vendor.starchainlabs.in/api/').replace(/\/+$/, '');
        const altRes = await fetch(`${liveApiUrl}/products?limit=8`);
        const json = await altRes.json();
        items = json.data?.items || json.data?.products || [];
      }

      const variants = [];
      items.forEach((p) => {
        if (p.defaultVariant && p.defaultVariant._id) {
          variants.push({
            productName: p.name,
            variantId: p.defaultVariant._id,
            price: p.defaultVariant.sellingPrice || p.defaultVariant.price || 999,
            stock: p.defaultVariant.stock ?? 10,
            sku: p.defaultVariant.sku || p.name,
          });
        }
      });

      setAvailableVariants(variants);
      if (variants.length > 0) {
        setVariantId(variants[0].variantId);
        setStatusMessage(`Loaded ${variants.length} store variants. Selected: ${variants[0].productName}`);
        setStatusKind('info');
      } else {
        setStatusMessage('No products with variants found in database.');
      }
    } catch (err) {
      addLog('Find Variants Failed', err.message);
      setStatusMessage(`Failed to load variants: ${err.message}`);
      setStatusKind('error');
    } finally {
      setLoadingVariants(false);
    }
  };

  // 3. Initiate Checkout Handler
  const handleOpenCheckout = ({ orderId, payment }) => {
    setLastCreatedOrderId(orderId);
    if (payment?.expiresAt) {
      setExpiresAt(payment.expiresAt);
    }

    addLog('Opening Razorpay Modal with Payload', payment);

    launchRazorpayCheckout({
      payment,
      orderId,
      storeName: 'Vendora Luxury Haute Couture',
      description: `Payment for Order ${payment.orderNumber}`,
      prefill: {
        name: user?.name || 'Luxury Patron',
        email: user?.email || '',
        contact: user?.phone || '9142448471',
      },
      onSuccess: async (resp) => {
        addLog('Razorpay Callback Response Received', resp);
        setStatusMessage('Payment authorized by customer. Verifying signature with backend...');
        setStatusKind('pending');

        try {
          const verifyResult = await dispatch(
            verifyPaymentAsync({
              orderId,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            })
          ).unwrap();

          addLog('Payment Verification Succeeded', verifyResult);
          setStatusMessage(
            `Order Confirmed & Verified! Order #${verifyResult.orderNumber || orderId} is now PLACED.`
          );
          setStatusKind('success');
          setExpiresAt(null);

          // Clear local cart if order was from cart
          if (source === 'cart') {
            dispatch(clearCart());
          }
        } catch (verifyErr) {
          addLog('Verification Failed', verifyErr);
          setStatusMessage(`Signature verification failed: ${verifyErr.message || verifyErr}`);
          setStatusKind('error');
        }
      },
      onDismiss: async () => {
        addLog('Razorpay Modal Dismissed', { orderId });
        setStatusMessage(
          'Checkout closed by customer. Checking status with backend to ensure synchronization...'
        );
        handleCheckStatus(orderId);
      },
      onFailure: (err) => {
        addLog('Razorpay Payment Declined/Failed', err);
        setStatusMessage(`Payment failed: ${err.description || err.code || 'Declined by bank'}`);
        setStatusKind('error');
      },
    });
  };

  // 4. Place New Order & Launch Razorpay
  const handlePlaceOrderAndPay = async () => {
    if (!selectedAddressId || !/^[0-9a-fA-F]{24}$/.test(selectedAddressId.trim())) {
      setStatusMessage('Please enter or select a valid 24-character hex Address ID.');
      setStatusKind('error');
      return;
    }

    const payload = {
      source,
      addressId: selectedAddressId.trim(),
      paymentMethod: 'ONLINE',
    };

    if (source === 'direct') {
      if (!variantId || !/^[0-9a-fA-F]{24}$/.test(variantId.trim())) {
        setStatusMessage('Please enter or select a valid 24-character hex Variant ID.');
        setStatusKind('error');
        return;
      }
      payload.variantId = variantId.trim();
      payload.quantity = Number(quantity) || 1;
    }

    if (directAppliedCoupon?.code) {
      payload.couponCode = directAppliedCoupon.code;
    }

    if (giftData.isGift) {
      payload.isGift = true;
      payload.giftTo = String(giftData.to || '').trim().slice(0, 40);
      payload.giftMessage = String(giftData.message || '').trim().slice(0, 250);
      payload.giftFrom = String(giftData.from || '').trim().slice(0, 40);
    }

    setIsProcessing(true);
    setStatusMessage('Creating order on backend and generating Razorpay payment token...');
    setStatusKind('pending');
    addLog('POST /api/user/orders Payload', payload);

    try {
      const result = await dispatch(createOrderAsync(payload)).unwrap();
      addLog('POST /api/user/orders Response', result);

      const order = result.order;
      const payment = result.payment;

      if (!payment) {
        // In case backend created COD order
        if (source === 'cart') dispatch(clearAppliedCoupon());
        setDirectAppliedCoupon(null);
        setStatusMessage(`Order created without payment requirement (Status: ${order?.status}).`);
        setStatusKind('success');
        return;
      }

      if (source === 'cart') dispatch(clearAppliedCoupon());
      setDirectAppliedCoupon(null);
      setStatusMessage(`Order #${order.orderNumber} created. Launching Razorpay payment gateway...`);
      handleOpenCheckout({ orderId: order._id, payment });
    } catch (err) {
      addLog('Create Order Error', err);
      const errMsg = getCouponErrorMessage(err, 'Check variant or stock');
      const isCouponIssue =
        Boolean(directAppliedCoupon?.code) &&
        (err?.status === 409 ||
          /coupon|expired|usage limit|no longer available|minimum order|already used/i.test(errMsg));

      if (isCouponIssue) {
        setCouponError(errMsg);
        setDirectAppliedCoupon(null);
        if (source === 'cart') dispatch(clearAppliedCoupon());
        try {
          const prevPayload = {
            source,
            ...(source === 'direct' && /^[0-9a-fA-F]{24}$/.test(variantId.trim())
              ? { variantId: variantId.trim(), quantity: Number(quantity) || 1 }
              : {}),
            ...(selectedAddressId && /^[0-9a-fA-F]{24}$/.test(selectedAddressId.trim())
              ? { addressId: selectedAddressId.trim() }
              : {}),
          };
          const prevRes = await couponService.previewOrder(prevPayload);
          const prevData = prevRes?.data || prevRes || {};
          if (prevData.summary) setPreviewSummary(prevData.summary);
        } catch {
          // ignore preview refresh error
        }
      }
      setStatusMessage(`Failed to place order: ${errMsg}`);
      setStatusKind('error');
    } finally {
      setIsProcessing(false);
    }
  };

  // 5. Pay Existing Order by ID
  const handlePayExistingOrder = async () => {
    const id = existingOrderId.trim();
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      setStatusMessage('Order ID must be a 24-character hexadecimal string.');
      setStatusKind('error');
      return;
    }

    setIsProcessing(true);
    setStatusMessage(`Requesting payment credentials for Order ${id}...`);
    setStatusKind('pending');
    addLog(`POST /api/user/orders/${id}/pay`, {});

    try {
      const result = await dispatch(retryPaymentAsync(id)).unwrap();
      addLog('Retry Payment Response', result);
      handleOpenCheckout({ orderId: id, payment: result.payment });
    } catch (err) {
      addLog('Retry Payment Error', err);
      setStatusMessage(`Payment initiation failed: ${err.message || 'Order may already be paid'}`);
      setStatusKind('error');
    } finally {
      setIsProcessing(false);
    }
  };

  // 6. Check Payment Status
  const handleCheckStatus = async (orderIdToCheck) => {
    const id = orderIdToCheck || existingOrderId.trim() || lastCreatedOrderId;
    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      setStatusMessage('No valid 24-character Order ID to check.');
      setStatusKind('error');
      return;
    }

    addLog(`GET /api/user/orders/${id}/payment-status`, {});
    try {
      const status = await dispatch(getPaymentStatusAsync(id)).unwrap();
      addLog('Payment Status Result', status);

      if (status.state === 'paid') {
        setStatusMessage(
          `Payment State: PAID (Order: ${status.orderStatus}) - ₹${status.amount || ''}`
        );
        setStatusKind('success');
        setExpiresAt(null);
      } else if (status.state === 'pending') {
        setStatusMessage(
          `Payment State: PENDING (Order: ${status.orderStatus}). Can retry: ${status.canRetry ? 'YES' : 'NO'}`
        );
        setStatusKind('pending');
        if (status.expiresAt) setExpiresAt(status.expiresAt);
      } else {
        setStatusMessage(`Payment State: ${status.state?.toUpperCase()} (Order: ${status.orderStatus})`);
        setStatusKind('error');
      }
    } catch (err) {
      addLog('Status Check Failed', err);
      setStatusMessage(`Status check failed: ${err.message || 'Razorpay unreachable'}`);
      setStatusKind('error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header Banner */}
      <div className="border-b border-black/[0.08] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Badge variant="gold" className="text-[10px] tracking-wider uppercase">
              Razorpay Checkout Protocol
            </Badge>
            <span className="text-xs text-status-success font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Live Gateway Integrated
            </span>
          </div>
          <h1 className="font-sans text-2xl sm:text-3xl font-bold text-prime-blue tracking-tight">
            Razorpay Online Payment Console
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            End-to-end sandbox & live verification for Cart and Direct variant orders with 15-minute escrow protection.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/customer/payment">
            <Button variant="outline" size="sm">
              Standard Checkout Flow
            </Button>
          </Link>
          <Link to="/customer/orders">
            <Button variant="gold" size="sm">
              My Orders
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Interactive Form (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Auth & Token */}
          <Card className="p-5 space-y-4 border-black/[0.08]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-prime-blue uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#FF5A00] text-white flex items-center justify-center text-[10px]">
                  1
                </span>
                User Token & Authentication
              </h2>
              {isAuthenticated ? (
                <Badge variant="gold" className="text-[9px]">
                  LOGGED IN AS {user?.role || 'CUSTOMER'}
                </Badge>
              ) : (
                <Badge className="bg-rose-100 text-rose-700 text-[9px]">NOT LOGGED IN</Badge>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Authorization Token (Bearer JWT)
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Bearer token or paste JWT"
                className="w-full text-xs font-mono px-3 py-2 border border-black/[0.12] rounded-xl bg-surface focus:outline-none focus:ring-1 focus:ring-prime-gold"
              />
              {tokenInfo && (
                <p className="text-[11px] text-emerald-700 font-mono mt-1">{tokenInfo}</p>
              )}
            </div>
          </Card>

          {/* Section 2: Address Selection */}
          <Card className="p-5 space-y-4 border-black/[0.08]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-prime-blue uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#FF5A00] text-white flex items-center justify-center text-[10px]">
                  2
                </span>
                Delivery Address ID (24 Hex Characters)
              </h2>
              <span className="text-[11px] text-text-secondary">
                {addresses.length} saved addresses
              </span>
            </div>

            {/* Address quick selector chips */}
            {addresses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {addresses.map((addr) => {
                  const id = addr._id || addr.id;
                  const isSelected = selectedAddressId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedAddressId(id)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition-all ${isSelected
                          ? 'border-prime-gold bg-prime-gold/10 font-semibold text-prime-blue ring-1 ring-prime-gold/50'
                          : 'border-black/[0.08] bg-surface hover:bg-white text-text-secondary'
                        }`}
                    >
                      <p className="font-bold truncate max-w-[200px]">{addr.name || 'Address'}</p>
                      <p className="text-[10px] text-text-muted truncate max-w-[200px]">
                        {addr.locality || addr.city || ''} ({String(id).slice(-6)})
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            <div>
              <input
                type="text"
                value={selectedAddressId}
                onChange={(e) => setSelectedAddressId(e.target.value)}
                placeholder="e.g. 665f8a91c2b5e7d4a1b2c3d4 (MongoDB ObjectId)"
                className="w-full text-xs font-mono px-3 py-2 border border-black/[0.12] rounded-xl bg-surface focus:outline-none focus:ring-1 focus:ring-prime-gold"
              />
            </div>
          </Card>

          {/* Section 3: Buy Source & Variant */}
          <Card className="p-5 space-y-4 border-black/[0.08]">
            <h2 className="text-sm font-bold text-prime-blue uppercase tracking-wider flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#FF5A00] text-white flex items-center justify-center text-[10px]">
                3
              </span>
              Order Source Configuration
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSource('direct')}
                className={`p-3 rounded-xl border text-center transition-all ${source === 'direct'
                    ? 'border-prime-gold bg-prime-gold/10 font-bold text-prime-blue'
                    : 'border-black/[0.08] bg-surface text-text-secondary'
                  }`}
              >
                <span className="block text-xs">Direct Buy (One Variant)</span>
                <span className="block text-[10px] text-text-muted font-normal mt-0.5">
                  Instant buy-now checkout
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSource('cart')}
                className={`p-3 rounded-xl border text-center transition-all ${source === 'cart'
                    ? 'border-prime-gold bg-prime-gold/10 font-bold text-prime-blue'
                    : 'border-black/[0.08] bg-surface text-text-secondary'
                  }`}
              >
                <span className="block text-xs">My Cart ({cartItems.length} items)</span>
                <span className="block text-[10px] text-text-muted font-normal mt-0.5">
                  Total: {formatCurrency(cartTotal)}
                </span>
              </button>
            </div>

            {source === 'direct' && (
              <div className="space-y-3 pt-2 border-t border-black/[0.06]">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-text-primary mb-1">
                      Variant ID (24-Hex MongoDB ObjectId)
                    </label>
                    <input
                      type="text"
                      value={variantId}
                      onChange={(e) => setVariantId(e.target.value)}
                      placeholder="e.g. 6ae5be920c03759cb61faa5f"
                      className="w-full text-xs font-mono px-3 py-2 border border-black/[0.12] rounded-xl bg-surface focus:outline-none focus:ring-1 focus:ring-prime-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-text-primary mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                      className="w-full text-xs px-3 py-2 border border-black/[0.12] rounded-xl bg-surface focus:outline-none focus:ring-1 focus:ring-prime-gold"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleFindVariants}
                    disabled={loadingVariants}
                  >
                    {loadingVariants ? 'Fetching Products...' : 'Find Variant from Store Catalog'}
                  </Button>
                </div>

                {availableVariants.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <p className="text-[11px] font-semibold text-text-secondary">Click to select variant:</p>
                    <div className="flex flex-wrap gap-2">
                      {availableVariants.map((v) => (
                        <button
                          key={v.variantId}
                          type="button"
                          onClick={() => {
                            setVariantId(v.variantId);
                            setStatusMessage(`Selected: ${v.productName} (₹${v.price})`);
                          }}
                          className={`text-left px-3 py-1.5 rounded-lg border text-[11px] transition-all ${variantId === v.variantId
                              ? 'border-prime-gold bg-prime-gold/15 text-prime-blue font-bold ring-1 ring-prime-gold'
                              : 'border-black/[0.08] bg-surface hover:bg-white text-text-secondary'
                            }`}
                        >
                          {v.productName}: ₹{v.price} (Stock {v.stock})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Section 4: Pay Existing Order */}
          <Card className="p-5 space-y-4 border-black/[0.08]">
            <h2 className="text-sm font-bold text-prime-blue uppercase tracking-wider flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#FF5A00] text-white flex items-center justify-center text-[10px]">
                4
              </span>
              Pay Existing Pending Order (Optional)
            </h2>
            <p className="text-xs text-text-secondary">
              If an order was created earlier and remains pending within the 15-minute window, you can re-open Razorpay checkout using its ID.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={existingOrderId}
                onChange={(e) => setExistingOrderId(e.target.value)}
                placeholder="24-character order _id"
                className="flex-1 text-xs font-mono px-3 py-2 border border-black/[0.12] rounded-xl bg-surface focus:outline-none focus:ring-1 focus:ring-prime-gold"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePayExistingOrder}
                disabled={isProcessing || !existingOrderId}
              >
                Pay Order
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleCheckStatus(existingOrderId)}
                disabled={!existingOrderId}
              >
                Check Status
              </Button>
            </div>
          </Card>

          {/* Section 5: Place Order & Pay Primary Action */}
          <Card className="p-6 space-y-4 border-prime-gold/30 bg-gradient-to-br from-white to-[#FAF8F5]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-prime-blue uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-prime-gold text-white flex items-center justify-center text-[10px]">
                  5
                </span>
                Execute Online Payment
              </h2>
              {countdown && (
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full animate-pulse">
                  <Clock className="w-3.5 h-3.5" /> {countdown}
                </div>
              )}
            </div>

            {/* Coupon Section */}
            <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-3">
              <CheckoutCouponBox
                source={source}
                variantId={variantId.trim()}
                quantity={Number(quantity) || 1}
                addressId={/^[0-9a-fA-F]{24}$/.test(selectedAddressId.trim()) ? selectedAddressId.trim() : undefined}
                appliedCoupon={directAppliedCoupon}
                externalError={couponError}
                isAuthenticated={Boolean(isAuthenticated || token)}
                disabled={isProcessing || (source === 'direct' && !/^[0-9a-fA-F]{24}$/.test(variantId.trim()))}
                onClearExternalError={() => setCouponError('')}
                onApplySuccess={({ code, coupon, summary }) => {
                  setDirectAppliedCoupon({ code, coupon, summary });
                  setPreviewSummary(summary);
                }}
                onRemoveSuccess={({ summary }) => {
                  setDirectAppliedCoupon(null);
                  setPreviewSummary(summary);
                }}
              />

              {previewSummary && (
                <div className="pt-2 border-t border-stone-100 space-y-1 text-xs text-stone-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-stone-900">{formatCurrency(previewSummary.subtotal ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST</span>
                    <span className="font-semibold text-stone-900">{formatCurrency(previewSummary.gstAmount ?? 0)}</span>
                  </div>
                  {directAppliedCoupon?.code && Number(previewSummary.couponDiscount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Coupon ({directAppliedCoupon.code})</span>
                      <span>-{formatCurrency(previewSummary.couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-stone-900 pt-1 border-t border-stone-100">
                    <span>Total to pay</span>
                    <span>{formatCurrency(previewSummary.finalPrice ?? 0)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Gift Note Option */}
            <GiftMessage
              value={giftData}
              onChange={(newVal) => setGiftData(newVal)}
            />

            {/* Dynamic Status Box */}
            <div
              className={`p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 ${statusKind === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : statusKind === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : statusKind === 'pending'
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-stone-50 border-stone-200 text-stone-700'
                }`}
            >
              {statusKind === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
              {statusKind === 'error' && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
              {statusKind === 'pending' && <RefreshCw className="w-4 h-4 text-amber-600 shrink-0 animate-spin mt-0.5" />}
              {statusKind === 'info' && <Zap className="w-4 h-4 text-[#8C6226] shrink-0 mt-0.5" />}
              <span className="leading-relaxed">{statusMessage}</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Button
                type="button"
                variant="gold"
                size="lg"
                className="w-full sm:w-auto flex-1 font-bold shadow-md cursor-pointer"
                onClick={handlePlaceOrderAndPay}
                disabled={isProcessing}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                {isProcessing ? 'Processing Transaction...' : 'Place Order & Pay with Razorpay'}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => handleCheckStatus()}
                disabled={!lastCreatedOrderId && !existingOrderId}
              >
                Check Payment Status
              </Button>
            </div>

            <p className="text-[11px] text-text-muted text-center sm:text-left">
              Razorpay Test Cards: <code className="bg-stone-100 px-1 py-0.5 rounded text-stone-800 font-mono">4111 1111 1111 1111</code>, Any future Expiry, CVV <code className="bg-stone-100 px-1 py-0.5 rounded font-mono">123</code>, OTP <code className="bg-stone-100 px-1 py-0.5 rounded font-mono">1234</code>.
            </p>
          </Card>
        </div>

        {/* Right Server Response Logs & Terminal (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-4 bg-[#14171F] border-stone-800 text-stone-200 h-full flex flex-col min-h-[560px]">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-prime-gold" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-stone-300">
                  Gateway Live Log Stream
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="text-[10px] font-mono text-stone-400 hover:text-white transition-colors"
              >
                Clear Log
              </button>
            </div>

            <div className="flex-1 overflow-y-auto mt-3 font-mono text-[11px] leading-relaxed space-y-3 max-h-[600px] pr-1">
              {logs.length === 0 ? (
                <p className="text-stone-500 italic py-8 text-center">
                  Live HTTP network exchanges with the backend & Razorpay will appear here in real time.
                </p>
              ) : (
                logs.map((logItem, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-stone-900/90 border border-stone-800 text-stone-300 whitespace-pre-wrap break-words"
                  >
                    {logItem}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default RazorpayCheckout;

