// src/components/ui/Input.jsx
import React, { useState } from 'react';
import { ChevronDown, AlertCircle, Eye, EyeOff } from 'lucide-react';

export const Input = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder = '',
  required = false,
  error: externalError,
  validation, // 'email' | 'phone' | 'number10' | 'address' | custom function
  dropdown = false, // When true, renders as select dropdown
  options = [], // [{ label, value }] or ['option1', 'option2']
  helperText,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  disabled = false,
  variant = 'light', // 'light' | 'dark'
  className = '',
  containerClassName = '',
  labelClassName = '',
  maxLength,
  ...props
}) => {
  const [internalError, setInternalError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTouched, setIsTouched] = useState(false);

  const displayError = externalError || (isTouched ? internalError : '');
  const isDark = variant === 'dark';

  // Built-in validation rules
  const validateField = (val) => {
    if (required && (!val || val.toString().trim() === '')) {
      return `${label || 'This field'} is required.`;
    }

    if (!val) return '';

    const stringVal = val.toString().trim();

    // 1. Email Validation
    if (type === 'email' || validation === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(stringVal)) {
        return 'Please enter a valid email address (e.g. name@domain.com)';
      }
    }

    // 2. Phone / 10-Digit Number Validation
    if (
      type === 'tel' ||
      type === 'phone' ||
      validation === 'phone' ||
      validation === 'number10'
    ) {
      const digitsOnly = stringVal.replace(/\D/g, '');
      if (digitsOnly.length !== 10) {
        return 'Number must be exactly 10 digits.';
      }
    }

    // 3. Address Validation
    if (validation === 'address') {
      if (stringVal.length < 8) {
        return 'Please enter a complete address (minimum 8 characters).';
      }
    }

    // 4. Custom validation function
    if (typeof validation === 'function') {
      const customResult = validation(val);
      if (typeof customResult === 'string') return customResult;
      if (customResult === false) return 'Invalid format entered.';
    }

    return '';
  };

  const handleBlur = (e) => {
    setIsTouched(true);
    const err = validateField(e.target.value);
    setInternalError(err);
    if (onBlur) onBlur(e);
  };

  const handleChange = (e) => {
    let newVal = e.target.value;

    // Auto-restrict 10-digit number inputs to digits only & 10 chars max
    if (
      type === 'tel' ||
      type === 'phone' ||
      validation === 'phone' ||
      validation === 'number10'
    ) {
      newVal = newVal.replace(/\D/g, '').slice(0, 10);
      e.target.value = newVal;
    }

    if (isTouched) {
      const err = validateField(newVal);
      setInternalError(err);
    }

    if (onChange) onChange(e);
  };

  const isPasswordType = type === 'password';
  const computedType = isPasswordType && showPassword ? 'text' : type;

  // Helper to render icon whether passed as a component (Mail) or JSX (<Mail />)
  const renderIcon = (iconItem) => {
    if (!iconItem) return null;
    if (React.isValidElement(iconItem)) {
      return iconItem;
    }
    const IconComponent = iconItem;
    return <IconComponent className="w-4 h-4" />;
  };

  // Luxury Theme Styles (Light vs Dark)
  const themeClasses = isDark
    ? disabled
      ? 'bg-slate-900/60 text-slate-500 border-white/10 cursor-not-allowed'
      : displayError
      ? 'bg-[#070d1e] text-white border-status-error focus:border-status-error focus:ring-2 focus:ring-status-error/30 placeholder:text-slate-400'
      : 'bg-[#070d1e] text-white border-slate-700/80 hover:border-slate-500 focus:border-prime-gold focus:ring-2 focus:ring-prime-gold/30 placeholder:text-slate-400'
    : disabled
    ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
    : displayError
    ? 'bg-white text-gray-900 border-status-error focus:border-status-error focus:ring-2 focus:ring-status-error/15 placeholder:text-slate-500'
    : 'bg-white text-gray-900 border-gray-300 hover:border-gray-400 focus:border-prime-gold focus:ring-2 focus:ring-prime-gold/20 placeholder:text-slate-500';

  const baseInputStyles = `
    w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-lg transition-all duration-200 outline-none border shadow-sm
    placeholder:font-normal placeholder:opacity-100 placeholder:text-xs sm:placeholder:text-sm
    ${themeClasses}
    ${LeftIcon ? 'pl-9' : ''}
    ${dropdown || isPasswordType || RightIcon ? 'pr-9' : ''}
    ${isDark ? 'dark-autofill' : 'light-autofill'}
    ${className}
  `;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {/* Label and Required Marker */}
      {label && (
        <div className="flex items-center justify-between">
          <label
            className={`block text-[11px] font-bold uppercase tracking-wider ${
              isDark ? 'text-slate-200' : 'text-slate-800'
            } ${labelClassName}`}
          >
            {label}
            {required && <span className="text-status-error ml-1">*</span>}
          </label>
        </div>
      )}

      {/* Input or Dropdown Container */}
      <div className="relative flex items-center">
        {LeftIcon && (
          <div
            className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center z-10 ${
              isDark ? 'text-prime-gold' : 'text-slate-500'
            }`}
          >
            {renderIcon(LeftIcon)}
          </div>
        )}

        {/* Case A: Dropdown Mode */}
        {dropdown ? (
          <div className="relative w-full">
            <select
              name={name}
              value={value ?? ''}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={disabled}
              style={{ backgroundImage: 'none' }}
              className={`${baseInputStyles} appearance-none cursor-pointer pr-8`}
              {...props}
            >
              {placeholder && (
                <option value="" disabled className={isDark ? 'bg-[#0b1329] text-slate-400' : 'text-slate-500'}>
                  {placeholder}
                </option>
              )}
              {options.map((opt, idx) => {
                const optValue = typeof opt === 'object' ? opt.value : opt;
                const optLabel = typeof opt === 'object' ? opt.label : opt;
                return (
                  <option
                    key={idx}
                    value={optValue}
                    className={isDark ? 'bg-[#0b1329] text-white' : 'bg-white text-gray-900'}
                  >
                    {optLabel}
                  </option>
                );
              })}
            </select>
            <div
              className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none z-10 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        ) : (
          /* Case B: Standard / Email / Phone / Password Input */
          <div className="relative w-full">
            <input
              name={name}
              type={computedType}
              value={value ?? ''}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder={placeholder}
              disabled={disabled}
              maxLength={
                maxLength ||
                (type === 'tel' || validation === 'phone' || validation === 'number10'
                  ? 10
                  : undefined)
              }
              className={baseInputStyles}
              {...props}
            />

            {/* Password visibility toggle */}
            {isPasswordType && (
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                className={`absolute right-3 top-1/2 -translate-y-1/2 p-0.5 focus:outline-none transition-colors z-10 ${
                  isDark
                    ? 'text-gray-400 hover:text-prime-gold'
                    : 'text-gray-400 hover:text-prime-blue'
                }`}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            )}

            {RightIcon && !isPasswordType && (
              <div
                className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none z-10 ${
                  isDark ? 'text-gray-400' : 'text-gray-500'
                }`}
              >
                {renderIcon(RightIcon)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error Message with Icon & Animation */}
      {displayError ? (
        <div className="flex items-center gap-1.5 text-[11px] text-status-error font-medium animate-fade-in pt-0.5">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{displayError}</span>
        </div>
      ) : helperText ? (
        <p className={`text-[10px] mt-0.5 ${isDark ? 'text-gray-400' : 'text-text-secondary'}`}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
};

export default Input;
