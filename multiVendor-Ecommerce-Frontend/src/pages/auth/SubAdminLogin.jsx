// src/pages/auth/SubAdminLogin.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  Mail,
  Lock,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { loginSubAdmin } from '../../redux/auth/authApi';
import { useToast } from '../../context/ToastContext';
import { requestNotificationPermission } from '../../utils/messagePermisson';
import { requestLocationOnLogin } from '../../utils/managelocation';

export const SubAdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleKeyDownPassword = (e) => {
    if (e.getModifierState) {
      setCapsLock(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Please provide a valid sub-admin email.');
      toast.warning('Please enter a valid official email address.', 'Validation Required');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      toast.warning('Password must be at least 6 characters.', 'Validation Required');
      return;
    }

    setIsSubmitting(true);
    try {
      await dispatch(loginSubAdmin({ email: cleanEmail, password })).unwrap();
      requestNotificationPermission().catch(() => { });
      requestLocationOnLogin().catch(() => { });
      toast.success('Session authorized. Welcome, Staff Sub-Admin.', 'Access Granted');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      const msg =
        typeof err === 'string'
          ? err
          : err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.message ||
            'Invalid credentials or inactive account.';
      setErrorMessage(msg);
      toast.error(msg, 'Authentication Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-white flex flex-col justify-between p-4 sm:p-6 md:p-8 font-sans relative overflow-hidden select-none">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-20 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Top Bar */}
      <div className="flex items-center justify-between w-full max-w-4xl mx-auto z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Storefront</span>
        </Link>
        <Link
          to="/auth/admin/login"
          className="text-xs text-amber-400 hover:text-amber-300 font-bold transition-colors"
        >
          Master Admin Login &rarr;
        </Link>
      </div>

      {/* Center Auth Card */}
      <div className="w-full max-w-md mx-auto my-auto z-10 py-6">
        <div className="bg-[#0D152D]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Badge & Title */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-amber-500/5 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto shadow-inner">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10.5px] font-mono tracking-widest text-amber-400 uppercase font-bold">
                Staff Operations Portal
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                Sub-Admin Terminal
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Sign in with the initial credentials provisioned by your Master Administrator.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Assigned Staff Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@starchainlabs.in"
                  className="w-full pl-10 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/60 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">Password</label>
                {capsLock && (
                  <span className="text-[10px] text-amber-400 font-medium">CAPS LOCK is ON</span>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDownPassword}
                  placeholder="Enter your password..."
                  className="w-full pl-10 pr-10 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/60 transition-all font-mono"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-black shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Access Operational Console</span>
              )}
            </button>
          </form>

          {/* Footer note */}
          <div className="pt-2 border-t border-white/10 text-center">
            <p className="text-[11px] text-slate-400">
              Need a password reset? Contact your platform Master Administrator to reset your credential.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="w-full max-w-4xl mx-auto text-center z-10 text-[11px] text-slate-500">
        StarChain Luxury Commerce &copy; 2026. Restricted Administrative Operations.
      </div>
    </div>
  );
};

export default SubAdminLogin;

