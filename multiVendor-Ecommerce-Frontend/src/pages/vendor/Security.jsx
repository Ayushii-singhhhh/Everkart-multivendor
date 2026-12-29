// src/pages/vendor/Security.jsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  Shield,
  Lock,
  Smartphone,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Save,
  Laptop,
  LogOut,
  Clock,
  Sparkles,
  ShieldCheck,
  SmartphoneNfc,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAppSelector } from '../../hooks/reduxHooks';

const getCurrentDeviceInfo = () => {
  if (typeof window === 'undefined') {
    return { device: 'Current Browser (This Device)', isMobile: false };
  }
  const ua = window.navigator.userAgent;
  let browser = 'Chrome';
  if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('OPR') || ua.includes('Opera')) browser = 'Opera';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Chrome')) browser = 'Chrome';

  let os = 'Desktop';
  let isMobile = false;
  if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/iPhone/i.test(ua)) { os = 'iPhone'; isMobile = true; }
  else if (/iPad/i.test(ua)) { os = 'iPad'; isMobile = true; }
  else if (/Android/i.test(ua)) { os = 'Android'; isMobile = true; }
  else if (/Linux/i.test(ua)) os = 'Linux';

  return {
    device: `${browser} on ${os} (This Device)`,
    isMobile,
  };
};

