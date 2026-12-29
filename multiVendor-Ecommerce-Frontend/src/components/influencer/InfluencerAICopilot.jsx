// src/components/influencer/InfluencerAICopilot.jsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Sparkles,
  X,
  Send,
  Copy,
  Check,
  Bot,
  User,
  Zap,
  FileText,
  DollarSign,
  Share2,
  Languages,
  Video,
  ShoppingBag,
  RotateCcw,
  Maximize2,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import { useAppSelector } from '../../hooks/reduxHooks';
import { INDIAN_LANGUAGES } from '../../utils/language/AutoTranslate';
import { toast } from '../../context/ToastContext';

const DEFAULT_PRODUCTS = [
  { id: 'p1', title: 'Prada Handcrafted Bag', price: 14990, commissionRate: 18, category: 'Luxury Bags' },
  { id: 'p2', title: 'Air Zoom Pegasus Sneaker', price: 9499, commissionRate: 18, category: 'Footwear' },
  { id: 'p3', title: 'Minimalist Chrono Watch', price: 8250, commissionRate: 18, category: 'Accessories' },
  { id: 'p4', title: 'Pure Silk Banarasi Saree', price: 18500, commissionRate: 20, category: 'Ethnic Wear' },
  { id: 'p5', title: 'Rose Gold Solitaire Pendant', price: 12200, commissionRate: 18, category: 'Jewelry' },
  { id: 'p6', title: 'Organic Glow Face Serum', price: 2499, commissionRate: 25, category: 'Beauty & Skincare' },
];

