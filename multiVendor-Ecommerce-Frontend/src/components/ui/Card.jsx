// src/components/ui/Card.jsx
import React from 'react';

export const Card = ({ children, className = '', hoverEffect = true, ...props }) => {
  return (
    <div
      className={`bg-white rounded-md border border-black/[0.04] p-6 shadow-floating-card ${
        hoverEffect ? 'hover:shadow-anti-gravity hover:-translate-y-0.5 transition-all duration-300' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;

