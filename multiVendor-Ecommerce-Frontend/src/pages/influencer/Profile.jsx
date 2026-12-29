// src/pages/influencer/Profile.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Phone,
  AlignLeft,
  CheckCircle2,
  Sparkles,
  Save,
  Share2,
  Flame,
  Award,
  ExternalLink,
  Copy,
  Check,
  Building2,
  CreditCard,
  Wallet,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { InstagramIcon, YoutubeIcon, FacebookIcon } from '../../components/common/SocialIcons';
import { LoaderGooeyBlobs } from '../../components/ui/loaders-gooey-blobs';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchInfluencerProfile,
  updateInfluencerProfile,
  fetchInfluencerKyc,
} from '../../redux/influencer/influencerApi';
import { useToast } from '../../context/ToastContext';
import { INDIAN_LANGUAGES } from '../../utils/language/AutoTranslate';
import { getInfluencerKycState } from '../../utils/influencerKyc';
import SearchableSelect from '../../components/common/SearchableSelect';
import {
  fetchCountriesList,
  fetchStatesByCountry,
  fetchCitiesByState,
} from '../../utils/locationApi';

const formatShortDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const InfluencerProfile = () => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const profile = useAppSelector((state) => state.influencer?.profile) || {};
  const reduxKyc = useAppSelector((state) => state.influencer?.kyc);

  const kycData = profile?.kyc || reduxKyc || {};
  const kycState = getInfluencerKycState(reduxKyc, profile) || {};
  const kycStatus = String(
    kycState.overallStatus ||
    kycState.status ||
    profile?.kyc?.status ||
    reduxKyc?.status ||
    'pending'
  ).toLowerCase();
  const isKycApproved = Boolean(kycState.isApproved);
  const isKycPending = Boolean(kycState.isPending);
  const isKycRejected = Boolean(kycState.isRejected);

  const approvalStatus = String(profile?.approvalStatus || 'pending').toLowerCase();
  const isAccountApproved = approvalStatus === 'approved';
  const isAccountRejected = approvalStatus === 'rejected';

  const [activeTab, setActiveTab] = useState('personal'); // 'personal' | 'social' | 'collab'
  const [isSaving, setIsSaving] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  // Editable fields supported by GET/PATCH /api/influencer/my-profile & update-my-profile
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    preferredLanguage: 'English',
    country: 'India',
    state: '',
    city: '',
    instagram: '',
    youtube: '',
    facebook: '',
    chargePerVideo: 0,
  });

  // Searchable Location lists
  const [countriesList, setCountriesList] = useState([]);
  const [statesList, setStatesList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchInfluencerProfile());
    dispatch(fetchInfluencerKyc());
  }, [dispatch]);

  useEffect(() => {
    let cancelled = false;
    setCountriesLoading(true);
    fetchCountriesList()
      .then((list) => {
        if (!cancelled) setCountriesList(list);
      })
      .finally(() => {
        if (!cancelled) setCountriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!formData.country) {
      setStatesList([]);
      return;
    }
    let cancelled = false;
    setStatesLoading(true);
    fetchStatesByCountry(formData.country)
      .then((list) => {
        if (!cancelled) setStatesList(list);
      })
      .finally(() => {
        if (!cancelled) setStatesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [formData.country]);

  useEffect(() => {
    if (!formData.country || !formData.state) {
      setCitiesList([]);
      return;
    }
    let cancelled = false;
    setCitiesLoading(true);
    fetchCitiesByState(formData.country, formData.state)
      .then((list) => {
        if (!cancelled) setCitiesList(list);
      })
      .finally(() => {
        if (!cancelled) setCitiesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [formData.country, formData.state]);

  useEffect(() => {
    if (profile && Object.keys(profile).length > 0) {
      setFormData({
        name: profile.name || '',
        email: profile.email || '',
        phone: profile.phone || '',
        preferredLanguage: profile.preferredLanguage || 'English',
        country: profile.country || 'India',
        state: profile.state || '',
        city: profile.city || '',
        instagram: profile.socialLinks?.instagram || '',
        facebook: profile.socialLinks?.facebook || '',
        youtube: profile.socialLinks?.youtube || '',
        chargePerVideo: profile.chargePerVideo ?? 0,
      });
    }
  }, [profile]);

  const navTabs = [
    { id: 'personal', label: 'Personal Info', icon: User },
    { id: 'social', label: 'Social Media', icon: Share2 },
    { id: 'collab', label: 'Collaboration', icon: Flame },
  ];

  const calculateCompletion = () => {
    const hasSocial = Boolean(
      profile?.socialLinks?.instagram ||
        profile?.socialLinks?.youtube ||
        profile?.socialLinks?.facebook ||
        formData.instagram ||
        formData.youtube ||
        formData.facebook
    );
    const checks = [
      Boolean(profile?.name || formData.name),
      Boolean(profile?.email || formData.email),
      Boolean(profile?.phone || formData.phone),
      Boolean(profile?.city || formData.city),
      Boolean(profile?.state || formData.state),
      hasSocial,
      Boolean(isKycApproved || kycData?.panNumber),
      Boolean(profile?.preferredLanguage || formData.preferredLanguage),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  };
  const completionPercent = calculateCompletion();

  const totalFollowers = Number(
    profile?.totalFollowers ??
      ((Number(profile?.followers?.instagram) || 0) +
        (Number(profile?.followers?.facebook) || 0) +
        (Number(profile?.followers?.youtube) || 0))
  );

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCopyValue = async (label, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast.success(`${label} copied: ${value}`, 'Copied');
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      toast.info(`${label}: ${value}`);
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      await dispatch(
        updateInfluencerProfile({
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          preferredLanguage: formData.preferredLanguage || 'English',
          city: formData.city.trim(),
          state: formData.state.trim(),
          country: formData.country.trim(),
          chargePerVideo: Number(formData.chargePerVideo || 0),
          socialLinks: {
            instagram: formData.instagram.trim(),
            facebook: formData.facebook.trim(),
            youtube: formData.youtube.trim(),
          },
        })
      ).unwrap();

      toast.success('Profile updated successfully!', 'Profile Updated');
      dispatch(fetchInfluencerProfile());
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : err?.message || 'Failed to save profile changes.';
      toast.error(errMsg, 'Update Failed');
    } finally {
      setIsSaving(false);
    }
  };

  const SOCIAL_CHANNELS = [
    {
      id: 'instagram',
      label: 'Instagram Profile',
      icon: InstagramIcon,
      iconColor: 'text-pink-500',
      placeholder: 'https://instagram.com/yourhandle',
    },
    {
      id: 'youtube',
      label: 'YouTube Channel',
      icon: YoutubeIcon,
      iconColor: 'text-red-500',
      placeholder: 'https://youtube.com/@yourchannel',
    },
    {
      id: 'facebook',
      label: 'Facebook Page',
      icon: FacebookIcon,
      iconColor: 'text-blue-600',
      placeholder: 'https://facebook.com/yourpage',
    },
  ];

  const maskedAccount = kycData?.bank?.accountNumber
    ? `••••${String(kycData.bank.accountNumber).slice(-4)}`
    : '';

  const locationDisplay = [formData.city || profile?.city, formData.state || profile?.state, formData.country || profile?.country]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* ==================================================================== */}
      {/* 1. TOP CREATOR PROFILE CARD                                          */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl sm:rounded-3xl px-4 py-3.5 sm:px-6 sm:py-4 border border-[#ECEEF5] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden ring-2 sm:ring-3 ring-[#FFF1F3] shadow-sm bg-gradient-to-tr from-[#FA2D48] to-[#FF546F] flex items-center justify-center text-white font-black text-base sm:text-lg shrink-0">
              {profile?.avatar ? (
                <img
                  src={profile.avatar}
                  alt={formData.name || 'Creator'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{(formData.name || profile?.name || 'C').charAt(0).toUpperCase()}</span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  {formData.name || profile?.name || 'Creator'}
                </h2>

                {/* Account Approval Status Badge */}
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold ${
                    isAccountApproved
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : isAccountRejected
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {isAccountApproved ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  ) : isAccountRejected ? (
                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                  ) : (
                    <Clock className="w-3 h-3 text-amber-600" />
                  )}
                  <span>
                    {isAccountApproved
                      ? 'Account Approved'
                      : isAccountRejected
                      ? 'Account Rejected'
                      : 'Account Approval Pending'}
                  </span>
                </span>

                {/* KYC Status Badge */}
                {kycStatus && kycStatus !== 'not_submitted' && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold ${
                      isKycApproved
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isKycRejected
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-3 h-3 ${
                        isKycApproved
                          ? 'text-emerald-600'
                          : isKycRejected
                          ? 'text-rose-600'
                          : 'text-amber-600'
                      }`}
                    />
                    <span className="capitalize">KYC {kycStatus}</span>
                  </span>
                )}

                {/* Active Status Pill */}
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold ${
                    profile?.isActive === false
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-rose-50 text-[#FA2D48]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      profile?.isActive === false ? 'bg-slate-400' : 'bg-[#FA2D48] animate-pulse'
                    }`}
                  />
                  <span>{profile?.isActive === false ? 'Inactive' : 'Active'}</span>
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap text-[10.5px] sm:text-[11px] font-medium text-slate-500">
                <span>{formData.email || profile?.email}</span>
                {locationDisplay && <span>· {locationDisplay}</span>}
                {profile?.createdAt && <span>· Joined {formatShortDate(profile.createdAt)}</span>}
              </div>

              {/* Profile Completion Meter */}
              <div className="pt-0.5 flex items-center gap-2">
                <div className="w-24 sm:w-32 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#FA2D48] to-[#FF546F] rounded-full transition-all duration-500"
                    style={{ width: `${completionPercent}%` }}
                  />
                </div>
                <span className="text-[9.5px] sm:text-[10px] font-bold text-[#FA2D48] font-mono">
                  {completionPercent}% Complete
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('personal');
                const el = document.getElementById('personal-info-form');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white text-xs font-black shadow-md shadow-rose-900/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 text-white fill-white" />
              <span>Edit Details</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. STATUS BANNER (Accurately distinguishes KYC vs Account Approval)  */}
      {/* ==================================================================== */}
      <div
        className={`rounded-2xl p-3 sm:p-3.5 border shadow-2xs flex items-center justify-between gap-3 ${
          isAccountRejected
            ? 'bg-rose-50 border-rose-200'
            : isAccountApproved
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-gradient-to-r from-[#FFF1F3] via-[#F4F1FF] to-[#FAF8FF] border-[#FECDD3]'
        }`}
      >
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-8 h-8 rounded-xl bg-white text-[#FA2D48] flex items-center justify-center shadow-xs shrink-0">
            {isAccountApproved ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : isAccountRejected ? (
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            ) : (
              <Award className="w-4 h-4 text-[#FA2D48]" />
            )}
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 leading-tight">
              {isAccountApproved
                ? 'Creator Account Approved — Ready for Campaigns'
                : isAccountRejected
                ? 'Account Review Requires Updates'
                : isKycApproved
                ? `Profile ${completionPercent}% Complete — KYC Approved, Account Approval Pending`
                : `Profile Strength: ${completionPercent}%`}
            </h4>
            <p className="text-[11px] text-slate-600 font-medium">
              {isAccountRejected && profile?.rejectionReason
                ? profile.rejectionReason
                : isAccountApproved
                ? 'All creator features, affiliate attribution, and payouts are active.'
                : isKycApproved
                ? 'Your KYC documents are approved. Admin review of your creator profile is pending.'
                : 'Complete your profile and KYC details for faster verification.'}
            </p>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. HORIZONTAL NAVIGATION TABS                                        */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl p-1.5 border border-[#ECEEF5] shadow-xs flex items-center gap-1 overflow-x-auto relative">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors z-10 ${
                isActive
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/60'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="profileActiveTabIndicator"
                  className="absolute inset-0 bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] rounded-xl shadow-md shadow-rose-500/25 -z-10"
                  transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* 4. TAB 1: PERSONAL INFORMATION + LIVE SUMMARY                        */}
      {/* ==================================================================== */}
      {activeTab === 'personal' && (
        <form
          id="personal-info-form"
          onSubmit={handleSave}
          autoComplete="off"
          className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-6"
        >
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between flex-wrap gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Basic Information
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isAccountApproved
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {isAccountApproved ? 'Verified Profile' : 'Pending Review'}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Live creator profile, regional location, referral codes, and verified KYC details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="text"
                  autoComplete="off"
                  data-lpignore="true"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#F8F9FD] border border-[#ECEEF5] focus:bg-white focus:border-[#FA2D48] text-slate-900 focus:outline-none transition-all shadow-2xs"
                  required
                />
              </div>
            </div>

            {/* Email Address (Registered, read-only) */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Email Address <span className="text-[10px] font-normal text-slate-400">(Registered)</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="email"
                  readOnly
                  value={formData.email}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs font-medium bg-slate-100/70 border border-[#ECEEF5] text-slate-600 focus:outline-none cursor-not-allowed"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="tel"
                  maxLength={10}
                  autoComplete="off"
                  data-lpignore="true"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', (e.target.value || '').replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#F8F9FD] border border-[#ECEEF5] focus:bg-white focus:border-[#FA2D48] text-slate-900 focus:outline-none transition-all shadow-2xs"
                  required
                />
              </div>
            </div>

            {/* Preferred Language */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Preferred Language</label>
              <select
                value={formData.preferredLanguage || 'English'}
                onChange={(e) => handleInputChange('preferredLanguage', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#F8F9FD] border border-[#ECEEF5] focus:bg-white focus:border-[#FA2D48] text-slate-900 focus:outline-none transition-all shadow-2xs cursor-pointer"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.name}>
                    {lang.name} ({lang.native})
                  </option>
                ))}
              </select>
            </div>

            {/* Country / State / City Searchable Selectors */}
            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <SearchableSelect
                label="Country"
                value={formData.country}
                onChange={(val) =>
                  setFormData((prev) => ({ ...prev, country: val, state: '', city: '' }))
                }
                options={countriesList}
                placeholder="Select country"
                searchPlaceholder="Search country..."
                loading={countriesLoading}
                labelClassName="text-xs font-bold text-slate-700 block mb-1.5"
              />
              <SearchableSelect
                label="State"
                value={formData.state}
                onChange={(val) => setFormData((prev) => ({ ...prev, state: val, city: '' }))}
                options={statesList}
                placeholder={formData.country ? 'Select state' : 'Country first'}
                searchPlaceholder="Search state..."
                loading={statesLoading}
                disabled={!formData.country}
                labelClassName="text-xs font-bold text-slate-700 block mb-1.5"
              />
              <SearchableSelect
                label="City"
                value={formData.city}
                onChange={(val) => handleInputChange('city', val)}
                options={citiesList}
                placeholder={formData.state ? 'Select city' : 'State first'}
                searchPlaceholder="Search city..."
                loading={citiesLoading}
                disabled={!formData.state}
                labelClassName="text-xs font-bold text-slate-700 block mb-1.5"
              />
            </div>
          </div>

          {/* Account Codes, Reach & KYC Overview */}
          <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Referral Code
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs font-mono font-bold text-slate-900">
                    {profile?.referralCode || '—'}
                  </span>
                  {profile?.referralCode && (
                    <button
                      type="button"
                      onClick={() => handleCopyValue('Referral Code', profile.referralCode)}
                      className="text-slate-400 hover:text-[#FA2D48] cursor-pointer"
                      title="Copy Referral Code"
                    >
                      {copiedField === 'Referral Code' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Assigned Coupon
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs font-mono font-bold text-[#FA2D48]">
                    {profile?.couponCode || '—'}
                  </span>
                  {profile?.couponCode && (
                    <button
                      type="button"
                      onClick={() => handleCopyValue('Coupon Code', profile.couponCode)}
                      className="text-slate-400 hover:text-[#FA2D48] cursor-pointer"
                      title="Copy Coupon Code"
                    >
                      {copiedField === 'Coupon Code' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Total Followers
                </span>
                <span className="text-xs font-mono font-bold text-slate-900 mt-0.5 block">
                  {totalFollowers.toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  KYC Status
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold mt-0.5 ${
                    isKycApproved
                      ? 'text-emerald-600'
                      : isKycRejected
                      ? 'text-rose-600'
                      : 'text-amber-600'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isKycApproved
                        ? 'bg-emerald-500'
                        : isKycRejected
                        ? 'bg-rose-500'
                        : 'bg-amber-500 animate-pulse'
                    }`}
                  />
                  <span className="capitalize">{String(kycStatus || 'pending').replace(/_/g, ' ')}</span>
                </span>
              </div>
            </div>

            {/* KYC & Payout Details Breakdown */}
            {(kycData?.panNumber || kycData?.upiId || kycData?.bank?.accountNumber) && (
              <div className="pt-3 border-t border-slate-200/70 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {kycData?.panNumber && (
                  <div className="bg-white rounded-xl p-3 border border-[#ECEEF5] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-[#FA2D48]" />
                        <span>PAN Details</span>
                      </span>
                      {kycData?.panImage?.url && (
                        <a
                          href={kycData.panImage.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold text-[#FA2D48] hover:underline inline-flex items-center gap-0.5"
                        >
                          <span>View PAN</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs font-mono font-bold text-slate-900">{kycData.panNumber}</p>
                    {kycData.panName && (
                      <p className="text-[11px] text-slate-500">{kycData.panName}</p>
                    )}
                  </div>
                )}

                {kycData?.bank?.accountNumber && (
                  <div className="bg-white rounded-xl p-3 border border-[#ECEEF5] space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-emerald-600" />
                      <span>Bank Account</span>
                    </span>
                    <p className="text-xs font-bold text-slate-900">
                      {kycData.bank.bankName || 'Bank'} · <span className="font-mono">{maskedAccount}</span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {kycData.bank.accountHolderName} · {kycData.bank.ifscCode}
                    </p>
                  </div>
                )}

                {(kycData?.upiId || kycData?.aadharImage?.url) && (
                  <div className="bg-white rounded-xl p-3 border border-[#ECEEF5] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Wallet className="w-3 h-3 text-purple-600" />
                        <span>UPI &amp; Identity</span>
                      </span>
                      {kycData?.aadharImage?.url && (
                        <a
                          href={kycData.aadharImage.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold text-[#FA2D48] hover:underline inline-flex items-center gap-0.5"
                        >
                          <span>View Aadhaar</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs font-mono font-bold text-slate-900">
                      {kycData.upiId || '—'}
                    </p>
                    {kycData.reviewedAt && (
                      <p className="text-[11px] text-slate-500">
                        Reviewed {formatShortDate(kycData.reviewedAt)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Review your profile details and click update to save changes.
            </span>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto px-7 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs shadow-md shadow-rose-500/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <LoaderGooeyBlobs size={12} color="#FFFFFF" />
                  <span>Updating Profile...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-[#D8FE43]" />
                  <span>Update Profile</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ==================================================================== */}
      {/* 5. TAB 2: SOCIAL MEDIA                                               */}
      {/* ==================================================================== */}
      {activeTab === 'social' && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-6"
        >
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Connected Social Channels
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Official social channels linked to your creator profile.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
              Total Followers: {totalFollowers.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="space-y-3.5">
            {SOCIAL_CHANNELS.map((ch) => {
              const IconComp = ch.icon;
              const channelFollowers = Number(profile?.followers?.[ch.id] ?? 0);
              const followerSource = profile?.followersSource?.[ch.id];

              return (
                <div
                  key={ch.id}
                  className="px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl bg-[#F8F9FD] border border-[#ECEEF5] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <IconComp className={`w-4 h-4 ${ch.iconColor}`} />
                      <label className="text-xs font-bold text-slate-800">{ch.label}</label>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-[#ECEEF5]">
                        {channelFollowers.toLocaleString('en-IN')} followers
                      </span>
                      {followerSource && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 capitalize">
                          Source: {followerSource}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="relative flex items-center">
                    <IconComp
                      className={`w-4 h-4 ${ch.iconColor} absolute left-3.5 pointer-events-none opacity-80`}
                    />
                    <input
                      type="url"
                      value={formData[ch.id]}
                      onChange={(e) => handleInputChange(ch.id, e.target.value)}
                      placeholder={ch.placeholder}
                      className="w-full pl-10 pr-3.5 py-2 bg-white border border-[#ECEEF5] rounded-xl text-xs font-mono font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48] focus:ring-1 focus:ring-[#FA2D48] shadow-2xs transition-all"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs shadow-md shadow-rose-500/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
            >
              {isSaving ? (
                <>
                  <LoaderGooeyBlobs size={12} color="#FFFFFF" />
                  <span>Updating Social Links...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-[#D8FE43]" />
                  <span>Update Social Links</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ==================================================================== */}
      {/* 6. TAB 3: COLLABORATION & RATES                                      */}
      {/* ==================================================================== */}
      {activeTab === 'collab' && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-6"
        >
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Collaboration Rate Card
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Commercial pricing shown to marketplace vendors for sponsored video reviews and reels.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Standard Rate / Video (Reel) (₹)
              </label>
              <div className="relative">
                <span className="text-xs font-bold text-slate-400 absolute left-3.5 top-3">₹</span>
                <input
                  type="number"
                  min="0"
                  value={formData.chargePerVideo}
                  onChange={(e) => handleInputChange('chargePerVideo', e.target.value)}
                  className="w-full pl-8 pr-3.5 py-2.5 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-1">
                Amount charged to brands per sponsored reel or dedicated review video.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs shadow-md shadow-rose-500/25 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <LoaderGooeyBlobs size={12} color="#FFFFFF" />
                  <span>Saving Rates...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-[#D8FE43]" />
                  <span>Update Collaboration Rates</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default InfluencerProfile;
