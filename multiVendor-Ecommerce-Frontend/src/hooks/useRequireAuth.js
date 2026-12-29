// src/hooks/useRequireAuth.js
import { useCallback } from 'react';
import { useAuthModal } from '../context/AuthModalContext';
import { useAuth } from './useAuth';

/**
 * useRequireAuth hook
 * Provides a clean helper to guard actions (Add to Cart, Buy Now, Wishlist)
 * 
 * Usage:
 * const { requireAuth, isCustomerLoggedIn } = useRequireAuth();
 * 
 * <button onClick={() => requireAuth(() => handleAddToCart(product), { message: '...' })}>
 */
export const useRequireAuth = () => {
  const { requireAuth, closeModal } = useAuthModal();
  const { isAuthenticated, user } = useAuth();

  const isCustomerLoggedIn = Boolean(
    isAuthenticated && (user || localStorage.getItem('customer_token'))
  );

  const guard = useCallback(
    (action, options) => {
      return requireAuth(action, options);
    },
    [requireAuth]
  );

  return {
    requireAuth: guard,
    closeModal,
    isCustomerLoggedIn,
  };
};

export default useRequireAuth;
