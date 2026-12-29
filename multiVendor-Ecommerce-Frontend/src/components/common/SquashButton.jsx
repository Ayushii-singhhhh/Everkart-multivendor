// src/components/common/SquashButton.jsx
import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Reusable tactile Squash & Stretch button.
 *
 * - Keeps the outer <button> hit box & layout 100% stationary.
 * - Animates only the inner visual layer (`[data-squash]`), preserving colors,
 *   sizes, text readability, and surrounding layout.
 * - Press (80ms): scaleX(1.06) scaleY(0.94)
 * - Release (250ms): overshoot scaleX(0.97) scaleY(1.03) -> settle scale(1), once per press.
 * - Supports mouse, touch, and keyboard (Enter / Space).
 * - Blocks animation when disabled/loading and prevents accidental double-click actions
 *   while firing the first click immediately without delaying navigation or cart updates.
 */
export const SquashButton = ({
  children,
  onClick,
  disabled = false,
  loading = false,
  type = 'button',
  className = '',
  surfaceClassName = '',
  compactVisual = false,
  preventDoubleClickMs = 500,
  title,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const [phase, setPhase] = useState('idle'); // 'idle' | 'pressed' | 'releasing'
  const pressedRef = useRef(false);
  const keyActiveRef = useRef(false);
  const releaseTimerRef = useRef(null);
  const lastActionAtRef = useRef(0);

  const isBlocked = Boolean(disabled || loading);

  const clearReleaseTimer = useCallback(() => {
    if (releaseTimerRef.current) {
      clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
  }, []);

  const triggerRelease = useCallback(() => {
    if (isBlocked) return;
    clearReleaseTimer();
    setPhase('releasing');
    releaseTimerRef.current = setTimeout(() => {
      setPhase('idle');
      releaseTimerRef.current = null;
    }, 260);
  }, [isBlocked, clearReleaseTimer]);

  // Stop any active animation immediately if button becomes disabled or loading
  useEffect(() => {
    if (isBlocked) {
      clearReleaseTimer();
      pressedRef.current = false;
      keyActiveRef.current = false;
      setPhase('idle');
    }
  }, [isBlocked, clearReleaseTimer]);

  useEffect(() => clearReleaseTimer, [clearReleaseTimer]);

  const handlePointerDown = (e) => {
    rest.onPointerDown?.(e);
    if (isBlocked) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearReleaseTimer();
    pressedRef.current = true;
    setPhase('pressed');
  };

  const handlePointerUp = (e) => {
    rest.onPointerUp?.(e);
    if (!pressedRef.current) return;
    pressedRef.current = false;
    if (isBlocked) {
      setPhase('idle');
      return;
    }
    triggerRelease();
  };

  const handlePointerCancelOrLeave = (e) => {
    if (e.type === 'pointercancel') rest.onPointerCancel?.(e);
    if (e.type === 'pointerleave') rest.onPointerLeave?.(e);
    if (!pressedRef.current) return;
    pressedRef.current = false;
    triggerRelease();
  };

  const handleKeyDown = (e) => {
    rest.onKeyDown?.(e);
    if (isBlocked) return;
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      clearReleaseTimer();
      pressedRef.current = true;
      keyActiveRef.current = true;
      setPhase('pressed');
    }
  };

  const handleKeyUp = (e) => {
    rest.onKeyUp?.(e);
    if ((e.key === 'Enter' || e.key === ' ') && keyActiveRef.current) {
      keyActiveRef.current = false;
      pressedRef.current = false;
      triggerRelease();
    }
  };

  const handleBlur = (e) => {
    rest.onBlur?.(e);
    if (pressedRef.current || keyActiveRef.current) {
      pressedRef.current = false;
      keyActiveRef.current = false;
      setPhase('idle');
    }
  };

  const handleClick = (e) => {
    if (isBlocked) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const now = Date.now();
    if (preventDoubleClickMs > 0 && now - lastActionAtRef.current < preventDoubleClickMs) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    lastActionAtRef.current = now;

    // Fallback release animation if triggered programmatically or without pointer/key sequence
    if (!pressedRef.current && !keyActiveRef.current && phase === 'idle') {
      triggerRelease();
    }

    onClick?.(e);
  };

  return (
    <button
      {...rest}
      type={type}
      disabled={isBlocked}
      aria-busy={loading || undefined}
      title={title}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancelOrLeave}
      onPointerLeave={handlePointerCancelOrLeave}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={handleBlur}
      onClick={handleClick}
      className={`inline-flex ${compactVisual ? 'items-center' : 'items-stretch'} justify-center touch-manipulation bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${isBlocked ? 'cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      <span
        data-squash={isBlocked ? 'idle' : phase}
        className={`squash-layer ${compactVisual ? '' : 'w-full flex-1'} ${surfaceClassName}`}
      >
        {children}
      </span>
    </button>
  );
};

export default SquashButton;
