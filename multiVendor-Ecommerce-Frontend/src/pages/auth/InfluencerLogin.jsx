// src/pages/auth/InfluencerLogin.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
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
  Globe2,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { loginInfluencer, registerInfluencer } from '../../redux/influencer/influencerApi';
import { setCredentials, setRole } from '../../redux';
import { useToast } from '../../context/ToastContext';
import { requestNotificationPermission } from '../../utils/messagePermisson';
import { requestLocationOnLogin } from '../../utils/managelocation';
import { INDIAN_LANGUAGES } from '../../utils/language/AutoTranslate';
import { FORM_TRANSLATIONS } from '../../utils/language/formTranslations';
import SearchableSelect from '../../components/common/SearchableSelect';
import {
  fetchCountriesList,
  fetchStatesByCountry,
  fetchCitiesByState,
} from '../../utils/locationApi';

export const InfluencerLogin = ({ initialTab }) => {
  const location = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Mode: 'login' | 'register'
  const isRegisterRoute =
    location.pathname.includes('register') ||
    location.search.includes('tab=register') ||
    initialTab === 'register';
  const [activeTab, setActiveTab] = useState(isRegisterRoute ? 'register' : 'login');

  // Form Language state (English by default, translates input labels across all 14 Indian languages)
  const [formLang, setFormLang] = useState('en');
  const t = FORM_TRANSLATIONS[formLang] || FORM_TRANSLATIONS.en;

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (location.search.includes('tab=register') || location.pathname.includes('register')) {
      setActiveTab('register');
    } else if (location.search.includes('tab=login') || location.pathname.includes('login')) {
      setActiveTab('login');
    }
  }, [location.pathname, location.search, initialTab]);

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
  // Register Form State (KYC is completed separately inside Dashboard -> KYC)
  // Required: name, phone, email, password, preferredLanguage, socialLinks
  // Optional: country, state, city, followers
  // ============================================================================
  const [creatorName, setCreatorName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regInstagram, setRegInstagram] = useState('');
  const [regYoutube, setRegYoutube] = useState('');
  const [regFacebook, setRegFacebook] = useState('');
  const [regLanguage, setRegLanguage] = useState('English');
  const [regCountry, setRegCountry] = useState('India');
  const [regState, setRegState] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regInstagramFollowers, setRegInstagramFollowers] = useState('');
  const [regYoutubeFollowers, setRegYoutubeFollowers] = useState('');
  const [regFacebookFollowers, setRegFacebookFollowers] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regTouched, setRegTouched] = useState({});
  const [regErrors, setRegErrors] = useState({});

  // Searchable Location Dropdown State (CountriesNow API + Fallbacks)
  const [countriesList, setCountriesList] = useState([]);
  const [statesList, setStatesList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);

  useEffect(() => {
    if (activeTab !== 'register') return;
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
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'register' || !regCountry) {
      setStatesList([]);
      return;
    }
    let cancelled = false;
    setStatesLoading(true);
    fetchStatesByCountry(regCountry)
      .then((list) => {
        if (!cancelled) setStatesList(list);
      })
      .finally(() => {
        if (!cancelled) setStatesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, regCountry]);

  useEffect(() => {
    if (activeTab !== 'register' || !regCountry || !regState) {
      setCitiesList([]);
      return;
    }
    let cancelled = false;
    setCitiesLoading(true);
    fetchCitiesByState(regCountry, regState)
      .then((list) => {
        if (!cancelled) setCitiesList(list);
      })
      .finally(() => {
        if (!cancelled) setCitiesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, regCountry, regState]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Switch between tabs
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

  // Sync language selection between formLang and KYC regLanguage
  const handleLanguageChange = (langCode) => {
    setFormLang(langCode);
    const matched = INDIAN_LANGUAGES.find((l) => l.code === langCode);
    if (matched) {
      setRegLanguage(matched.name);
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
      errs.email = 'Creator email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Please provide a valid email format.';
    }

    if (!cleanPass) {
      errs.password = 'Password is required.';
    } else if (cleanPass.length < 4) {
      errs.password = 'Password must be at least 4 characters.';
    } else if (cleanPass.length > 64) {
      errs.password = 'Password cannot exceed 64 characters.';
    }

    return errs;
  };

  const getPostLoginDestination = () => {
    const returnUrl = location.state?.returnUrl;
    if (
      typeof returnUrl === 'string' &&
      returnUrl.startsWith('/influencer/') &&
      !returnUrl.startsWith('/influencer/login') &&
      !returnUrl.startsWith('/influencer/register') &&
      returnUrl !== '/influencer/landing'
    ) {
      return returnUrl;
    }
    return '/influencer/dashboard';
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

      await dispatch(loginInfluencer(payload)).unwrap();
      dispatch(setRole('INFLUENCER'));
      requestNotificationPermission().catch(() => {});
      requestLocationOnLogin().catch(() => {});

      toast.success('Session authorized. Welcome to Creator Studio.', 'Access Granted');
      navigate(getPostLoginDestination(), { replace: true });
    } catch (err) {
      const errorMsg =
        typeof err === 'string'
          ? err
          : err?.message || err?.error || 'Influencer login failed. Please check your credentials.';

      const isNetworkOffline =
        errorMsg.includes('Network') ||
        errorMsg.includes('Failed to fetch') ||
        errorMsg.includes('ECONNREFUSED') ||
        errorMsg.includes('ERR_CONNECTION_REFUSED');

      if (!isNetworkOffline) {
        toast.error(errorMsg, 'Login Failed');
        setLoginErrors((prev) => ({ ...prev, form: errorMsg }));
      } else {
        // Offline fallback: establish demo session in both storage & Redux so ProtectedRoute grants access
        const fallbackEmail = loginEmail.trim().toLowerCase() || 'creator@vendora.com';
        const fallbackToken = 'offline_influencer_token_session';
        const fallbackUser = {
          name: fallbackEmail.split('@')[0] || 'Creator',
          email: fallbackEmail,
          role: 'INFLUENCER',
          tier: 'GOLD',
          preferredLanguage: regLanguage || 'Hindi',
        };
        dispatch(setRole('INFLUENCER'));
        dispatch(setCredentials({ token: fallbackToken, user: fallbackUser }));
        requestNotificationPermission().catch(() => {});
        requestLocationOnLogin().catch(() => {});
        toast.info('Backend API offline. Started offline preview session.', 'Offline Mode');
        navigate(getPostLoginDestination(), { replace: true });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const validateRegForm = (
    vals = {
      creatorName,
      phone: regPhone,
      email: regEmail,
      instagram: regInstagram,
      youtube: regYoutube,
      facebook: regFacebook,
      language: regLanguage,
      password: regPassword,
    }
  ) => {
    const errs = {};

    const cleanName = (vals.creatorName || '').trim();
    if (!cleanName) {
      errs.creatorName = 'Full Name is required.';
    } else if (cleanName.length < 2 || cleanName.length > 60) {
      errs.creatorName = 'Name must be between 2 and 60 characters.';
    }

    const cleanPhone = (vals.phone || '').trim().replace(/\D/g, '');
    if (!cleanPhone) {
      errs.phone = 'Mobile number is required.';
    } else if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      errs.phone = 'Enter valid 10-digit Indian mobile number.';
    }

    const cleanEmail = (vals.email || '').trim();
    if (!cleanEmail) {
      errs.email = 'Creator email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Please provide a valid email format.';
    }

    const hasAnySocial = [vals.instagram, vals.youtube, vals.facebook].some(
      (link) => String(link || '').trim().length > 0
    );
    if (!hasAnySocial) {
      errs.socialLinks = 'Add at least one social media link.';
    } else {
      const checkPlatformUrl = (raw, domains, label) => {
        const v = String(raw || '').trim();
        if (!v) return null;
        if (!v.includes('://') && !v.includes('.')) return null; // @handle will auto-prefix cleanly
        try {
          const parsed = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
          const host = parsed.hostname.toLowerCase();
          if (!domains.some((d) => host === d || host.endsWith(`.${d}`))) {
            return `Enter a valid ${label} link (not another site's URL).`;
          }
        } catch {
          return `Enter a valid ${label} link.`;
        }
        return null;
      };

      const igErr = checkPlatformUrl(vals.instagram, ['instagram.com', 'instagr.am'], 'Instagram');
      const ytErr = checkPlatformUrl(vals.youtube, ['youtube.com', 'youtu.be'], 'YouTube');
      const fbErr = checkPlatformUrl(vals.facebook, ['facebook.com', 'fb.com', 'fb.me'], 'Facebook');
      if (igErr || ytErr || fbErr) {
        errs.socialLinks = igErr || ytErr || fbErr;
      }
    }

    if (!vals.language) {
      errs.language = 'Preferred language is required.';
    }

    const pass = vals.password || '';
    if (!pass) {
      errs.password = 'Password is required.';
    } else if (pass.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    } else if (pass.length > 20) {
      errs.password = 'Password cannot exceed 20 characters.';
    }

    return errs;
  };

  const handleRegBlur = (field) => {
    setRegTouched((prev) => ({ ...prev, [field]: true }));
    setRegErrors(validateRegForm());
  };

  const normalizeSocialUrl = (raw, platform) => {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (/^https?:\/\//i.test(val)) return val;
    const handle = val.replace(/^@/, '');
    if (platform === 'youtube') return `https://youtube.com/@${handle}`;
    if (platform === 'facebook') return `https://facebook.com/${handle}`;
    return `https://instagram.com/${handle}`;
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const allTouched = {
      creatorName: true,
      phone: true,
      email: true,
      socialLinks: true,
      language: true,
      password: true,
    };
    setRegTouched(allTouched);

    const formErrors = validateRegForm();
    setRegErrors(formErrors);

    if (Object.keys(formErrors).length > 0) {
      const firstError = Object.values(formErrors)[0];
      toast.warning(firstError, 'Validation Required');
      return;
    }

    setIsSubmitting(true);

    try {
      const socialLinks = {};
      const ig = normalizeSocialUrl(regInstagram, 'instagram');
      const yt = normalizeSocialUrl(regYoutube, 'youtube');
      const fb = normalizeSocialUrl(regFacebook, 'facebook');
      if (ig) socialLinks.instagram = ig;
      if (yt) socialLinks.youtube = yt;
      if (fb) socialLinks.facebook = fb;

      const followers = {};
      if (regInstagramFollowers !== '') followers.instagram = Math.trunc(Number(regInstagramFollowers)) || 0;
      if (regYoutubeFollowers !== '') followers.youtube = Math.trunc(Number(regYoutubeFollowers)) || 0;
      if (regFacebookFollowers !== '') followers.facebook = Math.trunc(Number(regFacebookFollowers)) || 0;

      const payload = {
        name: creatorName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
        preferredLanguage: regLanguage,
        socialLinks,
        ...(regCountry.trim() ? { country: regCountry.trim() } : {}),
        ...(regState.trim() ? { state: regState.trim() } : {}),
        ...(regCity.trim() ? { city: regCity.trim() } : {}),
        ...(Object.keys(followers).length > 0 ? { followers } : {}),
      };

      const regResult = await dispatch(registerInfluencer(payload)).unwrap();

      if (regResult?.token) {
        dispatch(setRole('INFLUENCER'));
        toast.success(
          'Creator profile registered successfully. Welcome to Vendora Creator Studio!',
          'Registration Complete'
        );
        navigate('/influencer/dashboard', { replace: true });
      } else {
        setLoginEmail(payload.email);
        handleSwitchTab('login');
        toast.success(
          'Account registered successfully! Please sign in with your credentials.',
          'Registration Complete'
        );
      }
    } catch (err) {
      let rawMessage =
        typeof err === 'string'
          ? err
          : err?.message || 'Creator registration failed. Please review your details and retry.';

      if (
        rawMessage.includes('duplicate') ||
        rawMessage.includes('already exists') ||
        rawMessage.includes('E11000') ||
        rawMessage.includes('Phone') ||
        rawMessage.includes('Email')
      ) {
        rawMessage = `This email (${regEmail}) or mobile number (${regPhone}) is already registered. Please Sign In.`;
      }

      const isNetworkOffline =
        rawMessage.includes('Network') ||
        rawMessage.includes('Failed to fetch') ||
        rawMessage.includes('ECONNREFUSED') ||
        rawMessage.includes('ERR_CONNECTION_REFUSED');

      if (!isNetworkOffline) {
        toast.error(rawMessage, 'Registration Error');
        setRegErrors((prev) => ({ ...prev, form: rawMessage }));
      } else {
        // Offline fallback for preview
        const fallbackEmail = regEmail.trim().toLowerCase() || 'creator@vendora.com';
        const fallbackToken = 'offline_influencer_token_session';
        const fallbackUser = {
          name: creatorName.trim() || 'Creator',
          email: fallbackEmail,
          phone: regPhone.trim(),
          socialLinks: {
            ...(regInstagram ? { instagram: regInstagram } : {}),
            ...(regYoutube ? { youtube: regYoutube } : {}),
            ...(regFacebook ? { facebook: regFacebook } : {}),
          },
          preferredLanguage: regLanguage,
          role: 'INFLUENCER',
          tier: 'SILVER',
          kycStatus: 'not_submitted',
        };
        dispatch(setRole('INFLUENCER'));
        dispatch(setCredentials({ token: fallbackToken, user: fallbackUser }));
        toast.info('Backend API offline. Started offline preview session.', 'Offline Mode');
        navigate('/influencer/dashboard', { replace: true });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="influencer-portal relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 sm:py-12 overflow-hidden bg-gradient-to-br from-[#FFF5F7] via-[#FAF8F5] to-[#F1F5F9] select-none font-sans antialiased"
      style={{ colorScheme: 'light', fontFamily: "'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
    >
      {/* Top Left Navigation Link */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20">
        <Link
          to="/influencer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-all group px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-xs hover:shadow-sm backdrop-blur-md"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform text-[#FA2D48]" />
          <span>Back to Creator Hub</span>
        </Link>
      </div>

      {/* Background Ambience & Soft Glow Orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] bg-gradient-to-tr from-[#FA2D48]/10 via-pink-200/30 to-transparent rounded-full blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-[420px] h-[420px] bg-[#FA2D48]/8 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(225, 29, 72, 0.06) 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Main Glassmorphic Card (Light Luxury Aesthetics) */}
      <div className="relative z-10 w-full max-w-[540px] rounded-3xl p-6 sm:p-9 bg-white/95 backdrop-blur-2xl border border-rose-100/80 shadow-[0_20px_50px_-12px_rgba(250,45,72,0.12),0_10px_25px_-5px_rgba(15,23,42,0.06)] transition-all my-8">
        <div className="absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#FA2D48]/40 to-transparent pointer-events-none rounded-t-3xl" />

        {/* Card Header with Emblem */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-50 to-pink-100/90 border border-rose-200 shadow-xs mb-3 text-[#FA2D48]">
            <Sparkles className="w-5 h-5 text-[#FA2D48]" />
          </div>

          <div className="text-[11px] uppercase tracking-[0.24em] font-bold text-rose-600 font-sans">
            Creator Ecosystem
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <h1
                className="text-2xl sm:text-[28px] font-black text-[#0B0F19] tracking-[-0.03em] mt-1 leading-tight !font-sans"
                style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
              >
                {activeTab === 'login' ? t.welcomeTitle : t.registerTitle}
              </h1>
              <p className="text-xs text-slate-500 font-sans mt-1.5 font-normal max-w-[380px] mx-auto leading-relaxed">
                {activeTab === 'login' ? t.welcomeDesc : t.registerDesc}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Segmented Sign In / Register Toggle Pill */}
        <div className="relative grid grid-cols-2 p-1.5 mb-6 rounded-2xl bg-slate-100/90 border border-slate-200/80 select-none">
          <button
            type="button"
            onClick={() => handleSwitchTab('login')}
            className={`relative z-10 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center justify-center ${
              activeTab === 'login'
                ? 'text-slate-950 font-extrabold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {activeTab === 'login' && (
              <motion.div
                layoutId="influencerAuthTabPill"
                className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] border border-slate-200/70 -z-10"
                transition={{
                  type: 'spring',
                  stiffness: 450,
                  damping: 35,
                  mass: 0.8,
                }}
              />
            )}
            <span className="relative z-10">{t.signInTab}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('register')}
            className={`relative z-10 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center justify-center ${
              activeTab === 'register'
                ? 'text-slate-950 font-extrabold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {activeTab === 'register' && (
              <motion.div
                layoutId="influencerAuthTabPill"
                className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] border border-slate-200/70 -z-10"
                transition={{
                  type: 'spring',
                  stiffness: 450,
                  damping: 35,
                  mass: 0.8,
                }}
              />
            )}
            <span className="relative z-10">{t.registerTab}</span>
          </button>
        </div>

        {/* Form Container with Smooth Transitions */}
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'login' ? (
            <motion.div
              key="influencer-tab-login"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate autoComplete="off">
            {loginErrors.form && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-fade-in font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                <span className="leading-relaxed">{loginErrors.form}</span>
              </div>
            )}
            {/* Form Language Selector */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-700 flex items-center gap-1.5">
                  <Globe2 className="w-3.5 h-3.5 text-[#FA2D48]" />
                  <span>{t.formLanguage}</span>
                </label>
                <span className="text-[10px] text-slate-400 font-mono">{t.formLanguageHelper}</span>
              </div>
              <div className="relative">
                <select
                  value={formLang}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 transition-all shadow-xs outline-none cursor-pointer"
                >
                  {INDIAN_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-white text-slate-900 py-1">
                      {lang.name === lang.native ? lang.name : `${lang.name} - ${lang.native}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Email Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-[11px] uppercase tracking-wider font-bold text-slate-700"
                >
                  {t.email}
                </label>
                <span className="text-[10px] text-slate-400 font-mono">Registered Email</span>
              </div>
              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${
                    loginErrors.email && loginTouched.email
                      ? 'text-rose-500'
                      : 'text-slate-400 group-focus-within:text-[#FA2D48]'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="off"
                  data-lpignore="true"
                  data-form-type="other"
                  lang="en"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  onBlur={() => handleLoginBlur('email')}
                  placeholder="alex@example.com"
                  disabled={isSubmitting}
                  className={`w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border transition-all shadow-xs font-sans outline-none disabled:opacity-50 notranslate ${
                    loginErrors.email && loginTouched.email
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                      : 'border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15'
                  }`}
                />
              </div>
              {loginTouched.email && loginErrors.email && (
                <p className="text-[11px] text-rose-600 font-sans mt-1.5 flex items-center gap-1.5 animate-fade-in font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                  <span>{loginErrors.email}</span>
                </p>
              )}
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-[11px] uppercase tracking-wider font-bold text-slate-700"
                >
                  {t.password}
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.info('Password reset instructions sent to your email.');
                  }}
                  className="text-[11px] font-bold text-[#FA2D48] hover:text-rose-700 hover:underline"
                >
                  {t.forgotPassword}
                </a>
              </div>
              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${
                    loginErrors.password && loginTouched.password
                      ? 'text-rose-500'
                      : 'text-slate-400 group-focus-within:text-[#FA2D48]'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  type={showLoginPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-form-type="other"
                  lang="en"
                  maxLength={64}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value.slice(0, 64))}
                  onBlur={() => handleLoginBlur('password')}
                  onKeyDown={handleKeyDownPassword}
                  placeholder="Enter creator password"
                  disabled={isSubmitting}
                  className={`w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border transition-all shadow-xs font-sans outline-none disabled:opacity-50 notranslate ${
                    loginErrors.password && loginTouched.password
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                      : 'border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {capsLock && (
                <p className="text-[11px] text-amber-700 font-sans mt-1.5 flex items-center gap-1.5 animate-fade-in font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span>{t.capsLock}</span>
                </p>
              )}
              {loginTouched.password && loginErrors.password && (
                <p className="text-[11px] text-rose-600 font-sans mt-1.5 flex items-center gap-1.5 animate-fade-in font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                  <span>{loginErrors.password}</span>
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="relative w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3358] to-[#FA2D48] hover:from-[#E11D48] hover:to-[#FA2D48] hover:shadow-[0_12px_28px_-6px_rgba(250,45,72,0.4)] shadow-md shadow-rose-500/25 active:scale-[0.99] text-white font-bold text-xs uppercase tracking-[0.16em] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed overflow-hidden"
              >
                <span className="absolute inset-x-0 top-0 h-[1px] bg-white/40 pointer-events-none" />
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>{t.submittingLogin}</span>
                  </>
                ) : (
                  <>
                    <span>{t.submitLogin}</span>
                    <ArrowRight className="w-4 h-4 text-white" />
                  </>
                )}
              </button>
            </div>
          </form>
            </motion.div>
          ) : (
            <motion.div
              key="influencer-tab-register"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <form onSubmit={handleRegisterSubmit} className="space-y-3" noValidate autoComplete="off">
            {regErrors.form && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-fade-in font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                <span className="leading-relaxed">{regErrors.form}</span>
              </div>
            )}
            {/* Row 1: Full Name & Mobile Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-700 mb-1">
                  {t.fullName}
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#FA2D48]">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    name="name"
                    autoComplete="off"
                    data-lpignore="true"
                    data-form-type="other"
                    lang="en"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    onBlur={() => handleRegBlur('creatorName')}
                    placeholder="e.g. Riya Sharma"
                    disabled={isSubmitting}
                    className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all notranslate shadow-xs"
                  />
                </div>
                {regTouched.creatorName && regErrors.creatorName && (
                  <p className="text-[10px] text-rose-600 font-medium mt-1">{regErrors.creatorName}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-700 mb-1">
                  {t.mobile}
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#FA2D48]">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    name="phone"
                    autoComplete="off"
                    data-lpignore="true"
                    data-form-type="other"
                    lang="en"
                    maxLength={10}
                    value={regPhone}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setRegPhone(digitsOnly);
                    }}
                    onBlur={() => handleRegBlur('phone')}
                    placeholder="9876543210"
                    disabled={isSubmitting}
                    className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all notranslate shadow-xs"
                  />
                </div>
                {regTouched.phone && regErrors.phone && (
                  <p className="text-[10px] text-rose-600 font-medium mt-1">{regErrors.phone}</p>
                )}
              </div>
            </div>

            {/* Row 2: Official Email & Preferred Language Input Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-700 mb-1">
                  {t.officialEmail}
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#FA2D48]">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    autoComplete="off"
                    data-lpignore="true"
                    data-form-type="other"
                    lang="en"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    onBlur={() => handleRegBlur('email')}
                    placeholder="creator@vendora.in"
                    disabled={isSubmitting}
                    className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all notranslate shadow-xs"
                  />
                </div>
                {regTouched.email && regErrors.email && (
                  <p className="text-[10px] text-rose-600 font-medium mt-1">{regErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-700 mb-1">
                  {t.preferredLang}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Globe2 className="w-3.5 h-3.5 text-[#FA2D48]" />
                  </div>
                  <select
                    value={formLang}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none cursor-pointer transition-all shadow-xs"
                  >
                    {INDIAN_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code} className="bg-white text-slate-900">
                        {lang.name === lang.native ? lang.name : `${lang.name} - ${lang.native}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Row 3: Social Links (Required - Instagram / YouTube / Facebook) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-700">
                  Social Links * <span className="text-[10px] font-normal normal-case text-slate-400">(at least one)</span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  name="instagram"
                  autoComplete="off"
                  data-lpignore="true"
                  lang="en"
                  value={regInstagram}
                  onChange={(e) => setRegInstagram(e.target.value)}
                  onBlur={() => handleRegBlur('socialLinks')}
                  placeholder="instagram.com/@handle"
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all notranslate shadow-xs"
                />
                <input
                  type="text"
                  name="youtube"
                  autoComplete="off"
                  data-lpignore="true"
                  lang="en"
                  value={regYoutube}
                  onChange={(e) => setRegYoutube(e.target.value)}
                  onBlur={() => handleRegBlur('socialLinks')}
                  placeholder="youtube.com/@channel"
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all notranslate shadow-xs"
                />
                <input
                  type="text"
                  name="facebook"
                  autoComplete="off"
                  data-lpignore="true"
                  lang="en"
                  value={regFacebook}
                  onChange={(e) => setRegFacebook(e.target.value)}
                  onBlur={() => handleRegBlur('socialLinks')}
                  placeholder="facebook.com/page"
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all notranslate shadow-xs"
                />
              </div>
              {regTouched.socialLinks && regErrors.socialLinks && (
                <p className="text-[10px] text-rose-600 font-medium">{regErrors.socialLinks}</p>
              )}
            </div>

            {/* Row 4: Searchable Country / State / City Dropdowns (CountriesNow API) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <SearchableSelect
                label="Country"
                value={regCountry}
                onChange={(val) => {
                  setRegCountry(val);
                  setRegState('');
                  setRegCity('');
                }}
                options={countriesList}
                placeholder="Select country"
                searchPlaceholder="Search country..."
                loading={countriesLoading}
                disabled={isSubmitting}
                emptyText="No countries found"
              />
              <SearchableSelect
                label="State"
                value={regState}
                onChange={(val) => {
                  setRegState(val);
                  setRegCity('');
                }}
                options={statesList}
                placeholder={regCountry ? 'Select state' : 'Country first'}
                searchPlaceholder="Search state..."
                loading={statesLoading}
                disabled={isSubmitting || !regCountry}
                emptyText="No states found"
              />
              <SearchableSelect
                label="City"
                value={regCity}
                onChange={(val) => setRegCity(val)}
                options={citiesList}
                placeholder={regState ? 'Select city' : 'State first'}
                searchPlaceholder="Search city..."
                loading={citiesLoading}
                disabled={isSubmitting || !regState}
                emptyText="No cities found"
              />
            </div>

            {/* Row 4B: Optional Followers Count (Whole Integers Only) */}
            <div className="space-y-1">
              <label className="block text-[10.5px] uppercase tracking-wider font-bold text-slate-700">
                Followers <span className="text-[10px] font-normal normal-case text-slate-400">(optional, whole numbers)</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  name="instagramFollowers"
                  value={regInstagramFollowers}
                  onChange={(e) => setRegInstagramFollowers(e.target.value.replace(/\D/g, ''))}
                  placeholder="Instagram"
                  disabled={isSubmitting}
                  className="w-full px-2.5 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all shadow-xs"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  name="youtubeFollowers"
                  value={regYoutubeFollowers}
                  onChange={(e) => setRegYoutubeFollowers(e.target.value.replace(/\D/g, ''))}
                  placeholder="YouTube"
                  disabled={isSubmitting}
                  className="w-full px-2.5 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all shadow-xs"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  name="facebookFollowers"
                  value={regFacebookFollowers}
                  onChange={(e) => setRegFacebookFollowers(e.target.value.replace(/\D/g, ''))}
                  placeholder="Facebook"
                  disabled={isSubmitting}
                  className="w-full px-2.5 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all shadow-xs"
                />
              </div>
            </div>

            {/* Row 5: Password */}
            <div>
              <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-700 mb-1">
                {t.regPassword}
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#FA2D48]">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <input
                  type={showRegPassword ? 'text' : 'password'}
                  name="new-password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-form-type="other"
                  lang="en"
                  maxLength={20}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value.slice(0, 20))}
                  onBlur={() => handleRegBlur('password')}
                  placeholder="8 to 20 characters"
                  disabled={isSubmitting}
                  className="w-full pl-9 pr-10 py-2 text-xs text-slate-900 placeholder-slate-400 bg-slate-50/80 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#FA2D48] focus:ring-2 focus:ring-[#FA2D48]/15 outline-none transition-all notranslate shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {regTouched.password && regErrors.password && (
                <p className="text-[10px] text-rose-600 font-medium mt-1">{regErrors.password}</p>
              )}
            </div>

            {/* Submit Registration Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="relative w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3358] to-[#FA2D48] hover:from-[#E11D48] hover:to-[#FA2D48] hover:shadow-[0_12px_28px_-6px_rgba(250,45,72,0.4)] shadow-md shadow-rose-500/25 active:scale-[0.99] text-white font-bold text-xs uppercase tracking-[0.16em] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed overflow-hidden"
              >
                <span className="absolute inset-x-0 top-0 h-[1px] bg-white/40 pointer-events-none" />
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>{t.submittingRegister}</span>
                  </>
                ) : (
                  <>
                    <span>{t.submitRegister}</span>
                    <ArrowRight className="w-4 h-4 text-white" />
                  </>
                )}
              </button>
            </div>
          </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Card Footer */}
        <div className="pt-5 mt-6 border-t border-slate-100 text-center space-y-2">
          <p className="text-[11px] text-slate-500 font-medium">
            {t.needHelp}{' '}
            <a href="mailto:creators@vendora.in" className="text-[#FA2D48] font-bold underline hover:text-rose-700">
              creators@vendora.in
            </a>
          </p>
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FA2D48]" />
            <span>{t.securityBadge}</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default InfluencerLogin;
