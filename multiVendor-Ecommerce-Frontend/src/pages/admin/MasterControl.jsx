// src/pages/admin/MasterControl.jsx
import React from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { toggleKillSwitchLocally } from '../../redux/admin/adminSlice';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { ShieldAlert, AlertTriangle, Power } from 'lucide-react';

export const MasterControl = () => {
  const dispatch = useAppDispatch();
  const killSwitches = useAppSelector((state) => state.admin.killSwitches);

  const handleToggle = (key) => {
    dispatch(toggleKillSwitchLocally(key));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-rose-900 text-rose-100">
              <ShieldAlert className="w-3 h-3 text-rose-400" />
              Pillar 5 • Super Admin Master Control
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-semibold tracking-wide bg-amber-50 text-amber-900 border border-amber-200">
              Command Level Authorization
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Master Circuit Breakers & Kill-Switches
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Real-time platform emergency overrides, global payment freezes, and automated anti-fraud triggers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
        <div className={`bg-white rounded-2xl p-6 border shadow-xs space-y-4 ${killSwitches.antiFraudEngine ? 'border-emerald-200' : 'border-rose-300'}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Anti-Fraud Engine
            </span>
            <Badge variant={killSwitches.antiFraudEngine ? 'success' : 'error'}>
              {killSwitches.antiFraudEngine ? 'ARMED' : 'DISABLED'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Monitors Sybil attacks, duplicate unboxing video hashes, and anomalous click attribution across all channels.
          </p>
          <button
            type="button"
            onClick={() => handleToggle('antiFraudEngine')}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-sans font-bold transition-all active:scale-95 cursor-pointer ${
              killSwitches.antiFraudEngine
                ? 'bg-stone-100 hover:bg-stone-200 text-slate-700'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {killSwitches.antiFraudEngine ? 'Suspend Engine' : 'Arm Engine'}
          </button>
        </div>

        <div className={`bg-white rounded-2xl p-6 border shadow-xs space-y-4 ${killSwitches.emergencyPayoutPause ? 'border-rose-300' : 'border-stone-200/90'}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Emergency Payout Pause
            </span>
            <Badge variant={killSwitches.emergencyPayoutPause ? 'error' : 'default'}>
              {killSwitches.emergencyPayoutPause ? 'PAUSED' : 'NORMAL'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Instantly freeze all outward wire settlements and escrow releases across all vendor accounts.
          </p>
          <button
            type="button"
            onClick={() => handleToggle('emergencyPayoutPause')}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-sans font-bold transition-all active:scale-95 cursor-pointer ${
              killSwitches.emergencyPayoutPause
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-rose-600 hover:bg-rose-700 text-white'
            }`}
          >
            {killSwitches.emergencyPayoutPause ? 'Resume Outward Payouts' : 'Trigger Global Pause'}
          </button>
        </div>

        <div className={`bg-white rounded-2xl p-6 border shadow-xs space-y-4 ${killSwitches.newRegistrationLock ? 'border-rose-300' : 'border-stone-200/90'}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Registration Gate Lock
            </span>
            <Badge variant={killSwitches.newRegistrationLock ? 'error' : 'default'}>
              {killSwitches.newRegistrationLock ? 'LOCKED' : 'OPEN'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Restricts new vendor and promoter signups strictly to invite-only VIP whitelist tokens.
          </p>
          <button
            type="button"
            onClick={() => handleToggle('newRegistrationLock')}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-sans font-bold transition-all active:scale-95 cursor-pointer ${
              killSwitches.newRegistrationLock
                ? 'bg-slate-900 hover:bg-black text-white'
                : 'bg-stone-100 hover:bg-stone-200 text-slate-700'
            }`}
          >
            {killSwitches.newRegistrationLock ? 'Unlock Registrations' : 'Lock to Whitelist'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MasterControl;
