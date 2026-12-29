// src/utils/language/AutoTranslate.jsx
import React, { useEffect, useState, useRef } from 'react';
import { Globe, ChevronDown, Check, Search, Loader2 } from 'lucide-react';
import { translateTexts } from './translateProvider';
import './translateStyles.css';

/**
 * 14 Major Indian Languages per specification:
 * English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Odia, Malayalam, Punjabi, Kashmiri, Nepali
 */
export const INDIAN_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'ur', name: 'Urdu', native: 'اردو', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'ks', name: 'Kashmiri', native: 'کٲشُر', flag: '🇮🇳' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', flag: '🇮🇳' },
];

// WeakMap storing original English text for every DOM Text node so switching languages or reverting to 'en' is always clean
const originalTextMap = new WeakMap();
const translationCache = new Map();
const CACHE_STORAGE_PREFIX = 'vendora_tr_v2_';

const getCacheKey = (langCode, text) => `${langCode}::${text}`;

const loadPersistedCache = (langCode) => {
  try {
    const raw =
      localStorage.getItem(`${CACHE_STORAGE_PREFIX}${langCode}`) ||
      sessionStorage.getItem(`${CACHE_STORAGE_PREFIX}${langCode}`);
    if (raw) {
      const obj = JSON.parse(raw);
      Object.entries(obj).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) {
          translationCache.set(getCacheKey(langCode, k), v);
        }
      });
    }
  } catch {
    // Ignore storage read errors
  }
};

const savePersistedCache = (langCode) => {
  try {
    const prefix = `${langCode}::`;
    const obj = {};
    let count = 0;
    for (const [k, v] of translationCache.entries()) {
      if (k.startsWith(prefix) && typeof v === 'string' && v.trim()) {
        obj[k.slice(prefix.length)] = v;
        count++;
        if (count >= 600) break;
      }
    }
    const serialized = JSON.stringify(obj);
    localStorage.setItem(`${CACHE_STORAGE_PREFIX}${langCode}`, serialized);
    sessionStorage.setItem(`${CACHE_STORAGE_PREFIX}${langCode}`, serialized);
  } catch {
    // Ignore storage write errors
  }
};

const shouldSkipElement = (el) => {
  if (!el) return true;
  const tag = el.tagName;
  if (
    tag === 'SCRIPT' ||
    tag === 'STYLE' ||
    tag === 'NOSCRIPT' ||
    tag === 'TEXTAREA' ||
    tag === 'INPUT' ||
    tag === 'CODE' ||
    tag === 'PRE'
  ) {
    return true;
  }
  if (el.closest?.('.notranslate, [translate="no"]')) {
    return true;
  }
  return false;
};