export const InfluencerAICopilot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState('hi');
  const [selectedProduct, setSelectedProduct] = useState(DEFAULT_PRODUCTS[0]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [teleprompterScript, setTeleprompterScript] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Redux profile & products
  const profile = useAppSelector((state) => state.influencer?.profile);
  const reduxProducts = useAppSelector((state) => state.influencer?.products);

  const catalogProducts = useMemo(() => {
    if (Array.isArray(reduxProducts) && reduxProducts.length > 0) {
      return reduxProducts.map((p) => ({
        id: p._id || p.id,
        title: p.title || p.name || 'Featured Product',
        price: p.salePrice || p.price || p.mrp || 4999,
        commissionRate: p.commissionRate || p.influencerCommissionPercent || 18,
        category: p.category || 'Luxury Goods',
      }));
    }
    return DEFAULT_PRODUCTS;
  }, [reduxProducts]);

  const couponCode = profile?.couponCode || 'CREATOR20';
  const referralCode = profile?.referralCode || 'INF4B137639';
  const creatorName = profile?.name ? profile.name.split(' ')[0] : 'Creator';

  // Listen to global open event (e.g. from product cards clicking "AI Script")
  useEffect(() => {
    const handleOpenAI = (e) => {
      setIsOpen(true);
      if (e.detail?.product) {
        const prodTitle = typeof e.detail.product === 'string' ? e.detail.product : e.detail.product.title;
        const found = catalogProducts.find((p) => p.title.toLowerCase() === prodTitle.toLowerCase());
        const prodToSet = found || {
          id: e.detail.product?.id || 'custom',
          title: prodTitle,
          price: e.detail.product?.price || 12999,
          commissionRate: e.detail.product?.commissionRate || 18,
          category: e.detail.product?.category || 'Luxury',
        };
        setSelectedProduct(prodToSet);

        // Auto trigger script task for this product
        setTimeout(() => {
          generateScriptForProduct(prodToSet, selectedLang, 'viral_hook');
        }, 300);
      }
    };

    window.addEventListener('open-influencer-ai', handleOpenAI);
    return () => window.removeEventListener('open-influencer-ai', handleOpenAI);
  }, [catalogProducts, selectedLang]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Focus input when sidebar opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isOpen]);

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    toast.success('Script copied to clipboard!');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getLanguageName = (code) => {
    const item = INDIAN_LANGUAGES.find((l) => l.code === code);
    return item ? `${item.name} (${item.native})` : 'English';
  };

  // Generator engine for multi-language scripts & creator tasks
  const generateScriptContent = (product, langCode, taskType) => {
    const pName = product?.title || 'Featured Product';
    const price = product?.price || 9999;
    const commRate = product?.commissionRate || 18;
    const commEarn = Math.round((price * commRate) / 100);
    const cleanTag = pName.replace(/[^a-zA-Z0-9]/g, '');

    if (taskType === 'commission_calc') {
      return `Earnings Breakdown for ${pName}:\n\n` +
        `• Retail Price: ₹${price.toLocaleString('en-IN')}\n` +
        `• Your Commission Rate: ${commRate}% (Gold Tier)\n` +
        `• You Earn Per Sale: ₹${commEarn.toLocaleString('en-IN')}\n\n` +
        `Scale Projections:\n` +
        `• 10 Sales = ₹${(commEarn * 10).toLocaleString('en-IN')}\n` +
        `• 50 Sales = ₹${(commEarn * 50).toLocaleString('en-IN')}\n` +
        `• 100 Sales = ₹${(commEarn * 100).toLocaleString('en-IN')}\n\n` +
        `Lifetime Royalty: Every customer buying via your link is permanently attributed to your ID. Auto-payouts clear every Friday directly to UPI.`;
    }

    if (taskType === 'brand_pitch') {
      return `Brand Collaboration Pitch for ${pName}:\n\n` +
        `Subject: Paid Partnership Proposal - ${creatorName} x ${product?.category || 'Luxury'}\n\n` +
        `Hi Team,\n\n` +
        `I love your ${pName} on Everkart! My audience of verified shoppers is deeply interested in curated luxury and high-quality finds.\n\n` +
        `Deliverables Offered:\n` +
        `• 1x High-Def 4K Instagram Reel (30s styling & unboxing)\n` +
        `• 2x Story Link Stickers with custom promo code '${couponCode}'\n` +
        `• Pinned comment with direct buy attribution\n\n` +
        `Let me know if you would like me to review a sample and begin production!\n\n` +
        `Best regards,\n${creatorName}`;
    }

    if (taskType === 'captions_hashtags') {
      return `High-Converting Caption & Hashtags for ${pName}:\n\n` +
        `Obsessed with this aesthetic find! If you've been looking to elevate your daily style, this craftsmanship is 10/10.\n\n` +
        `HOW TO BUY:\n` +
        `Tap the link sticker in my story or click the link in bio to shop directly!\n` +
        `Use code '${couponCode}' at checkout for 20% OFF!\n\n` +
        `#${cleanTag} #LuxuryLifestyle #StyleInspo #EverkartFinds #OOTDIndia #CreatorPick`;
    }

    if (taskType === 'unboxing') {
      return `[TELEPROMPTER SCRIPT - UNBOXING (30s)]\n\n` +
        `[00-05s - Cut to delivery box arriving]\n` +
        `"Guys, my Everkart luxury order just arrived in 48 hours, and you need to see what's inside!"\n\n` +
        `[05-15s - Unwrapping packaging & close-up macro shots]\n` +
        `"Look at the detailing on this ${pName}. The weight, the finish, and the premium texture feel incredible."\n\n` +
        `[15-25s - Testing / wearing]\n` +
        `"It retails at ₹${price.toLocaleString('en-IN')}, but with my exclusive discount coupon '${couponCode}', you get an instant 20% discount!"\n\n` +
        `[25-30s - Call to action]\n` +
        `"Click the link sticker right here before stock sells out!"`;
    }

    // Default: 15s Viral Reel Hook (Multi-lingual support)
    switch (langCode) {
      case 'hi':
        return `[15s वायरल रील स्क्रिप्ट - ${pName}]\n\n` +
          `[00-03s - हुक]\n` +
          `"क्या आप भी प्रीमियम ${pName} ढूंढ रहे हैं बिना ओवरप्राइस दिए?"\n\n` +
          `[04-10s - वैल्यू]\n` +
          `"Everkart पर मुझे यह लक्ज़री पीस मिला! क्वालिटी 10/10 है और फिनिशिंग एकदम रॉयल है।"\n\n` +
          `[11-15s - कॉल टू एक्शन]\n` +
          `"मेरे बायो लिंक पर क्लिक करें और कोड '${couponCode}' यूज़ करके 20% ऑफ पाएं!"`;
      case 'gu':
        return `[15s વાયરલ રીલ સ્ક્રિપ્ટ - ${pName}]\n\n` +
          `[00-03s - હૂક]\n` +
          `"જો તમે બેસ્ટ લક્ઝરી ${pName} શોધી રહ્યા છો, તો આ ચોક્કસ જુઓ!"\n\n` +
          `[04-10s - મૂલ્ય]\n` +
          `"આની ગુણવત્તા ખરેખર શાનદાર છે. પ્રીમિયમ લુક અને બેસ્ટ ક્રાફ્ટમેનશિપ!"\n\n` +
          `[11-15s - કૉલ ટુ એક્શન]\n` +
          `"બાયો લિંક પર ક્લિક કરો અને કૂપન '${couponCode}' સાથે 20% છૂટ મેળવો!"`;
      default:
        return `[15s VIRAL REEL HOOK - ${pName}]\n\n` +
          `[00-03s - Fast Hook]\n` +
          `"Stop scrolling if you've been looking for the perfect ${pName}!"\n\n` +
          `[04-10s - Visual Proof]\n` +
          `"This luxury find on Everkart has the most incredible build quality and aesthetic finish."\n\n` +
          `[11-15s - Call to Action]\n` +
          `"Tap the link in my bio and use my coupon code '${couponCode}' for 20% off today!"`;
    }
  };

  const generateScriptForProduct = (prod, lang, task) => {
    setIsTyping(true);
    setTimeout(() => {
      const script = generateScriptContent(prod, lang, task);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: 'ai',
          product: prod.title,
          lang: getLanguageName(lang),
          task,
          text: script,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsTyping(false);
    }, 450);
  };

  const handleTaskClick = (taskType) => {
    generateScriptForProduct(selectedProduct, selectedLang, taskType);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    const query = inputValue.trim();
    if (!query || isTyping) return;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        sender: 'user',
        text: query,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setInputValue('');
    setIsTyping(true);

    setTimeout(() => {
      const lower = query.toLowerCase();
      let botResponse = '';

      if (lower.includes('calc') || lower.includes('earn') || lower.includes('commission') || lower.includes('money')) {
        botResponse = generateScriptContent(selectedProduct, selectedLang, 'commission_calc');
      } else if (lower.includes('unboxing') || lower.includes('review')) {
        botResponse = generateScriptContent(selectedProduct, selectedLang, 'unboxing');
      } else if (lower.includes('caption') || lower.includes('tag') || lower.includes('hashtag')) {
        botResponse = generateScriptContent(selectedProduct, selectedLang, 'captions_hashtags');
      } else if (lower.includes('pitch') || lower.includes('collab') || lower.includes('brand')) {
        botResponse = generateScriptContent(selectedProduct, selectedLang, 'brand_pitch');
      } else {
        botResponse = `Creator Tips for "${selectedProduct.title}":\n\n` +
          `• Hook Strategy: Start with a 3-second macro visual showing the texture or luxury packaging.\n` +
          `• Discount Callout: Remind viewers to use your code '${couponCode}' for 20% off.\n` +
          `• Permanent Royalty: Every follower who buys is bound to you forever!\n\n` +
          `Would you like me to generate a 15s reel script, an unboxing flow, or translate this into ${getLanguageName(selectedLang)}?`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: botResponse,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsTyping(false);
    }, 500);
  };

  const handleClearChat = () => {
    setMessages([]);
    toast.info('Chat cleared');
  };

  return (
    <>
      {/* 1. FLOATING CIRCULAR AI BUTTON */}
      <div className="fixed bottom-6 right-6 z-40 sm:bottom-8 sm:right-8 group">
        <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-rose-500 via-[#FA2D48] to-rose-600 blur-sm opacity-70 group-hover:opacity-100 transition duration-500 animate-pulse pointer-events-none" />

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Open Creator AI Assistant"
          className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-tr from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-[0_12px_28px_rgba(250,45,72,0.45)] flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-300 border-2 border-white/90 cursor-pointer focus:outline-none"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-white transition-transform duration-300 rotate-90 group-hover:rotate-0" />
          ) : (
            <div className="relative flex items-center justify-center">
              <Bot className="w-7 h-7 sm:w-8 sm:h-8 text-white transition-transform duration-200 group-hover:scale-110" />
              <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-white text-[#FA2D48] flex items-center justify-center shadow-xs">
                <Sparkles className="w-2.5 h-2.5 fill-[#FA2D48]" />
              </div>
            </div>
          )}
        </button>

        {!isOpen && (
          <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-2 group-hover:translate-x-0 hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-white/10 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Script & Creator Assistant</span>
          </div>
        )}
      </div>

      {/* 2. BACKDROP OVERLAY */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-40 transition-opacity duration-300"
        />
      )}

      {/* 3. CLEAN & MINIMAL SLIDE-OVER AI SIDEBAR */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[440px] max-w-full z-50 bg-white shadow-2xl flex flex-col border-l border-slate-200 transition-transform duration-300 ease-out transform ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Simple, Clean White Header */}
        <div className="h-16 px-4 bg-white border-b border-slate-100 flex items-center justify-between shrink-0 font-sans">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FA2D48] to-[#FF546F] flex items-center justify-center text-white shadow-xs">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-slate-900 leading-none">Everkart AI</h3>
                <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
              </div>
              <p className="text-[10.5px] text-slate-500 mt-0.5 font-medium">Creator Script & Pitch Helper</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Minimal Language Dropdown Pill */}
            <div className="relative">
              <select
                value={selectedLang}
                onChange={(e) => {
                  setSelectedLang(e.target.value);
                  toast.success(`Language set to ${getLanguageName(e.target.value)}`);
                }}
                className="appearance-none pl-2 pr-6 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg outline-none cursor-pointer border border-transparent transition-colors"
                title="Change Script Language"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-slate-500 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Clear Chat */}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                title="Clear Chat"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

            {/* Close */}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title="Close"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Minimal Context Bar (Product Switcher Pill) */}
        <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 shrink-0">Product:</span>
            <button
              type="button"
              onClick={() => setShowProductPicker(!showProductPicker)}
              className="font-bold text-slate-800 hover:text-[#FA2D48] truncate inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span className="truncate">{selectedProduct.title}</span>
              <ChevronDown className="w-3 h-3 shrink-0 text-slate-400" />
            </button>
          </div>
          <span className="text-[11px] font-black text-[#FA2D48] font-mono shrink-0 ml-2">
            {selectedProduct.commissionRate}% Comm
          </span>
        </div>

        {/* Compact Product Dropdown (if toggled) */}
        {showProductPicker && (
          <div className="p-2 bg-white border-b border-slate-200 max-h-48 overflow-y-auto space-y-1 animate-in fade-in shrink-0">
            {catalogProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedProduct(p);
                  setShowProductPicker(false);
                  toast.info(`Target product set to "${p.title}"`);
                }}
                className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                  selectedProduct.id === p.id ? 'bg-rose-50 text-[#FA2D48] font-bold' : 'hover:bg-slate-50 text-slate-700 font-medium'
                }`}
              >
                <span className="truncate">{p.title}</span>
                <span className="font-mono text-[11px] shrink-0 font-bold">₹{p.price.toLocaleString('en-IN')}</span>
              </button>
            ))}
          </div>
        )}

        {/* Chat Messages Feed or Clean Empty State */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/40">
          {messages.length === 0 ? (
            /* Clean, Simple Starter Cards */
            <div className="h-full flex flex-col justify-center items-center text-center p-4 space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#FA2D48] to-[#FF546F] text-white flex items-center justify-center shadow-md shadow-rose-500/20">
                <Sparkles className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900">Hey, {creatorName}!</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  What would you like to create for <strong>{selectedProduct.title}</strong>?
                </p>
              </div>

              {/* 4 Clean Quick Starter Actions */}
              <div className="grid grid-cols-2 gap-2.5 w-full max-w-xs">
                <button
                  type="button"
                  onClick={() => handleTaskClick('viral_hook')}
                  className="p-3 rounded-2xl bg-white border border-slate-200/90 hover:border-[#FA2D48] shadow-2xs hover:shadow-xs transition-all text-left space-y-1 cursor-pointer group"
                >
                  <Zap className="w-4 h-4 text-[#FA2D48]" />
                  <div className="text-xs font-bold text-slate-900 group-hover:text-[#FA2D48]">15s Viral Reel</div>
                  <div className="text-[10px] text-slate-400">Short-form hook script</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleTaskClick('unboxing')}
                  className="p-3 rounded-2xl bg-white border border-slate-200/90 hover:border-[#FA2D48] shadow-2xs hover:shadow-xs transition-all text-left space-y-1 cursor-pointer group"
                >
                  <Video className="w-4 h-4 text-slate-700" />
                  <div className="text-xs font-bold text-slate-900 group-hover:text-[#FA2D48]">Unboxing Flow</div>
                  <div className="text-[10px] text-slate-400">Step-by-step review</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleTaskClick('captions_hashtags')}
                  className="p-3 rounded-2xl bg-white border border-slate-200/90 hover:border-[#FA2D48] shadow-2xs hover:shadow-xs transition-all text-left space-y-1 cursor-pointer group"
                >
                  <FileText className="w-4 h-4 text-amber-600" />
                  <div className="text-xs font-bold text-slate-900 group-hover:text-[#FA2D48]">Viral Captions</div>
                  <div className="text-[10px] text-slate-400">High-CTR bio copy</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleTaskClick('commission_calc')}
                  className="p-3 rounded-2xl bg-white border border-slate-200/90 hover:border-[#FA2D48] shadow-2xs hover:shadow-xs transition-all text-left space-y-1 cursor-pointer group"
                >
                  <DollarSign className="w-4 h-4 text-[#FA2D48]" />
                  <div className="text-xs font-bold text-slate-900 group-hover:text-[#FA2D48]">Calculate Payout</div>
                  <div className="text-[10px] text-slate-400">Earnings projections</div>
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isAI = msg.sender === 'ai';
              return (
                <div
                  key={msg.id || index}
                  className={`flex gap-2.5 ${isAI ? 'justify-start' : 'justify-end'}`}
                >
                  {isAI && (
                    <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#FA2D48] to-[#FF546F] text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed space-y-2 ${
                      isAI
                        ? 'bg-white border border-slate-200/90 text-slate-800 shadow-2xs'
                        : 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white font-medium shadow-xs'
                    }`}
                  >
                    {/* Body text with clean formatting */}
                    <div className="whitespace-pre-wrap break-words leading-relaxed font-sans">
                      {msg.text}
                    </div>

                    {/* Clean Action Buttons: Copy & Teleprompter */}
                    {isAI && (
                      <div className="pt-2 flex items-center gap-1.5 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.text, index)}
                          className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {copiedIndex === index ? <Check className="w-3 h-3 text-[#FA2D48]" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedIndex === index ? 'Copied' : 'Copy'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setTeleprompterScript(msg.text)}
                          className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold text-[#FA2D48] bg-rose-50 hover:bg-rose-100 flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Teleprompter</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex gap-2.5 justify-start items-center">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#FA2D48] to-[#FF546F] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl px-3 py-2 shadow-2xs flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FA2D48] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
                <span className="text-[11px] text-slate-500 font-medium ml-1">Writing script...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Task Pills (Above Input, Minimal & Compact) */}
        {messages.length > 0 && (
          <div className="px-3 py-1.5 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
            <button
              type="button"
              onClick={() => handleTaskClick('viral_hook')}
              className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-rose-50 text-[#FA2D48] hover:bg-rose-100 whitespace-nowrap cursor-pointer transition-colors"
            >
              15s Reel
            </button>
            <button
              type="button"
              onClick={() => handleTaskClick('unboxing')}
              className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap cursor-pointer transition-colors"
            >
              Unboxing
            </button>
            <button
              type="button"
              onClick={() => handleTaskClick('captions_hashtags')}
              className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap cursor-pointer transition-colors"
            >
              Captions
            </button>
            <button
              type="button"
              onClick={() => handleTaskClick('commission_calc')}
              className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap cursor-pointer transition-colors"
            >
              Payout
            </button>
          </div>
        )}

        {/* Clean, Modern Chat Input Bar */}
        <div className="p-3 bg-white border-t border-slate-100 shrink-0">
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask anything or request a script..."
              className="flex-1 px-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:border-[#FA2D48] focus:bg-white focus:outline-none transition-all placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white flex items-center justify-center shadow-sm shadow-rose-500/25 active:scale-95 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* 4. FULL-SCREEN TELEPROMPTER MODAL */}
      {teleprompterScript && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col p-4 sm:p-8 animate-in fade-in duration-200 text-white font-sans">
          <div className="flex items-center justify-between pb-4 border-b border-white/10 max-w-4xl mx-auto w-full">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <h2 className="text-base sm:text-lg font-bold tracking-tight">Teleprompter Recording Mode</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(teleprompterScript, 999)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => setTeleprompterScript(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 max-w-2xl mx-auto w-full overflow-y-auto py-8 flex items-center justify-center">
            <div className="text-lg sm:text-2xl font-bold leading-relaxed text-center text-slate-100 whitespace-pre-wrap select-text">
              {teleprompterScript}
            </div>
          </div>

          <div className="text-center text-xs text-slate-400 pb-2">
            Tip: Prop your phone near your camera lens and read naturally!
          </div>
        </div>
      )}
    </>
  );
};

export default InfluencerAICopilot;
