// src/pages/auth/AdminLogin.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Mail,
  Lock,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { loginAdmin } from '../../redux';
import { useToast } from '../../context/ToastContext';
import { requestNotificationPermission } from '../../utils/messagePermisson';
import { requestLocationOnLogin } from '../../utils/managelocation';

export const AdminLogin = () => {
  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loginTouched, setLoginTouched] = useState({ identifier: false, password: false });
  const [loginErrors, setLoginErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  const validateLoginForm = (vals = { identifier, password }) => {
    const errs = {};
    const cleanId = (vals.identifier || '').trim();
    const cleanPass = vals.password || '';

    if (!cleanId) {
      errs.identifier = 'Administrator identifier is required.';
    } else if (cleanId.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId)) {
      errs.identifier = 'Please provide a valid administrative email format.';
    } else if (!cleanId.includes('@') && cleanId.length < 3) {
      errs.identifier = 'Username must be at least 3 characters.';
    }

    if (!cleanPass) {
      errs.password = 'Administrative password is required.';
    } else if (cleanPass.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }

    return errs;
  };

  const handleLoginBlur = (field) => {
    setLoginTouched((prev) => ({ ...prev, [field]: true }));
    setLoginErrors(validateLoginForm({ identifier, password }));
  };

  const handleKeyDownPassword = (e) => {
    if (e.getModifierState) {
      setCapsLock(e.getModifierState('CapsLock'));
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginTouched({ identifier: true, password: true });

    const formErrors = validateLoginForm({ identifier, password });
    setLoginErrors(formErrors);

    if (Object.keys(formErrors).length > 0) {
      const firstError = Object.values(formErrors)[0];
      toast.warning(firstError, 'Validation Required');
      return;
    }

    setIsSubmitting(true);

    try {
      const cleanId = identifier.trim().toLowerCase();
      const payload = {
        email: cleanId,
        password: password,
      };

      if (!cleanId.includes('@')) {
        payload.username = identifier.trim();
      }

      await dispatch(loginAdmin(payload)).unwrap();

      // Acquire and store FCM Token and Location for Admin
      requestNotificationPermission().catch(() => { });
      requestLocationOnLogin().catch(() => { });

      toast.success(
        'Session authorized. Welcome back, Super Administrator.',
        'Access Granted'
      );

      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      const message =
        typeof err === 'string'
          ? err
          : err?.message || 'Invalid administrator credentials. Please check and try again.';

      toast.error(message, 'Authentication Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="dark-terminal relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#060913] select-none font-sans"
      style={{ colorScheme: 'dark' }}
    >
      {/* Background Ambience & Glow Orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] bg-gradient-to-tr from-slate-700/20 via-sky-600/10 to-transparent rounded-full blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-[380px] h-[380px] bg-indigo-500/10 rounded-full blur-[120px]" />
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
      <div className="relative z-10 w-full max-w-[420px] rounded-3xl p-6 sm:p-8 bg-white/[0.04] backdrop-blur-2xl border border-white/[0.14] shadow-[0_24px_64px_-12px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all">
        <div className="absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />

        {/* Card Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-b from-white/[0.16] to-white/[0.04] border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] mb-3">
            <span className="font-serif text-lg font-bold text-white tracking-widest drop-shadow-sm">
              V
            </span>
          </div>

          <div className="text-[10px] uppercase tracking-[0.26em] font-semibold text-slate-300 font-sans">
            System Terminal
          </div>
          <h1 className="text-xl sm:text-[23px] font-serif font-bold text-white tracking-tight mt-1 leading-tight drop-shadow-sm">
            Administrator Access
          </h1>
          <p className="text-xs text-slate-300/85 font-sans mt-1 font-normal max-w-[300px] mx-auto leading-relaxed">
            Authenticate privileged credentials to enter the platform control center
          </p>
        </div>


        {/* ================================================================== */}
        <form onSubmit={handleLoginSubmit} className="relative space-y-4 animate-fade-in" noValidate>
          {/* Admin Identifier */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="admin-identifier"
                className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200"
              >
                Administrator Identifier
              </label>
              <span className="text-[10px] text-slate-300/80 font-mono">Email / Username</span>
            </div>

            <div className="relative group">
              <div
                className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${loginErrors.identifier && loginTouched.identifier
                  ? 'text-rose-400'
                  : 'text-slate-400 group-focus-within:text-white'
                  }`}
              >
                <Mail className="w-4 h-4" />
              </div>

              <input
                id="admin-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (loginTouched.identifier) {
                    setLoginErrors((prev) => ({
                      ...prev,
                      identifier: validateLoginForm({ identifier: e.target.value, password }).identifier,
                    }));
                  }
                }}
                onBlur={() => handleLoginBlur('identifier')}
                placeholder="admin@gmail.com"
                disabled={isSubmitting}
                style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                className={`w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-white dark-autofill placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.11] focus:bg-white/[0.14] rounded-xl border transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] font-sans outline-none disabled:opacity-50 ${loginErrors.identifier && loginTouched.identifier
                  ? 'border-rose-400/60 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30'
                  : 'border-white/[0.18] focus:border-white focus:ring-1 focus:ring-white/40'
                  }`}
              />
            </div>

            {loginTouched.identifier && loginErrors.identifier && (
              <p className="text-[11.5px] text-rose-300 font-sans mt-1.5 flex items-center gap-1.5 animate-fade-in">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                <span>{loginErrors.identifier}</span>
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="admin-password"
                className="block text-[11px] uppercase tracking-wider font-semibold text-slate-200"
              >
                Access Password
              </label>
              <span className="text-[10px] text-slate-300/80 font-mono">Min 6 chars</span>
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
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (loginTouched.password) {
                    setLoginErrors((prev) => ({
                      ...prev,
                      password: validateLoginForm({ identifier, password: e.target.value }).password,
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
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white transition-colors cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                  <span>Sign In to Console</span>
                  <ArrowRight className="w-4 h-4 text-[#0A0F1D]" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer Navigation */}
        <div className="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-slate-300/80 hover:text-white transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Return to Storefront</span>
          </Link>
          <Link
            to="/auth/subadmin/login"
            className="text-amber-400 hover:text-amber-300 font-bold transition-colors"
          >
            Staff Sub-Admin Login &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
