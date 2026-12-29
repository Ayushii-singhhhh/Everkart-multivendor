// src/components/customer/GiftMessage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Gift, X, Sparkles, Edit3 } from 'lucide-react';
import './GiftMessage.css';

/**
 * Reusable GiftMessage Component
 * 
 * Props:
 * - value: { isGift: boolean, to: string, message: string, from: string }
 * - onChange: (newVal: { isGift: boolean, to: string, message: string, from: string }) => void
 */
export const GiftMessage = ({ value = {}, onChange }) => {
  const isGift = Boolean(value?.isGift);
  const giftTo = value?.to || '';
  const giftMessage = value?.message || '';
  const giftFrom = value?.from || '';

  // Modal open state
  const [isOpen, setIsOpen] = useState(false);

  // Draft state inside the handwritten letter overlay
  const [draftTo, setDraftTo] = useState(giftTo);
  const [draftMessage, setDraftMessage] = useState(giftMessage);
  const [draftFrom, setDraftFrom] = useState(giftFrom);

  // Validation placeholder state for empty message attempt
  const [messagePh, setMessagePh] = useState('Write your message here…');

  // DOM refs to contentEditable elements
  const toRef = useRef(null);
  const messageRef = useRef(null);
  const fromRef = useRef(null);

  // Place caret at end of contentEditable element helper
  const placeCaretAtEnd = (el) => {
    if (!el) return;
    el.focus();
    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  // Sync saved values to DOM textContent ONLY ONCE when modal opens
  useEffect(() => {
    if (isOpen) {
      setDraftTo(giftTo);
      setDraftMessage(giftMessage);
      setDraftFrom(giftFrom);
      setMessagePh('Write your message here…');

      // Populate contentEditable elements via refs directly
      if (toRef.current) toRef.current.textContent = giftTo;
      if (messageRef.current) messageRef.current.textContent = giftMessage;
      if (fromRef.current) fromRef.current.textContent = giftFrom;

      const timer = setTimeout(() => {
        if (toRef.current) {
          placeCaretAtEnd(toRef.current);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Keyboard accessibility while gift note card is open (keep page unblurred & scrollable)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, giftTo, giftMessage, giftFrom]);

  // Handle Yes / No toggle buttons
  const handleToggleYes = () => {
    setIsOpen(true);
  };

  const handleToggleNo = () => {
    setIsOpen(false);
    if (onChange) {
      onChange({
        isGift: false,
        to: '',
        message: '',
        from: '',
      });
    }
  };

  // Close modal without saving
  const handleClose = () => {
    setIsOpen(false);
    // If nothing was ever saved, ensure toggle resets to No
    if (!giftMessage.trim()) {
      if (onChange) {
        onChange({
          isGift: false,
          to: '',
          message: '',
          from: '',
        });
      }
    }
  };

  // ContentEditable input handler: uncontrolled DOM updates
  const handleContentInput = (e, field, maxLen) => {
    const el = e.currentTarget;
    let text = el.innerText || '';
    if (text === '\n') text = '';

    // Strip carriage returns for single-line fields
    if (field === 'to' || field === 'from') {
      text = text.replace(/[\r\n]+/g, '');
    }

    // Only if the text had to be trimmed to the limit, update DOM textContent and restore caret to end
    if (text.length > maxLen) {
      text = text.slice(0, maxLen);
      el.textContent = text;
      placeCaretAtEnd(el);
    }

    // If empty, clear innerHTML so CSS :empty:before placeholder returns
    if (!text.trim()) {
      el.innerHTML = '';
      text = '';
    }

    // Update React state WITHOUT writing back to DOM
    if (field === 'to') setDraftTo(text);
    if (field === 'message') {
      setDraftMessage(text);
      if (text.trim() && messagePh !== 'Write your message here…') {
        setMessagePh('Write your message here…');
      }
    }
    if (field === 'from') setDraftFrom(text);
  };

  // Block Enter on single-line fields
  const handleKeyDownSingleLine = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  // Strip pasted rich-text formatting and enforce plain text
  const handlePaste = (e, field, maxLen) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    const cleaned = (field === 'to' || field === 'from') ? text.replace(/[\r\n]+/g, ' ') : text;
    
    // Insert text at current cursor or set content
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const textNode = document.createTextNode(cleaned);
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);

    // Re-check input to enforce max length
    handleContentInput(e, field, maxLen);
  };

  // Add to Order action
  const handleSaveGift = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const trimmedMsg = draftMessage.trim();
    if (!trimmedMsg) {
      setMessagePh('Write a message first…');
      if (messageRef.current) {
        messageRef.current.focus();
      }
      return;
    }

    if (onChange) {
      onChange({
        isGift: true,
        to: draftTo.trim().slice(0, 40),
        message: trimmedMsg.slice(0, 250),
        from: draftFrom.trim().slice(0, 40),
      });
    }

    setIsOpen(false);
  };

  return (
    <div className="w-full space-y-2.5">
      {/* 1. Checkout Row: Icon, Title, Subtitle, Pill Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-stone-200/90 bg-white hover:border-stone-300 transition-all shadow-2xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 border border-amber-200/70 flex items-center justify-center shrink-0 shadow-2xs">
            <Gift className="w-5 h-5 text-amber-700" />
          </div>
          <div>
            <h4 className="font-sans font-bold text-sm text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>Is this a gift?</span>
              {isGift && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 bg-amber-100/70 px-1.5 py-0.2 rounded-md">
                  <Sparkles className="w-2.5 h-2.5" /> Added
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              Add a personal message to your order.
            </p>
          </div>
        </div>

        {/* Pill Buttons: Yes / No (default No) */}
        <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-full border border-stone-200/80 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleToggleYes}
            aria-pressed={isGift}
            className={`px-4 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
              isGift
                ? 'bg-[#FF5A00] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Yes
          </button>
          <button
            type="button"
            onClick={handleToggleNo}
            aria-pressed={!isGift}
            className={`px-4 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
              !isGift
                ? 'bg-white text-slate-900 border border-stone-200 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            No
          </button>
        </div>
      </div>

      {/* Preview Card if gift note was saved */}
      {isGift && giftMessage && (
        <div
          onClick={() => setIsOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setIsOpen(true);
            }
          }}
          className="group flex items-center justify-between p-3.5 rounded-xl border border-amber-200 bg-[#FCFBF7] hover:bg-[#F9F7F1] cursor-pointer transition-all shadow-2xs"
          title="Click to edit your handwritten gift note"
        >
          <div className="flex-1 min-w-0 pr-3">
            <div className="flex items-center gap-2 text-[11px] font-sans text-amber-800 font-bold uppercase tracking-wider">
              <span>Personal Gift Note Attached</span>
              <span className="text-stone-300">•</span>
              <span className="text-[10.5px] font-mono text-stone-500 lowercase">click to edit</span>
            </div>
            <p className="text-xs text-stone-700 italic font-serif mt-1 truncate">
              {giftTo ? <strong className="font-sans font-semibold not-italic text-stone-900 mr-1.5">To: {giftTo} —</strong> : null}
              "{giftMessage.slice(0, 70)}{giftMessage.length > 70 ? '…' : ''}"
              {giftFrom ? <span className="font-sans font-semibold not-italic text-stone-900 ml-1.5">— From: {giftFrom}</span> : null}
            </p>
          </div>
          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Edit3 className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      {/* 2. Centered Gift Note Overlay (Subtle Blur) */}
      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          className={`gift-modal-backdrop is-open`}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-label="Write personal gift message"
        >
          {/* Hidden SVG Filter Definition for Torn Deckled Edge */}
          <svg className="gift-svg-filters" aria-hidden="true">
            <defs>
              <filter id="deckled-edge-filter" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.035"
                  numOctaves="4"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="14"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
          </svg>

          {/* Paper Container Wrapper */}
          <div
            className="gift-paper-wrapper"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              onClick={handleClose}
              className="gift-modal-close"
              aria-label="Close gift message note without saving"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Heart-Shaped Wax Seal (Overlaps top edge) */}
            <div className="gift-wax-seal" aria-hidden="true">
              <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
                <circle cx="28" cy="28" r="26" fill="#420808" stroke="#2a0505" strokeWidth="1.5" />
                <path
                  d="M28 39.5L25.8 37.5C18 30.5 13 25.9 13 20.3C13 15.7 16.6 12 21.2 12C23.8 12 26.3 13.2 28 15.1C29.7 13.2 32.2 12 34.8 12C39.4 12 43 15.7 43 20.3C43 25.9 38 30.5 30.2 37.5L28 39.5Z"
                  fill="#741212"
                  stroke="#8f1919"
                  strokeWidth="0.8"
                />
                {/* Subtle wax shine highlight */}
                <path
                  d="M17 18C17 15.5 19 13.5 21.5 13.5"
                  stroke="rgba(255, 255, 255, 0.35)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Handwritten Paper Sheet */}
            <div className="gift-paper-container">
              {/* Filtered Textured Layers */}
              <div className="gift-paper-base" />
              <div className="gift-paper-grain" />
              <div className="gift-paper-vignette" />

              {/* Real Handwriting Content Layer */}
              <div className="gift-paper-content">
                {/* 1. "To:" followed by Recipient Name */}
                <div className="gift-field-row">
                  <span className="gift-handwriting-label">To:</span>
                  <div
                    ref={toRef}
                    contentEditable={true}
                    suppressContentEditableWarning={true}
                    data-ph="Recipient name"
                    aria-label="Recipient name"
                    role="textbox"
                    className="gift-editable-field"
                    onInput={(e) => handleContentInput(e, 'to', 40)}
                    onKeyDown={handleKeyDownSingleLine}
                    onPaste={(e) => handlePaste(e, 'to', 40)}
                  />
                </div>

                {/* 2. Big Message Area in the middle (max 250 characters) */}
                <div
                  ref={messageRef}
                  contentEditable={true}
                  suppressContentEditableWarning={true}
                  data-ph={messagePh}
                  aria-label="Gift message"
                  role="textbox"
                  className="gift-editable-field gift-message-area"
                  onInput={(e) => handleContentInput(e, 'message', 250)}
                  onPaste={(e) => handlePaste(e, 'message', 250)}
                />

                {/* Character Counter */}
                <div className="gift-char-counter" aria-live="polite">
                  {draftMessage.length} / 250
                </div>

                {/* 3. "From:" followed by Sender Name */}
                <div className="gift-field-row">
                  <span className="gift-handwriting-label">From:</span>
                  <div
                    ref={fromRef}
                    contentEditable={true}
                    suppressContentEditableWarning={true}
                    data-ph="Your name"
                    aria-label="Your name"
                    role="textbox"
                    className="gift-editable-field"
                    onInput={(e) => handleContentInput(e, 'from', 40)}
                    onKeyDown={handleKeyDownSingleLine}
                    onPaste={(e) => handlePaste(e, 'from', 40)}
                  />
                </div>
              </div>
            </div>

            {/* Action button below paper */}
            <button
              type="button"
              onClick={handleSaveGift}
              className="gift-add-btn"
            >
              Add to order
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default GiftMessage;
