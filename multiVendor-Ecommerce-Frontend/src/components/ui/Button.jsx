// src/components/ui/Button.jsx
import React from 'react';
import { LoaderGooeyBlobs } from './loaders-gooey-blobs';

export const Button = ({
  children,
  variant = 'primary', // 'primary' | 'gold' | 'outline' | 'ghost' | 'danger'
  size = 'md',
  className = '',
  loading = false,
  ...props
}) => {
  const baseStyles =
    'relative inline-flex items-center justify-center font-medium overflow-hidden transition-all duration-300 ease-out focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed select-none tracking-wide active:scale-[0.98] transform';

  const sizeStyles = {
    sm: 'text-xs px-3.5 py-1.5 rounded-sm',
    md: 'text-sm px-5 py-2.5 rounded-sm',
    lg: 'text-base px-7 py-3 rounded-sm',
  };

  const variantStyles = {
    primary:
      'bg-[#FF5A00] text-white hover:bg-opacity-95 hover:-translate-y-0.5 shadow-floating-card hover:shadow-anti-gravity border border-prime-blue hover:border-prime-gold/40',
    gold: 'bg-prime-gold text-black font-semibold hover:brightness-110 hover:-translate-y-0.5 shadow-gold-glow border border-prime-gold animate-pulse-glow',
    outline:
      'border border-text-primary/20 text-text-primary hover:border-prime-gold hover:text-prime-blue bg-transparent hover:bg-surface hover:-translate-y-0.5',
    ghost: 'text-text-primary hover:bg-surface hover:text-prime-gold bg-transparent',
    danger: 'bg-prime-red text-white hover:bg-opacity-95 hover:-translate-y-0.5 border border-prime-red shadow-sm',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {/* Subtle sweeping light sheen on hover */}
      <span className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
        <span className="absolute -inset-full top-0 bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 group-hover:animate-shimmer" />
      </span>

      {loading ? (
        <span className="flex items-center gap-2">
          <LoaderGooeyBlobs size={14} color="currentColor" />
          <span>Processing...</span>
        </span>
      ) : (
        <span className="relative z-10 flex items-center gap-2">{children}</span>
      )}
    </button>
  );
};

export default Button;
