import React, { useState, useEffect } from 'react';
import { offersAPI } from '../../services/api';
import { 
  Calculator, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Truck, 
  Package, 
  Receipt, 
  Scale, 
  Sparkles,
  HelpCircle,
  ArrowRight
} from 'lucide-react';

const ProfitCalculatorPage = () => {
  // Input parameters
  const [cropName, setCropName] = useState('');
  const [productionCost, setProductionCost] = useState(0);
  const [quantity, setQuantity] = useState(1000);
  const [sellingPrice, setSellingPrice] = useState(30);
  const [transportCost, setTransportCost] = useState(1500);
  const [packagingCost, setPackagingCost] = useState(800);
  const [otherExpenses, setOtherExpenses] = useState(200);

  // Offers to compare
  const [activeOffers, setActiveOffers] = useState([]);
  const [offersError, setOffersError] = useState('');

  useEffect(() => {
    const loadOffers = async () => {
      try {
        const res = await offersAPI.getFarmerOffers();
        if (res.data?.offers) {
          setActiveOffers(res.data.offers.slice(0, 4));
        }
      } catch (err) {
        setOffersError(err.response?.data?.message || 'Unable to load current offers.');
      }
    };
    loadOffers();
  }, []);

  // Calculation formulas
  const qty = Math.max(0, Number(quantity) || 0);
  const price = Math.max(0, Number(sellingPrice) || 0);
  const production = Math.max(0, Number(productionCost) || 0);
  const transport = Math.max(0, Number(transportCost) || 0);
  const packaging = Math.max(0, Number(packagingCost) || 0);
  const other = Math.max(0, Number(otherExpenses) || 0);

  const grossRevenue = Math.round(qty * price);
  const totalExpenses = Math.round(production + transport + packaging + other);
  const netProfit = Math.round(grossRevenue - totalExpenses);
  const profitPerUnit = qty > 0 ? (netProfit / qty).toFixed(2) : 0;
  const marginPercent = grossRevenue > 0 ? ((netProfit / grossRevenue) * 100).toFixed(1) : 0;
  const isProfitable = netProfit > 0;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="border-b border-slate-200 pb-5">
          <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
            <Calculator className="w-3.5 h-3.5 text-emerald-600" />
            <span>Mandi Financial Analyzer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Produce Profit & Logistics Calculator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Calculate your exact take-home revenue after deducting freight, packaging crates, and APMC cess charges.
          </p>
        </div>

        {/* 2-Column Calculator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Inputs Column (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-5">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Scale className="w-5 h-5 text-emerald-600" />
              <span>Input Production & Expense Parameters</span>
            </h2>

            <div className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider text-xs mb-1">
                  Crop Name
                </label>
                <input
                  type="text"
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  placeholder="e.g. Tomatoes"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider text-xs">
                    Harvested Crop Quantity (Units / kg)
                  </label>
                  <span className="text-xs text-slate-500 font-semibold">{qty.toLocaleString()} kg</span>
                </div>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider text-xs">
                    Selling Price per Unit (₹ / kg)
                  </label>
                  <span className="text-xs text-slate-500 font-semibold">₹{price} / kg</span>
                </div>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Logistics & Operational Expenses:
                </p>

                <div>
                  <div className="flex justify-between items-center mb-1 text-xs">
                    <span className="text-slate-600 font-medium">Production Cost (₹)</span>
                    <span className="text-slate-400">₹{(qty > 0 ? (production / qty).toFixed(2) : 0)}/kg</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={productionCost}
                    onChange={(e) => setProductionCost(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1 text-xs">
                    <span className="text-slate-600 font-medium flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-blue-600" />
                      Transportation / Freight Cost (₹)
                    </span>
                    <span className="text-slate-400">₹{(qty > 0 ? (transport / qty).toFixed(2) : 0)}/kg</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={transportCost}
                    onChange={(e) => setTransportCost(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1 text-xs">
                    <span className="text-slate-600 font-medium flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-amber-600" />
                      Packaging & Crates / Gunny Bags (₹)
                    </span>
                    <span className="text-slate-400">₹{(qty > 0 ? (packaging / qty).toFixed(2) : 0)}/kg</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={packagingCost}
                    onChange={(e) => setPackagingCost(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1 text-xs">
                    <span className="text-slate-600 font-medium flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-slate-600" />
                      APMC Cess, Unloading & Weighbridge (₹)
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={otherExpenses}
                    onChange={(e) => setOtherExpenses(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Results Summary Card (6 cols) */}
          <div className="lg:col-span-6 space-y-6">
            
            <div className={`rounded-3xl p-6 sm:p-8 border shadow-lg transition-all ${
              isProfitable ? 'bg-gradient-to-br from-emerald-900 to-green-950 text-white border-emerald-700' : 'bg-red-950 text-white border-red-700'
            }`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 bg-white/10 px-3 py-1 rounded-full">
                    Financial Result Breakdown
                  </span>
                  <h3 className="text-xl font-extrabold mt-2">
                    Estimated Net Profit
                  </h3>
                </div>

                <div className="text-right">
                  <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                    isProfitable ? 'bg-emerald-400/20 text-emerald-300' : 'bg-red-400/20 text-red-300'
                  }`}>
                    {marginPercent}% Margin
                  </span>
                </div>
              </div>

              {/* Big Profit Number */}
              <div className="mb-6">
                <p className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                  ₹{netProfit.toLocaleString()}
                </p>
                <p className="text-xs sm:text-sm text-emerald-200 mt-1">
                  Net Profit Per Unit: <strong>₹{profitPerUnit}</strong> / kg
                </p>
              </div>

              {/* Formula Table */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 space-y-2.5 text-xs sm:text-sm border border-white/10">
                <div className="flex justify-between">
                  <span className="text-slate-300">Gross Revenue (Quantity × Price):</span>
                  <strong className="text-white">₹{grossRevenue.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between text-red-300">
                  <span>Total Expenses (Production + Freight + Packaging + Cess):</span>
                  <strong>- ₹{totalExpenses.toLocaleString()}</strong>
                </div>
                <div className="pt-2 border-t border-white/20 flex justify-between font-extrabold text-white text-base">
                  <span>Net Take-Home Cash:</span>
                  <span className={isProfitable ? 'text-emerald-300' : 'text-red-300'}>
                    ₹{netProfit.toLocaleString()}
                  </span>
                </div>
              </div>

            </div>

            {/* Comparison against Live Offers */}
            {offersError && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {offersError}
              </p>
            )}
            {activeOffers.length > 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
                <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Estimated Active Offer Comparison
                </h4>
                <p className="text-[11px] text-slate-500">
                  Estimates use ₹1.50/kg freight, ₹0.80/kg packaging, and ₹120 in other expenses; actual costs may differ.
                </p>
                <div className="space-y-2 text-xs">
                  {activeOffers.map((off) => {
                    const offGross = Math.round(off.offeredPrice * off.offeredQuantity);
                    const offTrans = Math.round(off.offeredQuantity * 1.5);
                    const offPack = Math.round(off.offeredQuantity * 0.8);
                    const offNet = offGross - (offTrans + offPack + 120);

                    return (
                      <div
                        key={off._id}
                        className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-bold text-slate-800">{off.buyer?.name || 'Buyer'}</p>
                          <p className="text-[11px] text-slate-500">
                            ₹{off.offeredPrice}/kg for {off.offeredQuantity} kg
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-emerald-700">₹{offNet.toLocaleString()}</p>
                          <p className="text-[10px] text-slate-400">Estimated net</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};

export default ProfitCalculatorPage;
