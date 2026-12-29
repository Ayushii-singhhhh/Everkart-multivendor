// src/pages/auth/VendorLogin.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Mail,
  Lock,
  User,
  Phone,
  Building2,
  MapPin,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { loginVendor, registerVendor } from '../../redux/vendor/vendorApi';
import { useToast } from '../../context/ToastContext';
import { requestNotificationPermission } from '../../utils/messagePermisson';
import { requestLocationOnLogin } from '../../utils/managelocation';
import SearchableSelect from '../../components/common/SearchableSelect';
import { useIndiaLocation } from '../../hooks/useIndiaLocation';

export const VendorLogin = () => {
  // Mode: 'login' | 'register'
  const [activeTab, setActiveTab] = useState('login');

  // ============================================================================
  // Login Form State
  // ============================================================================
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loginTouched, setLoginTouched] = useState({ email: false, password: false });
  const [loginErrors, setLoginErrors] = useState({});

  // ============================================================================
  // Register Form State (Mapped to POST /api/vendor/register in Ecommerce-API-Guide.md)
  // ============================================================================
  const [companyName, setCompanyName] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regState, setRegState] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regPincode, setRegPincode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [regTouched, setRegTouched] = useState({});
  const [regErrors, setRegErrors] = useState({});

  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    statesList,
    citiesList,
    statesLoading,
    citiesLoading,
    pincodeLoading,
  } = useIndiaLocation({
    enabled: activeTab === 'register',
    state: regState,
    city: regCity,
    onPincodeFound: (pin) => {
      setRegPincode(pin);
      setRegErrors((prev) => {
        if (!prev.pincode) return prev;
        const next = { ...prev };
        delete next.pincode;
        return next;
      });
    },
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Switch between Login and Register tabs
  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    setLoginErrors({});
    setRegErrors({});
    setLoginTouched({ email: false, password: false });
    setRegTouched({});
  };

  const handleKeyDownPassword = (e) => {
    if (e.getModifierState) {
      setCapsLock(e.getModifierState('CapsLock'));
    }
  };

  // ============================================================================
  // LOGIN VALIDATION & SUBMISSION
  // ============================================================================
  const validateLoginForm = (vals = { email: loginEmail, password: loginPassword }) => {
    const errs = {};
    const cleanEmail = (vals.email || '').trim();
    const cleanPass = vals.password || '';

    if (!cleanEmail) {
      errs.email = 'Atelier email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Please provide a valid email format.';
    }

    if (!cleanPass) {
      errs.password = 'Password is required.';
    } else if (cleanPass.length < 4) {
      errs.password = 'Password must be at least 4 characters.';
    }

    return errs;
  };

  const handleLoginBlur = (field) => {
    setLoginTouched((prev) => ({ ...prev, [field]: true }));
    setLoginErrors(validateLoginForm({ email: loginEmail, password: loginPassword }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginTouched({ email: true, password: true });

    const formErrors = validateLoginForm({ email: loginEmail, password: loginPassword });
    setLoginErrors(formErrors);

    if (Object.keys(formErrors).length > 0) {
      const firstError = Object.values(formErrors)[0];
      toast.warning(firstError, 'Validation Required');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        email: loginEmail.trim().toLowerCase(),
        password: loginPassword,
      };

      await dispatch(loginVendor(payload)).unwrap();
      requestNotificationPermission().catch(() => { });
      requestLocationOnLogin().catch(() => { });

      navigate('/vendor/dashboard', { replace: true });
    } catch (err) {
      const message =
        typeof err === 'string'
          ? err
          : err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Invalid vendor credentials. Please check and try again.';
      toast.error(message, 'Authentication Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================================
  // REGISTER VALIDATION & SUBMISSION (POST /api/vendor/register)
  // ============================================================================
  const validateRegForm = (
    vals = {
      companyName,
      vendorName,
      email: regEmail,
      phone: regPhone,
      state: regState,
      city: regCity,
      pincode: regPincode,
      password: regPassword,
      confirmPassword: regConfirmPassword,
    }
  ) => {
    const errs = {};
    const cleanCompany = (vals.companyName || '').trim();
    const cleanVendor = (vals.vendorName || '').trim();
    const cleanEmail = (vals.email || '').trim();
    const cleanPhone = (vals.phone || '').trim().replace(/\D/g, '');
    const cleanState = (vals.state || '').trim();
    const cleanCity = (vals.city || '').trim();
    const cleanPin = (vals.pincode || '').trim().replace(/\D/g, '');
    const cleanPass = vals.password || '';
    const cleanConfirm = vals.confirmPassword || '';

    if (!cleanCompany) {
      errs.companyName = 'Company / Maison name is required.';
    } else if (cleanCompany.length < 2) {
      errs.companyName = 'Company name must be at least 2 characters.';
    }

    if (!cleanVendor) {
      errs.vendorName = 'Contact person / representative name is required.';
    }

    if (!cleanEmail) {
      errs.email = 'Official atelier email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Please provide a valid email address.';
    }

    if (!cleanPhone) {
      errs.phone = '10-digit mobile number is required.';
    } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      errs.phone = 'Phone must be a valid 10-digit Indian mobile number (must start with 6, 7, 8, or 9).';
    }

    if (!cleanState) {
      errs.state = 'State is required.';
    }

    if (!cleanCity) {
      errs.city = 'City is required.';
    }

    if (!cleanPin) {
      errs.pincode = 'Pincode is required.';
    } else if (cleanPin.length !== 6) {
      errs.pincode = 'Pincode must be exactly 6 digits.';
    }

    if (!cleanPass) {
      errs.password = 'Password is required.';
    } else if (cleanPass.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }

    if (!cleanConfirm) {
      errs.confirmPassword = 'Password confirmation is required.';
    } else if (cleanConfirm !== cleanPass) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    return errs;
  };

  const handleRegBlur = (field) => {
    setRegTouched((prev) => ({ ...prev, [field]: true }));
    setRegErrors(
      validateRegForm({
        companyName,
        vendorName,
        email: regEmail,
        phone: regPhone,
        state: regState,
        city: regCity,
        pincode: regPincode,
        password: regPassword,
        confirmPassword: regConfirmPassword,
      })
    );
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegTouched({
      companyName: true,
      vendorName: true,
      email: true,
      phone: true,
      state: true,
      city: true,
      pincode: true,
      password: true,
      confirmPassword: true,
    });

    const formErrors = validateRegForm({
      companyName,
      vendorName,
      email: regEmail,
      phone: regPhone,
      state: regState,
      city: regCity,
      pincode: regPincode,
      password: regPassword,
      confirmPassword: regConfirmPassword,
    });
    setRegErrors(formErrors);

    if (Object.keys(formErrors).length > 0) {
      const firstError = Object.values(formErrors)[0];
      toast.warning(firstError, 'Validation Required');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        companyName: companyName.trim(),
        vendorName: vendorName.trim(),
        email: regEmail.trim().toLowerCase(),
        phone: regPhone.trim().replace(/\D/g, ''),
        state: regState.trim(),
        city: regCity.trim(),
        pincode: regPincode.trim().replace(/\D/g, ''),
        password: regPassword,
      };

      await dispatch(registerVendor(payload)).unwrap();

      toast.success(
        'Atelier registered successfully! Welcome to the Vendora Luxury Network.',
        'Atelier Onboarded'
      );
      navigate('/vendor/dashboard', { replace: true });
    } catch (err) {
      let rawMessage =
        typeof err === 'string'
          ? err
          : err?.message || 'Vendor registration failed. Please review your details and retry.';

      // Intercept backend 500 / E11000 duplicate key error on email/phone
      if (
        rawMessage.includes('500') ||
        rawMessage.includes('duplicate') ||
        rawMessage.includes('E11000') ||
        rawMessage.includes('already exists') ||
        rawMessage.includes('Server Error')
      ) {
        rawMessage = `This email (${regEmail}) or mobile number (${regPhone}) is already registered in the system. Please Sign In or use a new unique email and phone.`;
        setLoginEmail(regEmail.trim());
      }

      toast.error(rawMessage, 'Registration Notice');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillFreshTestInfo = () => {
    const ts = Date.now().toString().slice(-6);
    const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
    setCompanyName(`Atelier Luxury ${ts}`);
    setVendorName(`Ayushi Singh`);
    setRegEmail(`vendor${ts}@luxury.test`);
    setRegPhone(`98${randomDigits}`);
    setRegState('Madhya Pradesh');
    setRegCity('Bhopal');
    setRegPincode('462022');
    setRegPassword('Test@1234');
    setRegConfirmPassword('Test@1234');
    setRegErrors({});
    toast.info(`Filled fresh unique test credentials (vendor${ts}@luxury.test)`, 'Test Data Ready');
  };

  return (
    <div
      className="dark-terminal relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#060913] select-none font-sans"
      style={{ colorScheme: 'dark' }}
    >
      {/* Background Ambience & Glow Orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] bg-gradient-to-tr from-amber-600/15 via-slate-700/20 to-transparent rounded-full blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-[380px] h-[380px] bg-amber-500/10 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.7) 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Main Glassmorphic Terminal Card */}
      <div className="relative z-10 w-full max-w-[460px] rounded-3xl p-6 sm:p-8 bg-white/[0.04] backdrop-blur-2xl border border-white/[0.14] shadow-[0_24px_64px_-12px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all">
        <div className="absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />

        {/* Card Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-b from-amber-400/20 via-white/[0.1] to-white/[0.04] border border-amber-400/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] mb-3">
            <span className="font-serif text-lg font-bold text-amber-200 tracking-widest drop-shadow-sm">
              V
            </span>
          </div>

          <div className="text-[10px] uppercase tracking-[0.26em] font-semibold text-slate-300 font-sans">
            Atelier Terminal
          </div>
          <h1 className="text-xl sm:text-[23px] font-serif font-bold text-white tracking-tight mt-1 leading-tight drop-shadow-sm">
            Vendor Atelier Access
          </h1>
          <p className="text-xs text-slate-300/85 font-sans mt-1 font-normal max-w-[320px] mx-auto leading-relaxed">
            Authenticate privileged credentials or onboard your verified luxury maison
          </p>
        </div>

        {/* Segmented Sign In / Register Toggle Pill */}
        <div className="relative grid grid-cols-2 p-1 mb-6 rounded-2xl bg-white/[0.06] border border-white/[0.12] backdrop-blur-md select-none">
          <button
            type="button"
            onClick={() => handleSwitchTab('login')}
            className={`relative z-10 py-2 rounded-xl text-xs uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center justify-center ${activeTab === 'login'
                ? 'text-[#060913] font-bold'
                : 'text-slate-400 hover:text-white font-medium'
              }`}
          >
            {activeTab === 'login' && (
              <motion.div
                layoutId="vendorAuthTabPill"
                className="absolute inset-0 bg-gradient-to-r from-white to-slate-100 rounded-xl shadow-md -z-10"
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
            onClick={() => handleSwitchTab('register')}
            className={`relative z-10 py-2 rounded-xl text-xs uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center justify-center ${activeTab === 'register'
                ? 'text-[#060913] font-bold'
                : 'text-slate-400 hover:text-white font-medium'
              }`}
          >
            {activeTab === 'register' && (
              <motion.div
                layoutId="vendorAuthTabPill"
                className="absolute inset-0 bg-gradient-to-r from-white to-slate-100 rounded-xl shadow-md -z-10"
                transition={{
                  type: 'spring',
                  stiffness: 450,
                  damping: 35,
                  mass: 0.8,
                }}
              />
            )}
            <span className="relative z-10">Register</span>
          </button>
        </div>

        {/* ================================================================== */}
        {/* SIGN IN FORM (POST /api/vendor/login)                              */}
        {/* ================================================================== */}
        {activeTab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="relative space-y-4 animate-fade-in" noValidate>
            {/* Atelier Email */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="vendor-email"
                  className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200"
                >
                  Atelier Email
                </label>
                <span className="text-[10px] text-slate-300/80 font-mono">Registered Email</span>
              </div>

              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${loginErrors.email && loginTouched.email
                      ? 'text-rose-400'
                      : 'text-slate-400 group-focus-within:text-white'
                    }`}
                >
                  <Mail className="w-4 h-4" />
                </div>

                <input
                  id="vendor-email"
                  type="email"
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    if (loginTouched.email) {
                      setLoginErrors((prev) => ({
                        ...prev,
                        email: validateLoginForm({ email: e.target.value, password: loginPassword }).email,
                      }));
                    }
                  }}
                  onBlur={() => handleLoginBlur('email')}
                  placeholder="vendor@luxury.com"
                  disabled={isSubmitting}
                  style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                  className={`w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.11] focus:bg-white/[0.14] rounded-xl border transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] font-sans outline-none disabled:opacity-50 ${loginErrors.email && loginTouched.email
                      ? 'border-rose-400/60 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30'
                      : 'border-white/[0.18] focus:border-white focus:ring-1 focus:ring-white/40'
                    }`}
                />
              </div>

              {loginTouched.email && loginErrors.email && (
                <p className="text-[11.5px] text-rose-300 font-sans mt-1.5 flex items-center gap-1.5 animate-fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                  <span>{loginErrors.email}</span>
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="vendor-password"
                  className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200"
                >
                  Access Password
                </label>
                <span className="text-[10px] text-slate-300/80 font-mono">Min 4 chars</span>
              </div>

              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${loginErrors.password && loginTouched.password
                      ? 'text-rose-400'
                      : 'text-slate-400 group-focus-within:text-white'
                    }`}
                >
                  <Lock className="w-4 h-4" />
                </div>

                <input
                  id="vendor-password"
                  type={showLoginPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (loginTouched.password) {
                      setLoginErrors((prev) => ({
                        ...prev,
                        password: validateLoginForm({ email: loginEmail, password: e.target.value }).password,
                      }));
                    }
                  }}
                  onBlur={() => handleLoginBlur('password')}
                  onKeyDown={handleKeyDownPassword}
                  onKeyUp={handleKeyDownPassword}
                  placeholder="Enter password"
                  disabled={isSubmitting}
                  style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                  className={`w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.11] focus:bg-white/[0.14] rounded-xl border transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] font-sans outline-none disabled:opacity-50 ${loginErrors.password && loginTouched.password
                      ? 'border-rose-400/60 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30'
                      : 'border-white/[0.18] focus:border-white focus:ring-1 focus:ring-white/40'
                    }`}
                />

                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title={showLoginPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {capsLock && (
                <p className="text-[11.5px] text-amber-300 font-sans mt-1.5 flex items-center gap-1.5 animate-fade-in">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>Caps Lock is enabled</span>
                </p>
              )}

              {loginTouched.password && loginErrors.password && (
                <p className="text-[11.5px] text-rose-300 font-sans mt-1.5 flex items-center gap-1.5 animate-fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                  <span>{loginErrors.password}</span>
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="relative w-full py-3 px-5 rounded-xl bg-gradient-to-r from-slate-200 via-white to-slate-300 hover:from-white hover:to-slate-100 active:scale-[0.99] text-[#0A0F1D] font-bold text-xs uppercase tracking-[0.16em] shadow-[0_12px_28px_-6px_rgba(255,255,255,0.22)] hover:shadow-[0_16px_36px_-6px_rgba(255,255,255,0.32)] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed overflow-hidden"
              >
                <span className="absolute inset-x-0 top-0 h-[1px] bg-white pointer-events-none" />
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#0A0F1D]" />
                    <span>Authorizing...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Atelier Console</span>
                    <ArrowRight className="w-4 h-4 text-[#0A0F1D]" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ================================================================== */}
        {/* REGISTER FORM (POST /api/vendor/register)                          */}
        {/* ================================================================== */}
        {activeTab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="relative space-y-3.5 animate-fade-in" noValidate>
            {/* Quick Test Credential Filler (Avoids duplicate test@gmail.com 500 error) */}
            <div className="flex items-center justify-between pb-1 border-b border-white/[0.08]">
              <span className="text-[10px] text-slate-400">Onboarding New Partner</span>
              <button
                type="button"
                onClick={handleFillFreshTestInfo}
                className="text-[10.5px] text-amber-400 hover:text-amber-300 font-medium underline underline-offset-2 transition-colors cursor-pointer"
              >
                Auto-fill Unique Details ✨
              </button>
            </div>

            {/* Company / Maison Name */}
            <div>
              <label
                htmlFor="vendor-company"
                className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200 mb-1"
              >
                Company / Atelier Name <span className="text-amber-400">*</span>
              </label>
              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${regErrors.companyName && regTouched.companyName
                      ? 'text-rose-400'
                      : 'text-slate-400 group-focus-within:text-white'
                    }`}
                >
                  <Building2 className="w-4 h-4" />
                </div>
                <input
                  id="vendor-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  onBlur={() => handleRegBlur('companyName')}
                  placeholder="e.g. Royal Scents Pvt Ltd"
                  disabled={isSubmitting}
                  style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                  className={`w-full pl-10 pr-3.5 py-2 text-xs text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.11] focus:bg-white/[0.14] rounded-xl border transition-all font-sans outline-none ${regErrors.companyName && regTouched.companyName
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-white/[0.18] focus:border-white'
                    }`}
                />
              </div>
              {regTouched.companyName && regErrors.companyName && (
                <p className="text-[11px] text-rose-300 font-sans mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 text-rose-400 shrink-0" />
                  <span>{regErrors.companyName}</span>
                </p>
              )}
            </div>

            {/* Representative Name */}
            <div>
              <label
                htmlFor="vendor-rep"
                className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200 mb-1"
              >
                Representative Contact Person <span className="text-amber-400">*</span>
              </label>
              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${regErrors.vendorName && regTouched.vendorName
                      ? 'text-rose-400'
                      : 'text-slate-400 group-focus-within:text-white'
                    }`}
                >
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="vendor-rep"
                  type="text"
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  onBlur={() => handleRegBlur('vendorName')}
                  placeholder="e.g. Alexander Vance"
                  disabled={isSubmitting}
                  style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                  className={`w-full pl-10 pr-3.5 py-2 text-xs text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.11] focus:bg-white/[0.14] rounded-xl border transition-all font-sans outline-none ${regErrors.vendorName && regTouched.vendorName
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-white/[0.18] focus:border-white'
                    }`}
                />
              </div>
              {regTouched.vendorName && regErrors.vendorName && (
                <p className="text-[11px] text-rose-300 font-sans mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 text-rose-400 shrink-0" />
                  <span>{regErrors.vendorName}</span>
                </p>
              )}
            </div>

            {/* 2-Column: Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="vendor-reg-email"
                  className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200 mb-1"
                >
                  Official Email <span className="text-amber-400">*</span>
                </label>
                <div className="relative group">
                  <div
                    className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${regErrors.email && regTouched.email
                        ? 'text-rose-400'
                        : 'text-slate-400 group-focus-within:text-white'
                      }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <input
                    id="vendor-reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    onBlur={() => handleRegBlur('email')}
                    placeholder="contact@maison.com"
                    disabled={isSubmitting}
                    style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                    className={`w-full pl-9 pr-2.5 py-2 text-xs text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.11] focus:bg-white/[0.14] rounded-xl border transition-all font-sans outline-none ${regErrors.email && regTouched.email
                        ? 'border-rose-400/60 focus:border-rose-400'
                        : 'border-white/[0.18] focus:border-white'
                      }`}
                  />
                </div>
                {regTouched.email && regErrors.email && (
                  <p className="text-[10.5px] text-rose-300 font-sans mt-1">
                    {regErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="vendor-phone"
                  className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200 mb-1"
                >
                  Mobile Phone <span className="text-amber-400">*</span>
                </label>
                <div className="relative group">
                  <div
                    className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${regErrors.phone && regTouched.phone
                        ? 'text-rose-400'
                        : 'text-slate-400 group-focus-within:text-white'
                      }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <input
                    id="vendor-phone"
                    type="tel"
                    maxLength={10}
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ''))}
                    onBlur={() => handleRegBlur('phone')}
                    placeholder="9876543210"
                    disabled={isSubmitting}
                    style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                    className={`w-full pl-9 pr-2.5 py-2 text-xs text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.11] focus:bg-white/[0.14] rounded-xl border transition-all font-sans outline-none ${regErrors.phone && regTouched.phone
                        ? 'border-rose-400/60 focus:border-rose-400'
                        : 'border-white/[0.18] focus:border-white'
                      }`}
                  />
                </div>
                {regTouched.phone && regErrors.phone && (
                  <p className="text-[10.5px] text-rose-300 font-sans mt-1">
                    {regErrors.phone}
                  </p>
                )}
              </div>
            </div>

            {/* 3-Column: Searchable State, City & Auto-fetched Pincode */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <SearchableSelect
                  label="State"
                  required
                  variant="dark"
                  value={regState}
                  onChange={(val) => {
                    setRegState(val);
                    setRegCity('');
                    setRegPincode('');
                    setRegTouched((prev) => ({ ...prev, state: true }));
                    setRegErrors(
                      validateRegForm({
                        companyName,
                        vendorName,
                        email: regEmail,
                        phone: regPhone,
                        state: val,
                        city: '',
                        pincode: '',
                        password: regPassword,
                        confirmPassword: regConfirmPassword,
                      })
                    );
                  }}
                  options={statesList}
                  placeholder="Select state"
                  searchPlaceholder="Search state..."
                  loading={statesLoading}
                  disabled={isSubmitting}
                  emptyText="No states found"
                  hasError={Boolean(regTouched.state && regErrors.state)}
                />
                {regTouched.state && regErrors.state && (
                  <p className="text-[10.5px] text-rose-300 font-sans mt-1">{regErrors.state}</p>
                )}
              </div>

              <div>
                <SearchableSelect
                  label="City"
                  required
                  variant="dark"
                  value={regCity}
                  onChange={(val) => {
                    setRegCity(val);
                    setRegPincode('');
                    setRegTouched((prev) => ({ ...prev, city: true }));
                    setRegErrors(
                      validateRegForm({
                        companyName,
                        vendorName,
                        email: regEmail,
                        phone: regPhone,
                        state: regState,
                        city: val,
                        pincode: '',
                        password: regPassword,
                        confirmPassword: regConfirmPassword,
                      })
                    );
                  }}
                  options={citiesList}
                  placeholder={regState ? 'Select city' : 'State first'}
                  searchPlaceholder="Search city..."
                  loading={citiesLoading}
                  disabled={isSubmitting || !regState}
                  emptyText="No cities found"
                  hasError={Boolean(regTouched.city && regErrors.city)}
                />
                {regTouched.city && regErrors.city && (
                  <p className="text-[10.5px] text-rose-300 font-sans mt-1">{regErrors.city}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="vendor-pin"
                    className="block text-[10px] uppercase tracking-wider font-semibold text-slate-300 truncate"
                  >
                    Pincode <span className="text-amber-400">*</span>
                  </label>
                  {pincodeLoading && (
                    <span className="inline-flex items-center gap-1 text-[9.5px] text-amber-300">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      <span>Fetching</span>
                    </span>
                  )}
                </div>
                <input
                  id="vendor-pin"
                  type="text"
                  maxLength={6}
                  value={regPincode}
                  onChange={(e) => setRegPincode(e.target.value.replace(/\D/g, ''))}
                  onBlur={() => handleRegBlur('pincode')}
                  placeholder={pincodeLoading ? 'Fetching...' : '400050'}
                  disabled={isSubmitting}
                  style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                  className={`w-full px-2.5 py-2 text-xs text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] rounded-xl border outline-none font-mono ${regTouched.pincode && regErrors.pincode
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-white/[0.18] focus:border-white'
                    }`}
                />
                {regTouched.pincode && regErrors.pincode && (
                  <p className="text-[10.5px] text-rose-300 font-sans mt-1">{regErrors.pincode}</p>
                )}
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="vendor-reg-pass"
                  className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200 mb-1"
                >
                  Password *
                </label>
                <div className="relative group">
                  <div
                    className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${regErrors.password && regTouched.password
                        ? 'text-rose-400'
                        : 'text-slate-400 group-focus-within:text-white'
                      }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <input
                    id="vendor-reg-pass"
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    onBlur={() => handleRegBlur('password')}
                    placeholder="Min 6 chars"
                    disabled={isSubmitting}
                    style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                    className="w-full pl-9 pr-8 py-2 text-xs text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] rounded-xl border border-white/[0.18] focus:border-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {regTouched.password && regErrors.password && (
                  <p className="text-[10.5px] text-rose-300 font-sans mt-1">
                    {regErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="vendor-reg-confirm"
                  className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200 mb-1"
                >
                  Confirm Password *
                </label>
                <div className="relative group">
                  <div
                    className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${regErrors.confirmPassword && regTouched.confirmPassword
                        ? 'text-rose-400'
                        : 'text-slate-400 group-focus-within:text-white'
                      }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <input
                    id="vendor-reg-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    onBlur={() => handleRegBlur('confirmPassword')}
                    placeholder="Match password"
                    disabled={isSubmitting}
                    style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                    className="w-full pl-9 pr-8 py-2 text-xs text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] rounded-xl border border-white/[0.18] focus:border-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {regTouched.confirmPassword && regErrors.confirmPassword && (
                  <p className="text-[10.5px] text-rose-300 font-sans mt-1">
                    {regErrors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            {/* Register Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="relative w-full py-3 px-5 rounded-xl bg-gradient-to-r from-slate-200 via-white to-slate-300 hover:from-white hover:to-slate-100 active:scale-[0.99] text-[#0A0F1D] font-bold text-xs uppercase tracking-[0.16em] shadow-[0_12px_28px_-6px_rgba(255,255,255,0.22)] hover:shadow-[0_16px_36px_-6px_rgba(255,255,255,0.32)] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed overflow-hidden"
              >
                <span className="absolute inset-x-0 top-0 h-[1px] bg-white pointer-events-none" />
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#0A0F1D]" />
                    <span>Registering Atelier...</span>
                  </>
                ) : (
                  <>
                    <span>Register Store</span>
                    <ArrowRight className="w-4 h-4 text-[#0A0F1D]" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Footer Navigation - Keep Vendor Only */}
        <div className="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-start text-xs text-slate-400 font-sans">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-slate-300/80 hover:text-white transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default VendorLogin;

