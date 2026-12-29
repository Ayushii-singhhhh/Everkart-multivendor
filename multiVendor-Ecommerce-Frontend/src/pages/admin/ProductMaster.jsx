// src/pages/admin/ProductMaster.jsx
import React from 'react';
import { useAppSelector } from '../../hooks/reduxHooks';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { Package, Sparkles } from 'lucide-react';

export const ProductMaster = () => {
  const products = useAppSelector((state) => state.customer.products);

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
              <Package className="w-3 h-3 text-amber-400" />
              Global Catalog Master
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Product Catalog Master
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Global index of luxury inventory, automated authenticity certificates, and pricing controls.
          </p>
        </div>
      </div>

      <div className="space-y-3 font-sans">
        {products.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-xs flex items-center justify-between hover:border-stone-300 transition-all"
          >
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={p.image}
                alt={p.name}
                className="w-14 h-14 object-cover rounded-xl bg-stone-100 border border-stone-200 shrink-0"
              />
              <div className="min-w-0">
                <h4 className="font-sans font-bold text-slate-900 text-sm truncate">
                  {p.name}
                </h4>
                <p className="text-xs font-sans text-slate-500">{p.brand} • {p.category}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="font-sans font-black text-slate-900 text-base tabular-nums">
                {formatCurrency(p.price)}
              </span>
              {p.isVipDrop && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-sans font-bold bg-amber-50 text-amber-900 border border-amber-200">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  VIP Drop
                </span>
              )}
              <Badge variant="success">Approved</Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductMaster;
