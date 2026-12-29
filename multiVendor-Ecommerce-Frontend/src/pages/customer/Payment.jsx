// src/pages/customer/Payment.jsx
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { clearCart, setShippingAddress, setAppliedCoupon, clearAppliedCoupon } from '../../redux/cart/cartSlice';
import { cartApi, syncCartWithServer } from '../../redux/cart/cartApi';
import couponService from '../../services/couponService';
import CheckoutCouponBox from '../../components/coupons/CheckoutCouponBox';
import { getCouponErrorMessage } from '../../utils/couponUtils';
import { toast } from '../../context/ToastContext';
import { customerApi } from '../../redux/customer/customerApi';
import { fetchCustomerAddresses } from '../../redux/customer/customerSlice';
import {
  createOrderAsync,
  verifyPaymentAsync,
  getPaymentStatusAsync,
} from '../../redux/payment/paymentApi';
import { launchRazorpayCheckout } from '../../utils/razorpay';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency, formatDate } from '../../utils/formatters';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import DepotOrderButton from '../../components/depot-order-button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  QrCode,
  Landmark,
  Truck,
  Sparkles,
  Check,
  AlertCircle,
  Copy,
} from 'lucide-react';

const isMongoId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || '').trim());

const isValidAddress = (addr) => {
  if (!addr || typeof addr !== 'object') return false;
  const fullName = String(addr.fullName || addr.name || '').trim();
  const phone = String(addr.phone || '').trim();
  const street = String(addr.street || addr.address || [addr.houseNumber, addr.street, addr.area].filter(Boolean).join(', ')).trim();
  const city = String(addr.city || '').trim();
  const state = String(addr.state || '').trim();
  const pincode = String(addr.pincode || addr.postalCode || '').trim();
  return Boolean(fullName && phone && street && city && state && pincode);
};

const formatAddressDisplay = (addr) => {
  if (!addr) return null;
  const fullName = String(addr.fullName || addr.name || '').trim();
  const phone = String(addr.phone || '').trim();
  const street = String(addr.street || addr.address || [addr.houseNumber, addr.street, addr.area].filter(Boolean).join(', ')).trim();
  const city = String(addr.city || '').trim();
  const state = String(addr.state || '').trim();
  const pincode = String(addr.pincode || addr.postalCode || '').trim();
  return {
    _id: addr._id || addr.id || addr.addressId || '',
    addressId: addr.addressId || addr._id || addr.id || '',
    fullName,
    phone,
    street,
    address: street,
    city,
    state,
    pincode,
    landmark: addr.landmark || '',
    email: addr.email || '',
  };
};

const TOP_BANKS = [
  { id: 'hdfc', name: 'HDFC Bank', code: 'HDFC' },
  { id: 'icici', name: 'ICICI Bank', code: 'ICICI' },
  { id: 'sbi', name: 'State Bank of India', code: 'SBI' },
  { id: 'axis', name: 'Axis Bank', code: 'AXIS' },
  { id: 'kotak', name: 'Kotak Mahindra', code: 'KOTAK' },
];

