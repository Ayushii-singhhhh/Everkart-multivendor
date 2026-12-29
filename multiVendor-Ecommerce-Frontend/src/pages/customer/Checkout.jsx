// src/pages/customer/Checkout.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import { setShippingAddress, setGiftData, setAppliedCoupon, clearAppliedCoupon } from '../../redux/cart/cartSlice';
import { syncCartWithServer } from '../../redux/cart/cartApi';
import { fetchCustomerAddresses } from '../../redux/customer/customerSlice';
import couponService from '../../services/couponService';
import CheckoutCouponBox from '../../components/coupons/CheckoutCouponBox';
import { getCouponErrorMessage } from '../../utils/couponUtils';
import { formatCurrency } from '../../utils/formatters';
import { fetchPincodeDetails } from '../../utils/pincodeService';
import { getStoredLocation } from '../../utils/managelocation';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import GiftMessage from '../../components/customer/GiftMessage';
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  ArrowLeft,
  Truck,
  MapPin,
  User,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const INDIAN_STATES = [
  'Maharashtra',
  'Delhi (NCR)',
  'Karnataka',
  'Tamil Nadu',
  'Gujarat',
  'Telangana',
  'West Bengal',
  'Rajasthan',
  'Uttar Pradesh',
  'Punjab',
  'Kerala',
  'Haryana',
  'Goa',
  'Madhya Pradesh',
  'Andhra Pradesh',
  'Bihar',
  'Odisha',
  'Assam',
  'Uttarakhand',
  'Himachal Pradesh',
  'Jammu & Kashmir',
];

