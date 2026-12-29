// src/components/common/SearchableSelect.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, Check, Loader2, X } from 'lucide-react';

/**
 * Searchable single-select dropdown with outside-click & Escape handling.
 */
export const SearchableSelect = ({
  label,
  value = '',
  onChange,
  options = [],
  placeholder = 'Select option',
  searchPlaceholder = 'Search...',
  loading = false,
  disabled = false,
  emptyText = 'No matching results',
  allowClear = true,
  variant = 'light', // 'light' | 'dark'
  required = false,
  hasError = false,
  labelClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const isDark = variant === 'dark';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 30);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => String(opt).toLowerCase().includes(q));
  }, [options, query]);

  const handleSelect = (opt) => {
    onChange?.(opt);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label
          className={
            labelClassName ||
            (isDark
              ? 'block text-[10px] uppercase tracking-wider font-semibold text-slate-300 mb-1 truncate'
              : 'block text-[10.5px] uppercase tracking-wider font-bold text-slate-700 mb-1 truncate')
          }
        >
          {label} {required && <span className={isDark ? 'text-amber-400' : 'text-[#8B0000]'}>*</span>}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full px-2.5 py-2 text-xs text-left rounded-xl border transition-all flex items-center justify-between gap-1.5 outline-none ${
          isDark
            ? disabled
              ? 'bg-white/[0.04] text-slate-500 border-white/[0.1] cursor-not-allowed'
              : hasError
              ? 'bg-white/[0.07] text-white border-rose-400/60 cursor-pointer'
              : isOpen
              ? 'bg-white/[0.12] text-white border-white cursor-pointer'
              : 'bg-white/[0.07] hover:bg-white/[0.11] text-white border-white/[0.18] cursor-pointer'
            : disabled
            ? 'bg-slate-100/80 text-slate-400 border-slate-200 cursor-not-allowed shadow-xs'
            : hasError
            ? 'bg-white text-slate-900 border-red-500 ring-2 ring-red-500/15 cursor-pointer shadow-xs'
            : isOpen
            ? 'bg-white text-slate-900 border-[#FA2D48] ring-2 ring-[#FA2D48]/15 cursor-pointer shadow-xs'
            : 'bg-slate-50/80 hover:bg-slate-50 text-slate-900 border-slate-200 cursor-pointer shadow-xs'
        }`}
      >
        <span
          className={`truncate ${
            value ? (isDark ? 'text-white font-medium' : 'text-slate-900 font-medium') : 'text-slate-400'
          }`}
        >
          {value || placeholder}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {loading ? (
            <Loader2 className={`w-3.5 h-3.5 animate-spin ${isDark ? 'text-amber-400' : 'text-[#FA2D48]'}`} />
          ) : (
            <>
              {allowClear && value && !disabled && (
                <span
                  role="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange?.('');
                  }}
                  className={`p-0.5 rounded-full ${
                    isDark
                      ? 'hover:bg-white/15 text-slate-400 hover:text-white'
                      : 'hover:bg-slate-200/70 text-slate-400 hover:text-slate-700'
                  }`}
                  title="Clear"
                >
                  <X className="w-3 h-3" />
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  isDark
                    ? `text-slate-400 ${isOpen ? 'rotate-180 text-white' : ''}`
                    : `text-slate-400 ${isOpen ? 'rotate-180 text-[#FA2D48]' : ''}`
                }`}
              />
            </>
          )}
        </span>
      </button>

      {isOpen && !disabled && (
        <div
          className={`absolute left-0 right-0 mt-1.5 z-50 rounded-xl overflow-hidden border ${
            isDark
              ? 'bg-[#0E1528] border-white/20 shadow-[0_16px_40px_-6px_rgba(0,0,0,0.85)]'
              : 'bg-white border-slate-200 shadow-[0_14px_34px_-6px_rgba(15,23,42,0.16)]'
          }`}
        >
          <div
            className={`p-2 border-b ${
              isDark ? 'border-white/10 bg-white/[0.04]' : 'border-slate-100 bg-slate-50/70'
            }`}
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className={`w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border outline-none notranslate ${
                  isDark
                    ? 'bg-white/[0.08] border-white/15 text-white placeholder-slate-400 focus:border-amber-400'
                    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#FA2D48]'
                }`}
              />
            </div>
          </div>

          <div
            className={`max-h-44 overflow-y-auto py-1 divide-y ${
              isDark ? 'divide-white/[0.06]' : 'divide-slate-50'
            }`}
          >
            {loading ? (
              <div className="px-3 py-4 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
                <Loader2 className={`w-3.5 h-3.5 animate-spin ${isDark ? 'text-amber-400' : 'text-[#FA2D48]'}`} />
                <span>Loading...</span>
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-3 py-3 text-center text-[11px] text-slate-400">
                {emptyText}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt).toLowerCase() === String(value).toLowerCase();
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isDark
                        ? isSelected
                          ? 'bg-amber-400/15 text-amber-300 font-bold'
                          : 'text-slate-200 hover:bg-white/[0.08] font-medium'
                        : isSelected
                        ? 'bg-rose-50 text-[#FA2D48] font-bold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && (
                      <Check className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-amber-300' : 'text-[#FA2D48]'}`} />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
