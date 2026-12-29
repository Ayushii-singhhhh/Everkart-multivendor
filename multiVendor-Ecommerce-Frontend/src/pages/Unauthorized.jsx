// src/pages/Unauthorized.jsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { USER_ROLES } from '../utils/constants';

export const Unauthorized = () => {
  const navigate = useNavigate();
  const { role, user } = useAuth();

  const getDashboardLink = () => {
    switch (role) {
      case USER_ROLES.ADMIN:
      case USER_ROLES.SUB_ADMIN:
        return '/admin/dashboard';
      case USER_ROLES.VENDOR:
        return '/vendor/dashboard';
      case USER_ROLES.INFLUENCER:
        return '/influencer/dashboard';
      case USER_ROLES.PROMOTER:
        return '/promoter/dashboard';
      default:
        return '/';
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200/80 shadow-xl text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto shadow-2xs">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Access Restricted (403)
        </h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          Your current account role <strong className="text-slate-800 uppercase">({role || 'Guest'})</strong> does not have permission to access this portal.
        </p>

        <div className="pt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-slate-700 hover:bg-stone-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go Back</span>
          </button>

          <Link
            to={getDashboardLink()}
            className="px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-amber-300" />
            <span>My Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
