// src/pages/customer/Profile.jsx
import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  User,
  Package,
  MapPin,
  CreditCard,
  Gift,
  Tag,
  Star,
  Bell,
  Heart,
  LogOut,
  ChevronRight,
  Edit2,
  Check,
  Plus,
  Trash2,
  HelpCircle,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { fetchPincodeDetails } from '../../utils/pincodeService';
import { useAuth } from '../../hooks/useAuth';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchCustomerAddresses,
  createCustomerAddress,
  deleteCustomerAddress,
  setCustomerDefaultAddress,
  fetchCustomerWishlist,
  fetchOrders,
  localAddAddress,
  localDeleteAddress,
  localSetDefaultAddress,
} from '../../redux/customer/customerSlice';
import { updateUserProfile } from '../../redux/auth/authSlice';
import { updateUserProfileAsync, fetchCurrentUser } from '../../redux/auth/authApi';
import UserCouponsList from '../../components/coupons/UserCouponsList';

export const Profile = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active navigation tab (default to 'profile')
  const activeTab = searchParams.get('tab') || 'profile';

  const setTab = (tab) => {
    setSearchParams({ tab });
  };

  // Route Protection & Sync live Customer state from Redux API
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/', { replace: true });

    } else {
      dispatch(fetchCurrentUser());
      dispatch(fetchCustomerAddresses());
      dispatch(fetchCustomerWishlist());
      dispatch(fetchOrders());
    }
  }, [isAuthenticated, navigate, dispatch]);

  if (!isAuthenticated) {
    return (
      <div className="w-full bg-[#FAF9F6] min-h-screen py-16 flex flex-col items-center justify-center text-center font-sans">
        <div className="w-9 h-9 border-2 border-[#2A160E] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-medium text-stone-700">Please sign in to access your profile...</p>
        <p className="text-xs text-stone-400 mt-1">Redirecting to secure login</p>
      </div>
    );
  }

  // Form states initialized with user details
  const initialFirstName = user?.name ? user.name.split(' ')[0] : 'Ayushi';
  const initialLastName = user?.name && user.name.split(' ').length > 1 ? user.name.split(' ').slice(1).join(' ') : 'Sharma';

  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [gender, setGender] = useState('female');
  const [email, setEmail] = useState(user?.email || 'ayushistudy0403@gmail.com');
  const [phone, setPhone] = useState('+91 9142448471');

  // Edit mode toggles
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);

  // Success toast
  const [savedToast, setSavedToast] = useState('');

  // Manage Addresses state via Redux Customer API
  const reduxAddresses = useAppSelector((state) => state.customer.addresses);
  const addresses = reduxAddresses && reduxAddresses.length > 0 ? reduxAddresses : [];
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    fullName: '',
    phone: '',
    houseNumber: '',
    street: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
    type: 'HOME',
  });
  const [addrErrors, setAddrErrors] = useState({});
  const [isFetchingPincode, setIsFetchingPincode] = useState(false);
  const [pincodeSuccessMsg, setPincodeSuccessMsg] = useState('');
  const [availableAreas, setAvailableAreas] = useState([]);

  const handlePincodeChange = async (rawValue) => {
    const val = rawValue.replace(/\D/g, '').slice(0, 6);
    setNewAddr((prev) => ({ ...prev, pincode: val }));
    setPincodeSuccessMsg('');

    if (addrErrors.pincode) {
      setAddrErrors((prev) => ({ ...prev, pincode: '' }));
    }

    if (val.length === 6) {
      setIsFetchingPincode(true);
      try {
        const details = await fetchPincodeDetails(val);
        if (details) {
          setNewAddr((prev) => ({
            ...prev,
            pincode: val,
            city: details.city || prev.city,
            state: details.state || prev.state,
            area: prev.area || details.area || '',
          }));
          setAvailableAreas(details.areas || []);
          setPincodeSuccessMsg(
            `${details.city}, ${details.state} (Verified via ${details.source === 'IndiaPost' ? 'India Post' : 'Postal DB'})`
          );
          setAddrErrors((prev) => {
            const next = { ...prev };
            delete next.pincode;
            delete next.city;
            delete next.state;
            return next;
          });
        } else {
          setAvailableAreas([]);
          setAddrErrors((prev) => ({
            ...prev,
            pincode: 'Invalid Indian Pincode. Please enter a valid 6-digit postal code.',
          }));
        }
      } catch (e) {
        console.error('Error fetching pincode:', e);
      } finally {
        setIsFetchingPincode(false);
      }
    }
  };

  const showToast = (msg) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 3000);
  };

  const handleSavePersonal = (e) => {
    e?.preventDefault();
    const updatedName = `${firstName.trim()} ${lastName.trim()}`.trim();
    dispatch(updateUserProfile({ name: updatedName, gender }));
    dispatch(updateUserProfileAsync({ name: updatedName, gender }));
    setEditingPersonal(false);
    showToast('Personal information updated successfully!');
  };

  const handleSaveEmail = (e) => {
    e?.preventDefault();
    dispatch(updateUserProfile({ email: email.trim() }));
    dispatch(updateUserProfileAsync({ email: email.trim() }));
    setEditingEmail(false);
    showToast('Email address updated successfully!');
  };

  const handleSavePhone = (e) => {
    e?.preventDefault();
    dispatch(updateUserProfile({ phone: phone.trim() }));
    dispatch(updateUserProfileAsync({ phone: phone.trim() }));
    setEditingPhone(false);
    showToast('Mobile number updated successfully!');
  };

  const validateAddressForm = () => {
    const errors = {};
    if (!newAddr.fullName?.trim()) {
      errors.fullName = 'Full Name is required.';
    }

    const cleanPhone = (newAddr.phone || '').replace(/\D/g, '');
    if (!cleanPhone) {
      errors.phone = 'Mobile Number is required.';
    } else if (cleanPhone.length !== 10) {
      errors.phone = 'Mobile number must be exactly 10 digits.';
    }

    const cleanPincode = (newAddr.pincode || '').replace(/\D/g, '');
    if (!cleanPincode) {
      errors.pincode = 'Pincode is required.';
    } else if (cleanPincode.length !== 6) {
      errors.pincode = 'Pincode must be exactly 6 digits.';
    }

    if (!newAddr.houseNumber?.trim()) {
      errors.houseNumber = 'House / Flat / Building No. is required.';
    }

    if (!newAddr.street?.trim()) {
      errors.street = 'Street / Road is required.';
    }

    if (!newAddr.area?.trim()) {
      errors.area = 'Area / Locality / Sector is required.';
    }

    if (!newAddr.city?.trim()) {
      errors.city = 'City / District is required.';
    }

    if (!newAddr.state?.trim()) {
      errors.state = 'State is required.';
    }

    setAddrErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!validateAddressForm()) {
      return;
    }

    const cleanPhone = newAddr.phone.replace(/\D/g, '');
    const cleanPincode = newAddr.pincode.replace(/\D/g, '');
    const areaVal = newAddr.area?.trim() || newAddr.street.trim();

    const addressPayload = {
      fullName: newAddr.fullName.trim(),
      name: newAddr.fullName.trim(),
      phone: cleanPhone,
      houseNumber: newAddr.houseNumber.trim(),
      street: newAddr.street.trim(),
      area: areaVal,
      locality: areaVal,
      address: `${newAddr.houseNumber.trim()}, ${newAddr.street.trim()}, ${areaVal}`,
      city: newAddr.city.trim(),
      state: newAddr.state.trim(),
      pincode: cleanPincode,
      postalCode: cleanPincode,
      type: newAddr.type,
      addressType: newAddr.type,
      isDefault: addresses.length === 0,
    };

    const created = {
      ...addressPayload,
      id: `addr-${Date.now()}`,
    };

    dispatch(localAddAddress(created));
    try {
      await dispatch(createCustomerAddress(addressPayload)).unwrap();
      showToast('New delivery address added successfully!');
    } catch (err) {
      if (err && typeof err === 'object') {
        const backendErrors = {};
        if (err.errors && Array.isArray(err.errors)) {
          err.errors.forEach((er) => {
            if (er.field) backendErrors[er.field] = er.message;
          });
        }
        if (err.field) {
          backendErrors[err.field] = err.message;
        }
        if (Object.keys(backendErrors).length > 0) {
          setAddrErrors(backendErrors);
          return;
        }
      }
      showToast('Address saved locally!');
    }

    setNewAddr({
      fullName: '',
      phone: '',
      houseNumber: '',
      street: '',
      area: '',
      city: '',
      state: '',
      pincode: '',
      type: 'HOME',
    });
    setAvailableAreas([]);
    setPincodeSuccessMsg('');
    setAddrErrors({});
    setShowAddAddress(false);
  };

  const handleDeleteAddress = (id) => {
    dispatch(localDeleteAddress(id));
    dispatch(deleteCustomerAddress(id));
    showToast('Address removed.');
  };

  const handleSetDefaultAddress = (id) => {
    dispatch(localSetDefaultAddress(id));
    dispatch(setCustomerDefaultAddress(id));
    showToast('Default delivery address updated!');
  };

  const handleLogout = () => {
    logout('CUSTOMER');
    navigate('/');
  };

  return (
    <div className="w-full bg-[#FAF9F6] min-h-screen py-4 sm:py-8 ">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-gray-500 font-sans">
          <Link to="/" className="hover:text-black transition-colors">Home</Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">My Account</span>
          <span>›</span>
          <span className="text-[#2A160E] font-semibold">
            {activeTab === 'profile' && 'My Profile'}
            {activeTab === 'addresses' && 'Manage Addresses'}
            {activeTab === 'payments' && 'Saved Cards & Wallet'}
            {activeTab === 'coupons' && 'My Coupons'}
            {activeTab === 'notifications' && 'Notifications'}
          </span>
        </div>

        {/* Success Toast */}
        {savedToast && (
          <div className="fixed top-20 right-6 z-50 bg-[#FF5A00] text-white px-4 py-2.5 rounded-xl shadow-xl border border-[#C5A25D]/50 flex items-center gap-2 animate-fade-in text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{savedToast}</span>
          </div>
        )}

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ================= LEFT SIDEBAR ================= */}
          <div className="lg:col-span-4 xl:col-span-3 space-y-4">
            {/* User Hello Header Card */}
            <div className="bg-white rounded-xl border border-gray-200/90 p-4 shadow-2xs flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#2A160E] to-[#B8923F] text-white flex items-center justify-center font-sans text-lg font-bold shadow-xs">
                {firstName ? firstName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-gray-500 font-sans block leading-none">Hello,</span>
                <h3 className="font-sans font-bold text-sm sm:text-base text-gray-900 truncate mt-0.5">
                  {firstName} {lastName}
                </h3>
              </div>
            </div>

            {/* Flipkart-Style Navigation Menu Card */}
            <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs overflow-hidden divide-y divide-gray-100">
              {/* 1. MY ORDERS */}
              <Link
                to="/customer/orders"
                className="flex items-center justify-between p-4 hover:bg-gray-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-gray-800 group-hover:text-prime-blue">
                  <Package className="w-4 h-4 text-prime-blue" />
                  <span>MY ORDERS</span>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
              </Link>

              {/* 2. ACCOUNT SETTINGS */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                  <User className="w-4 h-4 text-gray-400" />
                  <span>ACCOUNT SETTINGS</span>
                </div>
                <div className="pl-7 space-y-1">
                  <button
                    type="button"
                    onClick={() => setTab('profile')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors cursor-pointer block ${activeTab === 'profile'
                        ? 'bg-amber-50 text-[#2A160E] font-bold'
                        : 'text-gray-600 hover:text-black hover:bg-gray-50'
                      }`}
                  >
                    Profile Information
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('addresses')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors cursor-pointer block ${activeTab === 'addresses'
                        ? 'bg-amber-50 text-[#2A160E] font-bold'
                        : 'text-gray-600 hover:text-black hover:bg-gray-50'
                      }`}
                  >
                    Manage Addresses
                  </button>
                </div>
              </div>

              {/* 3. PAYMENTS */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                  <CreditCard className="w-4 h-4 text-gray-400" />
                  <span>PAYMENTS</span>
                </div>
                <div className="pl-7 space-y-1">
                  <button
                    type="button"
                    onClick={() => setTab('payments')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors cursor-pointer block ${activeTab === 'payments'
                        ? 'bg-amber-50 text-[#2A160E] font-bold'
                        : 'text-gray-600 hover:text-black hover:bg-gray-50'
                      }`}
                  >
                    Saved Cards & Wallet
                  </button>
                </div>
              </div>

              {/* 4. MY STUFF */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                  <Star className="w-4 h-4 text-gray-400" />
                  <span>MY STUFF</span>
                </div>
                <div className="pl-7 space-y-1">
                  <button
                    type="button"
                    onClick={() => setTab('coupons')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors cursor-pointer block ${activeTab === 'coupons'
                        ? 'bg-amber-50 text-[#2A160E] font-bold'
                        : 'text-gray-600 hover:text-black hover:bg-gray-50'
                      }`}
                  >
                    My Coupons
                  </button>
                  {Boolean(user?.isPromoter) && (
                    <Link
                      to="/customer/promoter-coupons"
                      className="w-full text-left py-1.5 px-2.5 rounded-lg text-xs text-gray-600 hover:text-black hover:bg-gray-50 transition-colors block"
                    >
                      Promoter Coupons
                    </Link>
                  )}
                  <Link
                    to="/customer/wishlist"
                    className="w-full text-left py-1.5 px-2.5 rounded-lg text-xs text-gray-600 hover:text-black hover:bg-gray-50 transition-colors block"
                  >
                    My Wishlist
                  </Link>
                  <button
                    type="button"
                    onClick={() => setTab('notifications')}
                    className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs transition-colors cursor-pointer block ${activeTab === 'notifications'
                        ? 'bg-amber-50 text-[#2A160E] font-bold'
                        : 'text-gray-600 hover:text-black hover:bg-gray-50'
                      }`}
                  >
                    All Notifications
                  </button>
                </div>
              </div>

              {/* 5. LOGOUT */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-rose-600 hover:text-rose-700 hover:bg-rose-50/70 p-2 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>

          {/* ================= RIGHT MAIN PANEL ================= */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            {/* ────── TAB 1: PROFILE INFORMATION ────── */}
            {activeTab === 'profile' && (
              <div className="bg-white rounded-xl border border-gray-200/90 p-5 sm:p-7 shadow-2xs space-y-8">
                {/* 1. Personal Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <h2 className="font-sans font-bold text-base sm:text-lg text-gray-900">
                      Personal Information
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingPersonal(!editingPersonal)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                    >
                      {editingPersonal ? 'Cancel' : 'Edit'}
                    </button>
                  </div>

                  <form onSubmit={handleSavePersonal} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1 font-medium">First Name</label>
                        <input
                          type="text"
                          value={firstName}
                          disabled={!editingPersonal}
                          onChange={(e) => setFirstName(e.target.value)}
                          className={`w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border outline-none transition-all ${editingPersonal
                              ? 'border-gray-400 focus:border-[#B8923F] focus:ring-1 focus:ring-[#B8923F] bg-white text-gray-900'
                              : 'border-gray-200 bg-gray-50/60 text-gray-700 cursor-not-allowed'
                            }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1 font-medium">Last Name</label>
                        <input
                          type="text"
                          value={lastName}
                          disabled={!editingPersonal}
                          onChange={(e) => setLastName(e.target.value)}
                          className={`w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border outline-none transition-all ${editingPersonal
                              ? 'border-gray-400 focus:border-[#B8923F] focus:ring-1 focus:ring-[#B8923F] bg-white text-gray-900'
                              : 'border-gray-200 bg-gray-50/60 text-gray-700 cursor-not-allowed'
                            }`}
                        />
                      </div>
                    </div>

                    {/* Gender Selection */}
                    <div className="space-y-2">
                      <span className="block text-xs text-gray-500 font-medium">Your Gender</span>
                      <div className="flex items-center gap-6">
                        <label className={`flex items-center gap-2 text-xs sm:text-sm ${editingPersonal ? 'cursor-pointer text-gray-800' : 'cursor-not-allowed text-gray-500'}`}>
                          <input
                            type="radio"
                            name="gender"
                            value="male"
                            disabled={!editingPersonal}
                            checked={gender === 'male'}
                            onChange={(e) => setGender(e.target.value)}
                            className="text-[#2A160E] focus:ring-[#B8923F]"
                          />
                          <span>Male</span>
                        </label>
                        <label className={`flex items-center gap-2 text-xs sm:text-sm ${editingPersonal ? 'cursor-pointer text-gray-800' : 'cursor-not-allowed text-gray-500'}`}>
                          <input
                            type="radio"
                            name="gender"
                            value="female"
                            disabled={!editingPersonal}
                            checked={gender === 'female'}
                            onChange={(e) => setGender(e.target.value)}
                            className="text-[#2A160E] focus:ring-[#B8923F]"
                          />
                          <span>Female</span>
                        </label>
                      </div>
                    </div>

                    {editingPersonal && (
                      <button
                        type="submit"
                        className="px-6 py-2 rounded-lg bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold uppercase tracking-wider transition-all shadow-sm active:scale-95 cursor-pointer"
                      >
                        SAVE
                      </button>
                    )}
                  </form>
                </div>

                {/* 2. Email Address */}
                <div className="space-y-3 pt-6 border-t border-gray-100">
                  <div className="flex items-center gap-4">
                    <h2 className="font-sans font-bold text-base sm:text-lg text-gray-900">
                      Email Address
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingEmail(!editingEmail)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                    >
                      {editingEmail ? 'Cancel' : 'Edit'}
                    </button>
                  </div>
                  <form onSubmit={handleSaveEmail} className="space-y-3">
                    <div className="max-w-md">
                      <input
                        type="email"
                        value={email}
                        disabled={!editingEmail}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border outline-none transition-all ${editingEmail
                            ? 'border-gray-400 focus:border-[#B8923F] focus:ring-1 focus:ring-[#B8923F] bg-white text-gray-900'
                            : 'border-gray-200 bg-gray-50/60 text-gray-700 cursor-not-allowed'
                          }`}
                      />
                    </div>
                    {editingEmail && (
                      <button
                        type="submit"
                        className="px-6 py-2 rounded-lg bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold uppercase tracking-wider transition-all shadow-sm active:scale-95 cursor-pointer"
                      >
                        SAVE
                      </button>
                    )}
                  </form>
                </div>

                {/* 3. Mobile Number */}
                <div className="space-y-3 pt-6 border-t border-gray-100">
                  <div className="flex items-center gap-4">
                    <h2 className="font-sans font-bold text-base sm:text-lg text-gray-900">
                      Mobile Number
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingPhone(!editingPhone)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                    >
                      {editingPhone ? 'Cancel' : 'Edit'}
                    </button>
                  </div>
                  <form onSubmit={handleSavePhone} className="space-y-3">
                    <div className="max-w-md">
                      <input
                        type="tel"
                        value={phone}
                        disabled={!editingPhone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={`w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border outline-none transition-all ${editingPhone
                            ? 'border-gray-400 focus:border-[#B8923F] focus:ring-1 focus:ring-[#B8923F] bg-white text-gray-900'
                            : 'border-gray-200 bg-gray-50/60 text-gray-700 cursor-not-allowed'
                          }`}
                      />
                    </div>
                    {editingPhone && (
                      <button
                        type="submit"
                        className="px-6 py-2 rounded-lg bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold uppercase tracking-wider transition-all shadow-sm active:scale-95 cursor-pointer"
                      >
                        SAVE
                      </button>
                    )}
                  </form>
                </div>

                {/* 4. FAQs (Frequently Asked Questions from reference screenshot) */}
                <div className="space-y-4 pt-8 border-t border-gray-200">
                  <h3 className="font-sans font-bold text-base text-gray-900">
                    FAQs
                  </h3>
                  <div className="space-y-4 text-xs font-sans">
                    <div>
                      <h4 className="font-semibold text-gray-800">
                        What happens when I update my email address (or mobile number)?
                      </h4>
                      <p className="text-gray-500 mt-1 leading-relaxed">
                        Your login email ID (or mobile number) changes, likewise. You’ll receive all your account related communication on your updated email address (or mobile number).
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-800">
                        When will my account be updated with the new email address (or mobile number)?
                      </h4>
                      <p className="text-gray-500 mt-1 leading-relaxed">
                        It happens as soon as you confirm the verification code sent to your email (or mobile) and save the changes.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-800">
                        What happens to my existing orders when I update my email address?
                      </h4>
                      <p className="text-gray-500 mt-1 leading-relaxed">
                        Updating your email address does not invalidate your account. Your account remains fully functional. You’ll continue seeing your complete order history, saved addresses, and vault allocations.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-800">
                        Does my Seller/Partner account get affected when I update my email address?
                      </h4>
                      <p className="text-gray-500 mt-1 leading-relaxed">
                        No. Client accounts and Seller/Partner portals operate on separate cryptographic authentication boundaries for maximum security.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ────── TAB 2: MANAGE ADDRESSES ────── */}
            {activeTab === 'addresses' && (
              <div className="bg-white rounded-xl border border-gray-200/90 p-5 sm:p-7 shadow-2xs space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <h2 className="font-sans font-bold text-base sm:text-lg text-gray-900">
                    Manage Addresses
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddAddress(!showAddAddress)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#2A160E] text-[#2A160E] hover:bg-amber-50 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>ADD A NEW ADDRESS</span>
                  </button>
                </div>

                {/* Add New Address Form Modal/Drawer */}
                {showAddAddress && (
                  <form onSubmit={handleAddAddress} className="p-4 sm:p-5 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-4 animate-fade-in shadow-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-amber-200/60">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#2A160E] block">
                        Add New Delivery Location
                      </span>
                      <span className="text-[11px] text-gray-500 font-normal">
                        * Required fields
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                      {/* Full Name */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Full Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Ayushi Singh"
                          value={newAddr.fullName}
                          onChange={(e) => {
                            setNewAddr({ ...newAddr, fullName: e.target.value });
                            if (addrErrors.fullName) setAddrErrors((p) => ({ ...p, fullName: '' }));
                          }}
                          className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors ${addrErrors.fullName
                              ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                              : 'border-gray-300 focus:border-[#B8923F]'
                            }`}
                        />
                        {addrErrors.fullName && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.fullName}</span>
                          </p>
                        )}
                      </div>

                      {/* Phone Number */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          10-digit Mobile Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="tel"
                          maxLength={10}
                          placeholder="e.g. 9876543210"
                          value={newAddr.phone}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                            setNewAddr({ ...newAddr, phone: val });
                            if (addrErrors.phone) setAddrErrors((p) => ({ ...p, phone: '' }));
                          }}
                          className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors ${addrErrors.phone
                              ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                              : 'border-gray-300 focus:border-[#B8923F]'
                            }`}
                        />
                        {addrErrors.phone && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.phone}</span>
                          </p>
                        )}
                      </div>

                      {/* Pincode with 3rd Party India Post Auto-lookup */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-semibold text-stone-800">
                            Pincode (Postal Code) <span className="text-rose-500">*</span>
                          </label>
                          {isFetchingPincode && (
                            <span className="text-[10px] text-amber-700 flex items-center gap-1">
                              <Loader2 className="w-3 h-3 animate-spin text-amber-600" />
                              Verifying with India Post...
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="6-digit Pincode (e.g. 462022)"
                            value={newAddr.pincode}
                            onChange={(e) => handlePincodeChange(e.target.value)}
                            className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors pr-8 ${addrErrors.pincode
                                ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                                : pincodeSuccessMsg
                                  ? 'border-emerald-500 focus:border-emerald-600 ring-1 ring-emerald-100'
                                  : 'border-gray-300 focus:border-[#B8923F]'
                              }`}
                          />
                          {isFetchingPincode ? (
                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                              <Loader2 className="w-4 h-4 animate-spin text-[#B8923F]" />
                            </div>
                          ) : pincodeSuccessMsg ? (
                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            </div>
                          ) : null}
                        </div>
                        {addrErrors.pincode && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.pincode}</span>
                          </p>
                        )}
                        {pincodeSuccessMsg && (
                          <p className="text-[11px] font-medium text-emerald-700 mt-1 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{pincodeSuccessMsg}</span>
                          </p>
                        )}
                      </div>

                      {/* Area / Locality / Sector */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Area / Locality / Colony <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          list="detected-areas"
                          placeholder="e.g. Khajuri Kalan / Sector 4"
                          value={newAddr.area}
                          onChange={(e) => {
                            setNewAddr({ ...newAddr, area: e.target.value });
                            if (addrErrors.area) setAddrErrors((p) => ({ ...p, area: '' }));
                          }}
                          className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors ${addrErrors.area
                              ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                              : 'border-gray-300 focus:border-[#B8923F]'
                            }`}
                        />
                        <datalist id="detected-areas">
                          {availableAreas.map((areaName) => (
                            <option key={areaName} value={areaName} />
                          ))}
                        </datalist>

                        {/* Quick Selection Chips from detected Post Offices */}
                        {availableAreas.length > 1 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            <span className="text-[10px] text-gray-500 self-center mr-1">Suggestions:</span>
                            {availableAreas.slice(0, 4).map((areaOption) => (
                              <button
                                key={areaOption}
                                type="button"
                                onClick={() => {
                                  setNewAddr({ ...newAddr, area: areaOption });
                                  if (addrErrors.area) setAddrErrors((p) => ({ ...p, area: '' }));
                                }}
                                className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${newAddr.area === areaOption
                                    ? 'bg-[#FF5A00] text-white border-[#2A160E]'
                                    : 'bg-white text-stone-700 border-gray-200 hover:border-gray-300'
                                  }`}
                              >
                                {areaOption}
                              </button>
                            ))}
                          </div>
                        )}

                        {addrErrors.area && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.area}</span>
                          </p>
                        )}
                      </div>

                      {/* House / Flat / Building No. */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          House / Flat / Building No. <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Flat 402, Sea Crest Apartments"
                          value={newAddr.houseNumber}
                          onChange={(e) => {
                            setNewAddr({ ...newAddr, houseNumber: e.target.value });
                            if (addrErrors.houseNumber) setAddrErrors((p) => ({ ...p, houseNumber: '' }));
                          }}
                          className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors ${addrErrors.houseNumber
                              ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                              : 'border-gray-300 focus:border-[#B8923F]'
                            }`}
                        />
                        {addrErrors.houseNumber && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.houseNumber}</span>
                          </p>
                        )}
                      </div>

                      {/* Street / Road / Lane */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Street / Road / Lane <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Perry Cross Road, Near Hanuman Mandir"
                          value={newAddr.street}
                          onChange={(e) => {
                            setNewAddr({ ...newAddr, street: e.target.value });
                            if (addrErrors.street) setAddrErrors((p) => ({ ...p, street: '' }));
                          }}
                          className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors ${addrErrors.street
                              ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                              : 'border-gray-300 focus:border-[#B8923F]'
                            }`}
                        />
                        {addrErrors.street && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.street}</span>
                          </p>
                        )}
                      </div>

                      {/* City / District */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          City / District <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Bhopal"
                          value={newAddr.city}
                          onChange={(e) => {
                            setNewAddr({ ...newAddr, city: e.target.value });
                            if (addrErrors.city) setAddrErrors((p) => ({ ...p, city: '' }));
                          }}
                          className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors ${addrErrors.city
                              ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                              : 'border-gray-300 focus:border-[#B8923F]'
                            }`}
                        />
                        {addrErrors.city && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.city}</span>
                          </p>
                        )}
                      </div>

                      {/* State */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          State <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Madhya Pradesh"
                          value={newAddr.state}
                          onChange={(e) => {
                            setNewAddr({ ...newAddr, state: e.target.value });
                            if (addrErrors.state) setAddrErrors((p) => ({ ...p, state: '' }));
                          }}
                          className={`w-full px-3 py-2 bg-white rounded-lg border text-xs outline-none transition-colors ${addrErrors.state
                              ? 'border-rose-500 focus:border-rose-600 ring-1 ring-rose-200 bg-rose-50/20'
                              : 'border-gray-300 focus:border-[#B8923F]'
                            }`}
                        />
                        {addrErrors.state && (
                          <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                            <span>•</span> <span>{addrErrors.state}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Address Type */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs pt-1">

                      {/* Address Type */}
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Address Type
                        </label>
                        <div className="flex items-center gap-4 h-[38px]">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="addrType"
                              checked={newAddr.type === 'HOME'}
                              onChange={() => setNewAddr({ ...newAddr, type: 'HOME' })}
                            />
                            <span className="text-xs font-medium text-gray-700">Home</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="addrType"
                              checked={newAddr.type === 'WORK'}
                              onChange={() => setNewAddr({ ...newAddr, type: 'WORK' })}
                            />
                            <span className="text-xs font-medium text-gray-700">Work / Office</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2.5 pt-2 border-t border-amber-200/60">
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-[#FF5A00] hover:bg-[#E04F00] text-white rounded-lg text-xs font-semibold uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-xs"
                      >
                        SAVE ADDRESS
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddAddress(false);
                          setAddrErrors({});
                        }}
                        className="px-4 py-2.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                      >
                        CANCEL
                      </button>
                    </div>
                  </form>
                )}

                {/* Existing Address Cards */}
                <div className="space-y-4">
                  {addresses.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-gray-200/90 hover:border-gray-300 transition-colors relative space-y-2 bg-gray-50/30"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-gray-200 text-gray-800">
                          {item.type}
                        </span>
                        <span className="font-bold text-xs sm:text-sm text-gray-900">
                          {item.fullName || item.name}
                        </span>
                        <span className="text-xs text-gray-600 font-mono ml-2">{item.phone}</span>
                        {item.isDefault && (
                          <span className="ml-auto text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">
                        {[item.houseNumber, item.street, item.area, item.locality !== item.area ? item.locality : null, item.city, item.state]
                          .filter(Boolean)
                          .filter((v, i, a) => a.indexOf(v) === i)
                          .join(', ')} -{' '}
                        <span className="font-semibold text-gray-900">{item.pincode || item.postalCode}</span>
                      </p>
                      <div className="flex items-center gap-3 pt-2 text-xs">
                        {!item.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(item.id)}
                            className="text-blue-600 hover:underline font-medium cursor-pointer"
                          >
                            Set as Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(item.id)}
                          className="text-rose-600 hover:underline font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ────── TAB 3: SAVED CARDS & WALLET ────── */}
            {activeTab === 'payments' && (
              <div className="bg-white rounded-xl border border-gray-200/90 p-5 sm:p-7 shadow-2xs space-y-6">
                <h2 className="font-sans font-bold text-base sm:text-lg text-gray-900 pb-3 border-b border-gray-100">
                  Saved Cards & Wallet
                </h2>

                {/* Vendora Vault Wallet Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#2A160E] to-[#4A2818] text-white space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold tracking-widest text-[#D4B26A] uppercase">
                      VENDORA ESCROW WALLET
                    </span>
                    <ShieldCheck className="w-5 h-5 text-[#D4B26A]" />
                  </div>
                  <div>
                    <span className="text-xs text-stone-300 block">Available Balance</span>
                    <span className="font-sans text-2xl sm:text-3xl font-bold text-white">
                      ₹4,250.00
                    </span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => showToast('Wallet top-up modal opened')}
                      className="px-4 py-1.5 rounded-lg bg-[#FF5A00] hover:bg-[#C5A25D] text-[#2A160E] text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      TOP UP WALLET
                    </button>
                  </div>
                </div>

                {/* Saved Cards */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Saved Credit / Debit Cards
                  </h3>
                  <div className="p-4 rounded-xl border border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-6 rounded bg-blue-900 text-white font-bold text-[10px] flex items-center justify-center font-mono">
                        VISA
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-900">HDFC Bank Signature Credit Card</p>
                        <p className="text-[11px] font-mono text-gray-500">•••• •••• •••• 4242 | Exp: 08/29</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                      VERIFIED
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ────── TAB 4: MY COUPONS ────── */}
            {activeTab === 'coupons' && (
              <div className="bg-white rounded-xl border border-gray-200/90 p-5 sm:p-7 shadow-2xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <h2 className="font-sans font-bold text-base sm:text-lg text-gray-900">
                    My Coupons
                  </h2>
                  <Link
                    to="/customer/coupons"
                    className="text-xs font-bold text-[#0F766E] hover:underline"
                  >
                    Open Full View
                  </Link>
                </div>

                <UserCouponsList compact />
              </div>
            )}

            {/* ────── TAB 5: NOTIFICATIONS ────── */}
            {activeTab === 'notifications' && (
              <div className="bg-white rounded-xl border border-gray-200/90 p-5 sm:p-7 shadow-2xs space-y-4">
                <h2 className="font-sans font-bold text-base sm:text-lg text-gray-900 pb-3 border-b border-gray-100">
                  All Notifications
                </h2>
                <div className="space-y-3">
                  <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200/80 flex items-start gap-3">
                    <Bell className="w-4 h-4 text-prime-blue mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-gray-900">Order Dispatched - White-Glove Insured Delivery</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">Your order for Cartier Love Bracelet is in transit with armoire courier tracking.</p>
                      <span className="text-[10px] text-gray-400 font-mono mt-1 block">2 hours ago</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