export const Payment = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { items, subtotal, shipping, tax, total, appliedCoupon, shippingAddress, giftData: reduxGiftData, loading, error } = useAppSelector(
    (state) => state.cart
  );
  const reduxAddresses = useAppSelector((state) => state.customer.addresses) || [];
  const [previewSummary, setPreviewSummary] = useState(appliedCoupon?.summary || null);
  const [couponError, setCouponError] = useState('');

  const currentGiftData = location.state?.giftData || reduxGiftData || {};

  // Address state resolved from router state, redux, or backend API
  const [addressLoading, setAddressLoading] = useState(true);
  const [currentAddress, setCurrentAddress] = useState(() => {
    const routerAddr = location.state?.address || location.state?.shippingAddress;
    if (isValidAddress(routerAddr)) return formatAddressDisplay(routerAddr);
    if (isValidAddress(shippingAddress)) return formatAddressDisplay(shippingAddress);
    return null;
  });

  const hasValidAddress = isValidAddress(currentAddress);

  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'netbanking' | 'cod'
  
  // UPI State
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);

  // Card State
  const [cardData, setCardData] = useState({
    number: '',
    name: currentAddress?.fullName || shippingAddress?.fullName || '',
    expiry: '',
    cvv: '',
  });

  // Netbanking State
  const [selectedBank, setSelectedBank] = useState('hdfc');

  // Processing & Confirmation State
  const [isProcessing, setIsProcessing] = useState(false);
  const autoRedirectTimerRef = useRef(null);
  const [processStep, setProcessStep] = useState('');
  const [orderConfirmed, setOrderConfirmed] = useState(null);
  const [paymentError, setPaymentError] = useState(null);

  // Guest guard: if user is not authenticated, redirect to login with returnUrl
  useEffect(() => {
    const hasToken = Boolean(localStorage.getItem('customer_token') || localStorage.getItem('user_token'));
    if (!isAuthenticated && !hasToken) {
      const returnUrl = `${location.pathname}${location.search}${location.hash}`;
      navigate('/auth/login', { state: { from: location, returnUrl }, replace: true });
    }
  }, [isAuthenticated, location, navigate]);

  useEffect(() => {
    if (!orderConfirmed && isAuthenticated) {
      dispatch(syncCartWithServer());
    }
  }, [dispatch, orderConfirmed, isAuthenticated]);

  const cartSignature = items.map((i) => `${i.variantId || i.id}:${i.quantity || 1}`).join('|');

  useEffect(() => {
    if (orderConfirmed || !isAuthenticated || items.length === 0) return;
    let active = true;
    const validAddrId = isMongoId(currentAddress?.addressId) ? currentAddress.addressId : undefined;

    const refreshSummary = async () => {
      if (appliedCoupon?.code) {
        try {
          const res = await couponService.applyOrderCoupon({
            source: 'cart',
            couponCode: appliedCoupon.code,
            ...(validAddrId ? { addressId: validAddrId } : {}),
          });
          const data = res?.data || res || {};
          if (active && data.summary) {
            setPreviewSummary(data.summary);
            dispatch(
              setAppliedCoupon({
                code: data.coupon?.code || appliedCoupon.code,
                coupon: data.coupon || appliedCoupon.coupon,
                summary: data.summary,
              })
            );
            setCouponError('');
            return;
          }
        } catch (err) {
          if (active) {
            const msg = getCouponErrorMessage(err, 'Applied coupon is no longer valid.');
            setCouponError(msg);
            dispatch(clearAppliedCoupon());
          }
        }
      }

      try {
        const res = await couponService.previewOrder({
          source: 'cart',
          ...(validAddrId ? { addressId: validAddrId } : {}),
        });
        const data = res?.data || res || {};
        if (active && data.summary) {
          setPreviewSummary(data.summary);
        }
      } catch {
        // fallback to existing redux values
      }
    };

    refreshSummary();
    return () => {
      active = false;
    };
  }, [
    orderConfirmed,
    isAuthenticated,
    items.length,
    cartSignature,
    appliedCoupon?.code,
    currentAddress?.addressId,
    dispatch,
  ]);

  // Synchronize cardholder name when address resolves
  useEffect(() => {
    if (currentAddress?.fullName && !cardData.name) {
      setCardData((prev) => ({ ...prev, name: currentAddress.fullName }));
    }
  }, [currentAddress]);

  // Address Resolution Effect on Mount
  useEffect(() => {
    if (orderConfirmed) return;
    let isMounted = true;

    const resolveAddress = async () => {
      // 1. Router location state
      const routerAddr = location.state?.address || location.state?.shippingAddress;
      if (isValidAddress(routerAddr)) {
        if (isMounted) {
          const norm = formatAddressDisplay(routerAddr);
          setCurrentAddress(norm);
          dispatch(setShippingAddress(norm));
          setAddressLoading(false);
        }
        return;
      }

      // 2. Redux cart shippingAddress
      if (isValidAddress(shippingAddress)) {
        if (isMounted) {
          const norm = formatAddressDisplay(shippingAddress);
          setCurrentAddress(norm);
          setAddressLoading(false);
        }
        return;
      }

      // 3. Backend GET /api/user/addresses
      try {
        setAddressLoading(true);
        const res = await customerApi.getAddresses();
        const data = res?.data?.data?.addresses || res?.data?.addresses || res?.data?.data || res?.data || [];
        const list = Array.isArray(data) ? data : [];
        dispatch(fetchCustomerAddresses());

        const defaultAddr = list.find((a) => a.isDefault && isValidAddress(a)) || list.find((a) => isValidAddress(a));
        if (defaultAddr && isMounted) {
          const norm = formatAddressDisplay(defaultAddr);
          setCurrentAddress(norm);
          dispatch(setShippingAddress(norm));
          setAddressLoading(false);
          return;
        }
      } catch (err) {
        console.error('Failed to retrieve addresses on payment mount:', err);
      }

      // 4. No valid address found -> redirect to /customer/checkout
      if (isMounted) {
        setAddressLoading(false);
        navigate('/customer/checkout', {
          replace: true,
          state: { message: 'Please select a delivery address first.' },
        });
      }
    };

    resolveAddress();

    return () => {
      isMounted = false;
    };
  }, [dispatch, location.state, navigate, orderConfirmed]);

  // Clear popup auto-close timer on unmount
  useEffect(() => {
    return () => {
      if (autoRedirectTimerRef.current) {
        clearTimeout(autoRedirectTimerRef.current);
        autoRedirectTimerRef.current = null;
      }
    };
  }, []);

  // Lock background page scroll while Order Confirmed popup is open and restore on close/redirect/unmount
  useEffect(() => {
    if (!orderConfirmed || typeof document === 'undefined') return undefined;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [orderConfirmed]);

  // If order is not confirmed, check address loading and validation
  if (!orderConfirmed) {
    if (addressLoading) {
      return (
        <div className="py-24 text-center space-y-4">
          <div className="w-8 h-8 border-2 border-prime-blue border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-text-secondary">Loading delivery address...</p>
        </div>
      );
    }

    if (!isValidAddress(currentAddress)) {
      return null; // Redirecting to /customer/checkout
    }

    if (loading && items.length === 0) {
      return (
        <div className="py-24 text-center space-y-4">
          <div className="w-8 h-8 border-2 border-prime-blue border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-text-secondary">Retrieving your order details from server...</p>
        </div>
      );
    }

    if (error && items.length === 0) {
      return (
        <div className="py-16 text-center space-y-4">
          <h2 className="font-sans text-xl font-bold text-rose-600">Failed to Load Order</h2>
          <p className="text-xs text-text-secondary">{error}</p>
          <Button variant="outline" size="sm" onClick={() => dispatch(syncCartWithServer())} className="mt-2">
            Retry
          </Button>
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <div className="py-16 text-center space-y-4">
          <h2 className="font-sans text-2xl font-bold text-prime-blue">No Pending Transaction</h2>
          <p className="text-xs text-text-secondary">Your cart is empty. Please select products from the catalog.</p>
          <Link to="/">
            <Button variant="gold" size="sm" className="mt-2">
              Explore Collections
            </Button>
          </Link>
        </div>
      );
    }
  }

  const handleCardNumberChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardData((prev) => ({ ...prev, number: formatted }));
  };

  const handleExpiryChange = (e) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length > 2) {
      raw = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    }
    setCardData((prev) => ({ ...prev, expiry: raw }));
  };

  const handleCvvChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 3);
    setCardData((prev) => ({ ...prev, cvv: raw }));
  };

  const getVariantId = (it) => {
    const candidate = it.variantId || it.defaultVariant?._id || it.variants?.[0]?._id;
    return isMongoId(candidate) ? String(candidate) : null;
  };

  const showConfirmed = (order) => {
    if (autoRedirectTimerRef.current) {
      clearTimeout(autoRedirectTimerRef.current);
      autoRedirectTimerRef.current = null;
    }
    dispatch(clearCart());
    setPreviewSummary(null);
    setCouponError('');
    setPaymentError(null);
    setIsProcessing(false);
    setProcessStep('');
    setOrderConfirmed({
      id: order.orderNumber || order._id,
      _id: order._id,
      amount: order.summary?.finalPrice ?? previewSummary?.finalPrice ?? total,
      item: items[0]?.name + (items.length > 1 ? ` (+${items.length - 1} more)` : ''),
      shippingAddress: currentAddress || shippingAddress,
    });
  };

  const startCloseTimer = () => {
    if (autoRedirectTimerRef.current) {
      clearTimeout(autoRedirectTimerRef.current);
    }
    autoRedirectTimerRef.current = window.setTimeout(() => {
      autoRedirectTimerRef.current = null;
      setOrderConfirmed(null);
      navigate('/customer/orders');
    }, 1500);
  };

  const handleConfirmedModalAction = (targetPath) => {
    if (autoRedirectTimerRef.current) {
      clearTimeout(autoRedirectTimerRef.current);
      autoRedirectTimerRef.current = null;
    }
    setOrderConfirmed(null);
    navigate(targetPath);
  };

  const handleExecutePayment = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setPaymentError(null);
    setIsProcessing(true);

    try {
      if (!isAuthenticated) {
        setIsProcessing(false);
        const returnUrl = `${location.pathname}${location.search}${location.hash}`;
        navigate('/auth/login', { state: { from: location, returnUrl } });
        return;
      }
      if (!isValidAddress(currentAddress)) {
        throw new Error('Please select a delivery address before payment.');
      }

      // ---- 1. Delivery address (backend addressId) ----
      setProcessStep('Saving delivery address...');
      let addressId = [
        currentAddress?.addressId,
        currentAddress?._id,
        reduxAddresses.find((a) => a.isDefault && isMongoId(a._id))?._id,
        reduxAddresses.find((a) => isMongoId(a._id))?._id,
      ].find((x) => isMongoId(x));

      if (!addressId) {
        const phone = String(currentAddress.phone || '').replace(/\D/g, '').slice(-10);
        const pin = String(currentAddress.pincode || '').replace(/\D/g, '').slice(0, 6);
        const created = await customerApi.createAddress({
          fullName: currentAddress.fullName,
          phone,
          houseNumber: String(currentAddress.street || currentAddress.address).split(',')[0].trim().slice(0, 30) || 'NA',
          street: currentAddress.street || currentAddress.address,
          area: currentAddress.city,
          landmark: currentAddress.landmark || undefined,
          city: currentAddress.city,
          state: currentAddress.state,
          pincode: pin,
          country: 'India',
          addressType: 'HOME',
          isDefault: true,
        });
        addressId = (created?.data || created)?._id;
        if (!isMongoId(addressId)) throw new Error('Failed to save delivery address on server.');
      }

      // ---- 2. Sync cart items with backend ----
      setProcessStep('Verifying cart items...');
      const bad = items.filter((it) => !getVariantId(it));
      if (bad.length > 0) {
        throw new Error(
          `The following product(s) are missing variant details: ${bad.map((b) => b.name).join(', ')}. Please re-add them to the cart.`
        );
      }
      await cartApi.clearCart().catch(() => {});
      for (const it of items) {
        await cartApi.addItem({ variantId: getVariantId(it), quantity: it.quantity || 1 });
      }

      // ---- 3. Create order on backend ----
      setProcessStep('Placing your order...');
      const isOnline = paymentMethod !== 'cod';
      const orderPayload = {
        source: 'cart',
        addressId,
        paymentMethod: isOnline ? 'ONLINE' : 'COD',
        isGift: Boolean(currentGiftData.isGift),
        giftTo: String(currentGiftData.to || '').trim().slice(0, 40),
        giftMessage: String(currentGiftData.message || '').trim().slice(0, 250),
        giftFrom: String(currentGiftData.from || '').trim().slice(0, 40),
        ...(appliedCoupon?.code ? { couponCode: appliedCoupon.code } : {}),
      };

      const result = await dispatch(
        createOrderAsync(orderPayload)
      ).unwrap();

      const order = result?.order;
      const payment = result?.payment;
      if (!order?._id) throw new Error('Server did not return an order ID. Order placement failed.');

      // ---- 4a. COD: order confirmed ----
      if (!isOnline) {
        showConfirmed(order);
        return;
      }

      // ---- 4b. Online: Razorpay ----
      if (!payment?.razorpayOrderId) throw new Error('Payment gateway details not received.');
      setProcessStep('Opening payment gateway...');

      await launchRazorpayCheckout({
        payment: {
          keyId: payment.keyId || payment.key,
          razorpayOrderId: payment.razorpayOrderId,
          amount: payment.amount,
          currency: payment.currency || 'INR',
          orderNumber: order.orderNumber,
        },
        orderId: order._id,
        storeName: 'Vendora Luxury Marketplace',
        description: `Order ${order.orderNumber || ''}`,
        prefill: {
          name: currentAddress.fullName,
          email: currentAddress.email || user?.email || '',
          contact: currentAddress.phone || user?.phone || '',
        },
        onSuccess: async (resp) => {
          try {
            setProcessStep('Verifying payment confirmation...');
            const verified = await dispatch(
              verifyPaymentAsync({
                orderId: order._id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              })
            ).unwrap();
            showConfirmed(verified?.order || verified || order);
          } catch (verifyErr) {
            setIsProcessing(false);
            setProcessStep('');
            setPaymentError(verifyErr?.message || 'Payment verification failed. Please contact support.');
          }
        },
        onDismiss: () => {
          setIsProcessing(false);
          setProcessStep('');
        },
        onFailure: (err) => {
          setIsProcessing(false);
          setProcessStep('');
          setPaymentError(err?.description || err?.message || 'Payment transaction failed.');
        },
      });
    } catch (err) {
      setIsProcessing(false);
      setProcessStep('');
      const errMsg = getCouponErrorMessage(err, 'Unable to place order. Please try again.');
      const isCouponIssue =
        Boolean(appliedCoupon?.code) &&
        (err?.status === 409 ||
          /coupon|expired|usage limit|no longer available|minimum order|already used/i.test(errMsg));

      if (isCouponIssue) {
        setCouponError(errMsg);
        toast.error(errMsg);
        dispatch(clearAppliedCoupon());
        try {
          const validAddrId = isMongoId(currentAddress?.addressId) ? currentAddress.addressId : undefined;
          const prevRes = await couponService.previewOrder({
            source: 'cart',
            ...(validAddrId ? { addressId: validAddrId } : {}),
          });
          const prevData = prevRes?.data || prevRes || {};
          if (prevData.summary) setPreviewSummary(prevData.summary);
        } catch {
          // ignore preview refresh failure
        }
      }
      setPaymentError(errMsg);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 ">
      {/* Checkout Progress Stepper */}
      <div className="max-w-2xl mx-auto py-2">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-prime-gold -z-0" />

          {/* Step 1: Cart */}
          <Link to="/customer/cart" className="flex flex-col items-center gap-1.5 relative z-10">
            <div className="w-8 h-8 rounded-full bg-prime-gold text-black flex items-center justify-center font-bold text-xs shadow-sm">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-prime-blue">1. Cart Vault</span>
          </Link>

          {/* Step 2: Shipping */}
          <Link to="/customer/checkout" className="flex flex-col items-center gap-1.5 relative z-10">
            <div className="w-8 h-8 rounded-full bg-prime-gold text-black flex items-center justify-center font-bold text-xs shadow-sm">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-prime-blue">2. Shipping Details</span>
          </Link>

          {/* Step 3: Payment (Active) */}
          <div className="flex flex-col items-center gap-1.5 relative z-10">
            <div className="w-8 h-8 rounded-full bg-[#FF5A00] text-prime-gold ring-4 ring-prime-gold/20 flex items-center justify-center font-bold text-xs shadow-sm">
              3
            </div>
            <span className="text-[11px] font-bold text-prime-blue">3. Payment & Escrow</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Payment Method Selection */}
        <div className="lg:col-span-2 space-y-6">
          {/* Delivering To Overview Card */}
          <Card className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-black/[0.08] bg-white">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FF5A00]/5 text-prime-gold flex items-center justify-center flex-shrink-0 mt-0.5">
                <Truck className="w-4 h-4" />
              </div>
              <div className="text-xs leading-relaxed">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-sans font-bold text-sm text-prime-blue">
                    Delivering to: {currentAddress?.fullName}
                  </span>
                  <Badge variant="gold" className="text-[9px] py-0 px-1.5 font-mono">
                    VERIFIED
                  </Badge>
                </div>
                <p className="text-text-secondary truncate max-w-md">
                  {currentAddress?.street || currentAddress?.address}, {currentAddress?.city}, {currentAddress?.state} - {currentAddress?.pincode}
                </p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  Contact: <span className="font-semibold text-text-primary">{currentAddress?.phone}</span>
                  {currentAddress?.email ? (
                    <> • <span className="font-semibold text-text-primary">{currentAddress.email}</span></>
                  ) : null}
                </p>
              </div>
            </div>
            <Link
              to="/customer/checkout"
              className="text-xs font-semibold text-prime-blue hover:text-prime-gold underline flex-shrink-0"
            >
              Change Address
            </Link>
          </Card>

          {/* Payment Method Selector Card */}
          <Card className="p-6 sm:p-8 space-y-6 border-prime-gold/20">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="gold">Encrypted Gateway</Badge>
                <span className="text-xs text-status-success flex items-center gap-1 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  PCI-DSS Level 1 Handshake
                </span>
              </div>
              <h2 className="font-sans text-2xl font-bold text-prime-blue">
                Select Payment Mode
              </h2>
              <p className="text-xs text-text-secondary mt-1">
                All transactions are backed by our 15-Day Escrow Buffer Protocol. No risk of fraud or non-delivery.
              </p>
            </div>

            {/* Address Missing Alert Banner */}
            {!hasValidAddress && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3.5 text-amber-900 animate-fade-in shadow-sm">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-sans font-bold text-sm text-amber-900">Delivery address required</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md font-semibold">Address Missing</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed font-sans">
                    Please select a delivery address before payment.
                  </p>
                  <div className="pt-1.5">
                    <Link
                      to="/customer/checkout"
                      className="inline-flex px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      Select Address
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Failure Alert Banner */}
            {paymentError && hasValidAddress && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3.5 text-red-800 animate-fade-in shadow-sm">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-sans font-bold text-sm text-red-900">Payment Failed</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-red-100 text-red-800 rounded-md font-semibold">Gateway Error</span>
                  </div>
                  <p className="text-xs text-red-700 leading-relaxed font-sans">
                    {paymentError}
                  </p>
                  <div className="pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentError(null);
                        handleExecutePayment();
                      }}
                      className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      Retry Payment
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Method Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                disabled={!hasValidAddress}
                onClick={() => {
                  if (!hasValidAddress) return;
                  setPaymentMethod('upi');
                  setPaymentError(null);
                }}
                className={`p-3.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  !hasValidAddress
                    ? 'opacity-50 cursor-not-allowed border-black/[0.08] bg-surface text-text-secondary'
                    : paymentMethod === 'upi'
                    ? 'border-prime-gold bg-prime-gold/10 font-bold text-prime-blue ring-1 ring-prime-gold/40 cursor-pointer'
                    : 'border-black/[0.08] bg-surface hover:bg-white text-text-secondary cursor-pointer'
                }`}
              >
                <QrCode className="w-5 h-5 text-prime-gold" />
                <span className="text-xs font-semibold">UPI & QR</span>
                <span className="text-[9px] font-mono text-emerald-600">Fastest</span>
              </button>

              <button
                type="button"
                disabled={!hasValidAddress}
                onClick={() => {
                  if (!hasValidAddress) return;
                  setPaymentMethod('card');
                  setPaymentError(null);
                }}
                className={`p-3.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  !hasValidAddress
                    ? 'opacity-50 cursor-not-allowed border-black/[0.08] bg-surface text-text-secondary'
                    : paymentMethod === 'card'
                    ? 'border-prime-gold bg-prime-gold/10 font-bold text-prime-blue ring-1 ring-prime-gold/40 cursor-pointer'
                    : 'border-black/[0.08] bg-surface hover:bg-white text-text-secondary cursor-pointer'
                }`}
              >
                <CreditCard className="w-5 h-5 text-prime-blue" />
                <span className="text-xs font-semibold">Cards</span>
                <span className="text-[9px] font-mono text-slate-500">Credit / Debit</span>
              </button>

              <button
                type="button"
                disabled={!hasValidAddress}
                onClick={() => {
                  if (!hasValidAddress) return;
                  setPaymentMethod('netbanking');
                  setPaymentError(null);
                }}
                className={`p-3.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  !hasValidAddress
                    ? 'opacity-50 cursor-not-allowed border-black/[0.08] bg-surface text-text-secondary'
                    : paymentMethod === 'netbanking'
                    ? 'border-prime-gold bg-prime-gold/10 font-bold text-prime-blue ring-1 ring-prime-gold/40 cursor-pointer'
                    : 'border-black/[0.08] bg-surface hover:bg-white text-text-secondary cursor-pointer'
                }`}
              >
                <Landmark className="w-5 h-5 text-prime-blue" />
                <span className="text-xs font-semibold">Net Banking</span>
                <span className="text-[9px] font-mono text-slate-500">All Banks</span>
              </button>

              <button
                type="button"
                disabled={!hasValidAddress}
                onClick={() => {
                  if (!hasValidAddress) return;
                  setPaymentMethod('cod');
                  setPaymentError(null);
                }}
                className={`p-3.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  !hasValidAddress
                    ? 'opacity-50 cursor-not-allowed border-black/[0.08] bg-surface text-text-secondary'
                    : paymentMethod === 'cod'
                    ? 'border-prime-gold bg-prime-gold/10 font-bold text-prime-blue ring-1 ring-prime-gold/40 cursor-pointer'
                    : 'border-black/[0.08] bg-surface hover:bg-white text-text-secondary cursor-pointer'
                }`}
              >
                <Truck className="w-5 h-5 text-emerald-600" />
                <span className="text-xs font-semibold">Pay COD</span>
                <span className="text-[9px] font-mono text-slate-500">Pay on Handover</span>
              </button>
            </div>

            {/* Method A: UPI Details */}
            {paymentMethod === 'upi' && (
              <div className="p-5 rounded-2xl bg-surface border border-prime-gold/30 space-y-5 animate-fade-in">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  {/* Dynamic Luxury UPI QR Code Mockup */}
                  <div className="p-3 bg-white rounded-2xl border border-black/[0.08] shadow-sm flex flex-col items-center text-center flex-shrink-0">
                    <div className="w-36 h-36 bg-gradient-to-br from-slate-900 to-[#0A1128] rounded-xl flex flex-col items-center justify-center p-2 text-white relative overflow-hidden">
                      <div className="absolute inset-0 bg-white p-2 flex items-center justify-center">
                        {/* Authentic SVG QR Code Representation */}
                        <svg className="w-full h-full" viewBox="0 0 100 100" fill="currentColor">
                          <path d="M0,0 h30 v30 h-30 z M5,5 h20 v20 h-20 z M10,10 h10 v10 h-10 z" />
                          <path d="M70,0 h30 v30 h-30 z M75,5 h20 v20 h-20 z M80,10 h10 v10 h-10 z" />
                          <path d="M0,70 h30 v30 h-30 z M5,75 h20 v20 h-20 z M10,80 h10 v10 h-10 z" />
                          <rect x="40" y="10" width="10" height="20" />
                          <rect x="15" y="40" width="20" height="10" />
                          <rect x="45" y="45" width="10" height="10" />
                          <rect x="70" y="45" width="20" height="10" />
                          <rect x="45" y="70" width="15" height="15" />
                          <rect x="70" y="75" width="10" height="20" />
                        </svg>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-600 mt-2">
                      Scan with any UPI App
                    </span>
                    <span className="text-[9px] text-slate-400">GPay • PhonePe • Paytm • BHIM</span>
                  </div>

                  <div className="flex-1 space-y-3 w-full">
                    <h4 className="font-sans font-bold text-sm text-prime-blue">
                      Pay via Instant UPI ID (VPA)
                    </h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          setUpiVerified(false);
                        }}
                        placeholder="e.g. mobile@okhdfcbank or user@upi"
                        className="flex-1 px-3.5 py-2 text-xs rounded-lg border border-gray-300 focus:border-prime-gold focus:ring-2 focus:ring-prime-gold/20 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (upiId.includes('@')) setUpiVerified(true);
                        }}
                        className="px-3.5 py-2 text-xs font-bold uppercase tracking-wider bg-[#FF5A00] text-white rounded-lg hover:bg-opacity-90 inline-flex items-center gap-1"
                      >
                        {upiVerified ? (
                          <>
                            <span>Verified</span>
                            <Check className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          'Verify'
                        )}
                      </button>
                    </div>
                    {upiVerified && (
                      <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> UPI ID verified & authenticated for escrow debit
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-1 text-[11px] text-text-secondary">
                      <Sparkles className="w-3.5 h-3.5 text-prime-gold" />
                      <span>Zero gateway convenience fee on UPI settlements.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Method B: Credit / Debit Card Details */}
            {paymentMethod === 'card' && (
              <div className="space-y-4 animate-fade-in">
                {/* Live Card Mockup */}
                <div className="w-full max-w-sm mx-auto h-44 rounded-2xl bg-gradient-to-tr from-[#0a1128] via-[#101b3d] to-[#1c2e5e] p-5 text-white flex flex-col justify-between shadow-floating-card border border-prime-gold/30 relative overflow-hidden">
                  <div className="flex items-center justify-between relative z-10">
                    <span className="font-sans font-bold tracking-widest text-sm text-prime-gold">
                      VENDORA PRIVILEGE
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-300">
                      EMV CHIP
                    </span>
                  </div>

                  <div className="font-mono text-base tracking-widest text-slate-100 relative z-10">
                    {cardData.number || '•••• •••• •••• ••••'}
                  </div>

                  <div className="flex items-center justify-between text-xs relative z-10">
                    <div>
                      <span className="text-[9px] uppercase tracking-wider text-slate-400 block">
                        CARDHOLDER
                      </span>
                      <span className="font-sans font-semibold uppercase text-slate-200 truncate max-w-[150px] block">
                        {cardData.name || 'MEMBER NAME'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase tracking-wider text-slate-400 block text-right">
                        EXPIRES
                      </span>
                      <span className="font-mono text-slate-200">
                        {cardData.expiry || 'MM/YY'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Input Fields */}
                <div className="space-y-3 pt-2">
                  <Input
                    label="Card Number"
                    type="text"
                    value={cardData.number}
                    onChange={handleCardNumberChange}
                    placeholder="4532 8920 1204 8821"
                    maxLength={19}
                    leftIcon={CreditCard}
                    required
                  />

                  <Input
                    label="Name on Card"
                    type="text"
                    value={cardData.name}
                    onChange={(e) => setCardData((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="ALISTAIR STERLING"
                    required
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Expiry Date"
                      type="text"
                      value={cardData.expiry}
                      onChange={handleExpiryChange}
                      placeholder="MM/YY"
                      maxLength={5}
                      required
                    />

                    <Input
                      label="Security Code (CVV)"
                      type="password"
                      value={cardData.cvv}
                      onChange={handleCvvChange}
                      placeholder="•••"
                      maxLength={3}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Method C: Net Banking Details */}
            {paymentMethod === 'netbanking' && (
              <div className="space-y-4 animate-fade-in">
                <span className="text-xs font-bold uppercase tracking-wider text-text-primary block">
                  Select Popular Bank
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TOP_BANKS.map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => setSelectedBank(bank.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selectedBank === bank.id
                          ? 'border-prime-gold bg-prime-gold/10 font-bold text-prime-blue ring-1 ring-prime-gold/30'
                          : 'border-black/[0.08] bg-surface hover:bg-white text-text-secondary'
                      }`}
                    >
                      <span className="font-sans font-bold text-xs block text-prime-blue">
                        {bank.name}
                      </span>
                      <span className="text-[10px] text-text-secondary font-mono">
                        Direct Corporate Gateway
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Method D: Escrow POD Details */}
            {paymentMethod === 'cod' && (
              <div className="p-4 rounded-2xl bg-surface border border-emerald-500/30 space-y-2 animate-fade-in">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Escrow-Protected Handover Settlement</span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Inspect the physical luxury consignment and tamper seals before making payment to the armored courier via portable card machine or dynamic UPI QR.
                </p>
              </div>
            )}
          </Card>
        </div>

        {/* Right: Payment Commitment & Action */}
        {(() => {
          const effectiveSubtotal = previewSummary?.subtotal ?? subtotal;
          const effectiveGst = previewSummary?.gstAmount ?? tax;
          const effectiveCouponDiscount = Number(previewSummary?.couponDiscount ?? appliedCoupon?.summary?.couponDiscount ?? 0);
          const effectiveFinalPrice = previewSummary?.finalPrice ?? total;
          const validAddrId = isMongoId(currentAddress?.addressId) ? currentAddress.addressId : undefined;

          return (
        <div className="space-y-5">
          <Card className="space-y-5 sticky top-24 font-sans">
            <h3 className="font-sans font-bold text-base sm:text-lg text-slate-900 border-b pb-3 flex items-center justify-between">
              <span>Payment Commitment</span>
              <Badge variant="gold" className="text-[9px]">
                INR (₹)
              </Badge>
            </h3>

            {/* Coupon Box */}
            <div className="pb-3 border-b border-black/[0.06]">
              <CheckoutCouponBox
                source="cart"
                addressId={validAddrId}
                appliedCoupon={appliedCoupon}
                externalError={couponError}
                isAuthenticated={isAuthenticated}
                disabled={isProcessing}
                onClearExternalError={() => setCouponError('')}
                onApplySuccess={({ code, coupon, summary }) => {
                  setPreviewSummary(summary);
                  dispatch(setAppliedCoupon({ code, coupon, summary }));
                }}
                onRemoveSuccess={({ summary }) => {
                  setPreviewSummary(summary);
                  dispatch(clearAppliedCoupon());
                }}
              />
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-2.5 text-xs text-text-secondary">
              <div className="flex justify-between">
                <span>Subtotal ({items.length} {items.length === 1 ? 'Piece' : 'Pieces'})</span>
                <span className="font-sans font-bold text-gray-900 tabular-nums">{formatCurrency(effectiveSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST</span>
                <span className="font-sans font-semibold text-gray-900 tabular-nums">{formatCurrency(effectiveGst)}</span>
              </div>
              {!previewSummary && shipping > 0 && (
                <div className="flex justify-between">
                  <span>Armored / White-Glove Transit</span>
                  <span className="font-sans font-semibold text-gray-900 tabular-nums">{formatCurrency(shipping)}</span>
                </div>
              )}
              {appliedCoupon?.code && effectiveCouponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span className="font-sans font-bold tabular-nums">-{formatCurrency(effectiveCouponDiscount)}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between text-base font-sans font-bold text-slate-900">
                <span>Total to pay</span>
                <span className="font-sans font-bold text-gray-950 text-lg tabular-nums">{formatCurrency(effectiveFinalPrice)}</span>
              </div>
            </div>

            {/* Escrow Covenant Assurance */}
            <div className="p-3.5 bg-gradient-to-br from-prime-blue/5 via-prime-gold/10 to-transparent rounded-2xl border border-prime-gold/30 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 text-prime-gold font-bold text-[11px]">
                <Lock className="w-3.5 h-3.5" />
                <span>15-Day Escrow Buffer Active</span>
              </div>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                Funds are held in a secure multi-signature escrow vault. Vendor is only released payout once your 15-day unboxing review window closes without disputes.
              </p>
            </div>

            {/* Pay / Confirm Button */}
            <Button
              type="button"
              variant="gold"
              onClick={handleExecutePayment}
              disabled={isProcessing || !hasValidAddress}
              className={`w-full py-3.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all ${
                !hasValidAddress ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>
                    {processStep || (paymentMethod === 'cod' ? 'Confirming Order...' : 'Processing Transaction...')}
                  </span>
                </>
              ) : paymentMethod === 'cod' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm Order (<span className="font-sans font-bold">{formatCurrency(effectiveFinalPrice)}</span>)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Pay <span className="font-sans font-bold">{formatCurrency(effectiveFinalPrice)}</span> Securely</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </Button>

            <Link
              to="/customer/checkout"
              className="text-xs text-center text-text-secondary hover:text-prime-blue flex items-center justify-center gap-1.5 font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Shipping Address</span>
            </Link>
          </Card>
        </div>
          );
        })()}
      </div>

      {/* Payment Success & Order Confirmed Modal (portaled to document.body above header/navbar) */}
      {orderConfirmed && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center p-3 bg-black/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Order Confirmed"
        >
          <div className="relative w-full max-w-[400px] max-h-[calc(100dvh-24px)] overflow-y-auto bg-white rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.5)] border border-prime-gold/40 p-3.5 sm:p-4 space-y-2.5 text-center">
            {/* Animated Truck Delivery Banner */}
            <DepotOrderButton
              autoPlay
              label="Order Confirmed"
              doneLabel="Order Placed"
              onSuccess={startCloseTimer}
              className="[&_.dp-cta]:!rounded-xl [&_.dp-cta]:![background:#D4AF37] [&_.dp-cta]:!text-black [&_.dp-cta]:!border [&_.dp-cta]:!border-[#D4AF37]"
            />

            <div className="space-y-0.5">
              <Badge variant="success" className="text-[9px] font-mono uppercase tracking-widest">
                {paymentMethod === 'cod' ? 'ORDER PLACED • CASH ON DELIVERY' : 'PAYMENT ESCROW SECURED'}
              </Badge>
              <h2 className="font-sans font-bold text-base sm:text-lg text-slate-900 tracking-tight">
                Order Confirmed!
              </h2>
              <p className="text-xs text-text-secondary max-w-xs mx-auto leading-snug">
                {paymentMethod === 'cod' ? (
                  <>
                    Pay <span className="font-sans font-bold text-slate-900 tabular-nums">{formatCurrency(orderConfirmed.amount)}</span> on delivery.
                  </>
                ) : (
                  <>
                    Your payment of <span className="font-sans font-bold text-slate-900 tabular-nums">{formatCurrency(orderConfirmed.amount)}</span> is held in the Vendora 15-day escrow vault.
                  </>
                )}
              </p>
            </div>

            {/* Order Confirmation Card */}
            <div className="p-2.5 rounded-xl bg-surface border border-black/[0.06] text-left space-y-1.5 text-[11px] font-sans">
              <div className="flex items-center justify-between gap-3 pb-1 border-b border-black/[0.04]">
                <span className="text-text-secondary font-mono shrink-0">Consignment Ref</span>
                <span className="font-mono font-bold text-slate-900 truncate min-w-0 text-right">{orderConfirmed.id}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-text-secondary shrink-0">Item Allocation</span>
                <span className="font-sans font-semibold text-slate-900 truncate min-w-0 flex-1 text-right">{orderConfirmed.item}</span>
              </div>
              {paymentMethod === 'cod' ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-text-secondary shrink-0">Payment</span>
                  <span className="font-semibold text-emerald-600 truncate min-w-0 text-right">
                    Pay {formatCurrency(orderConfirmed.amount)} on delivery
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-text-secondary shrink-0">Escrow Protection</span>
                  <span className="font-semibold text-emerald-600 flex items-center gap-1 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" /> 15 Days Inspection Active
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-black/[0.04]">
                <span className="text-text-secondary shrink-0">Delivery To</span>
                <span className="font-semibold text-text-primary truncate min-w-0 flex-1 text-right">
                  {orderConfirmed.shippingAddress?.city || 'Registered City'}, {orderConfirmed.shippingAddress?.pincode || '400001'}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => handleConfirmedModalAction('/customer/orders')}
                className="py-2 px-3 text-[11px] font-bold uppercase tracking-wider bg-[#FF5A00] text-white hover:bg-opacity-90 rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <span>Track in My Orders</span>
                <ArrowRight className="w-3.5 h-3.5 text-prime-gold shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => handleConfirmedModalAction('/')}
                className="py-2 px-3 text-[11px] font-bold uppercase tracking-wider bg-surface text-prime-blue hover:bg-black/5 border border-black/[0.08] rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Continue Shopping</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Payment;

