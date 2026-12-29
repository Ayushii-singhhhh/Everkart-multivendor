// src/pages/influencer/RateCard.jsx
import React, { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { updateLocalRateCard } from '../../redux/influencer/influencerSlice';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

export const RateCard = () => {
  const dispatch = useAppDispatch();
  const rateCard = useAppSelector((state) => state.influencer.rateCard);
  const [rates, setRates] = useState(rateCard);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    dispatch(updateLocalRateCard(rates));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="pb-2 border-b border-stone-200/80">
        <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">Rate Card Management</h1>
        <p className="text-sm font-sans text-slate-500 font-normal mt-1">
          Define standard pricing for atelier campaigns, dedicated 360° unboxings, and licensing
        </p>
      </div>

      <Card className="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                4K Reel Feature (INR - ₹)
              </label>
              <input
                type="number"
                value={rates.reelPost}
                onChange={(e) => setRates({ ...rates, reelPost: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border rounded bg-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                Story Sequence (INR - ₹)
              </label>
              <input
                type="number"
                value={rates.storySet}
                onChange={(e) => setRates({ ...rates, storySet: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border rounded bg-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                Dedicated 360° Macro Review (INR - ₹)
              </label>
              <input
                type="number"
                value={rates.dedicatedUnboxing360}
                onChange={(e) => setRates({ ...rates, dedicatedUnboxing360: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border rounded bg-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                30-Day Exclusive Commercial Rights (INR - ₹)
              </label>
              <input
                type="number"
                value={rates.exclusiveRights30Days}
                onChange={(e) => setRates({ ...rates, exclusiveRights30Days: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border rounded bg-surface"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between">
            {saved && (
              <span className="text-xs text-status-success font-medium">
                Rate card updated in smart contract index.
              </span>
            )}
            <Button type="submit" variant="gold" className="ml-auto">
              Save Commercial Rates
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default RateCard;

