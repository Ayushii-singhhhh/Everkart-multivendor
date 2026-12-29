// src/components/vendor/RevenueCalculatorModal.jsx
import React, { useState } from 'react';
import {
  X,
  Calculator,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Info,
  DollarSign,
  TrendingUp,
  Package,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export const RevenueCalculatorModal = ({ isOpen, onClose, product }) => {
  if (!isOpen) return null;

  const productName = product?.name || product?.title || 'Product Listing';
  const productId = product?.productId || product?.externalId || product?._id || 'PROD-N/A';
  const initialPrice =
    Number(product?.price || product?.mrp || product?.variants?.[0]?.mrp || product?.variants?.[0]?.sellingPrice) || 0;

  // Form states
  const [itemPrice, setItemPrice] = useState(initialPrice);
  const [enrolledProgram, setEnrolledProgram] = useState('Platform Fulfilment');

  // Fees accordion collapse states
  const [showPlatformFees, setShowPlatformFees] = useState(true);
  const [showFulfilmentCost, setShowFulfilmentCost] = useState(true);
  const [showStorageCost, setShowStorageCost] = useState(false);
  const [showOtherFees, setShowOtherFees] = useState(true);

  // Weight handling options
  const [weightHandlingType, setWeightHandlingType] = useState('local'); // 'national' | 'regional' | 'local' | 'self'

  // Service add-ons checkboxes
  const [serviceAddons, setServiceAddons] = useState({
    opaqueBagging: false,
    tape: false,
    label: false,
    bagging: false,
    bubbleWrap: false,
  });

  // Storage and unit costs
  const [storagePeriod, setStoragePeriod] = useState('Jan-Sep'); // 'Jan-Sep' | 'Oct-Dec'
  const [avgStoredUnits, setAvgStoredUnits] = useState('10');
  const [estimatedMonthlySold, setEstimatedMonthlySold] = useState('1');
  const [shippingToWarehouse, setShippingToWarehouse] = useState('0');
  const [miscellaneousCost, setMiscellaneousCost] = useState('0');
  const [costOfGoodsSold, setCostOfGoodsSold] = useState('120');

  // Calculations
  const priceNum = Number(itemPrice) || 0;

  // Referral Fee: ~5% on price
  const referralFee = Math.round(priceNum * 0.05 * 100) / 100;
  // Closing fee: Flat ₹30
  const closingFee = 30.0;
  const variableClosingFee = 0.0;
  const platformFeesTotal = referralFee + closingFee + variableClosingFee;

  // Fulfilment fees
  let weightHandlingFee = 61.0;
  if (weightHandlingType === 'regional') weightHandlingFee = 61.0;
  if (weightHandlingType === 'national') weightHandlingFee = 76.0;
  if (weightHandlingType === 'self') weightHandlingFee = 0.0;

  const pickPackFee = weightHandlingType === 'self' ? 0 : 17.0;
  const fulfilmentCostTotal = weightHandlingFee + pickPackFee;

  // Add-ons total
  let addOnsTotal = 0;
  if (serviceAddons.opaqueBagging) addOnsTotal += 3.0;
  if (serviceAddons.tape) addOnsTotal += 1.5;
  if (serviceAddons.label) addOnsTotal += 1.5;
  if (serviceAddons.bagging) addOnsTotal += 3.5;
  if (serviceAddons.bubbleWrap) addOnsTotal += 5.0;

  // Inbound shipping
  const shippingCost = Number(shippingToWarehouse) || 0;

  // Storage cost
  const storageCostPerUnit = storagePeriod === 'Jan-Sep' ? 0.0 : 4.5;

  // Other fees & taxes
  const miscCost = Number(miscellaneousCost) || 0;
  const cogs = Number(costOfGoodsSold) || 0;
  // 18% GST on platform + fulfillment fees
  const taxesOnFees = Math.round((platformFeesTotal + fulfilmentCostTotal + addOnsTotal) * 0.18 * 100) / 100;

  // Total Cost per Unit to seller
  const totalCostPerUnit = Math.round((platformFeesTotal + fulfilmentCostTotal + addOnsTotal + shippingCost + taxesOnFees + miscCost) * 100) / 100;

  // Net Proceeds = Price - Total platform/delivery costs
  const netProceeds = Math.max(0, Math.round((priceNum - totalCostPerUnit) * 100) / 100);

  // Net Profit = Net Proceeds - Cost of Goods Sold
  const netProfit = Math.round((netProceeds - cogs) * 100) / 100;

  // Net Margin % = (Net Profit / Price) * 100
  const netMargin = priceNum > 0 ? Math.round(((netProceeds / priceNum) * 100) * 100) / 100 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl h-full bg-white shadow-2xl flex flex-col overflow-hidden animate-slide-left">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#FF5A00]/10 flex items-center justify-center text-prime-blue">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">Revenue Calculator</h2>
              <p className="text-[11px] text-stone-500 font-mono">Estimate your profits, fees & margins</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-stone-700">
          {/* Product Header Card */}
          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
            <h3 className="font-semibold text-stone-900 text-sm line-clamp-2 leading-snug">
              {productName}
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-stone-500 font-mono">
              <span>Product ID: <strong className="text-stone-800">{productId}</strong></span>
              <span>•</span>
              <span className="text-emerald-700 font-medium">Fulfilment Active</span>
            </div>
          </div>

          {/* Pricing Input Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center p-4 bg-amber-50/40 rounded-xl border border-amber-200/60">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1">
                Item Selling Price (INR)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 font-bold">₹</span>
                <input
                  type="number"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-white rounded-lg border border-stone-300 font-bold text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-prime-gold"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1">
                Fulfilment Program
              </label>
              <select
                value={enrolledProgram}
                onChange={(e) => setEnrolledProgram(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-lg border border-stone-300 font-medium text-stone-800 text-xs focus:outline-none focus:ring-2 focus:ring-prime-gold"
              >
                <option value="Platform Fulfilment">Platform Fulfilment (FBA Style)</option>
                <option value="Merchant Fulfilled">Merchant Fulfilled (Self Ship)</option>
              </select>
            </div>
          </div>

          {/* Platform Fees Accordion */}
          <div className="border border-stone-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowPlatformFees(!showPlatformFees)}
              className="w-full px-4 py-3 bg-stone-50/80 hover:bg-stone-100 flex items-center justify-between text-xs font-bold text-stone-800 transition-colors"
            >
              <span>Platform Fees {formatCurrency(platformFeesTotal)}</span>
              {showPlatformFees ? <ChevronUp className="w-4 h-4 text-stone-500" /> : <ChevronDown className="w-4 h-4 text-stone-500" />}
            </button>
            {showPlatformFees && (
              <div className="p-4 space-y-2.5 divide-y divide-stone-100 text-xs">
                <div className="flex justify-between items-center pt-1">
                  <span className="text-stone-600">Referral Fee (5%)</span>
                  <span className="font-semibold text-stone-900">{formatCurrency(referralFee)}</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-stone-600">Closing Fee</span>
                  <span className="font-semibold text-stone-900">{formatCurrency(closingFee)}</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-stone-600">Variable Closing Fee</span>
                  <span className="font-semibold text-stone-900">{formatCurrency(variableClosingFee)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Fulfilment Cost Accordion */}
          <div className="border border-stone-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowFulfilmentCost(!showFulfilmentCost)}
              className="w-full px-4 py-3 bg-stone-50/80 hover:bg-stone-100 flex items-center justify-between text-xs font-bold text-stone-800 transition-colors"
            >
              <span>Fulfilment Cost {formatCurrency(fulfilmentCostTotal + addOnsTotal)}</span>
              {showFulfilmentCost ? <ChevronUp className="w-4 h-4 text-stone-500" /> : <ChevronDown className="w-4 h-4 text-stone-500" />}
            </button>
            {showFulfilmentCost && (
              <div className="p-4 space-y-4 text-xs">
                {/* Radio selection */}
                <div className="space-y-2">
                  <label className="flex items-center justify-between p-2 rounded-lg hover:bg-stone-50 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="weightHandling"
                        checked={weightHandlingType === 'local'}
                        onChange={() => setWeightHandlingType('local')}
                        className="text-prime-blue focus:ring-prime-gold"
                      />
                      <span>Weight Handling Fee (Local)</span>
                    </div>
                    <span className="font-semibold text-stone-900">₹61.00</span>
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg hover:bg-stone-50 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="weightHandling"
                        checked={weightHandlingType === 'regional'}
                        onChange={() => setWeightHandlingType('regional')}
                        className="text-prime-blue focus:ring-prime-gold"
                      />
                      <span>Weight Handling Fee (Regional)</span>
                    </div>
                    <span className="font-semibold text-stone-900">₹61.00</span>
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg hover:bg-stone-50 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="weightHandling"
                        checked={weightHandlingType === 'national'}
                        onChange={() => setWeightHandlingType('national')}
                        className="text-prime-blue focus:ring-prime-gold"
                      />
                      <span>Weight Handling Fee (National)</span>
                    </div>
                    <span className="font-semibold text-stone-900">₹76.00</span>
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg hover:bg-stone-50 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="weightHandling"
                        checked={weightHandlingType === 'self'}
                        onChange={() => setWeightHandlingType('self')}
                        className="text-prime-blue focus:ring-prime-gold"
                      />
                      <span>Your Own Fulfilment (Self-Ship)</span>
                    </div>
                    <span className="font-semibold text-stone-900">₹0.00</span>
                  </label>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-stone-100">
                  <span className="text-stone-600">Pick Pack Fee</span>
                  <span className="font-semibold text-stone-900">{formatCurrency(pickPackFee)}</span>
                </div>

                {/* Service add-ons checkboxes */}
                <div className="pt-2 border-t border-stone-100 space-y-2">
                  <p className="font-semibold text-stone-800 text-[11px] uppercase tracking-wider">Service add-ons</p>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <label className="flex items-center justify-between p-1.5 rounded hover:bg-stone-50 cursor-pointer">
                      <span className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={serviceAddons.opaqueBagging}
                          onChange={(e) => setServiceAddons({ ...serviceAddons, opaqueBagging: e.target.checked })}
                          className="rounded text-prime-blue focus:ring-prime-gold"
                        />
                        <span>Opaque bagging</span>
                      </span>
                      <span className="font-medium text-stone-700">₹3.00</span>
                    </label>
                    <label className="flex items-center justify-between p-1.5 rounded hover:bg-stone-50 cursor-pointer">
                      <span className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={serviceAddons.tape}
                          onChange={(e) => setServiceAddons({ ...serviceAddons, tape: e.target.checked })}
                          className="rounded text-prime-blue focus:ring-prime-gold"
                        />
                        <span>Tape</span>
                      </span>
                      <span className="font-medium text-stone-700">₹1.50</span>
                    </label>
                    <label className="flex items-center justify-between p-1.5 rounded hover:bg-stone-50 cursor-pointer">
                      <span className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={serviceAddons.label}
                          onChange={(e) => setServiceAddons({ ...serviceAddons, label: e.target.checked })}
                          className="rounded text-prime-blue focus:ring-prime-gold"
                        />
                        <span>Label</span>
                      </span>
                      <span className="font-medium text-stone-700">₹1.50</span>
                    </label>
                    <label className="flex items-center justify-between p-1.5 rounded hover:bg-stone-50 cursor-pointer">
                      <span className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={serviceAddons.bagging}
                          onChange={(e) => setServiceAddons({ ...serviceAddons, bagging: e.target.checked })}
                          className="rounded text-prime-blue focus:ring-prime-gold"
                        />
                        <span>Bagging</span>
                      </span>
                      <span className="font-medium text-stone-700">₹3.50</span>
                    </label>
                    <label className="flex items-center justify-between p-1.5 rounded hover:bg-stone-50 cursor-pointer col-span-2">
                      <span className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={serviceAddons.bubbleWrap}
                          onChange={(e) => setServiceAddons({ ...serviceAddons, bubbleWrap: e.target.checked })}
                          className="rounded text-prime-blue focus:ring-prime-gold"
                        />
                        <span>Bubble wrap</span>
                      </span>
                      <span className="font-medium text-stone-700">₹5.00</span>
                    </label>
                  </div>
                </div>

                {/* Inbound shipping input */}
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-3">
                  <span className="text-stone-600">Shipping to Platform Warehouse</span>
                  <div className="relative w-28">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 font-bold">₹</span>
                    <input
                      type="number"
                      value={shippingToWarehouse}
                      onChange={(e) => setShippingToWarehouse(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-right bg-white rounded border border-stone-300 text-xs focus:outline-none focus:ring-1 focus:ring-prime-gold"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Other Costs, COGS & Taxes */}
          <div className="border border-stone-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowOtherFees(!showOtherFees)}
              className="w-full px-4 py-3 bg-stone-50/80 hover:bg-stone-100 flex items-center justify-between text-xs font-bold text-stone-800 transition-colors"
            >
              <span>Other fees, discounts & taxes on fees {formatCurrency(taxesOnFees)}</span>
              {showOtherFees ? <ChevronUp className="w-4 h-4 text-stone-500" /> : <ChevronDown className="w-4 h-4 text-stone-500" />}
            </button>
            {showOtherFees && (
              <div className="p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-600">Cost of Goods Sold (Your Manufacturing/Purchase Cost)</span>
                  <div className="relative w-28">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 font-bold">₹</span>
                    <input
                      type="number"
                      value={costOfGoodsSold}
                      onChange={(e) => setCostOfGoodsSold(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-right bg-white rounded border border-stone-300 text-xs font-bold text-stone-900 focus:outline-none focus:ring-1 focus:ring-prime-gold"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-600">Miscellaneous Overhead Cost</span>
                  <div className="relative w-28">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 font-bold">₹</span>
                    <input
                      type="number"
                      value={miscellaneousCost}
                      onChange={(e) => setMiscellaneousCost(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-right bg-white rounded border border-stone-300 text-xs focus:outline-none focus:ring-1 focus:ring-prime-gold"
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-stone-100">
                  <span className="text-stone-600">GST on Platform Fees (18%)</span>
                  <span className="font-semibold text-stone-900">{formatCurrency(taxesOnFees)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Fixed Summary Bar (Matching Pages 14 & 18) */}
        <div className="p-4 sm:p-5 bg-stone-900 text-white border-t border-stone-800 shrink-0">
          <div className="grid grid-cols-4 gap-2 text-center divide-x divide-stone-800">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">Cost per unit</p>
              <p className="text-sm sm:text-base font-bold text-white mt-0.5">{formatCurrency(totalCostPerUnit)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">Est. Sales (30d)</p>
              <input
                type="number"
                value={estimatedMonthlySold}
                onChange={(e) => setEstimatedMonthlySold(e.target.value)}
                className="w-12 mx-auto text-center bg-stone-800 text-white text-xs font-bold rounded py-0.5 mt-0.5 border border-stone-700"
              />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">Net proceeds</p>
              <p className="text-sm sm:text-base font-bold text-emerald-400 mt-0.5">{formatCurrency(netProceeds)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">Net Margin</p>
              <p className={`text-sm sm:text-base font-bold mt-0.5 ${netMargin >= 30 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {netMargin}%
              </p>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-400">
            <span>Net Profit after COGS: <strong className="text-white">{formatCurrency(netProfit)}</strong> / unit</span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-[#FF5A00] hover:bg-[#FF5A00]/90 text-white font-semibold transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueCalculatorModal;

