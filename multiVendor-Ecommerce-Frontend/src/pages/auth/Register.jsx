// src/pages/auth/Register.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * Registration is decommissioned. Only Login and Admin Login are permitted.
 * Direct visits are redirected to authentication root.
 */
export const Register = () => {
  return <Navigate to="/" replace />;
};

export default Register;
