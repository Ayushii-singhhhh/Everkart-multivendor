import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2 } from 'lucide-react';

export const GiftGuideCommunitySection = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSent, setNewsletterSent] = useState(false);

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSent(true);
    setNewsletterEmail('');
  };

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Gift Guide with Autoplaying Video */}
        <div className="lg:col-span-5 bg-[#F2EDE4] rounded-2xl p-7 sm:p-8 flex flex-col sm:flex-row items-center gap-6 border border-[#E4DDD1] shadow-sm">
          <div className="w-28 sm:w-36 aspect-square shrink-0 rounded-2xl overflow-hidden bg-black shadow-lg relative border border-[#D4AF37]/30">
            <video
              src="/images/luxury/gift_video.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-2 text-center sm:text-left flex-1">
            <h3 className="font-sans text-2xl font-bold text-[#131A2E]">
              Gift Guide
            </h3>
            <p className="text-xs text-[#6B655D] leading-relaxed">
              From birthdays to anniversaries, find the perfect piece for every celebration.
            </p>
            <div className="pt-2">
              <Link
                to="/gift-guide"
                className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#131A2E] hover:text-[#FF5A00] inline-flex items-center gap-1.5 transition-colors"
              >
                <span>EXPLORE GIFT GUIDE</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Join Our Community */}
        <div className="lg:col-span-7 bg-[#131A2E] text-white rounded-2xl p-7 sm:p-10 flex flex-col justify-between space-y-6 shadow-md relative overflow-hidden">
          <div className="absolute top-2 right-4 w-32 h-16 rounded-full bg-white/[0.04] pointer-events-none" />
          <div className="absolute bottom-2 right-20 w-40 h-20 rounded-full bg-white/[0.04] pointer-events-none" />

          <div className="space-y-2 relative z-10">
            <h3 className="font-sans text-2xl sm:text-3xl font-bold text-[#F5F7FB]">
              Join Our Community
            </h3>
            <p className="text-xs text-[#D1C9BE] leading-relaxed max-w-md">
              Be the first to know about new arrivals, exclusive offers, and special events.
            </p>
          </div>

          <div className="relative z-10 space-y-4">
            {newsletterSent ? (
              <div className="flex items-center gap-2 p-3 bg-white/10 rounded border border-[#D4AF37]/40 text-[#EADEC9] text-xs">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
                <span>Thank you for joining our exclusive community.</span>
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex flex-col sm:flex-row gap-2.5 max-w-md"
              >
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  className="flex-1 px-4 py-2.5 text-xs bg-white text-gray-900 placeholder:text-gray-400 rounded-lg border border-transparent focus:outline-none focus:ring-2 focus:ring-[#FF5A00]"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#FF5A00] hover:bg-[#E04F00] text-white text-[11px] font-bold tracking-[0.18em] uppercase rounded-lg transition-colors shrink-0 cursor-pointer shadow-sm"
                >
                  SUBSCRIBE
                </button>
              </form>
            )}

            <div className="flex flex-wrap items-center gap-4 text-[10px] text-[#D1C9BE] tracking-wider uppercase pt-1">
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-[#22B8E6]" /> EXCLUSIVE OFFERS
              </span>
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-[#22B8E6]" /> NEW ARRIVALS
              </span>
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-[#22B8E6]" /> VIP PREVIEWS
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default GiftGuideCommunitySection;
