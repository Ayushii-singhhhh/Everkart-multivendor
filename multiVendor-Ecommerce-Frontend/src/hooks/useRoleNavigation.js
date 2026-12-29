// src/hooks/useRoleNavigation.js
import { USER_ROLES } from '../utils/constants';
import { useAuth } from './useAuth';

export const useRoleNavigation = () => {
  const { role } = useAuth();

  const getDashboardPath = () => {
    switch (role) {
      case USER_ROLES.ADMIN:
        return '/admin/dashboard';
      case USER_ROLES.VENDOR:
        return '/vendor/dashboard';
      case USER_ROLES.PROMOTER:
        return '/promoter/dashboard';
      case USER_ROLES.INFLUENCER:
        return '/influencer/profile';
      case USER_ROLES.CUSTOMER:
      default:
        return '/';
    }
  };

  return {
    currentRole: role,
    dashboardPath: getDashboardPath(),
  };
};

export default useRoleNavigation;

