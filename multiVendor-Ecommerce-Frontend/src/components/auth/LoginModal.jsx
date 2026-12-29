// src/components/auth/LoginModal.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import { USER_ROLES } from '../../utils/constants';
import { requestLocationOnLogin } from '../../utils/managelocation';
import { requestNotificationPermission } from '../../utils/messagePermisson';
import {
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  Zap,
} from 'lucide-react';

// Clean vector SVG Google G icon
const GoogleIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

export const LoginModal = () => {
  const { authModalOpen, pendingAction, closeLoginModal, login, register, loginDemo, forgotPassword, resetPassword } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const initialModalTab = useAppSelector((state) => state.auth?.initialTab);

  // Active view: 'signin' | 'signup' | 'forgot'
  const [activeTab, setActiveTab] = useState(initialModalTab === 'signup' ? 'signup' : 'signin');

  // Sign Up state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupReferral, setSignupReferral] = useState('');

  // Sign-in sub-view: 'quick' (OTP & 1-Click) | 'password' (Email & Password view)
  const [signInView, setSignInView] = useState('quick');

  // Quick OTP flow state
  const [quickInput, setQuickInput] = useState(''); // Mobile or Email
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  // Email & Password Sign-in state
  const [emailIdentifier, setEmailIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot Password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotOtpSent, setForgotOtpSent] = useState(false);
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [forgotTimer, setForgotTimer] = useState(0);

  // Sign In Mode: 'password' | 'otp'
  const [signInMode, setSignInMode] = useState('password');

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && authModalOpen) {
        closeLoginModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalOpen, closeLoginModal]);

  // Reset errors and sub-views when modal opens
  useEffect(() => {
    if (authModalOpen) {
      if (initialModalTab === 'signup') {
        setActiveTab('signup');
      } else {
        setActiveTab('signin');
      }
      setError('');
      setSuccessInfo('');
      setOtpSent(false);
      setOtpCode('');
      setForgotOtpSent(false);
      setForgotOtp('');
      setForgotNewPassword('');
      setSignInMode('password');
    }
  }, [authModalOpen, initialModalTab]);

  // OTP Countdown timers
  useEffect(() => {
    let interval = null;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  useEffect(() => {
    let interval = null;
    if (forgotTimer > 0) {
      interval = setInterval(() => {
        setForgotTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [forgotTimer]);

  if (!authModalOpen) return null;

  const pendingProduct =
    pendingAction?.type === 'ADD_TO_CART' ? pendingAction?.product : null;

  const handleCompleteLogin = (userData, alreadyAuthenticated = false) => {
    if (!alreadyAuthenticated) {
      login(userData);
    }

    // Request & store user location on successful login
    requestLocationOnLogin().catch(() => { });
    // Request & store FCM notification token on login
    requestNotificationPermission().catch(() => { });

    if (pendingProduct) {
      dispatch(
        addToCart({
          id: pendingProduct.id,
          name: pendingProduct.name,
          price: pendingProduct.price,
          image: pendingProduct.image,
        })
      );
    }

    closeLoginModal();
  };

  // 1. Send OTP handler
  const handleSendOtp = (e) => {
    e?.preventDefault();
    setError('');
    setSuccessInfo('');

    const clean = quickInput.trim();
    if (!clean) {
      setError('Please enter your mobile number or email.');
      return;
    }

    const isEmail = clean.includes('@');
    if (!isEmail && clean.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number or valid email.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setOtpSent(true);
      setResendTimer(30);
      setSuccessInfo('OTP code sent! Use 1234 for instant demo login.');
    }, 450);
  };

  // 2. Verify OTP handler
  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    setError('');

    if (!otpCode || otpCode.trim().length < 4) {
      setError('Please enter the 4-digit OTP (demo: 1234).');
      return;
    }

    setIsLoading(true);
    try {
      setError('Mobile OTP login is currently unavailable. Please sign in using your registered email and password.');
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Real Redux API Email & Password Sign In handler
  const handlePasswordSignIn = async (e) => {
    e?.preventDefault();
    setError('');

    const clean = emailIdentifier.trim();
    if (!clean) {
      setError('Please enter your email or mobile number.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const isEmail = clean.includes('@');
      const result = await login({
        email: isEmail ? clean : clean,
        password,
        role: USER_ROLES.CUSTOMER,
      });

      if (result.success) {
        handleCompleteLogin(result.data?.user || { email: clean }, true);
      } else {
        setError(result.error || 'Authentication failed. Please check your credentials.');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred during sign in.');
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Sign Up / Register Handler
  const handleSignUp = async (e) => {
    e?.preventDefault();
    setError('');
    setSuccessInfo('');

    if (!signupName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    const cleanEmail = signupEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    const cleanPhone = signupPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!signupPassword || signupPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await register({
        name: signupName.trim(),
        email: cleanEmail,
        phone: cleanPhone.slice(-10),
        password: signupPassword,
        referralCode: signupReferral.trim() || undefined,
      });

      if (res?.success) {
        handleCompleteLogin(res.data?.user || { email: cleanEmail, name: signupName.trim() }, true);
      } else {
        setError(res?.error || 'Registration failed. Please check your details and try again.');
      }
    } catch (err) {
      setError(err?.message || 'An unexpected error occurred during sign up.');
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot Password: Send OTP handler
  const handleSendForgotOtp = async (e) => {
    e?.preventDefault();
    setError('');
    setSuccessInfo('');

    const clean = forgotEmail.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await forgotPassword(clean);
      if (res.success) {
        setForgotOtpSent(true);
        setForgotTimer(60);
        setSuccessInfo(res.data?.message || 'Verification OTP has been sent to your email! (Demo OTP: 123456)');
      } else {
        setError(res.error || 'Failed to send recovery OTP. Please check your email.');
      }
    } catch (err) {
      setError(err.message || 'Error requesting password recovery OTP');
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot Password: Submit OTP & Reset Password handler
  const handleResetPasswordSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    if (!forgotOtp.trim()) {
      setError('Please enter the verification OTP code.');
      return;
    }

    if (!forgotNewPassword || forgotNewPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await resetPassword({
        email: forgotEmail.trim().toLowerCase(),
        otp: forgotOtp.trim(),
        newPassword: forgotNewPassword,
      });

      if (res.success) {
        setSuccessInfo('Password reset successfully! You can now sign in.');
        setEmailIdentifier(forgotEmail.trim().toLowerCase());
        setPassword('');
        setActiveTab('signin');
        setSignInMode('password');
        setForgotOtpSent(false);
        setForgotOtp('');
        setForgotNewPassword('');
      } else {
        setError(res.error || 'Password reset failed. Invalid or expired OTP.');
      }
    } catch (err) {
      setError(err.message || 'Error resetting password');
    } finally {
      setIsLoading(false);
    }
  };

  // 5. 1-Click Google Sign In
  const handleGoogleSignIn = () => {
    setError('Google authentication is not configured yet. Please sign in with email and password.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center sm:items-start sm:justify-end sm:pt-14 sm:pr-6 md:pr-10 lg:pr-14 p-3 sm:p-4 bg-black/25 backdrop-blur-[2px] animate-fade-in select-none overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeLoginModal();
      }}
    >
      {/* 
        macOS Authentic Liquid Glass Panel - Compact & Fully Responsive:
        - Max height bounded to 92vh with smooth overflow scrolling
        - Sleek padding & tight typographic hierarchy
      */}
      <div
        className="relative w-full max-w-[345px] sm:max-w-[355px] max-h-[calc(100vh-3.5rem)] sm:max-h-[calc(100vh-4.5rem)] overflow-y-auto bg-white/85 backdrop-blur-[28px] backdrop-saturate-[180%] border border-white/80 shadow-[0_20px_50px_rgba(0,0,0,0.16),0_0_0_1px_rgba(255,255,255,0.5)_inset] rounded-2xl sm:rounded-3xl p-3.5 sm:p-4.5 font-sans animate-scale-up"
        style={{
          WebkitBackdropFilter: 'blur(28px) saturate(180%)',
          scrollbarWidth: 'thin',
        }}
      >
        {/* Apple macOS Signature Top Edge Light Reflection */}
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-white to-transparent opacity-95 z-20 pointer-events-none" />

        {/* Modal Close Button (>=44x44px hit box with compact visual circle) */}
        <button
          type="button"
          onClick={closeLoginModal}
          className="absolute top-1 right-1 z-30 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer"
          title="Close dialog"
          aria-label="Close dialog"
        >
          <span className="w-7 h-7 rounded-full bg-black/[0.05] hover:bg-black/10 text-stone-700 hover:text-stone-950 border border-white/60 flex items-center justify-center transition-colors shadow-2xs">
            <X className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
          </span>
        </button>

        {/* ================= Header Title & Subtitle ================= */}
        <div className="text-left mb-2 pr-5">
          <div className="flex items-center gap-2">
            {activeTab === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signin');
                  setError('');
                  setSuccessInfo('');
                }}
                className="w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Back to Sign In"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.15 }}
                className="flex-1"
              >
                <h2 className="text-lg sm:text-xl font-sans font-bold text-[#1E0D05] tracking-tight leading-tight">
                  {activeTab === 'forgot'
                    ? 'Reset Password'
                    : activeTab === 'signup'
                      ? 'Create an Account'
                      : 'Sign In to Account'}
                </h2>
                <p className="text-[11px] text-stone-600 mt-0.5 font-sans font-medium leading-tight">
                  {activeTab === 'forgot'
                    ? 'We will send a verification OTP to your registered email'
                    : activeTab === 'signup'
                      ? 'Join Everkart for exclusive collections, luxury vault & fast checkout'
                      : 'Enter your email and password to access your vault'}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Tab Switcher: Sign In | Sign Up (Smooth Sliding Pill Toggle) */}
        {activeTab !== 'forgot' && (
          <div className="relative grid grid-cols-2 p-1 mb-2.5 bg-stone-200/70 backdrop-blur-xs rounded-xl select-none">
            <button
              type="button"
              onClick={() => {
                setActiveTab('signin');
                setError('');
                setSuccessInfo('');
              }}
              className={`relative z-10 py-1.5 rounded-lg text-xs font-bold transition-colors duration-200 cursor-pointer flex items-center justify-center ${
                activeTab === 'signin'
                  ? 'text-stone-950 font-extrabold'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {activeTab === 'signin' && (
                <motion.div
                  layoutId="customerModalAuthTabPill"
                  className="absolute inset-0 bg-white rounded-lg shadow-sm border border-black/5 -z-10"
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
              onClick={() => {
                setActiveTab('signup');
                setError('');
                setSuccessInfo('');
              }}
              className={`relative z-10 py-1.5 rounded-lg text-xs font-bold transition-colors duration-200 cursor-pointer flex items-center justify-center ${
                activeTab === 'signup'
                  ? 'text-stone-950 font-extrabold'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {activeTab === 'signup' && (
                <motion.div
                  layoutId="customerModalAuthTabPill"
                  className="absolute inset-0 bg-white rounded-lg shadow-sm border border-black/5 -z-10"
                  transition={{
                    type: 'spring',
                    stiffness: 450,
                    damping: 35,
                    mass: 0.8,
                  }}
                />
              )}
              <span className="relative z-10">Sign Up</span>
            </button>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-2 p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-900 flex items-center gap-2 font-semibold animate-fade-in backdrop-blur-sm">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-700" />
            <span className="leading-tight">{error}</span>
          </div>
        )}

        {/* Success / Info Alert */}
        {successInfo && (
          <div className="mb-2 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-950 flex items-center gap-2 font-semibold animate-fade-in backdrop-blur-sm">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
            <span className="leading-tight">{successInfo}</span>
          </div>
        )}

        {/* ================= TAB 1: SIGN IN (Direct Email & Password + Forgot Link + Google) ================= */}
        {activeTab === 'signin' && (
          <form onSubmit={handlePasswordSignIn} className="space-y-2 animate-fade-in" noValidate>
            {/* Email Address */}
            <div>
              <label
                htmlFor="signin-email"
                className="block text-[11px] font-semibold text-stone-800 mb-0.5"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <input
                  id="signin-email"
                  type="email"
                  value={emailIdentifier}
                  onChange={(e) => {
                    setEmailIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. name@gmail.com"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                  autoFocus
                />
              </div>
            </div>

            {/* Password with Forgot Password Trigger */}
            <div>
              <div className="flex items-center justify-between mb-0.5">
                <label
                  htmlFor="signin-password"
                  className="block text-[11px] font-semibold text-stone-800"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(emailIdentifier);
                    setActiveTab('forgot');
                    setError('');
                    setSuccessInfo('');
                  }}
                  className="text-[10.5px] font-semibold text-[#8C6226] hover:text-[#1E0D05] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <input
                  id="signin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full pl-8 pr-8 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-stone-400 hover:text-stone-950 transition-colors cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Submit Sign In Button */}
            <div className="pt-0.5">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white bg-[#FF5A00] hover:bg-[#E04F00] active:scale-[0.99] transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#D4B26A]" />
                  </>
                )}
              </button>
            </div>

            {/* Divider */}
            <div className="relative my-1.5 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-stone-300/60" />
              </div>
              <span className="relative bg-white/85 backdrop-blur-md px-2 text-[10.5px] text-stone-500 font-semibold rounded-full border border-white/60">
                Or sign in using
              </span>
            </div>

            {/* Continue with Google */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-1.5 px-3 rounded-lg bg-white/80 hover:bg-white backdrop-blur-md border border-stone-300/80 hover:border-stone-400 text-xs font-semibold text-stone-900 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <GoogleIcon className="w-3.5 h-3.5" />
              <span>Continue with Google</span>
            </button>

            {/* Switch to Sign Up */}
            <div className="text-center pt-1.5 pb-0.5">
              <span className="text-[11px] text-stone-500">Don't have an account? </span>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signup');
                  setError('');
                  setSuccessInfo('');
                }}
                className="text-[11px] font-bold text-[#8C6226] hover:text-[#1E0D05] hover:underline cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </form>
        )}

        {/* ================= TAB 2: SIGN UP / CREATE ACCOUNT ================= */}
        {activeTab === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-2 animate-fade-in" noValidate>
            {/* Full Name */}
            <div>
              <label
                htmlFor="signup-name"
                className="block text-[11px] font-semibold text-stone-800 mb-0.5"
              >
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <User className="w-3.5 h-3.5" />
                </div>
                <input
                  id="signup-name"
                  type="text"
                  value={signupName}
                  onChange={(e) => {
                    setSignupName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. Ayushi Singh"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                  autoFocus
                  required
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label
                htmlFor="signup-email"
                className="block text-[11px] font-semibold text-stone-800 mb-0.5"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <input
                  id="signup-email"
                  type="email"
                  value={signupEmail}
                  onChange={(e) => {
                    setSignupEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. name@gmail.com"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                  required
                />
              </div>
            </div>

            {/* Mobile Number */}
            <div>
              <label
                htmlFor="signup-phone"
                className="block text-[11px] font-semibold text-stone-800 mb-0.5"
              >
                Mobile Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <input
                  id="signup-phone"
                  type="tel"
                  maxLength={10}
                  value={signupPhone}
                  onChange={(e) => {
                    setSignupPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                    if (error) setError('');
                  }}
                  placeholder="10-digit mobile number"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="signup-password"
                className="block text-[11px] font-semibold text-stone-800 mb-0.5"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <input
                  id="signup-password"
                  type={showSignupPassword ? 'text' : 'password'}
                  value={signupPassword}
                  onChange={(e) => {
                    setSignupPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Min 6 characters"
                  className="w-full pl-8 pr-8 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword(!showSignupPassword)}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-stone-400 hover:text-stone-950 transition-colors cursor-pointer"
                  title={showSignupPassword ? 'Hide password' : 'Show password'}
                >
                  {showSignupPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Submit Create Account Button */}
            <div className="pt-0.5">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white bg-[#FF5A00] hover:bg-[#E04F00] active:scale-[0.99] transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#D4B26A]" />
                  </>
                )}
              </button>
            </div>

            {/* Switch to Sign In */}
            <div className="text-center pt-1 pb-0.5">
              <span className="text-[11px] text-stone-500">Already have an account? </span>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signin');
                  setError('');
                  setSuccessInfo('');
                }}
                className="text-[11px] font-bold text-[#8C6226] hover:text-[#1E0D05] hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </div>

            {/* Divider */}
            <div className="relative my-1 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-stone-300/60" />
              </div>
              <span className="relative bg-white/85 backdrop-blur-md px-2 text-[10.5px] text-stone-500 font-semibold rounded-full border border-white/60">
                Or sign up using
              </span>
            </div>

            {/* Continue with Google */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-1.5 px-3 rounded-lg bg-white/80 hover:bg-white backdrop-blur-md border border-stone-300/80 hover:border-stone-400 text-xs font-semibold text-stone-900 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <GoogleIcon className="w-3.5 h-3.5" />
              <span>Continue with Google</span>
            </button>
          </form>
        )}

        {/* ================= TAB 3: FORGOT PASSWORD (OTP Verification & New Password) ================= */}
        {activeTab === 'forgot' && (
          <div className="space-y-2 animate-fade-in">
            {!forgotOtpSent ? (
              /* Step 1: Enter Email & Send OTP */
              <form onSubmit={handleSendForgotOtp} className="space-y-2.5">
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-[11px] font-semibold text-stone-800 mb-0.5"
                  >
                    Registered Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                      <Mail className="w-3.5 h-3.5" />
                    </div>
                    <input
                      id="forgot-email"
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="e.g. name@gmail.com"
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white bg-[#FF5A00] hover:bg-[#E04F00] active:scale-[0.99] transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Verification OTP</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D4B26A]" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Step 2: Enter OTP & New Password */
              <form onSubmit={handleResetPasswordSubmit} className="space-y-2">
                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <label
                      htmlFor="forgot-otp"
                      className="block text-[11px] font-semibold text-stone-800"
                    >
                      Verification OTP Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setForgotOtp('123456')}
                      className="text-[10px] text-[#B7950B] font-bold hover:underline cursor-pointer"
                    >
                      Autofill 123456
                    </button>
                  </div>
                  <input
                    id="forgot-otp"
                    type="text"
                    maxLength={6}
                    value={forgotOtp}
                    onChange={(e) => {
                      setForgotOtp(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Enter 6-digit OTP code"
                    className="w-full px-3 py-1.5 rounded-lg text-xs text-center font-mono font-bold tracking-widest bg-white/90 focus:bg-white border border-stone-300/80 focus:border-[#2A160E] outline-none text-stone-950"
                    autoFocus
                  />
                </div>

                <div>
                  <label
                    htmlFor="forgot-new-pass"
                    className="block text-[11px] font-semibold text-stone-800 mb-0.5"
                  >
                    Create New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                    <input
                      id="forgot-new-pass"
                      type={showForgotNewPassword ? 'text' : 'password'}
                      value={forgotNewPassword}
                      onChange={(e) => {
                        setForgotNewPassword(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Min 6 characters"
                      className="w-full pl-8 pr-8 py-1.5 rounded-lg text-xs font-sans bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/80 focus:border-[#2A160E] focus:ring-1 focus:ring-[#2A160E]/20 transition-all outline-none text-stone-950 font-medium placeholder:text-stone-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-stone-400 hover:text-stone-950 transition-colors cursor-pointer"
                    >
                      {showForgotNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10.5px] text-stone-500 pt-0.5">
                  <span>Sent to {forgotEmail}</span>
                  {forgotTimer > 0 ? (
                    <span>Resend in {forgotTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendForgotOtp}
                      className="text-[#2A160E] font-bold hover:underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                <div className="pt-0.5">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white bg-[#FF5A00] hover:bg-[#E04F00] active:scale-[0.99] transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        <span>Updating Password...</span>
                      </>
                    ) : (
                      <>
                        <span>Reset Password</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#D4B26A]" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ================= Footer Utilities: Role Portal ================= */}
        <div className="mt-2.5 pt-2 border-t border-stone-200/80 flex items-center justify-end text-xs">
          <Link
            to="/auth/admin/login"
            onClick={closeLoginModal}
            className="text-[10.5px] font-bold text-stone-600 hover:text-[#1E0D05] transition-colors"
          >
            Partner / Admin Login →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;