export const Checkout = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { items, subtotal, shipping, tax, total, appliedCoupon, shippingAddress, giftData: reduxGiftData, loading, error } = useAppSelector(
    (state) => state.cart
  );
  const savedAddresses = useAppSelector((state) => state.customer.addresses) || [];
  const [previewSummary, setPreviewSummary] = useState(appliedCoupon?.summary || null);
  const [couponError, setCouponError] = useState('');

  const [giftState, setGiftState] = useState(() => ({
    isGift: reduxGiftData?.isGift || false,
    to: reduxGiftData?.to || '',
    message: reduxGiftData?.message || '',
    from: reduxGiftData?.from || '',
  }));

  // Guest guard: redirect to login if not authenticated
  useEffect(() => {
    const hasToken = Boolean(localStorage.getItem('customer_token') || localStorage.getItem('user_token'));
    if (!isAuthenticated && !hasToken) {
      const returnUrl = `${location.pathname}${location.search}${location.hash}`;
      navigate('/', { state: { from: location, returnUrl, openSignInModal: true }, replace: true });
    }
  }, [isAuthenticated, location, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(syncCartWithServer());
      dispatch(fetchCustomerAddresses());
    }
  }, [dispatch, isAuthenticated]);

  const cartSignature = items.map((i) => `${i.variantId || i.id}:${i.quantity || 1}`).join('|');

  // Form State initialized with saved address, user info, or captured geolocation
  const storedLoc = getStoredLocation();
  const [formData, setFormData] = useState({
    addressId: shippingAddress?.addressId || '',
    fullName: shippingAddress?.fullName || user?.name || '',
    email: shippingAddress?.email || user?.email || '',
    phone: shippingAddress?.phone || '',
    address: shippingAddress?.address || '',
    landmark: shippingAddress?.landmark || '',
    city: shippingAddress?.city || storedLoc?.city || '',
    state: shippingAddress?.state || storedLoc?.state || 'Maharashtra',
    pincode: shippingAddress?.pincode || storedLoc?.pincode || '',
    latitude: shippingAddress?.latitude || storedLoc?.latitude || null,
    longitude: shippingAddress?.longitude || storedLoc?.longitude || null,
    deliveryTier: shippingAddress?.deliveryTier || 'white-glove',
    courierNotes: shippingAddress?.courierNotes || '',
  });

  useEffect(() => {
    let active = true;
    const syncBillPreview = async () => {
      if (!isAuthenticated || items.length === 0) {
        if (active) setPreviewSummary(null);
        return;
      }
      const validAddrId = /^[0-9a-fA-F]{24}$/.test(String(formData.addressId || ''))
        ? formData.addressId
        : undefined;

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
            setCouponError(getCouponErrorMessage(err, 'Coupon could not be applied.'));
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
        // Keep Redux fallback if preview unavailable
      }
    };

    syncBillPreview();
    return () => {
      active = false;
    };
  }, [isAuthenticated, items.length, cartSignature, appliedCoupon?.code, formData.addressId, dispatch]);

  // Auto-populate first / default saved address if current address fields are blank
  useEffect(() => {
    if (savedAddresses && savedAddresses.length > 0 && !formData.address) {
      const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      if (defaultAddr) {
        const fullAddrStr =
          defaultAddr.address ||
          [defaultAddr.houseNumber, defaultAddr.street, defaultAddr.area].filter(Boolean).join(', ');
        setFormData((prev) => ({
          ...prev,
          addressId: prev.addressId || defaultAddr._id || defaultAddr.id || '',
          fullName: prev.fullName || defaultAddr.fullName || defaultAddr.name || '',
          phone: prev.phone || defaultAddr.phone || '',
          address: prev.address || fullAddrStr,
          city: prev.city || defaultAddr.city || '',
          state: prev.state || defaultAddr.state || 'Maharashtra',
          pincode: prev.pincode || defaultAddr.pincode || defaultAddr.postalCode || '',
        }));
      }
    }
  }, [savedAddresses]);

  const [formErrors, setFormErrors] = useState({});

  // Loading state
  if (loading && items.length === 0) {
    return (
      <div className="py-24 text-center space-y-4">
        <div className="w-8 h-8 border-2 border-prime-blue border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-semibold text-text-secondary">Retrieving your vault items from server...</p>
      </div>
    );
  }

  // Error state
  if (error && items.length === 0) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="font-sans text-xl font-bold text-rose-600">Failed to Load Cart</h2>
        <p className="text-xs text-text-secondary">{error}</p>
        <Button variant="outline" size="sm" onClick={() => dispatch(syncCartWithServer())} className="mt-2">
          Retry
        </Button>
      </div>
    );
  }

  // If cart is empty, redirect back to storefront or cart
  if (items.length === 0) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="font-sans text-2xl font-bold text-prime-blue">Your Cart is Empty</h2>
        <p className="text-xs text-text-secondary">Please add items to your vault before checking out.</p>
        <Link to="/">
          <Button variant="gold" size="sm" className="mt-2">
            Explore Collections
          </Button>
        </Link>
      </div>
    );
  }

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateCheckoutForm = () => {
    const errors = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full Name is required.';
    
    // Email Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim() || !emailRegex.test(formData.email.trim())) {
      errors.email = 'Valid email is required for consignment tracking.';
    }

    // Phone 10-digit
    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      errors.phone = 'Mobile number must be exactly 10 digits.';
    }

    // Address min 8 chars
    if (!formData.address.trim() || formData.address.trim().length < 8) {
      errors.address = 'Street address must be at least 8 characters.';
    }

    if (!formData.city.trim()) errors.city = 'City is required.';
    
    // PIN code 6 digits
    const pinDigits = formData.pincode.replace(/\D/g, '');
    if (pinDigits.length !== 6) {
      errors.pincode = 'PIN Code must be exactly 6 digits.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    if (!validateCheckoutForm()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Save to Redux cart state with latest captured coordinates
    const latestCoords = getStoredLocation();
    const finalShippingData = {
      ...formData,
      latitude: formData.latitude || latestCoords?.latitude || null,
      longitude: formData.longitude || latestCoords?.longitude || null,
    };
    dispatch(setShippingAddress(finalShippingData));
    dispatch(setGiftData(giftState));

    // Navigate to payment page with address and gift note in state
    navigate('/customer/payment', {
      state: {
        address: finalShippingData,
        giftData: giftState,
      },
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 ">
      {/* Top Navigation Row with Back to Cart / Previous */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200/80">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-700 hover:text-black transition-all cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-full border border-stone-200 bg-white group-hover:bg-stone-100 flex items-center justify-center shadow-2xs transition-colors">
            <ArrowLeft className="w-4 h-4 text-stone-800 group-hover:-translate-x-0.5 transition-transform" />
          </span>
          <span className="font-sans">Back to Cart</span>
        </button>

        <Link
          to="/customer/categories"
          className="text-xs font-mono font-bold text-stone-500 hover:text-stone-900 uppercase tracking-wider"
        >
          Explore More Pieces
        </Link>
      </div>

      {/* Checkout Progress Stepper */}
      <div className="max-w-2xl mx-auto py-2">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-black/[0.08] -z-0" />
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1/2 h-0.5 bg-prime-gold -z-0 transition-all duration-500" />

          {/* Step 1: Cart */}
          <Link to="/customer/cart" className="flex flex-col items-center gap-1.5 relative z-10 group">
            <div className="w-8 h-8 rounded-full bg-prime-gold text-black flex items-center justify-center font-bold text-xs shadow-sm">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-prime-blue">1. Cart Vault</span>
          </Link>

          {/* Step 2: Checkout (Active) */}
          <div className="flex flex-col items-center gap-1.5 relative z-10">
            <div className="w-8 h-8 rounded-full bg-[#FF5A00] text-prime-gold ring-4 ring-prime-gold/20 flex items-center justify-center font-bold text-xs shadow-sm">
              2
            </div>
            <span className="text-[11px] font-bold text-prime-blue">2. Shipping Details</span>
          </div>

          {/* Step 3: Payment */}
          <div className="flex flex-col items-center gap-1.5 relative z-10 opacity-50">
            <div className="w-8 h-8 rounded-full bg-surface border border-black/10 text-text-secondary flex items-center justify-center font-bold text-xs">
              3
            </div>
            <span className="text-[11px] font-medium text-text-secondary">3. Payment & Escrow</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Consignee & Shipping Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 sm:p-8 space-y-6 border-prime-gold/20">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="gold">Consignment Protocol</Badge>
                <span className="text-xs text-text-secondary flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-status-success" />
                  White-Glove Insured Delivery
                </span>
              </div>
              <h2 className="font-sans text-2xl font-bold text-prime-blue">
                Consignee & Delivery Address
              </h2>
              <p className="text-xs text-text-secondary mt-1">
                Provide certified delivery coordinates for armored transit and tamper-evident packaging.
              </p>
            </div>

            {savedAddresses.length > 0 && (
              <div className="space-y-2 p-3 bg-stone-50 rounded-xl border border-stone-200/90 font-sans">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-800">Select Saved Delivery Address</span>
                  <Link to="/customer/profile?tab=addresses" className="text-[11px] font-semibold text-[#8C6226] hover:underline">
                    Manage Addresses
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {savedAddresses.map((addr) => {
                    const fullAddr =
                      addr.address ||
                      [addr.houseNumber, addr.street, addr.area].filter(Boolean).join(', ');
                    const addrName = addr.fullName || addr.name || 'Saved Address';
                    const isSelected =
                      formData.phone === addr.phone &&
                      formData.pincode === (addr.pincode || addr.postalCode);

                    return (
                      <button
                        key={addr.id || addr._id}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            addressId: addr._id || addr.id || '',
                            fullName: addrName,
                            phone: addr.phone || prev.phone,
                            address: fullAddr,
                            city: addr.city || prev.city,
                            state: addr.state || prev.state,
                            pincode: addr.pincode || addr.postalCode || prev.pincode,
                          }));
                          setFormErrors({});
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer text-xs space-y-1 shadow-2xs group ${
                          isSelected
                            ? 'border-[#2A160E] bg-amber-50/50 ring-1 ring-[#2A160E]'
                            : 'border-stone-200/90 hover:border-[#2A160E] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-stone-900 group-hover:text-black">{addrName}</span>
                          <span className="text-[9.5px] uppercase font-bold text-stone-600 bg-stone-100 px-1.5 py-0.5 rounded">
                            {addr.type || 'HOME'}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 line-clamp-1">{fullAddr}, {addr.city}</p>
                        <p className="text-[10px] text-stone-400 font-mono">PIN: {addr.pincode || addr.postalCode} • Ph: {addr.phone}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {location.state?.message && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-amber-900 text-xs mb-3 shadow-2xs">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-semibold">{location.state.message}</span>
              </div>
            )}

            <form onSubmit={handleProceedToPayment} id="checkout-form" className="space-y-4">
              {/* Client Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Legal Name"
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  placeholder="e.g. Alistair Sterling"
                  required
                  error={formErrors.fullName}
                  leftIcon={User}
                />

                <Input
                  label="Official Email Address"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="client@vendora.com"
                  required
                  validation="email"
                  error={formErrors.email}
                  leftIcon={Mail}
                />
              </div>

              {/* Contact Phone (10 digits) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="10-Digit Mobile Number"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="9876543210"
                  required
                  validation="number10"
                  error={formErrors.phone}
                  leftIcon={Phone}
                  helperText="Required for delivery OTP verification"
                />

                <Input
                  label="Landmark / Suite / Floor (Optional)"
                  type="text"
                  name="landmark"
                  value={formData.landmark}
                  onChange={(e) => handleInputChange('landmark', e.target.value)}
                  placeholder="e.g. Penthouse B, Near Oberoi Towers"
                />
              </div>

              {/* Street Address */}
              <Input
                label="Street Delivery Address"
                type="text"
                name="address"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                placeholder="Flat / Villa / House Number, Street, Sector"
                required
                validation="address"
                error={formErrors.address}
                leftIcon={MapPin}
              />

              {/* City, State, PIN */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="City"
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  placeholder="e.g. Mumbai"
                  required
                  error={formErrors.city}
                />

                <Input
                  label="State / Region"
                  name="state"
                  value={formData.state}
                  onChange={(e) => handleInputChange('state', e.target.value)}
                  dropdown={true}
                  options={INDIAN_STATES}
                  required
                />

                <Input
                  label="PIN Code (6 Digits)"
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={async (e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    handleInputChange('pincode', digits);
                    if (digits.length === 6) {
                      try {
                        const details = await fetchPincodeDetails(digits);
                        if (details) {
                          setFormData((prev) => ({
                            ...prev,
                            city: details.city || prev.city,
                            state: details.state || prev.state,
                          }));
                          setFormErrors((prev) => ({ ...prev, pincode: '' }));
                        }
                      } catch {
                        // ignore network error
                      }
                    }
                  }}
                  placeholder="400001"
                  required
                  error={formErrors.pincode}
                  maxLength={6}
                />
              </div>

              {/* Armored Courier Instructions */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-800 mb-1">
                  Armored Courier & Handover Instructions (Optional)
                </label>
                <textarea
                  value={formData.courierNotes}
                  onChange={(e) => handleInputChange('courierNotes', e.target.value)}
                  rows={2}
                  placeholder="e.g. Call 1 hour prior to arrival. Security desk requires biometric gate pass."
                  className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-gray-300 hover:border-gray-400 focus:border-prime-gold focus:ring-2 focus:ring-prime-gold/20 outline-none transition-all placeholder:text-slate-400"
                />
              </div>
            </form>
          </Card>


        </div>

        {/* Right Column: Order Review & Escrow Summary */}
        <div className="space-y-5">
          <Card className="space-y-5 sticky top-24">
            <h3 className="font-sans font-bold text-lg text-prime-blue border-b pb-3 flex items-center justify-between">
              <span>Order Summary</span>
              <span className="text-xs font-mono font-normal text-text-secondary">
                {items.length} {items.length === 1 ? 'Item' : 'Items'}
              </span>
            </h3>

            {/* Product Item List */}
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-2 border-b border-black/[0.04]">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover border border-black/[0.06] flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h5 className="font-sans text-xs font-semibold text-prime-blue truncate">
                      {item.name}
                    </h5>
                    <p className="text-[11px] font-sans text-text-secondary">
                      Qty: {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                  <span className="text-xs font-sans font-bold text-gray-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Gift Message Option Component */}
            <div className="pt-2">
              <GiftMessage
                value={giftState}
                onChange={(newGiftVal) => {
                  setGiftState(newGiftVal);
                  dispatch(setGiftData(newGiftVal));
                }}
              />
            </div>

            {/* Coupon Box */}
            <div className="pt-2 pb-2 border-t border-b border-black/[0.06]">
              <CheckoutCouponBox
                source="cart"
                addressId={/^[0-9a-fA-F]{24}$/.test(String(formData.addressId || '')) ? formData.addressId : undefined}
                appliedCoupon={appliedCoupon}
                externalError={couponError}
                isAuthenticated={isAuthenticated}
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
            {(() => {
              const effectiveSubtotal = previewSummary?.subtotal ?? subtotal;
              const effectiveGst = previewSummary?.gstAmount ?? tax;
              const effectiveCouponDiscount = Number(previewSummary?.couponDiscount ?? appliedCoupon?.summary?.couponDiscount ?? 0);
              const effectiveFinalPrice = previewSummary?.finalPrice ?? total;
              return (
                <div className="space-y-2 text-xs text-text-secondary pt-1">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-sans font-bold text-gray-900 tabular-nums">{formatCurrency(effectiveSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST</span>
                    <span className="font-sans font-semibold text-gray-900 tabular-nums">{formatCurrency(effectiveGst)}</span>
                  </div>
                  {!previewSummary && shipping > 0 && (
                    <div className="flex justify-between">
                      <span>Insured White-Glove Delivery</span>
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
                    <span className="font-sans font-bold text-gray-950 text-base tabular-nums">{formatCurrency(effectiveFinalPrice)}</span>
                  </div>
                </div>
              );
            })()}

            {/* Proceed to Payment Button directly below order total, full width & min 48px */}
            <Button
              type="submit"
              form="checkout-form"
              variant="gold"
              className="w-full min-h-[48px] py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Proceed to Payment</span>
              <ArrowRight className="w-4 h-4" />
            </Button>

            {/* 15-Day Escrow Buffer Assurance */}
            <div className="p-3.5 bg-surface rounded-2xl border border-prime-gold/25 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 text-prime-gold font-bold text-[11px]">
                <Lock className="w-3.5 h-3.5" />
                <span>15-Day Inspection Escrow Guarantee</span>
              </div>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                Your payment is held in an automated escrow reserve. The vendor is disbursed funds only after your 15-day unboxing review clears.
              </p>
            </div>

            <Link
              to="/customer/cart"
              className="min-h-[44px] text-xs text-center text-text-secondary hover:text-prime-blue flex items-center justify-center gap-1.5 font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Cart & Vault</span>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Checkout;

