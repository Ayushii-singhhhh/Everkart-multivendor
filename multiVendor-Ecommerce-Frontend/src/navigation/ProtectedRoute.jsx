// src/navigation/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useAppSelector } from '../hooks/reduxHooks';
import { USER_ROLES, ROUTES } from '../utils/constants';

/**
 * Luxury FullPageLoader shown while authentication credentials
 * are actively being verified against the server.
 */
export const FullPageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 font-sans p-6 text-center">
    <div className="w-10 h-10 border-2 border-stone-900 border-t-transparent rounded-full animate-spin mb-3" />
    <p className="text-xs font-semibold text-slate-700 tracking-wider uppercase">
      Verifying Security Credentials...
    </p>
  </div>
);

/**
 * ProtectedRoute: Production-grade Route Guard for Admin, Vendor, Influencer, Promoter, and Customer routes
 * 
 * Props:
 * - allowedRoles: Array of allowed USER_ROLES string constants (e.g. [USER_ROLES.ADMIN, USER_ROLES.SUB_ADMIN])
 * - children?: ReactNode (optional; falls back to <Outlet /> for layout routes)
 */
export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, role, token } = useAuth();
  const authLoading = useAppSelector((state) => state.auth?.loading);
  const location = useLocation();

  const pathname = (location.pathname || '').toLowerCase();

  // 1. Identify which role's token should exist for this protected path
  const targetTokenKey = pathname.startsWith('/admin')
    ? 'admin_token'
    : pathname.startsWith('/subadmin')
    ? 'subadmin_token'
    : pathname.startsWith('/vendor') || pathname.startsWith('/vender')
    ? 'vendor_token'
    : pathname.startsWith('/influencer')
    ? 'influencer_token'
    : pathname.startsWith('/promoter')
    ? 'promoter_token'
    : 'customer_token';

  const hasTokenInStorage = typeof window !== 'undefined' && Boolean(localStorage.getItem(targetTokenKey));

  // Determine portal login path
  const loginPath = pathname.startsWith('/admin') || pathname.startsWith('/subadmin')
    ? ROUTES.ADMIN_LOGIN
    : pathname.startsWith('/vendor') || pathname.startsWith('/vender')
    ? ROUTES.VENDOR_LOGIN
    : pathname.startsWith('/promoter')
    ? ROUTES.PROMOTER_LOGIN
    : pathname.startsWith('/influencer')
    ? ROUTES.INFLUENCER_LOGIN
    : ROUTES.LOGIN;

  // 2. Loading state: while verifying token on app load, show loader
  // If token is stored but user is not restored yet and auth is loading, or user hasn't finished restoring
  if (hasTokenInStorage && authLoading && !user) {
    return <FullPageLoader />;
  }

  // 3. Authentication Check: If no user or no token, redirect cleanly
  // Customer routes return to storefront and open Navbar Sign In modal instead of opening /auth/login
  if (!user || !hasTokenInStorage) {
    const returnUrl = `${location.pathname}${location.search}${location.hash}`;
    if (loginPath === ROUTES.LOGIN) {
      return (
        <Navigate
          to={ROUTES.HOME}
          state={{ from: location, returnUrl, openSignInModal: true }}
          replace
        />
      );
    }
    return <Navigate to={loginPath} state={{ from: location, returnUrl }} replace />;
  }

  // 4. Role Authorization Check: Ensure user's verified role matches allowedRoles
  if (allowedRoles.length > 0) {
    const userRole = String(user?.role || role || '').toUpperCase();
    const isAllowed = allowedRoles.some((r) => r && String(r).toUpperCase() === userRole);

    if (!isAllowed) {
      return <Navigate to={ROUTES.UNAUTHORIZED} state={{ from: location }} replace />;
    }
  }

  // 5. Render children or Outlet
  return children ? children : <Outlet />;
};

export default ProtectedRoute;
