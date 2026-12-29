// src/context/AuthModalContext.jsx
import React, { createContext, useContext, useState, useCallback } from 'react';
import LoginRequiredModal from '../components/common/LoginRequiredModal';
import { useAuth } from '../hooks/useAuth';

const AuthModalContext = createContext(null);

export const AuthModalProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: 'Please log in first',
    message: 'You need to be logged in to add items to your cart or wishlist.',
    pendingAction: null,
  });

  const isCustomerLoggedIn = Boolean(isAuthenticated && (user?.role === 'CUSTOMER' || !user?.role || localStorage.getItem('customer_token')));

  /**
   * requireAuth wrapper
   * @param {Function} action - Callback to run if authenticated
   * @param {Object} options - Custom title or message
   * @returns {boolean} - true if authenticated, false if modal was triggered
   */
  const requireAuth = useCallback(
    (action, options = {}) => {
      // Check customer token & user
      const token = localStorage.getItem('customer_token') || localStorage.getItem('auth_token');
      const hasAuth = Boolean(token && isAuthenticated);

      if (hasAuth) {
        if (typeof action === 'function') action();
        return true;
      }

      setModalState({
        isOpen: true,
        title: options.title || 'Please log in first',
        message: options.message || 'You need to be logged in to perform this action.',
        pendingAction: typeof action === 'function' ? action : null,
      });
      return false;
    },
    [isAuthenticated]
  );

  const closeModal = useCallback(() => {
    setModalState((prev) => ({ ...prev, isOpen: false, pendingAction: null }));
  }, []);

  return (
    <AuthModalContext.Provider value={{ requireAuth, closeModal, isCustomerLoggedIn }}>
      {children}
      <LoginRequiredModal
        isOpen={modalState.isOpen}
        title={modalState.title}
        message={modalState.message}
        onClose={closeModal}
        onConfirm={() => {
          if (modalState.pendingAction) {
            try {
              // Could store pending action in sessionStorage if serializable
            } catch (_) {}
          }
        }}
      />
    </AuthModalContext.Provider>
  );
};

export const useAuthModal = () => {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error('useAuthModal must be used within an AuthModalProvider');
  }
  return context;
};

export default AuthModalContext;
