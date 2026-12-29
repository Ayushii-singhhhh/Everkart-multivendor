// src/components/ui/Badge.jsx
import React from 'react';

export const Badge = ({ children, variant = 'default', className = '' }) => {
  const variantStyles = {
    default: 'bg-surface text-text-secondary border-gray-200',
    gold: 'bg-prime-gold/10 text-prime-gold border-prime-gold/30 font-medium',
    success: 'bg-status-success/10 text-status-success border-status-success/30 font-medium',
    warning: 'bg-status-warning/10 text-status-warning border-status-warning/30 font-medium',
    error: 'bg-status-error/10 text-status-error border-status-error/30 font-medium',
    luxury: 'bg-[#FF5A00] text-prime-gold border-prime-gold/40 shadow-sm',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border tracking-wider uppercase font-semibold ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;

