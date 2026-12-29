// src/components/layout/Footer.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import EverkartLogo from '../common/EverkartLogo';
import {
  Sparkles,
  Store,
  Users,
  ArrowRight,
  CheckCircle2,
  Mail,
  Phone,
  Clock,
} from 'lucide-react';

export const Footer = () => {
  const { openLoginModal } = useAuth();
  return (
    <footer className="bg-[#131A2E] mt-auto w-full relative z-10 text-slate-300 border-none">
      {/*
        ORGANIC WAVE TRANSITION (Background #F5F7FB -> Deep Navy #131A2E)
      */}
      <div className="w-full bg-[#F5F7FB] overflow-hidden leading-none -mb-px">
        <svg
          viewBox="0 0 1440 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-12 sm:h-16 lg:h-24 block"
          preserveAspectRatio="none"
        >
          <path
            d="M0,48 C360,68 650,24 950,30 C1180,35 1320,48 1440,48 L1440,120 L0,120 Z"
            fill="#131A2E"
          />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Column 1: Brand & Customer Access (Cols 1-4) */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex flex-col group leading-none">
              <EverkartLogo variant="light" size="lg" subtitle="Marketplace" />
            </Link>

            <p className="text-xs text-slate-300 leading-relaxed max-w-sm font-normal">
              Curated multi-vendor marketplace connecting verified ateliers, certified horology houses, and premier lifestyle brands under secure escrow covenants.
            </p>

            {/* Customer Quick Sign-in Box */}
            <div className="p-3.5 rounded-xl bg-[#1B243E] border border-[#2A3556] shadow-sm space-y-2 max-w-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#22B8E6]">
                  Client Portal
                </span>
                <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live Vault
                </span>
              </div>
              <button
                type="button"
                onClick={openLoginModal}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#FF5A00] hover:bg-[#E04F00] text-white transition-all text-sm font-semibold group shadow-xs cursor-pointer"
              >
                <span>Customer Sign In</span>
                <ArrowRight className="w-3.5 h-3.5 text-white group-hover:translate-x-1 transition-transform" />
              </button>
              <div className="flex items-center justify-between text-xs pt-1 px-1 text-slate-300">
                <button
                  type="button"
                  onClick={openLoginModal}
                  className="hover:text-[#22B8E6] transition-colors font-medium cursor-pointer"
                >
                  Member Access
                </button>
                <span>•</span>
                <Link
                  to="/auth/forgot-password"
                  className="hover:text-[#22B8E6] transition-colors font-medium"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>
          </div>

          {/* Column 2: Partner Portals (Cols 5-7) */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#22B8E6] pb-1 border-b border-[#2A3556] inline-block">
                Partner & Role Portals
              </h4>
            </div>

            <div className="space-y-3">
              {/* Atelier & Vendor */}
              <div className="p-2.5 rounded-xl bg-[#1B243E] border border-[#2A3556] shadow-sm hover:border-[#22B8E6]/50 transition-all">
                <div className="flex items-center gap-2 font-bold text-xs text-white">
                  <Store className="w-3.5 h-3.5 text-[#FF5A00] flex-shrink-0" />
                  <span>Atelier & Vendor</span>
                </div>
                <div className="flex items-center gap-2 pl-5.5 text-[11px] mt-1 text-slate-300">
                  <Link
                    to="/auth/vendor/login"
                    className="hover:text-[#22B8E6] font-medium transition-colors"
                  >
                    Vendor Portal Sign In →
                  </Link>
                </div>
              </div>

              {/* Promoter Affiliate */}
              <div className="p-2.5 rounded-xl bg-[#1B243E] border border-[#2A3556] shadow-sm hover:border-[#22B8E6]/50 transition-all">
                <div className="flex items-center gap-2 font-bold text-xs text-white">
                  <Users className="w-3.5 h-3.5 text-[#22B8E6] flex-shrink-0" />
                  <span>Promoter Affiliate</span>
                </div>
                <div className="flex items-center gap-2 pl-5.5 text-[11px] mt-1 text-slate-300">
                  <Link
                    to="/auth/promoter/login"
                    className="hover:text-[#22B8E6] font-medium transition-colors"
                  >
                    Affiliate Terminal Sign In →
                  </Link>
                </div>
              </div>

              {/* Creator Studio */}
              <div className="p-2.5 rounded-xl bg-[#1B243E] border border-[#2A3556] shadow-sm hover:border-[#22B8E6]/50 transition-all">
                <div className="flex items-center gap-2 font-bold text-xs text-white">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF5A00] flex-shrink-0" />
                  <span>Creator Studio</span>
                </div>
                <div className="flex items-center gap-2 pl-5.5 text-[11px] mt-1 text-slate-300">
                  <Link
                    to="/influencer"
                    className="hover:text-[#22B8E6] font-medium transition-colors"
                  >
                    Explore Creator Hub &amp; Sign In →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Trust & Escrow Protocols (Cols 8-9) */}
          <div className="lg:col-span-2 space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#22B8E6] pb-1 border-b border-[#2A3556] inline-block">
                Trust Protocols
              </h4>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-300 font-normal">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22B8E6] flex-shrink-0 mt-0.5" />
                <span>15-Day Escrow Buffer</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22B8E6] flex-shrink-0 mt-0.5" />
                <span>360° Unboxing Video Dispute Engine</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22B8E6] flex-shrink-0 mt-0.5" />
                <span>VIP Founders Allocation Verification</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22B8E6] flex-shrink-0 mt-0.5" />
                <span>Authenticity Guarantee</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22B8E6] flex-shrink-0 mt-0.5" />
                <span>Multi-Signature Escrow Solvency</span>
              </li>
            </ul>
          </div>

          {/* Column 4: 24/7 VIP Concierge & Governance (Cols 10-12) */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#22B8E6] pb-1 border-b border-[#2A3556] inline-block">
                VIP Concierge
              </h4>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-normal">
              Every vendor passes strict KYC checks, authenticity audits, and regulatory underwriting prior to catalog publication.
            </p>

            {/* Dedicated Concierge Card */}
            <div className="p-3.5 rounded-xl bg-[#1B243E] border border-[#2A3556] shadow-sm space-y-2.5">
              <div className="flex items-center gap-2 text-white">
                <Clock className="w-4 h-4 text-[#FF5A00]" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  24/7 White-Glove Support
                </span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2 hover:text-white transition-colors">
                  <Mail className="w-3.5 h-3.5 text-[#22B8E6]" />
                  <a href="mailto:concierge@everkart.com" className="text-[11px] font-semibold text-slate-300 hover:text-white">
                    concierge@everkart.com
                  </a>
                </div>
                <div className="flex items-center gap-2 hover:text-white transition-colors">
                  <Phone className="w-3.5 h-3.5 text-[#22B8E6]" />
                  <span className="text-[11px] font-semibold text-slate-300">+91 1800-LUXE-VIP</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#2A3556] mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400 bg-[#0D1221] -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-5 rounded-b-2xl">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <p className="font-medium text-white">
              © {new Date().getFullYear()} Everkart. All rights reserved.
            </p>
            <span className="hidden sm:inline text-[#2A3556]">•</span>
            <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium">
              <Link to="/customer/categories?vertical=brands" className="hover:text-[#22B8E6] transition-colors">
                Authenticity
              </Link>
              <span>•</span>
              <Link to="/customer/categories?vertical=apparel" className="hover:text-[#22B8E6] transition-colors">
                Escrow Terms
              </Link>
              <span>•</span>
              <Link to="/customer/categories?vertical=watches" className="hover:text-[#22B8E6] transition-colors">
                Privacy
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-wider text-[#22B8E6] font-semibold">
            <span>Everkart</span>
            <span className="text-[#2A3556]">•</span>
            <span>Escrow Certified</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
