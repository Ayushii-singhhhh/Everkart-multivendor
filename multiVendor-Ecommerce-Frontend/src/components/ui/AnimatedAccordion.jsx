import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

const AccordionContext = createContext({
  openValues: [],
  toggle: () => {},
  accentColor: '#FA2D48',
  theme: 'light',
});

const ItemContext = createContext({
  value: '',
  isOpen: false,
  itemAccent: '',
  theme: 'light',
});

function normalise(v) {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

function AccordionIcon({ isOpen, accentColor, theme = 'light' }) {
  const isDark = theme === 'dark';
  const defaultStroke = isDark ? '#94A3B8' : '#94A3B8';
  const defaultBarColor = isDark ? '#E2E8F0' : '#64748B';

  return (
    <div className="relative w-6 h-6 flex items-center justify-center shrink-0">
      <svg
        className={cn(
          'absolute inset-0 w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.68,-0.55,0.265,1.55)]',
          isOpen ? 'rotate-180' : 'rotate-0',
        )}
        style={{ color: isOpen ? accentColor : defaultStroke }}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path
          d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12"
          strokeDasharray="4 4"
        />
      </svg>
      <div
        className={cn(
          'relative flex items-center justify-center transition-transform duration-500',
          isOpen ? 'rotate-90 scale-110' : 'scale-100',
        )}
      >
        <div
          className="absolute w-3 h-0.5 rounded-full transition-all duration-500"
          style={{ backgroundColor: isOpen ? accentColor : defaultBarColor }}
        />
        <div
          className={cn(
            'absolute h-3 w-0.5 rounded-full transition-all duration-500',
            isOpen ? 'rotate-90 scale-0' : 'scale-100',
          )}
          style={{ backgroundColor: isOpen ? 'transparent' : defaultBarColor }}
        />
      </div>
    </div>
  );
}

export function AnimatedAccordion({
  type = 'single',
  defaultValue,
  accentColor = '#FA2D48',
  theme = 'light',
  className,
  children,
}) {
  const [openValues, setOpenValues] = useState(() => normalise(defaultValue));

  const toggle = useCallback(
    (value) => {
      setOpenValues((prev) => {
        const isOpen = prev.includes(value);
        if (type === 'single') return isOpen ? [] : [value];
        return isOpen ? prev.filter((v) => v !== value) : [...prev, value];
      });
    },
    [type],
  );

  const isDark = theme === 'dark';

  return (
    <AccordionContext.Provider value={{ openValues, toggle, accentColor, theme }}>
      <div className={cn('relative w-full', className)}>
        {/* Spine Timeline Vertical Backbone Line */}
        <div
          className={cn(
            'absolute left-[15px] sm:left-[19px] md:left-[21px] top-6 bottom-6 w-0.5 pointer-events-none transition-colors duration-500',
            isDark
              ? 'bg-gradient-to-b from-transparent via-slate-700/60 to-transparent'
              : 'bg-gradient-to-b from-transparent via-slate-200 to-transparent',
          )}
        />
        <div className="flex flex-col gap-2.5 sm:gap-3 md:gap-3.5">{children}</div>
      </div>
    </AccordionContext.Provider>
  );
}

export function AccordionItem({ value, accentColor: itemAccentOverride, className, children }) {
  const { openValues, toggle, accentColor: globalAccent, theme } = useContext(AccordionContext);
  const isOpen = openValues.includes(value);
  const accentColor = itemAccentOverride || globalAccent;
  const isDark = theme === 'dark';

  return (
    <ItemContext.Provider value={{ value, isOpen, itemAccent: accentColor, theme }}>
      <div
        className={cn('relative flex items-start group', className)}
        data-state={isOpen ? 'open' : 'closed'}
      >
        {/* Spine Timeline Node Button */}
        <div className="relative z-10 flex flex-col items-center mt-1 mr-2.5 sm:mr-3 md:mr-3.5 shrink-0">
          <button
            type="button"
            onClick={() => toggle(value)}
            aria-expanded={isOpen}
            aria-controls={`accordion-content-${value}`}
            className={cn(
              'w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center transition-all duration-500',
              'border cursor-pointer select-none shrink-0 outline-none',
              isOpen
                ? isDark
                  ? 'bg-[#121624] scale-105 shadow-lg'
                  : 'bg-white scale-105 shadow-md'
                : isDark
                  ? 'bg-[#0B0F19] border-slate-700/80 text-slate-400 group-hover:scale-105 group-hover:border-slate-500'
                  : 'bg-white border-slate-200 text-slate-400 shadow-2xs group-hover:scale-105 group-hover:border-slate-300 group-hover:text-slate-700',
            )}
            style={{
              borderColor: isOpen ? accentColor : undefined,
              boxShadow: isOpen
                ? isDark
                  ? `0 0 24px ${accentColor}45`
                  : `0 4px 18px ${accentColor}28`
                : undefined,
            }}
          >
            <AccordionIcon isOpen={isOpen} accentColor={accentColor} theme={theme} />
          </button>

          {/* Animated vertical connecting spine segment */}
          <div
            className={cn(
              'absolute top-8 sm:top-10 md:top-11 bottom-[-14px] w-0.5 transition-all duration-500 origin-top pointer-events-none',
              isOpen ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0',
            )}
            style={{
              background: isOpen
                ? `linear-gradient(to bottom, ${accentColor}, transparent)`
                : undefined,
            }}
          />
        </div>

        {/* Content & Trigger Container */}
        <div
          className={cn(
            'flex-1 transition-transform duration-500 ease-out min-w-0',
            isOpen ? 'translate-x-0.5' : 'group-hover:translate-x-0.5',
          )}
        >
          {children}
        </div>
      </div>
    </ItemContext.Provider>
  );
}

export function AccordionTrigger({ className, children }) {
  const { toggle, theme } = useContext(AccordionContext);
  const { value, isOpen, itemAccent } = useContext(ItemContext);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={`accordion-content-${value}`}
      onClick={() => toggle(value)}
      className={cn(
        'w-full text-left p-3 sm:p-3.5 md:p-4 rounded-2xl overflow-clip border backdrop-blur-md transition-all duration-300 relative',
        'cursor-pointer select-none outline-none',
        isOpen
          ? isDark
            ? 'bg-slate-900/90 rounded-b-none border-slate-700/80 shadow-lg'
            : 'bg-white rounded-b-none border-slate-200/90 shadow-[0_4px_16px_rgba(15,23,42,0.04)]'
          : isDark
            ? 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-800/60 hover:border-slate-700/60'
            : 'bg-white/95 border-slate-200/90 hover:bg-white hover:border-slate-300 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_20px_rgba(15,23,42,0.06)]',
        className,
      )}
      style={{
        borderColor: isOpen
          ? isDark
            ? `${itemAccent}60`
            : `${itemAccent}40`
          : undefined,
      }}
    >
      {/* Background Gradient Shimmer on hover & active */}
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-300 pointer-events-none',
          isOpen
            ? isDark
              ? 'opacity-15 rounded-b-none rounded-t-2xl'
              : 'opacity-5 rounded-b-none rounded-t-2xl'
            : 'opacity-0 group-hover:opacity-5',
        )}
        style={{
          background: `linear-gradient(to right, ${itemAccent}, transparent)`,
        }}
      />
      <div className="relative z-10 w-full">{children}</div>
    </button>
  );
}

export function AccordionContent({ className, children }) {
  const { value, isOpen, itemAccent, theme } = useContext(ItemContext);
  const isDark = theme === 'dark';

  return (
    <div
      id={`accordion-content-${value}`}
      role="region"
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]',
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
      )}
      aria-hidden={!isOpen}
    >
      <div className="overflow-hidden">
        <div
          className={cn(
            'relative p-4 md:p-4.5 border border-t-0 rounded-b-2xl backdrop-blur-md transition-colors',
            isDark
              ? 'bg-slate-950/70 border-slate-800/80'
              : 'bg-[#FBFBFC] border-slate-200/90 shadow-[0_8px_24px_rgba(15,23,42,0.04)]',
          )}
          style={{
            borderColor: isDark ? `${itemAccent}40` : `${itemAccent}30`,
          }}
        >
          {/* Top Divider with Accent Glow */}
          <div
            className="absolute top-0 left-0 w-full h-[1px]"
            style={{
              background: `linear-gradient(to right, transparent, ${itemAccent}80, transparent)`,
            }}
          />
          <div
            className={cn(
              'relative z-10 text-sm leading-relaxed',
              isDark ? 'text-slate-300' : 'text-slate-600',
              className,
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnimatedAccordion;
