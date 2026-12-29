// src/context/ToastContext.jsx
import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { X, CheckCircle2, AlertTriangle, AlertCircle, Info, ShieldCheck } from 'lucide-react';

const ToastContext = createContext(null);

// Singleton listener bridge for calling toast outside React tree (e.g., in axiosClient or thunks)
let externalToastHandler = null;

export const toast = {
  error: (message, title = 'Error', duration = 5000) => {
    if (externalToastHandler) externalToastHandler({ type: 'error', message, title, duration });
    else console.error(`[Toast Error] ${title}: ${message}`);
  },
  success: (message, title = 'Success', duration = 4000) => {
    if (externalToastHandler) externalToastHandler({ type: 'success', message, title, duration });
    else console.log(`[Toast Success] ${title}: ${message}`);
  },
  warning: (message, title = 'Warning', duration = 4500) => {
    if (externalToastHandler) externalToastHandler({ type: 'warning', message, title, duration });
    else console.warn(`[Toast Warning] ${title}: ${message}`);
  },
  info: (message, title = 'Notice', duration = 4000) => {
    if (externalToastHandler) externalToastHandler({ type: 'info', message, title, duration });
    else console.info(`[Toast Info] ${title}: ${message}`);
  },
};

/**
 * Individual Toast Notification Card
 * Handcrafted macOS liquid-glass aesthetic with progress bar and pause-on-hover
 */
