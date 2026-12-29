// src/layouts/CustomerLayout.jsx
import React, { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import LoginModal from '../components/auth/LoginModal';
import { useAuth } from '../hooks/useAuth';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('CustomerLayout ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h2 className="text-xl font-sans font-bold text-gray-900">
            Something went wrong loading this piece
          </h2>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            {this.state.error?.message || 'An unexpected error occurred while rendering.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.history.back()}
              className="px-5 py-2.5 rounded-xl bg-[#FF5A00] text-white text-xs font-mono font-bold tracking-wider uppercase hover:bg-stone-800 transition-colors cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-mono font-medium hover:bg-stone-50 transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const CustomerLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { openLoginModal } = useAuth();

  useEffect(() => {
    if (location.state?.openSignInModal) {
      openLoginModal('signin');
      navigate(`${location.pathname}${location.search}${location.hash}`, {
        replace: true,
        state: {},
      });
    }
  }, [location.state, location.pathname, location.search, location.hash, openLoginModal, navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 w-full animate-fade-in">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      {/* Global Luxury Login Modal */}
      <LoginModal />
    </div>
  );
};

export default CustomerLayout;