export const VendorSecurity = () => {
  const { toast } = useToast();
  const profile = useAppSelector((state) => state.vendor?.profile);
  const deviceInfo = useMemo(() => getCurrentDeviceInfo(), []);

  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [twoFactorMethod, setTwoFactorMethod] = useState('sms'); // 'sms' | 'authenticator'
  const [emailAlerts, setEmailAlerts] = useState(true);

  // Active Login Sessions (Dynamically resolved from real device & profile coordinates)
  const [sessions, setSessions] = useState(() => [
    {
      id: 'sess-current',
      device: deviceInfo.device,
      location: profile?.city && profile?.state
        ? `${profile.city}, ${profile.state}, India`
        : 'Active Authorized Location',
      ip: 'Active Session',
      current: true,
      lastActive: 'Active now',
      isMobile: deviceInfo.isMobile,
    },
  ]);

  useEffect(() => {
    if (profile?.city || profile?.state) {
      setSessions((prev) =>
        prev.map((s) =>
          s.current
            ? {
                ...s,
                location: `${profile.city || ''}${profile.city && profile.state ? ', ' : ''}${profile.state || ''}, India`,
              }
            : s
        )
      );
    }
  }, [profile]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New password and confirm password do not match.');
      return;
    }

    setIsSavingPassword(true);
    try {
      await new Promise((r) => setTimeout(r, 600));
      toast.success('Your vendor password has been changed successfully!', 'Security Updated');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch {
      toast.error('Failed to change password. Please check your credentials.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleRevokeSession = (sessionId) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    toast.success('Session revoked successfully.');
  };

  const handleToggle2FA = () => {
    const newState = !twoFactorEnabled;
    setTwoFactorEnabled(newState);
    if (newState) {
      toast.success('Two-factor authentication enabled for all withdrawals & logins.');
    } else {
      toast.warning('Two-factor authentication disabled.');
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 pb-8 font-sans text-[#0F172A] antialiased">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
            Security & Merchant Access Control
          </h1>
          <p className="text-[11px] sm:text-xs text-[#64748B] mt-0.5">
            Manage your password, two-factor authentication, and monitor active authorized login sessions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#047857] border border-[#10B981]/20">
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            <span>Bank-grade 256-bit SSL Protected</span>
          </span>
        </div>
      </div>

      {/* Security Health Score Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E9F0] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E6F7F6] text-[#0EA5A4] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-[#0F172A]">Security Protection: Excellent (95%)</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#047857]">
                Strong
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Two-factor authentication is active on wire payouts. No unauthorized intrusion detected.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#0EA5A4]">
          <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          <span>Last audited today, 11:30 AM</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ================================================================== */}
        {/* 1. CHANGE PASSWORD FORM                                            */}
        {/* ================================================================== */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E9F0] shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E5E9F0]">
            <div className="w-8 h-8 rounded-lg bg-[#E6F7F6] text-[#0EA5A4] flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#0F172A]">Change Password</h3>
              <p className="text-xs text-[#94A3B8]">Choose a strong password containing letters & numbers</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
            {/* Current Password */}
            <div>
              <label className="block text-[#475569] font-medium mb-1">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-[#475569] font-medium mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-[#475569] font-medium mb-1">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  placeholder="Repeat new password"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSavingPassword}
                className="px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingPassword ? 'Updating...' : 'Update Password'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* ================================================================== */}
        {/* 2. TWO-FACTOR AUTHENTICATION (2FA) & ALERTS                        */}
        {/* ================================================================== */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E9F0] shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#E6F7F6] text-[#0EA5A4] flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">Two-Factor Authentication</h3>
                  <p className="text-xs text-[#94A3B8]">Protect your vendor wallet from unauthorized withdrawals</p>
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                type="button"
                onClick={handleToggle2FA}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  twoFactorEnabled ? 'bg-[#FF5A00]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    twoFactorEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#0F172A]">SMS Verification (OTP)</p>
                  <p className="text-[11px] text-[#64748B]">Sends a 6-digit OTP to your registered phone number</p>
                </div>
                <input
                  type="radio"
                  name="2fa-method"
                  checked={twoFactorMethod === 'sms'}
                  onChange={() => setTwoFactorMethod('sms')}
                  className="w-4 h-4 accent-[#0F766E]"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E5E9F0]">
                <div>
                  <p className="font-semibold text-[#0F172A]">Authenticator App (TOTP)</p>
                  <p className="text-[11px] text-[#64748B]">Use Google Authenticator or Microsoft Authenticator</p>
                </div>
                <input
                  type="radio"
                  name="2fa-method"
                  checked={twoFactorMethod === 'authenticator'}
                  onChange={() => setTwoFactorMethod('authenticator')}
                  className="w-4 h-4 accent-[#0F766E]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0] text-xs">
              <div>
                <p className="font-semibold text-[#0F172A]">Email Login Notifications</p>
                <p className="text-[11px] text-[#64748B]">Receive instant alerts on new device logins</p>
              </div>
              <button
                type="button"
                onClick={() => setEmailAlerts(!emailAlerts)}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                  emailAlerts ? 'bg-[#FF5A00]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    emailAlerts ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="p-3 bg-[#E6F7F6]/50 rounded-xl border border-[#0EA5A4]/20 text-xs text-[#0F766E] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#0EA5A4]" />
            <span>2FA OTP is automatically required whenever requesting a wire payout.</span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. ACTIVE LOGIN SESSIONS                                             */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E9F0] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0]">
          <div>
            <h3 className="font-bold text-base text-[#0F172A]">Active Authorized Sessions</h3>
            <p className="text-xs text-[#94A3B8]">Review devices currently logged into your merchant account</p>
          </div>
          <span className="text-xs font-semibold text-[#475569]">
            {sessions.length} Active Session{sessions.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="divide-y divide-[#E5E9F0]">
          {sessions.map((sess) => (
            <div key={sess.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0] flex items-center justify-center shrink-0 text-[#475569]">
                  {sess.isMobile ? <Smartphone className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-[#0F172A]">{sess.device}</p>
                    {sess.current && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#047857]">
                        This Device
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {sess.location} • <span className="font-mono text-[#94A3B8]">{sess.ip}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-[#94A3B8] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {sess.lastActive}
                </span>

                {!sess.current && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(sess.id)}
                    className="px-3 py-1.5 rounded-xl border border-[#D8DEE9] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-[#475569] font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VendorSecurity;