const ToastItem = ({ id, type, title, message, duration = 4500, onClose }) => {
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(100);
  const startTimeRef = useRef(Date.now());
  const remainingRef = useRef(duration);
  const timerRef = useRef(null);
  const progressIntervalRef = useRef(null);

  // High-contrast, rich luxury dark styling configurations per notification type
  const config = {
    error: {
      accentColor: '#EF4444',
      border: 'border-rose-500/40',
      glow: 'shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_25px_rgba(239,68,68,0.25)]',
      iconBg: 'bg-rose-500/20 border-rose-500/40 text-rose-400 shadow-[0_0_12px_rgba(239,68,68,0.35)]',
      barBg: 'bg-gradient-to-r from-rose-500 via-rose-400 to-rose-600',
      badgeText: 'text-rose-400',
      icon: AlertCircle,
    },
    success: {
      accentColor: '#10B981',
      border: 'border-emerald-500/40',
      glow: 'shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_25px_rgba(16,185,129,0.25)]',
      iconBg: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.35)]',
      barBg: 'bg-gradient-to-r from-emerald-500 via-[#D4AF37] to-emerald-400',
      badgeText: 'text-emerald-400',
      icon: CheckCircle2,
    },
    warning: {
      accentColor: '#F59E0B',
      border: 'border-amber-500/40',
      glow: 'shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_25px_rgba(245,158,11,0.25)]',
      iconBg: 'bg-amber-500/20 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]',
      barBg: 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600',
      badgeText: 'text-amber-400',
      icon: AlertTriangle,
    },
    info: {
      accentColor: '#0EA5E9',
      border: 'border-sky-500/40',
      glow: 'shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_25px_rgba(14,165,233,0.25)]',
      iconBg: 'bg-sky-500/20 border-sky-500/40 text-sky-400 shadow-[0_0_12px_rgba(14,165,233,0.35)]',
      barBg: 'bg-gradient-to-r from-sky-500 via-sky-400 to-sky-600',
      badgeText: 'text-sky-400',
      icon: Info,
    },
  }[type] || {
    accentColor: '#D4AF37',
    border: 'border-white/20',
    glow: 'shadow-[0_20px_50px_rgba(0,0,0,0.8)]',
    iconBg: 'bg-white/15 border-white/25 text-white',
    barBg: 'bg-white/50',
    badgeText: 'text-white',
    icon: ShieldCheck,
  };

  const IconComponent = config.icon;

  // Auto-dismiss timer with pause on hover
  React.useEffect(() => {
    if (isPaused) return;

    startTimeRef.current = Date.now();

    timerRef.current = setTimeout(() => {
      onClose(id);
    }, remainingRef.current);

    const updateInterval = 40;
    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const fraction = Math.max(0, (remainingRef.current - elapsed) / duration);
      setProgress(fraction * 100);
    }, updateInterval);

    return () => {
      clearTimeout(timerRef.current);
      clearInterval(progressIntervalRef.current);
    };
  }, [id, duration, isPaused, onClose]);

  const handleMouseEnter = () => {
    setIsPaused(true);
    const elapsed = Date.now() - startTimeRef.current;
    remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    clearTimeout(timerRef.current);
    clearInterval(progressIntervalRef.current);
  };

  const handleMouseLeave = () => {
    setIsPaused(false);
  };

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="alert"
      aria-live="assertive"
      className={`pointer-events-auto relative w-full overflow-hidden rounded-xl border border-white/10 ${config.glow} p-4 transition-all duration-300 transform translate-x-0 animate-slide-left select-none`}
      style={{
        backgroundColor: '#0D111A',
        borderLeft: `4px solid ${config.accentColor}`,
        boxShadow: '0 20px 45px -10px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.08)',
      }}
    >
      {/* Top subtle sheen highlight */}
      <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

      <div className="flex items-start gap-3.5">
        {/* Type Icon Badge */}
        <div
          className={`shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center ${config.iconBg}`}
        >
          <IconComponent className="w-4 h-4 stroke-[2.3]" />
        </div>

        {/* Text Details */}
        <div className="flex-1 min-w-0 pr-1">
          {title && (
            <h4 className="text-[13px] font-sans font-bold tracking-tight text-white leading-snug">
              {title}
            </h4>
          )}
          <p className="text-xs text-slate-200 font-sans font-normal leading-relaxed mt-0.5 break-words">
            {message}
          </p>
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={() => onClose(id)}
          aria-label="Dismiss notification"
          className="shrink-0 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Micro progress indicator */}
      <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-white/10 overflow-hidden">
        <div
          className={`h-full ${config.barBg} transition-[width] duration-75 ease-linear`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isCustomerStorefrontPath = () => {
    if (typeof window === 'undefined') return false;
    const p = (window.location?.pathname || '').toLowerCase();
    return (
      !p.startsWith('/admin') &&
      !p.startsWith('/vendor') &&
      !p.startsWith('/vender') &&
      !p.startsWith('/subadmin') &&
      !p.startsWith('/influencer') &&
      !p.startsWith('/auth')
    );
  };

  const addToast = useCallback(({ type = 'info', message, title, duration = 4500 }) => {
    if (!message) return null;
    // Customer-facing pages never show top-right success/info popups (feedback stays inline)
    if ((type === 'success' || type === 'info') && isCustomerStorefrontPath()) {
      return null;
    }
    const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newToast = { id, type, message, title, duration };

    setToasts((prev) => {
      // Prevent rapid duplicate toast flooding
      const isDuplicate = prev.some((t) => t.message === message && t.type === type);
      if (isDuplicate) return prev;
      const next = [newToast, ...prev];
      return next.slice(0, 4);
    });

    return id;
  }, []);

  // Wire up the singleton external handler so non-React modules can call `toast.error(...)`
  React.useEffect(() => {
    externalToastHandler = addToast;
    return () => {
      externalToastHandler = null;
    };
  }, [addToast]);

  const value = {
    toast: {
      error: (msg, title = 'Action Failed', duration) =>
        addToast({ type: 'error', message: msg, title, duration }),
      success: (msg, title = 'Success', duration) =>
        addToast({ type: 'success', message: msg, title, duration }),
      warning: (msg, title = 'Notice', duration) =>
        addToast({ type: 'warning', message: msg, title, duration }),
      info: (msg, title = 'Information', duration) =>
        addToast({ type: 'info', message: msg, title, duration }),
      custom: addToast,
    },
    removeToast,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* TOP-RIGHT TOAST PORTAL CONTAINER */}
      <aside
        aria-label="Notifications"
        className="fixed top-5 right-5 z-[99999] flex flex-col gap-2.5 max-w-[400px] w-[calc(100vw-36px)] pointer-events-none"
      >
        {toasts.map((item) => (
          <ToastItem
            key={item.id}
            id={item.id}
            type={item.type}
            title={item.title}
            message={item.message}
            duration={item.duration}
            onClose={removeToast}
          />
        ))}
      </aside>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    // Graceful fallback to singleton methods if used outside provider
    return { toast };
  }
  return context;
};

export default ToastProvider;
