// src/pages/auth/InfluencerRegister.jsx
import React from 'react';
import { InfluencerLogin } from './InfluencerLogin';

/**
 * Dedicated Influencer Registration Entry Point
 * Renders the Creator Onboarding & Registration Tab
 */
export const InfluencerRegister = () => {
  return <InfluencerLogin initialTab="register" />;
};

export default InfluencerRegister;

