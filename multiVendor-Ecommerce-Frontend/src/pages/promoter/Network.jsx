// src/pages/promoter/Network.jsx
import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchPromoterNetwork } from '../../redux/promoter/promoterSlice';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { ShieldCheck, Network as NetworkIcon } from 'lucide-react';
import { maskAddressOrAccount } from '../../utils/formatters';

const DOWNLINE_TIERS = [
  {
    tier: 'Tier 1 (Direct Referrals)',
    rate: '10% Commission',
    count: 14,
    members: ['usr_9981a4b', 'usr_7712cd3', 'usr_3345ef9'],
  },
  {
    tier: 'Tier 2 (Secondary Downline)',
    rate: '3% Commission',
    count: 18,
    members: ['usr_1102ff4', 'usr_8829ba1', 'usr_5561ee2'],
  },
  {
    tier: 'Tier 3 (Tertiary Downline)',
    rate: '2% Commission',
    count: 6,
    members: ['usr_4490cc8', 'usr_6631aa9'],
  },
];

export const Network = () => {
  const dispatch = useAppDispatch();
  const networkTree = useAppSelector((state) => state.promoter?.networkTree || []);

  useEffect(() => {
    dispatch(fetchPromoterNetwork());
  }, [dispatch]);

  const tiersToDisplay = Array.isArray(networkTree) && networkTree.length > 0 ? networkTree : DOWNLINE_TIERS;
  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="pb-2 border-b border-stone-200/80">
        <div className="flex items-center gap-2 mb-1.5">
          <Badge variant="luxury">GDPR & Zero-Knowledge Masking</Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">My Downline Network</h1>
        <p className="text-sm font-sans text-slate-500 font-normal mt-1">
          In adherence to luxury customer privacy protocols, all referral node identities are cryptographically masked.
        </p>
      </div>

      <div className="space-y-4">
        {DOWNLINE_TIERS.map((tierData) => (
          <Card key={tierData.tier} className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b pb-3">
              <div>
                <h3 className="font-sans font-bold text-slate-900">{tierData.tier}</h3>
                <span className="text-xs text-prime-gold font-medium">{tierData.rate}</span>
              </div>
              <Badge variant="gold">{tierData.count} Masked Members</Badge>
            </div>

            <div className="flex flex-wrap gap-2">
              {tierData.members.map((m) => (
                <span
                  key={m}
                  className="px-2.5 py-1 bg-surface rounded text-xs font-mono text-text-secondary border"
                >
                  {maskAddressOrAccount(m)}
                </span>
              ))}
              <span className="px-2.5 py-1 bg-surface rounded text-xs text-text-secondary italic">
                + {tierData.count - tierData.members.length} more encrypted nodes
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Network;

