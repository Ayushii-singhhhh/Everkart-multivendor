// src/components/common/SocialIcons.jsx
import React from 'react';
import { FaInstagram, FaYoutube, FaFacebookF } from 'react-icons/fa6';

export const InstagramIcon = ({ className = 'w-4 h-4', ...props }) => (
  <FaInstagram className={className} {...props} />
);

export const YoutubeIcon = ({ className = 'w-4 h-4', ...props }) => (
  <FaYoutube className={className} {...props} />
);

export const FacebookIcon = ({ className = 'w-4 h-4', ...props }) => (
  <FaFacebookF className={className} {...props} />
);
