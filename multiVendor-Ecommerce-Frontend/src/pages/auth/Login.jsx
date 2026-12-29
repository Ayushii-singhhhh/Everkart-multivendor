// src/pages/auth/Login.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  User,
  Phone,
  Tag,
  Loader2,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { USER_ROLES, ROUTES } from '../../utils/constants';
import SearchableSelect from '../../components/common/SearchableSelect';
import { useIndiaLocation } from '../../hooks/useIndiaLocation';

export const Login = ({ defaultRole }) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, register } = useAuth();

  // Tab: 'login' | 'register'
  const isRegisterRoute = location.pathname.endsWith('/register') || searchParams.get('mode') === 'register';
  const [authMode, setAuthMode] = useState(isRegisterRoute ? 'register' : 'login');

  useEffect(() => {
    if (location.pathname.endsWith('/register') || searchParams.get('mode') === 'register') {
      setAuthMode('register');
    } else {
      setAuthMode('login');
    }
  }, [location.pathname, searchParams]);

  // Safely extract redirect destination from location.state or query params
  const from =
    location.state?.returnUrl ||
    location.state?.from?.pathname ||
    searchParams.get('returnUrl') ||
    '';

  // Login Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register Form Fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regState, setRegState] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regPincode, setRegPincode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regReferralCode, setRegReferralCode] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Loading & Global Status
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [touched, setTouched] = useState({});

  const {
    statesList,
    citiesList,
    statesLoading,
    citiesLoading,
    pincodeLoading,
  } = useIndiaLocation({
    enabled: authMode === 'register',
    state: regState,
    city: regCity,
    onPincodeFound: (pin) => {
      setRegPincode(pin);
      setFieldErrors((prev) => {
        if (!prev.regPincode) return prev;
        const next = { ...prev };
        delete next.regPincode;
        return next;
      });
    },
  });

  // Forgot password modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Real-time Field Validation for Login
  const validateLoginFields = (currEmail = email, currPass = password) => {
    const errors = {};
    const trimmedEmail = currEmail.trim();
    if (!trimmedEmail) {
      errors.email = 'Email address or username is required.';
    } else if (trimmedEmail.includes('@')) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        errors.email = 'Please enter a valid email address.';
      }
    }

    if (!currPass) {
      errors.password = 'Password is required.';
    } else if (currPass.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    return errors;
  };

  // Real-time Field Validation for Register
  const validateRegisterFields = () => {
    const errors = {};
    if (!regName.trim()) {
      errors.regName = 'Full name is required.';
    }

    const trimmedEmail = regEmail.trim();
    if (!trimmedEmail) {
      errors.regEmail = 'Email address is required.';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        errors.regEmail = 'Please enter a valid email address.';
      }
    }

    const cleanPhone = regPhone.replace(/\D/g, '');
    if (!cleanPhone) {
      errors.regPhone = '10-digit mobile number is required.';
    } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      errors.regPhone = 'Please enter a valid 10-digit Indian mobile number.';
    }

    const cleanPin = regPincode.replace(/\D/g, '');
    if (cleanPin && cleanPin.length !== 6) {
      errors.regPincode = 'Pincode must be exactly 6 digits.';
    }

    if (!regPassword) {
      errors.regPassword = 'Password is required.';
    } else if (regPassword.length < 6) {
      errors.regPassword = 'Password must be at least 6 characters.';
    }

    if (regConfirmPassword !== regPassword) {
      errors.regConfirmPassword = 'Passwords do not match.';
    }

    return errors;
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (authMode === 'login') {
      setFieldErrors(validateLoginFields());
    } else {
      setFieldErrors(validateRegisterFields());
    }
  };

  // Switch Tab
  const switchTab = (mode) => {
    setAuthMode(mode);
    setFieldErrors({});
    setAuthError('');
    setAuthSuccess('');
    setTouched({});
  };

  // Submit Login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setAuthError('');
    setAuthSuccess('');

    const errors = validateLoginFields();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setAuthError('Please correct the highlighted errors.');
      return;
    }

    setIsLoading(true);

    try {
      const result = await login({
        role: USER_ROLES.CUSTOMER,
        email: email.trim(),
        password,
      });

      if (result.success) {
        setIsLoading(false);
        navigate(from || '/');
      } else {
        setIsLoading(false);
        setAuthError(result.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      setIsLoading(false);
      setAuthError(err.message || 'Server error during sign in.');
    }
  };

  // Submit Register
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      regName: true,
      regEmail: true,
      regPhone: true,
      regState: true,
      regCity: true,
      regPincode: true,
      regPassword: true,
      regConfirmPassword: true,
    });
    setAuthError('');
    setAuthSuccess('');

    const errors = validateRegisterFields();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setAuthError('Please correct the highlighted errors.');
      return;
    }

    setIsLoading(true);

    try {
      const result = await register({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        state: regState.trim(),
        city: regCity.trim(),
        pincode: regPincode.trim().replace(/\D/g, ''),
        password: regPassword,
        referralCode: regReferralCode.trim() || undefined,
      });

      if (result.success) {
        setIsLoading(false);
        setAuthSuccess('Account registered successfully! Redirecting...');
        setTimeout(() => {
          navigate(from || '/');
        }, 1200);
      } else {
        setIsLoading(false);
        setAuthError(result.error || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setIsLoading(false);
      setAuthError(err.message || 'Registration request failed.');
    }
  };

  // Forgot Password handler
  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setForgotError('');

    if (!forgotEmail.trim()) {
      setForgotError('Please enter your registered email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(forgotEmail.trim())) {
      setForgotError('Please enter a valid email format.');
      return;
    }

    setForgotSubmitted(true);
  };

  const closeForgotModal = () => {
    setForgotModalOpen(false);
    setForgotSubmitted(false);
    setForgotEmail('');
    setForgotError('');
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Centered Single Card */}
      <div className="rounded-3xl shadow-2xl border border-white/60 bg-white p-6 sm:p-9">
        {/* Brand Header */}
        <div className="flex items-center justify-between pb-5 border-b border-stone-100">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-full bg-[#FF5A00] text-[#D4AF37] flex items-center justify-center font-serif text-lg font-bold shadow-md shadow-[#0A1128]/20 group-hover:scale-105 transition-transform">
              V
            </span>
            <div>
              <span className="font-serif text-lg tracking-wider font-bold uppercase text-[#0A1128] block leading-none">
                Vendora
              </span>
              <span className="text-[9.5px] tracking-[0.22em] text-[#B7950B] uppercase font-mono font-semibold">
                Luxury Marketplace
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="text-xs font-semibold text-slate-500 hover:text-[#0A1128] transition-colors inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </Link>
        </div>

        {/* Tab Switcher: Sign In / Register (Smooth Sliding Pill Toggle) */}
        <div className="relative grid grid-cols-2 p-1.5 mt-6 rounded-2xl bg-stone-100/90 border border-stone-200/80 select-none">
          <button
            type="button"
            onClick={() => switchTab('login')}
            className={`relative z-10 py-2.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center justify-center ${
              authMode === 'login'
                ? 'text-[#0A1128] font-extrabold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {authMode === 'login' && (
              <motion.div
                layoutId="fullPageCustomerAuthTabPill"
                className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] border border-stone-200/70 -z-10"
                transition={{
                  type: 'spring',
                  stiffness: 450,
                  damping: 35,
                  mass: 0.8,
                }}
              />
            )}
            <span className="relative z-10">Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('register')}
            className={`relative z-10 py-2.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center justify-center ${
              authMode === 'register'
                ? 'text-[#0A1128] font-extrabold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {authMode === 'register' && (
              <motion.div
                layoutId="fullPageCustomerAuthTabPill"
                className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] border border-stone-200/70 -z-10"
                transition={{
                  type: 'spring',
                  stiffness: 450,
                  damping: 35,
                  mass: 0.8,
                }}
              />
            )}
            <span className="relative z-10">Create Account</span>
          </button>
        </div>

        {/* Header Title */}
        <div className="mt-5">
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0A1128] tracking-tight">
            {authMode === 'login' ? 'Welcome Back' : 'Create an Account'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {authMode === 'login'
              ? 'Please enter your email and password to access your account.'
              : 'Join Vendora for bespoke collections, luxury drops & curated orders.'}
          </p>
        </div>

        {/* Error Banner */}
        {authError && (
          <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200/90 text-xs text-[#7B241C] flex items-start gap-2.5 animate-fade-in shadow-2xs">
            <AlertCircle className="w-4 h-4 text-[#7B241C] shrink-0 mt-0.5" />
            <div className="flex-1 font-semibold leading-relaxed">{authError}</div>
            <button
              type="button"
              onClick={() => setAuthError('')}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Success Banner */}
        {authSuccess && (
          <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2.5 animate-fade-in shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="flex-1 font-semibold leading-relaxed">{authSuccess}</div>
          </div>
        )}

        {/* ============================================================== */}
        {/* LOGIN FORM                                                     */}
        {/* ============================================================== */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
            {/* Email Field */}
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-800 mb-1">
                Email Address or Username <span className="text-[#8B0000]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="auth-email"
                  type="text"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('email')}
                  placeholder="name@example.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans bg-white border transition-all outline-none ${
                    touched.email && fieldErrors.email
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
              </div>
              {touched.email && fieldErrors.email && (
                <p className="text-[11px] font-semibold text-[#7B241C] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-800">
                  Password <span className="text-[#8B0000]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setForgotModalOpen(true)}
                  className="text-xs font-semibold text-[#0A1128] hover:text-[#B7950B] transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('password')}
                  placeholder="Enter your confidential password"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl text-xs sm:text-sm font-sans bg-white border transition-all outline-none ${
                    touched.password && fieldErrors.password
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {touched.password && fieldErrors.password && (
                <p className="text-[11px] font-semibold text-[#7B241C] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0A1128] border-stone-300 focus:ring-[#0A1128] cursor-pointer"
                />
                <span className="text-xs text-slate-600 font-medium">
                  Remember credentials on this browser
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider text-white bg-[#FF5A00] hover:bg-[#15224D] active:scale-[0.99] transition-all shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* ============================================================== */}
        {/* REGISTER FORM                                                  */}
        {/* ============================================================== */}
        {authMode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-3.5" noValidate>
            {/* Full Name */}
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-800 mb-1">
                Full Name <span className="text-[#8B0000]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={regName}
                  onChange={(e) => {
                    setRegName(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('regName')}
                  placeholder="e.g. Eleanor Vance"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans bg-white border transition-all outline-none ${
                    touched.regName && fieldErrors.regName
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
              </div>
              {touched.regName && fieldErrors.regName && (
                <p className="text-[11px] font-semibold text-[#7B241C] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors.regName}</span>
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-800 mb-1">
                Email Address <span className="text-[#8B0000]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={regEmail}
                  onChange={(e) => {
                    setRegEmail(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('regEmail')}
                  placeholder="name@example.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans bg-white border transition-all outline-none ${
                    touched.regEmail && fieldErrors.regEmail
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
              </div>
              {touched.regEmail && fieldErrors.regEmail && (
                <p className="text-[11px] font-semibold text-[#7B241C] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors.regEmail}</span>
                </p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-800 mb-1">
                Mobile Number <span className="text-[#8B0000]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  id="reg-phone"
                  type="tel"
                  maxLength={10}
                  autoComplete="tel"
                  value={regPhone}
                  onChange={(e) => {
                    setRegPhone(e.target.value.replace(/\D/g, ''));
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('regPhone')}
                  placeholder="10-digit mobile number"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans bg-white border transition-all outline-none ${
                    touched.regPhone && fieldErrors.regPhone
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
              </div>
              {touched.regPhone && fieldErrors.regPhone && (
                <p className="text-[11px] font-semibold text-[#7B241C] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors.regPhone}</span>
                </p>
              )}
            </div>

            {/* Searchable State, City & Auto-fetched Pincode */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <SearchableSelect
                label="State"
                value={regState}
                onChange={(val) => {
                  setRegState(val);
                  setRegCity('');
                  setRegPincode('');
                  if (authError) setAuthError('');
                }}
                options={statesList}
                placeholder="Select state"
                searchPlaceholder="Search state..."
                loading={statesLoading}
                disabled={isLoading}
                emptyText="No states found"
                labelClassName="block text-xs font-semibold text-slate-800 mb-1"
              />

              <SearchableSelect
                label="City"
                value={regCity}
                onChange={(val) => {
                  setRegCity(val);
                  if (!val) setRegPincode('');
                  if (authError) setAuthError('');
                }}
                options={citiesList}
                placeholder={regState ? 'Select city' : 'State first'}
                searchPlaceholder="Search city..."
                loading={citiesLoading}
                disabled={isLoading || !regState}
                emptyText="No cities found"
                labelClassName="block text-xs font-semibold text-slate-800 mb-1"
              />

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="reg-pincode" className="block text-xs font-semibold text-slate-800">
                    Pincode
                  </label>
                  {pincodeLoading && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#0A1128]">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      <span>Fetching</span>
                    </span>
                  )}
                </div>
                <input
                  id="reg-pincode"
                  type="text"
                  maxLength={6}
                  value={regPincode}
                  onChange={(e) => {
                    setRegPincode(e.target.value.replace(/\D/g, ''));
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('regPincode')}
                  placeholder={pincodeLoading ? 'Fetching...' : 'e.g. 462001'}
                  disabled={isLoading}
                  className={`w-full px-2.5 py-2 rounded-xl text-xs font-mono bg-white border transition-all outline-none ${
                    touched.regPincode && fieldErrors.regPincode
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
                {touched.regPincode && fieldErrors.regPincode && (
                  <p className="text-[11px] font-semibold text-[#7B241C] mt-1">{fieldErrors.regPincode}</p>
                )}
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-800 mb-1">
                Password <span className="text-[#8B0000]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="reg-password"
                  type={showRegPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => {
                    setRegPassword(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('regPassword')}
                  placeholder="At least 6 characters"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl text-xs sm:text-sm font-sans bg-white border transition-all outline-none ${
                    touched.regPassword && fieldErrors.regPassword
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={showRegPassword ? 'Hide password' : 'Show password'}
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {touched.regPassword && fieldErrors.regPassword && (
                <p className="text-[11px] font-semibold text-[#7B241C] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors.regPassword}</span>
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="reg-confirm-password" className="block text-xs font-semibold text-slate-800 mb-1">
                Confirm Password <span className="text-[#8B0000]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="reg-confirm-password"
                  type={showRegPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={regConfirmPassword}
                  onChange={(e) => {
                    setRegConfirmPassword(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  onBlur={() => handleBlur('regConfirmPassword')}
                  placeholder="Re-enter password"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans bg-white border transition-all outline-none ${
                    touched.regConfirmPassword && fieldErrors.regConfirmPassword
                      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : 'border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10'
                  }`}
                />
              </div>
              {touched.regConfirmPassword && fieldErrors.regConfirmPassword && (
                <p className="text-[11px] font-semibold text-[#7B241C] mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors.regConfirmPassword}</span>
                </p>
              )}
            </div>

            {/* Referral Code (Optional) */}
            <div>
              <label htmlFor="reg-ref" className="block text-xs font-semibold text-slate-800 mb-1">
                Referral Code <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Tag className="w-4 h-4" />
                </div>
                <input
                  id="reg-ref"
                  type="text"
                  value={regReferralCode}
                  onChange={(e) => setRegReferralCode(e.target.value.toUpperCase())}
                  placeholder="e.g. VIP2026"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-sans uppercase bg-white border border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10 transition-all outline-none"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider text-white bg-[#FF5A00] hover:bg-[#15224D] active:scale-[0.99] transition-all shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer mt-3"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 relative animate-scale-up">
            <button
              type="button"
              onClick={closeForgotModal}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-[#0A1128] mb-1">
              <KeyRound className="w-5 h-5 text-[#B7950B]" />
              <h3 className="text-lg font-serif font-bold text-[#0A1128]">
                Recover Password
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Enter your registered official email. We will dispatch a confidential reset token to restore your account access.
            </p>

            {forgotSubmitted ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="font-bold">Recovery Link Dispatched!</p>
                <p className="text-slate-600 text-[11.5px]">
                  Instructions have been securely transmitted to{' '}
                  <span className="font-mono font-semibold">{forgotEmail}</span>.
                </p>
                <button
                  type="button"
                  onClick={closeForgotModal}
                  className="mt-3 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-[#15224D] transition-colors cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                {forgotError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-[#7B241C] flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Registered Email Address <span className="text-[#8B0000]">*</span>
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-stone-300 focus:border-[#0A1128] focus:ring-2 focus:ring-[#0A1128]/10 outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-[#15224D] transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Send Recovery Link</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
