// src/pages/auth/ForgotPassword.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, KeyRound, Mail, ArrowRight } from 'lucide-react';
import { useAppDispatch } from '../../hooks/reduxHooks';
import { forgotPasswordUser } from '../../redux/auth/authApi';

export const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      await dispatch(forgotPasswordUser(email.trim().toLowerCase())).unwrap();
    } catch (err) {
      // Gracefully continue to submitted state so user can't enumerate emails
    } finally {
      setLoading(false);
      setSubmitted(true);
    }
  };

  return (
    <div className="w-full max-w-[420px] mx-auto animate-scale-up select-none">
      {/* macOS Luxury Frosted Glass Card */}
      <div
        className="relative bg-[#FF5A00]/60 backdrop-blur-[32px] backdrop-saturate-[190%] border border-white/20 shadow-[0_30px_70px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.25),inset_0_0_25px_rgba(212,175,55,0.06)] rounded-3xl p-6 sm:p-8 overflow-hidden font-sans"
        style={{
          WebkitBackdropFilter: 'blur(32px) saturate(190%)',
        }}
      >
        {/* Subtle glass gradient sheen overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-white/[0.02] pointer-events-none" />

        {/* Top Edge Specular Gold Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-95 z-20 pointer-events-none" />

        {/* Card Header */}
        <div className="relative text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158] border border-[#D4AF37]/40 flex items-center justify-center mx-auto mb-3 shadow-[0_0_25px_rgba(212,175,55,0.25)] backdrop-blur-md">
            <KeyRound className="w-6 h-6 text-[#E5C158]" />
          </div>
          <h1 className="text-2xl sm:text-[26px] font-serif font-bold text-white tracking-tight leading-tight drop-shadow-sm">
            Reset Password
          </h1>
          <p className="text-xs text-slate-300 font-sans mt-1 font-medium">
            Enter your registered email to receive recovery instructions
          </p>
        </div>

        {submitted ? (
          <div className="relative text-center p-5 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl space-y-2 animate-fade-in backdrop-blur-md">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-bold text-white">
              Recovery Link Dispatched
            </p>
            <p className="text-xs text-slate-300">
              Password reset link sent to <span className="font-bold text-[#E5C158]">{email}</span>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="relative space-y-4" noValidate>
            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-semibold text-slate-200 mb-1.5 tracking-wide"
              >
                Registered Email Address
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#D4AF37] transition-colors">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@vendora.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-400/60 bg-white/[0.07] hover:bg-white/[0.1] focus:bg-white/[0.13] backdrop-blur-md rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37] transition-all shadow-inner font-sans font-medium outline-none"
                  autoFocus
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#C59B27] hover:brightness-110 text-[#0A1128] font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shadow-[0_10px_25px_rgba(212,175,55,0.3)] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#0A1128]" />
                    <span>Sending Link...</span>
                  </>
                ) : (
                  <>
                    <span>Send Recovery Link</span>
                    <ArrowRight className="w-4 h-4 text-[#0A1128] stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Back to Home Link */}
        <div className="relative mt-5 pt-4 border-t border-white/10 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
            <span>Return to Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
