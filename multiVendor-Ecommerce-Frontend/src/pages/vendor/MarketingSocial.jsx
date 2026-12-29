// src/pages/vendor/MarketingSocial.jsx
import React from 'react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Share2, MessageCircle, Megaphone } from 'lucide-react';

export const MarketingSocial = () => {
  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="pb-2 border-b border-stone-200/80">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
            <Megaphone className="w-3 h-3 text-amber-400" />
            Pillar 2 • Social Expansion
          </span>
        </div>
        <h1 className="text-lg sm:text-xl font-sans font-bold text-slate-900 tracking-tight">
          Marketing & Social Channels
        </h1>
        <p className="text-[11px] sm:text-xs font-sans text-slate-500 font-normal mt-0.5">
          Connect Meta Ads catalogs and WhatsApp VIP concierge broadcast channels.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-stone-200/90 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-slate-900 text-base">Meta Ads Catalog Sync</h3>
              <p className="text-xs text-slate-500">Sync verified inventory with Instagram & Facebook Shop</p>
            </div>
          </div>
          <Badge variant="success">Pixel & Catalog Active</Badge>
          <button
            type="button"
            className="w-full py-2.5 px-4 rounded-xl text-xs font-sans font-bold text-slate-800 bg-stone-100 hover:bg-stone-200 transition-all cursor-pointer active:scale-95"
          >
            Configure Audience Pixel
          </button>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-stone-200/90 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-slate-900 text-base">WhatsApp Concierge Link</h3>
              <p className="text-xs text-slate-500">Direct high-net-worth customer inquiries to client advisors</p>
            </div>
          </div>
          <Badge variant="success">Connected to +41 22 819 0000</Badge>
          <button
            type="button"
            className="w-full py-2.5 px-4 rounded-xl text-xs font-sans font-bold text-slate-800 bg-stone-100 hover:bg-stone-200 transition-all cursor-pointer active:scale-95"
          >
            Manage Concierge Webhook
          </button>
        </div>
      </div>
    </div>
  );
};

export default MarketingSocial;
