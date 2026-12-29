// src/pages/customer/FoundersDrop.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useAppDispatch } from '../../hooks/reduxHooks';
import { addToCart } from '../../redux/cart/cartSlice';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import SquashButton from '../../components/common/SquashButton';
import Badge from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/formatters';
import { Sparkles, Clock, ShieldCheck, CheckCircle2, ShoppingBag } from 'lucide-react';

export const FoundersDrop = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { requireAuth } = useRequireAuth();
  const [reserved, setReserved] = useState(false);

  const handleReserveDrop = () => {
    requireAuth(() => {
      const dropItem = {
        id: 'drop-1',
        name: 'Founders Edition: Solstice Watch Series',
        price: 24000,
        image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
      };
      dispatch(addToCart(dropItem));
      setReserved(true);
      setTimeout(() => {
        setReserved(false);
        navigate('/customer/cart');
      }, 1000);
    }, {
      message: 'Please log in to reserve VIP Founders Drop pieces.',
    });
  };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Badge variant="gold">Private Access Tier</Badge>
          <span className="text-xs text-prime-gold font-semibold uppercase tracking-wider">
            Verified Founders Club Only
          </span>
        </div>
        <h1 className="text-3xl font-sans font-bold text-prime-blue">
          VIP Early Access Founders Drop
        </h1>
        <p className="text-xs text-text-secondary mt-1 max-w-xl">
          Ultra-limited allocations reserved exclusively for Vendora Founders NFT & Club holders.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border-prime-gold/40 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-prime-gold text-black text-[10px] font-bold uppercase tracking-widest px-4 py-1">
            Allocation Active
          </div>

          <div className="space-y-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Series 01 • Solstice Watch Edition
            </span>
            <h2 className="text-2xl font-sans font-bold text-prime-blue">
              Solstice Celestial Tourbillon
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              Limited to strictly 50 serialized units globally. Features 18K frosted white gold case, meteorite dial segment, and an authentic NFC-backed certificate of lineage.
            </p>

            <div className="p-4 bg-surface rounded-md border border-black/[0.04] grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-text-secondary block">Total Allocation</span>
                <span className="font-semibold text-prime-blue text-sm">50 Pieces</span>
              </div>
              <div>
                <span className="text-text-secondary block">Remaining Reserve</span>
                <span className="font-semibold text-prime-red text-sm">8 Left</span>
              </div>
              <div>
                <span className="text-text-secondary block">Founders Reserve Price</span>
                <span className="font-sans font-bold text-gray-950 text-base">
                  {formatCurrency(24000)}
                </span>
              </div>
              <div>
                <span className="text-text-secondary block">Escrow Protection</span>
                <span className="font-semibold text-status-success text-sm flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> 15 Days
                </span>
              </div>
            </div>

            <SquashButton
              className="w-full rounded-sm"
              surfaceClassName="w-full text-sm px-5 py-2.5 rounded-sm font-semibold flex items-center justify-center gap-2 bg-prime-gold text-black hover:brightness-110 shadow-gold-glow border border-prime-gold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleReserveDrop}
              disabled={reserved}
            >
              {reserved ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                  <span>Founders Allocation Reserved!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Reserve Founders Allocation</span>
                </>
              )}
            </SquashButton>
          </div>
        </Card>

        <Card className="flex flex-col justify-between border-dashed border-2 border-black/10">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FF5A00]/5 flex items-center justify-center text-prime-gold">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-sans font-semibold text-prime-blue">
              Upcoming Drop: Imperial Kashmir Sapphire
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Unheated royal blue sapphire pendant with diamond pave setting. Sourced directly from certified ethical artisanal miners.
            </p>
            <div className="inline-block px-3 py-1 bg-surface rounded text-xs font-mono font-medium text-text-secondary">
              Drops in: 04d 18h 32m
            </div>
          </div>

          <Button variant="outline" className="mt-6">
            Notify Me Upon Release
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default FoundersDrop;

