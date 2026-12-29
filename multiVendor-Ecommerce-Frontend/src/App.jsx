// src/App.jsx
import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './navigation/routes';
import { ToastProvider } from './context/ToastContext';
import { AuthModalProvider } from './context/AuthModalContext';
import { CartUiProvider } from './context/CartUiContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import ScrollToTop from './components/global/ScrollToTop';
import { useAppDispatch, useAppSelector } from './hooks/reduxHooks';
import {
  fetchCurrentUser,
  fetchAdminMyProfile,
  fetchSubAdminMyProfile,
  fetchVendorMyProfile,
  fetchInfluencerMyProfile,
} from './redux/auth/authApi';
import { syncCartWithServer } from './redux/cart/cartApi';
import { fetchCustomerWishlist } from './redux/customer/customerSlice';
import { USER_ROLES } from './utils/constants';
import { ensureCustomerToken } from './utils/customerSession';
import { requestNotificationPermission } from './utils/messagePermisson';
import { requestLocationOnLogin, getStoredLocation } from './utils/managelocation';
import { migrateLegacyAuthStorage, purgeMockTokens } from './utils/authStorage';

// Run storage migration and purge any mock/demo tokens on initialization
purgeMockTokens();
migrateLegacyAuthStorage();

function AppContent() {
  const dispatch = useAppDispatch();
  const fetchedUserRef = React.useRef(false);
  const customerTokenInRedux = useAppSelector((state) => state.auth?.sessions?.customer?.token);
  const lastSyncedTokenRef = React.useRef(null);

  useEffect(() => {
    const pathname = window.location.pathname.toLowerCase();
    const customerToken = customerTokenInRedux || localStorage.getItem('customer_token');
    if (
      customerToken &&
      lastSyncedTokenRef.current !== customerToken &&
      !pathname.startsWith('/admin') &&
      !pathname.startsWith('/subadmin') &&
      !pathname.startsWith('/vendor') &&
      !pathname.startsWith('/vender')
    ) {
      lastSyncedTokenRef.current = customerToken;
      dispatch(syncCartWithServer());
      dispatch(fetchCustomerWishlist());
    } else if (!customerToken) {
      lastSyncedTokenRef.current = null;
    }
  }, [customerTokenInRedux, dispatch]);

  useEffect(() => {
    // Request & sync FCM token in the background and store in localStorage (fcm_token)
    requestNotificationPermission().catch(() => {});

    // If user is already authenticated and has no saved location, ask for location
    if (localStorage.getItem('customer_token') && !getStoredLocation()) {
      requestLocationOnLogin().catch(() => {});
    }

    // Sync customer cart on app load only if customer is logged in
    const pathname = window.location.pathname.toLowerCase();
    const customerToken = localStorage.getItem('customer_token');
    const customerUser = localStorage.getItem('customer_user');
    if (
      customerToken &&
      customerUser &&
      !pathname.startsWith('/admin') &&
      !pathname.startsWith('/subadmin') &&
      !pathname.startsWith('/vendor') &&
      !pathname.startsWith('/vender')
    ) {
      dispatch(syncCartWithServer());
    }

    if (fetchedUserRef.current) return;
    const adminToken = localStorage.getItem('admin_token');
    const subadminToken = localStorage.getItem('subadmin_token');
    const vendorToken = localStorage.getItem('vendor_token');
    const influencerToken = localStorage.getItem('influencer_token');

    if (pathname.startsWith('/subadmin') && subadminToken) {
      fetchedUserRef.current = true;
      dispatch(fetchSubAdminMyProfile())
        .unwrap()
        .catch(() => {
          localStorage.removeItem('subadmin_token');
          localStorage.removeItem('subadmin_user');
        });
    } else if (pathname.startsWith('/admin') && adminToken) {
      fetchedUserRef.current = true;
      dispatch(fetchAdminMyProfile())
        .unwrap()
        .catch(() => {
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
        });
    } else if (
      (pathname.startsWith('/vendor') || pathname.startsWith('/vender')) &&
      vendorToken
    ) {
      fetchedUserRef.current = true;
      dispatch(fetchVendorMyProfile())
        .unwrap()
        .catch(() => {
          localStorage.removeItem('vendor_token');
          localStorage.removeItem('vendor_user');
        });
    } else if (pathname.startsWith('/influencer') && influencerToken) {
      fetchedUserRef.current = true;
      dispatch(fetchInfluencerMyProfile())
        .unwrap()
        .catch(() => {
          localStorage.removeItem('influencer_token');
          localStorage.removeItem('influencer_user');
        });
    } else if (customerToken) {
      fetchedUserRef.current = true;
      dispatch(fetchCurrentUser())
        .unwrap()
        .catch(() => {
          localStorage.removeItem('customer_token');
          localStorage.removeItem('customer_user');
        });
    }
  }, [dispatch]);

  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthModalProvider>
          <CartUiProvider>
            <ScrollToTop />
            <AppContent />
          </CartUiProvider>
        </AuthModalProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
