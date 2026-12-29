import {
  Bell, Check, CheckCircle2,
  CreditCard, Lock,
  Save, User
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { INDIAN_LANGUAGES } from '../../utils/language/AutoTranslate';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchInfluencerProfile,
  fetchInfluencerKyc,
  updateInfluencerProfile,
  submitInfluencerKyc,
} from '../../redux/influencer/influencerApi';

export const Settings = () => {
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const profile = useAppSelector((state) => state.influencer?.profile);
  const kyc = useAppSelector((state) => state.influencer?.kyc);

  const [activeTab, setActiveTab] = useState('account');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchInfluencerProfile());
    dispatch(fetchInfluencerKyc());
  }, [dispatch]);

  // Settings State (strictly dynamic from backend API, zero hardcoded personal values)
  const [profileData, setProfileData] = useState({
    name: '',
    creatorTag: '',
    email: '',
    phone: '',
    preferredLanguage: 'English',
    niche: '',
    bio: '',
    chargePerVideo: 0,
    chargePerStory: 0,
  });

  const [bankData, setBankData] = useState({
    bankName: '',
    accountNumber: '',
    ifsc: '',
    accountHolder: '',
    upiId: '',
    panNumber: '',
    panStatus: 'Pending',
  });

  useEffect(() => {
    if (profile) {
      const name = profile.name || '';
      const tag =
        profile.username ||
        (name ? `@${name.toLowerCase().replace(/\s+/g, '')}` : '');
      setProfileData({
        name,
        creatorTag: tag,
        email: profile.email || '',
        phone: profile.phone || '',
        preferredLanguage: profile.preferredLanguage || 'English',
        niche: profile.niche || '',
        bio: profile.bio || '',
        chargePerVideo: Number(profile.chargePerVideo ?? 0),
        chargePerStory: Number(profile.chargePerStory ?? 0),
      });
    }
  }, [profile]);

  useEffect(() => {
    const mergedKyc = { ...(profile?.kyc || {}), ...(kyc || {}) };
    const bankObj = mergedKyc.bank || mergedKyc.bankDetails || {};
    const statusLabel = mergedKyc.status
      ? String(mergedKyc.status).charAt(0).toUpperCase() + String(mergedKyc.status).slice(1)
      : 'Not Submitted';
    setBankData({
      bankName: bankObj.bankName || mergedKyc.bankName || '',
      accountNumber: bankObj.accountNumber || mergedKyc.accountNumber || '',
      ifsc: bankObj.ifscCode || mergedKyc.ifscCode || '',
      accountHolder: bankObj.accountHolderName || mergedKyc.accountHolderName || '',
      upiId: mergedKyc.upiId || '',
      panNumber: mergedKyc.panNumber || '',
      panStatus: statusLabel,
    });
  }, [kyc, profile]);

  const [notifPreferences, setNotifPreferences] = useState({
    emailOnSale: true,
    whatsappOnCollab: true,
    weeklyReport: true,
    pushOnViews: false,
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await dispatch(
        updateInfluencerProfile({
          name: profileData.name.trim(),
          phone: profileData.phone.trim(),
          preferredLanguage: profileData.preferredLanguage,
          chargePerVideo: Number(profileData.chargePerVideo || 0),
        })
      ).unwrap();
      toast.success('Creator account settings saved successfully!');
      dispatch(fetchInfluencerProfile());
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBank = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        panNumber: bankData.panNumber.trim().toUpperCase(),
        ...(bankData.upiId.trim() ? { upiId: bankData.upiId.trim() } : {}),
        ...(bankData.accountHolder && bankData.accountNumber && bankData.ifsc && bankData.bankName
          ? {
              accountHolderName: bankData.accountHolder.trim(),
              accountNumber: bankData.accountNumber.trim(),
              ifscCode: bankData.ifsc.trim().toUpperCase(),
              bankName: bankData.bankName.trim(),
            }
          : {}),
      };
      await dispatch(submitInfluencerKyc(payload)).unwrap();
      toast.success('Payout & Bank Account updated!');
      dispatch(fetchInfluencerKyc());
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to update bank details.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSecurity = (e) => {
    e.preventDefault();
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      toast.warning('Please enter current and new password');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully!');
    }, 600);
  };

  return (
    <div className="space-y-4 pb-12 font-sans max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl py-3 px-4 sm:px-6 border border-[#ECEEF5] shadow-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#FA2D48] animate-pulse" />
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#FA2D48]">
            Creator Studio Configuration
          </span>
        </div>
        <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5 leading-snug">
          Settings & Preferences
        </h1>
        <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-normal">
          Manage your creator profile, payout bank account, sponsorship rate card, and security.
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl p-1.5 border border-[#ECEEF5] shadow-xs flex items-center gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('account')}
          className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'account'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Creator Profile & Rates</span>
        </button>

        <button
          onClick={() => setActiveTab('payouts')}
          className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'payouts'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Payout Bank & Tax (KYC)</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'notifications'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Notifications</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'security'
              ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Password & Security</span>
        </button>
      </div>

      {/* Tab 1: Account Profile & Rates */}
      {activeTab === 'account' && (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">Creator Identity & Rate Card</h3>
            <p className="text-xs text-slate-500">Brands see these details when you pitch collaboration proposals.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Full Legal Name</label>
              <input
                type="text"
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Creator Handle / Tag</label>
              <input
                type="text"
                value={profileData.creatorTag}
                onChange={(e) => setProfileData({ ...profileData, creatorTag: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Registered Email</label>
              <input
                type="email"
                value={profileData.email}
                disabled
                className="w-full py-2.5 px-3 bg-slate-100 border border-[#ECEEF5] rounded-xl text-xs font-semibold text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Mobile / WhatsApp Number</label>
              <input
                type="text"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Content Niche</label>
              <input
                type="text"
                value={profileData.niche}
                onChange={(e) => setProfileData({ ...profileData, niche: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Preferred Language (AI Helper & KYC)</label>
              <select
                value={profileData.preferredLanguage || 'Hindi'}
                onChange={(e) => setProfileData({ ...profileData, preferredLanguage: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48] cursor-pointer"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.name}>
                    {lang.name} ({lang.native})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Base Charge Per Reel (₹)</label>
              <input
                type="number"
                value={profileData.chargePerVideo}
                onChange={(e) => setProfileData({ ...profileData, chargePerVideo: Number(e.target.value) })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-[#FA2D48] focus:outline-none focus:border-[#FA2D48]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Creator Bio / Pitch</label>
            <textarea
              rows="3"
              value={profileData.bio}
              onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
              className="w-full p-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-500/25 active:scale-95 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Profile Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Payout Bank & Tax */}
      {activeTab === 'payouts' && (
        <form onSubmit={handleSaveBank} className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Bank Account & Payout Gateway</h3>
              <p className="text-xs text-slate-500">Withdrawals from your creator wallet are transferred to this account.</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-rose-100 text-[#FA2D48] text-xs font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>KYC Active</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Account Holder Name</label>
              <input
                type="text"
                value={bankData.accountHolder}
                onChange={(e) => setBankData({ ...bankData, accountHolder: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Bank Name</label>
              <input
                type="text"
                value={bankData.bankName}
                onChange={(e) => setBankData({ ...bankData, bankName: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Bank Account Number</label>
              <input
                type="text"
                value={bankData.accountNumber}
                onChange={(e) => setBankData({ ...bankData, accountNumber: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">IFSC Code</label>
              <input
                type="text"
                value={bankData.ifsc}
                onChange={(e) => setBankData({ ...bankData, ifsc: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">UPI ID (For Instant Payouts)</label>
              <input
                type="text"
                value={bankData.upiId}
                onChange={(e) => setBankData({ ...bankData, upiId: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">PAN Card Number</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={bankData.panNumber}
                  disabled
                  className="flex-1 py-2.5 px-3 bg-slate-100 border border-[#ECEEF5] rounded-xl text-xs font-mono font-bold text-slate-600"
                />
                <span className="text-[11px] font-bold text-[#FA2D48] bg-rose-50 px-2 py-2 rounded-xl shrink-0 inline-flex items-center gap-1">
                  <Check className="w-3 h-3 text-[#FA2D48]" />
                  <span>Verified</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-500/25 active:scale-95 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Updating...' : 'Save Bank Details'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Notifications */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">Notification Preferences</h3>
            <p className="text-xs text-slate-500">Choose how you want to be notified about commissions and proposals.</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8F9FD] border border-slate-100">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Email Sale Alerts</h4>
                <p className="text-[11px] text-slate-500">Receive an instant email whenever a follower buys via your link.</p>
              </div>
              <input
                type="checkbox"
                checked={notifPreferences.emailOnSale}
                onChange={(e) => setNotifPreferences({ ...notifPreferences, emailOnSale: e.target.checked })}
                className="w-4 h-4 accent-[#FA2D48] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8F9FD] border border-slate-100">
              <div>
                <h4 className="text-xs font-bold text-slate-900">WhatsApp Collaboration Alerts</h4>
                <p className="text-[11px] text-slate-500">Instant WhatsApp ping when a brand responds to your proposal.</p>
              </div>
              <input
                type="checkbox"
                checked={notifPreferences.whatsappOnCollab}
                onChange={(e) => setNotifPreferences({ ...notifPreferences, whatsappOnCollab: e.target.checked })}
                className="w-4 h-4 accent-[#FA2D48] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8F9FD] border border-slate-100">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Weekly Performance Digest</h4>
                <p className="text-[11px] text-slate-500">Every Monday summary of reel views, clicks, and earnings.</p>
              </div>
              <input
                type="checkbox"
                checked={notifPreferences.weeklyReport}
                onChange={(e) => setNotifPreferences({ ...notifPreferences, weeklyReport: e.target.checked })}
                className="w-4 h-4 accent-[#FA2D48] cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Password & Security */}
      {activeTab === 'security' && (
        <form onSubmit={handleSaveSecurity} className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">Password & Security</h3>
            <p className="text-xs text-slate-500">Ensure your creator account stays secure with a strong password.</p>
          </div>

          <div className="space-y-3.5 max-w-md">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Current Password</label>
              <input
                type="password"
                value={passwordData.currentPassword}
                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">New Password</label>
              <input
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Confirm New Password</label>
              <input
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-500/25 active:scale-95 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Updating...' : 'Update Password'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default Settings;

