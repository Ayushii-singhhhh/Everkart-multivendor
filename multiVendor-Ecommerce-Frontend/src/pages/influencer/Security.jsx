// src/pages/influencer/Security.jsx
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
} from 'lucide-react';
import { LoaderGooeyBlobs } from '../../components/ui/loaders-gooey-blobs';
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

export const InfluencerSecurity = () => {
  const { toast } = useToast();
  const profile = useAppSelector((state) => state.influencer?.profile);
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
      await new Promise((r) => setTimeout(r, 700));
      toast.success('Your password has been changed successfully!', 'Security Updated');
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
    <div className="space-y-5 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* Top Banner (Frosted Glassmorphism Theme) */}
      <div className="rounded-3xl p-5 sm:p-6 bg-white/80 backdrop-blur-xl border border-white/90 shadow-[0_4px_24px_rgba(0,0,0,0.03)] ring-1 ring-slate-900/[0.04] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-rose-100/20 via-slate-100/20 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 uppercase tracking-wider shadow-2xs">
              Account Shield Active
            </span>
            <span className="text-xs text-slate-500 font-medium">Encrypted Storage</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">Security &amp; Access Management</h2>
          <p className="text-xs text-slate-500 max-w-xl">
            Protect your creator account credentials, configure two-factor authentication, and monitor active sessions across devices.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200/80">
          <Shield className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-bold text-slate-800">Score: 98% Secured</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column (2 Cols): Change Password */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFF1F3] text-[#FA2D48] flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">Change Account Password</h3>
                <p className="text-[11px] text-slate-500 font-medium">Use 8+ characters with numbers and symbols</p>
              </div>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Current Password</label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  placeholder="Enter your current password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">New Password</label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="Create a strong new password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Confirm New Password</label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  placeholder="Repeat your new password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end border-t border-slate-100">
              <button
                type="submit"
                disabled={isSavingPassword}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs shadow-md shadow-rose-500/25 active:scale-[0.99] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSavingPassword ? (
                  <>
                    <LoaderGooeyBlobs size={12} color="#FFFFFF" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 text-white" />
                    <span>Update Password</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: 2FA & Notification Alerts */}
        <div className="space-y-5">
          {/* 2-Factor Authentication */}
          <div className="bg-white rounded-3xl p-6 border border-[#ECEEF5] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#FA2D48] flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Two-Factor Authentication</h3>
                  <p className="text-[10.5px] text-slate-500">OTP code on wallet transfers</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={twoFactorEnabled}
                onChange={handleToggle2FA}
                className="w-4 h-4 accent-[#FA2D48] cursor-pointer"
              />
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              When enabled, a one-time SMS verification code is sent to your registered phone (+91 98765 •••10) whenever you withdraw funds.
            </p>

            <div className="p-3 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] flex items-center gap-2 text-xs text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-[#FA2D48] shrink-0" />
              <span>Mandatory for bank payouts above ₹10,000</span>
            </div>
          </div>

          {/* Security Alert Preferences */}
          <div className="bg-white rounded-3xl p-6 border border-[#ECEEF5] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-900">Security Notifications</h3>
              <span className="text-[10px] font-bold text-[#FA2D48] uppercase">Alerts</span>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-800">New Device Logins</p>
                  <p className="text-[10px] text-slate-500">Email alerts on unfamiliar IP logins</p>
                </div>
                <input
                  type="checkbox"
                  checked={emailAlerts}
                  onChange={(e) => setEmailAlerts(e.target.checked)}
                  className="w-4 h-4 accent-[#FA2D48] cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Active Login Sessions */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Active Login Sessions</h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Devices and browsers currently logged into your Vendora Creator account.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {sessions.map((sess) => (
            <div
              key={sess.id}
              className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700">
                  {sess.isMobile ? <Smartphone className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-900">{sess.device}</p>
                    {sess.current && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#FA2D48] border border-rose-200/80 text-[10px] font-bold">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {sess.location} • IP: {sess.ip} • {sess.lastActive}
                  </p>
                </div>
              </div>

              {!sess.current && (
                <button
                  type="button"
                  onClick={() => handleRevokeSession(sess.id)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-600 hover:text-[#FA2D48] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Revoke Session</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InfluencerSecurity;