const collectTranslatableTextNodes = () => {
  if (typeof document === 'undefined' || !document.body) return [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const val = node.nodeValue;
      if (!val || !val.trim()) return NodeFilter.FILTER_REJECT;
      // Skip pure numbers, symbols, currency-only strings
      if (/^[\d\s.,₹$€£%+\-:/()•·]+$/.test(val.trim())) return NodeFilter.FILTER_REJECT;
      if (shouldSkipElement(node.parentElement)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const nodes = [];
  let current;
  while ((current = walker.nextNode())) {
    if (!originalTextMap.has(current)) {
      originalTextMap.set(current, current.nodeValue);
    }
    nodes.push(current);
  }
  return nodes;
};

const applyCachedTranslationsToNodes = (nodes, langCode) => {
  nodes.forEach((node) => {
    const orig = originalTextMap.get(node) ?? node.nodeValue;
    const trimmed = orig.trim();
    const key = getCacheKey(langCode, trimmed);
    if (translationCache.has(key)) {
      const translated = translationCache.get(key);
      const leading = orig.match(/^\s*/)?.[0] || '';
      const trailing = orig.match(/\s*$/)?.[0] || '';
      const nextVal = `${leading}${translated}${trailing}`;
      if (node.nodeValue !== nextVal) {
        node.nodeValue = nextVal;
      }
    }
  });
};

let isApplyingDomTranslation = false;
let pendingDomTranslationLang = null;
let lastFailureToastAt = 0;

const notifyTranslationUnavailable = () => {
  const now = Date.now();
  if (now - lastFailureToastAt > 4000) {
    lastFailureToastAt = now;
    console.warn('[AutoTranslate] Translation unavailable, try again');
  }
};

const applyDomTranslation = async (langCode) => {
  if (typeof document === 'undefined' || !document.body) return;

  if (isApplyingDomTranslation) {
    pendingDomTranslationLang = langCode;
    return;
  }

  isApplyingDomTranslation = true;
  let currentLang = langCode;
  let pass = 0;
  const MAX_RESCAN_PASSES = 5;

  try {
    while (currentLang && pass < MAX_RESCAN_PASSES) {
      pass++;
      pendingDomTranslationLang = null;

      const nodes = collectTranslatableTextNodes();

      if (currentLang === 'en') {
        nodes.forEach((node) => {
          const orig = originalTextMap.get(node);
          if (typeof orig === 'string' && node.nodeValue !== orig) {
            node.nodeValue = orig;
          }
        });
      } else {
        loadPersistedCache(currentLang);

        const uniqueMissing = [];
        const seenMissing = new Set();

        nodes.forEach((node) => {
          const orig = originalTextMap.get(node) ?? node.nodeValue;
          const trimmed = orig.trim();
          const key = getCacheKey(currentLang, trimmed);
          if (!translationCache.has(key) && !seenMissing.has(trimmed)) {
            seenMissing.add(trimmed);
            uniqueMissing.push(trimmed);
          }
        });

        applyCachedTranslationsToNodes(nodes, currentLang);

        if (uniqueMissing.length > 0) {
          const BATCH_SIZE = 20;
          const CHUNK_CONCURRENCY = 4;
          const chunks = [];
          for (let i = 0; i < uniqueMissing.length; i += BATCH_SIZE) {
            chunks.push(uniqueMissing.slice(i, i + BATCH_SIZE));
          }

          let addedCount = 0;
          let hadFailure = false;
          let nextChunkIdx = 0;

          const runWorker = async () => {
            while (nextChunkIdx < chunks.length) {
              if (pendingDomTranslationLang && pendingDomTranslationLang !== currentLang) {
                break;
              }
              const chunkIdx = nextChunkIdx++;
              const chunk = chunks[chunkIdx];
              try {
                const translatedChunk = await translateTexts(chunk, currentLang);
                if (!Array.isArray(translatedChunk)) {
                  hadFailure = true;
                  continue;
                }

                let chunkSaved = 0;
                chunk.forEach((src, idx) => {
                  const tr = translatedChunk[idx];
                  if (typeof tr === 'string' && tr.trim()) {
                    translationCache.set(getCacheKey(currentLang, src), tr.trim());
                    chunkSaved++;
                    addedCount++;
                  }
                });

                if (chunkSaved > 0 && (!pendingDomTranslationLang || pendingDomTranslationLang === currentLang)) {
                  // Apply immediately so the user sees text translate progressively
                  applyCachedTranslationsToNodes(collectTranslatableTextNodes(), currentLang);
                }
                if (chunkSaved < chunk.length) {
                  hadFailure = true;
                }
              } catch (err) {
                hadFailure = true;
                console.error('[AutoTranslate] Unexpected batch translation error:', err);
              }
            }
          };

          await Promise.all(
            Array.from({ length: Math.min(CHUNK_CONCURRENCY, chunks.length) }, runWorker)
          );

          if (addedCount > 0) {
            savePersistedCache(currentLang);
          }

          if (hadFailure) {
            notifyTranslationUnavailable();
          }
        }
      }

      if (pendingDomTranslationLang) {
        currentLang = pendingDomTranslationLang;
        pendingDomTranslationLang = null;
      } else {
        break;
      }
    }
  } finally {
    isApplyingDomTranslation = false;
  }
};

export const AutoTranslate = ({ variant = 'pill' }) => {
  const [selectedLang, setSelectedLang] = useState(() => {
    try {
      return localStorage.getItem('vendora_selected_lang') || 'en';
    } catch {
      return 'en';
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);
  const activeLangRef = useRef(selectedLang);
  activeLangRef.current = selectedLang;

  useEffect(() => {
    // 1. Apply active language if not English (wait briefly for initial React paint)
    let initialTimer = null;
    if (activeLangRef.current && activeLangRef.current !== 'en') {
      initialTimer = setTimeout(() => {
        applyDomTranslation(activeLangRef.current);
      }, 250);
    }

    // 2. Re-translate newly mounted React nodes (including late-loaded products during active scans)
    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (activeLangRef.current === 'en') return;
      if (isApplyingDomTranslation) {
        pendingDomTranslationLang = activeLangRef.current;
        return;
      }
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        applyDomTranslation(activeLangRef.current);
      }, 300);
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      observer.disconnect();
      if (initialTimer) clearTimeout(initialTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelectLanguage = async (langCode) => {
    setSelectedLang(langCode);
    activeLangRef.current = langCode;
    setIsOpen(false);
    setSearchQuery('');

    try {
      localStorage.setItem('vendora_selected_lang', langCode);
      setIsTranslating(true);
      await applyDomTranslation(langCode);
    } finally {
      setIsTranslating(false);
    }
  };

  const activeLangObj = INDIAN_LANGUAGES.find((l) => l.code === selectedLang) || INDIAN_LANGUAGES[0];

  const filteredLanguages = INDIAN_LANGUAGES.filter(
    (lang) =>
      lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lang.native.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="translate-dropdown-container notranslate relative" ref={dropdownRef}>
      {/* Custom Styled Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
          variant === 'dark'
            ? 'px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white border border-white/20 shadow-2xs'
            : variant === 'navbar'
            ? 'h-8 sm:h-10 px-2.5 sm:px-3 rounded-[8px] sm:rounded-[10px] border border-gray-200/90 hover:border-black/30 bg-white hover:bg-gray-50/80 text-gray-800 shadow-sm active:scale-95'
            : 'px-3 py-1.5 rounded-full bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] hover:border-[#5B3DF5] shadow-2xs'
        }`}
        title="Change Platform Language (Indian Languages)"
        aria-label="Change Language"
      >
        {isTranslating ? (
          <Loader2 className={`w-3.5 h-3.5 animate-spin shrink-0 ${variant === 'navbar' ? 'text-[#2A160E]' : 'text-[#5B3DF5]'}`} />
        ) : (
          <Globe className={`w-3.5 h-3.5 shrink-0 ${variant === 'navbar' ? 'text-[#2A160E]' : 'text-[#5B3DF5]'}`} />
        )}
        <span className="font-bold tracking-tight hidden sm:inline">{activeLangObj.native}</span>
        <span className="font-bold tracking-tight uppercase sm:hidden">{activeLangObj.code}</span>
        <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu - 14 Languages with Search Filter & Smooth Scroll */}
      {isOpen && (
        <div
          className={`absolute right-0 top-full mt-2 w-64 rounded-2xl border shadow-2xl py-2 z-50 animate-fade-in text-xs ${
            variant === 'dark'
              ? 'bg-[#121422] border-white/20 text-white shadow-black/80'
              : 'bg-white border-[#E6E8F0] text-[#0F172A] shadow-xl'
          }`}
        >
          {/* Header & Quick Search */}
          <div className="px-3 pb-2 border-b border-slate-100 dark:border-white/10 space-y-1.5">
            <div
              className={`text-[10px] font-bold uppercase tracking-wider flex items-center justify-between ${
                variant === 'dark' ? 'text-slate-400' : 'text-[#94A3B8]'
              }`}
            >
              <span>Indian Languages (14)</span>
              <span className="text-[9px] lowercase font-normal">Auto-Translate</span>
            </div>
            <div className="relative">
              <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search language..."
                className={`w-full pl-7 pr-2.5 py-1 rounded-lg text-xs outline-none border transition-colors ${
                  variant === 'dark'
                    ? 'bg-white/5 border-white/15 text-white placeholder-slate-400 focus:border-[#CCFF00]'
                    : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-[#5B3DF5]'
                }`}
                autoFocus
              />
            </div>
          </div>

          {/* Languages List */}
          <div className="py-1 max-h-64 overflow-y-auto scrollbar-thin">
            {filteredLanguages.length > 0 ? (
              filteredLanguages.map((lang) => {
                const isSelected = selectedLang === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSelectLanguage(lang.code)}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? variant === 'dark'
                          ? 'bg-[#5B3DF5]/30 text-[#CCFF00] font-bold'
                          : 'bg-[#ECEBFE] text-[#5B3DF5] font-bold'
                        : variant === 'dark'
                        ? 'hover:bg-white/10 text-slate-200'
                        : 'hover:bg-slate-50 text-[#0F172A]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm">{lang.flag}</span>
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs leading-snug">{lang.native}</span>
                        <span className="text-[10px] text-slate-400 font-normal leading-none">{lang.name}</span>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className={`w-3.5 h-3.5 ${variant === 'dark' ? 'text-[#CCFF00]' : 'text-[#5B3DF5]'}`} />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-3 text-center text-slate-400 text-xs">
                No matching language
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AutoTranslate;
