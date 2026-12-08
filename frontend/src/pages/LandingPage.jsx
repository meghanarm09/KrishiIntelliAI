import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { cropsAPI, analyticsAPI } from '../services/api';
import { 
  Sprout, 
  Truck, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  Users, 
  Percent, 
  Calculator, 
  Scale, 
  ChevronRight,
  Package,
  MapPin,
  Clock
} from 'lucide-react';

const LandingPage = () => {
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState('');
  const [previewCrops, setPreviewCrops] = useState([]);
  const [previewError, setPreviewError] = useState('');
  const [activeTab, setActiveTab] = useState('farmer');

  useEffect(() => {
    // Load public platform stats and crop previews
    const loadData = async () => {
      try {
        const statsRes = await analyticsAPI.getPublicStats();
        if (statsRes.data?.stats) setStats(statsRes.data.stats);
      } catch (err) {
        setStatsError(err.response?.data?.message || 'Live platform statistics are unavailable.');
      }

      try {
        const cropsRes = await cropsAPI.getCrops({ limit: 4 });
        if (cropsRes.data?.crops) setPreviewCrops(cropsRes.data.crops);
      } catch (err) {
        setPreviewError(err.response?.data?.message || 'Live crop listings are unavailable.');
      }
    };
    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      
      {/* ================= HERO SECTION ================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-900 via-emerald-800 to-slate-900 text-white pt-12 pb-24 md:pt-20 md:pb-32">
        {/* Decorative Grid / Glow */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#4ade80_1px,transparent_1px)] [background-size:24px_24px]"></div>
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            
            {/* Tag / Badge */}
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 px-4 py-1.5 rounded-full text-emerald-300 text-xs sm:text-sm font-semibold backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-emerald-300 animate-pulse" />
              <span>Next-Gen Agricultural Intelligence & Logistics Platform</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
              Empowering Farmers with <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-green-200 to-amber-200">
                AI Negotiation & Shared Freight
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg md:text-xl text-emerald-100/90 leading-relaxed max-w-2xl mx-auto">
              Direct marketplace linkages between farmers and buyers, with rule-based profit estimates and route-compatible shared transport.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-4">
              <Link
                to="/marketplace"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3.5 rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2 text-sm sm:text-base hover:scale-105"
              >
                <span>Explore Live Marketplace</span>
                <ArrowRight className="w-5 h-5" />
              </Link>

              <Link
                to="/shared-transport"
                className="bg-slate-800/80 hover:bg-slate-700 text-white border border-slate-700 font-semibold px-6 py-3.5 rounded-xl transition-all flex items-center gap-2 text-sm sm:text-base backdrop-blur-sm"
              >
                <Truck className="w-5 h-5 text-amber-400" />
                <span>Shared Transport Hub</span>
              </Link>
            </div>

          </div>
        </div>

        {/* Live Metrics Ribbon */}
        <div className="max-w-6xl mx-auto px-4 mt-16">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 p-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">{stats?.totalFarmers ?? '—'}</p>
              <p className="text-xs sm:text-sm text-emerald-200 mt-1">Registered Farmers</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">{stats?.activeCrops ?? '—'}</p>
              <p className="text-xs sm:text-sm text-emerald-200 mt-1">Produce Listings</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-amber-300">
                {stats?.averageLogisticsSavingsPercent == null ? '—' : `${Math.round(stats.averageLogisticsSavingsPercent)}%`}
              </p>
              <p className="text-xs sm:text-sm text-emerald-200 mt-1">Completed-trip average savings</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-300">{stats?.totalBuyers ?? '—'}</p>
              <p className="text-xs sm:text-sm text-emerald-200 mt-1">Registered Buyers</p>
            </div>
          </div>
          {statsError && <p role="status" className="mt-3 text-center text-xs text-amber-200">{statsError}</p>}
        </div>

      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase tracking-wider font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Workflow Overview
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3">
              How Krishi Intelli AI Works
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              Three synchronized portals connecting every stakeholder in the agricultural value chain.
            </p>

            {/* Role Tabs */}
            <div className="flex justify-center gap-2 mt-6 p-1 bg-slate-100 rounded-xl max-w-md mx-auto">
              <button
                onClick={() => setActiveTab('farmer')}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'farmer' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                For Farmers
              </button>
              <button
                onClick={() => setActiveTab('buyer')}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'buyer' ? 'bg-white text-blue-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                For Buyers
              </button>
              <button
                onClick={() => setActiveTab('transporter')}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'transporter' ? 'bg-white text-amber-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                For Transporters
              </button>
            </div>
          </div>

          {/* Workflow Steps Grid */}
          {activeTab === 'farmer' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-emerald-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg mb-4">
                  1
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">List Harvested Crops</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Post produce with grade, available quantity, expected target price, location, and photos. Listings instantly appear on the regional wholesale marketplace.
                </p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-emerald-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg mb-4">
                  2
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">AI Negotiation & Offers</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  SmartKrishi AI evaluates buyer bids, computes net profit after logistics expenses, and recommends optimal counter-offers so you never sell below fair market value.
                </p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-emerald-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg mb-4">
                  3
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">Pool Shared Freight</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Combine compatible cargo heading to the same destination. Shared fares are calculated from the stored trip and cargo weights.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'buyer' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-blue-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg mb-4">
                  1
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">Browse Direct Farm Produce</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Filter available crop listings by category, quality grade, minimum quantity, and farm location.
                </p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-blue-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg mb-4">
                  2
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">Submit Competitive Bids</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Specify offered price per kg, volume needed, and direct delivery notes. Farmers review offers in real-time with full counter-offer negotiation support.
                </p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-blue-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg mb-4">
                  3
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">Direct Mandi Fulfillment</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Finalize accepted transactions, coordinate pickup schedules with farmers via in-app chat, and track shipment status directly to your warehouse.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'transporter' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg mb-4">
                  1
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">Register Vehicle Fleet</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Add commercial vehicles (Tata Ace, Eicher, Heavy Lorries), payload capacities, base fares, and active transit corridors (e.g. Pune-Mumbai, Nashik-Mumbai).
                </p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg mb-4">
                  2
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">Publish Pooled Routes</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Eliminate empty truck miles by opening shared trips. Multiple farmers fill your vehicle capacity, maximizing your revenue per transit km.
                </p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all">
                <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg mb-4">
                  3
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">Automated Trip Billing</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  System calculates transparent cost breakdowns, prevents vehicle overloading, and manages multi-farmer dispatch smoothly.
                </p>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* ================= SHARED TRANSPORTATION SPOTLIGHT ================= */}
      <section className="py-20 bg-gradient-to-r from-emerald-900 via-slate-900 to-emerald-950 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
                <Truck className="w-4 h-4" />
                <span>Featured Breakthrough Innovation</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Shared Freight Pooling: <br />
                <span className="text-amber-300">                Share Route-Compatible Transport</span>
              </h2>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Transport costs depend on the route, vehicle, and cargo. <strong>Krishi Intelli AI lets transporters match compatible pending requests</strong> and calculates each member's fare from the saved trip and weight share.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-200">
                    <strong>Route Matching:</strong> Transporters can match pending requests for the same route, date, and vehicle.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-200">
                    <strong>Proportional Fare Allocation:</strong> The trip fare is allocated by cargo weight, with server-side capacity checks.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-200">
                    <strong>Transporter Control:</strong> Drivers review and confirm matched requests before dispatch.
                  </p>
                </div>
              </div>

              <div className="pt-4">
                <Link
                  to="/shared-transport"
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold px-6 py-3 rounded-xl transition-all inline-flex items-center gap-2 text-sm"
                >
                  <span>Explore Open Shared Trips</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Interactive Comparison Card */}
            <div className="bg-slate-800/80 backdrop-blur-md rounded-3xl border border-slate-700 p-6 sm:p-8 shadow-2xl">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
                <span>Transparent Fare Estimates</span>
                <span className="text-xs text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full border border-amber-400/20">
                  Calculated at booking
                </span>
              </h3>

              <div className="space-y-4 text-xs text-slate-300">
                <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-700">
                  <p className="font-semibold text-white">Solo booking</p>
                  <p className="mt-1">
                    The estimate uses the selected vehicle's base fare and per-kilometre rate, route distance, and cargo weight.
                  </p>
                </div>
                <div className="bg-emerald-950/60 p-4 rounded-xl border border-emerald-500/40">
                  <p className="font-semibold text-emerald-200">Shared booking</p>
                  <p className="mt-1">
                    The allocation uses the trip fare and each participant's cargo weight, subject to route compatibility and remaining vehicle capacity.
                  </p>
                </div>
                <p className="bg-slate-900/80 p-3 rounded-lg text-center text-slate-400">
                  Current prices and savings are shown only when a live route and vehicle quote is available.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ================= SMARTKRISHI AI SHOWCASE ================= */}
      <section className="py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase tracking-wider font-bold text-emerald-700 bg-emerald-100/80 px-3 py-1 rounded-full border border-emerald-200">
              Transparent Decision Support
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3">
              SmartKrishi AI Assistant
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              Domain-aware agricultural intelligence analyzing real farm data, offers, logistics costs, and warehouse carrying fees.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Capability 1 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <Scale className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Offer Comparison & Profit Ranking</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Calculates true net profit after factoring in freight, packaging, and mandi cess. Ranks offers by net return rather than gross price.
              </p>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs text-emerald-800 font-medium">
                "Which offer gives me the highest net profit?"
              </div>
            </div>

            {/* Capability 2 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">AI Counter-Offer Recommendations</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Recommends fair counter-offers based on farmer minimum thresholds and quality grades, explaining the exact financial rationale.
              </p>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs text-blue-800 font-medium">
                "Should I accept this offer or counter higher?"
              </div>
            </div>

            {/* Capability 3 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <Calculator className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Sell vs. Cold Storage Simulator</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Simulates 2-6 month storage costs, moisture loss, and break-even future prices to guide whether to sell now or store produce.
              </p>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs text-amber-800 font-medium">
                "Should I sell onions now or hold for 60 days?"
              </div>
            </div>

          </div>

          <div className="text-center mt-10">
            <Link
              to="/ai-assistant"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-3 rounded-xl transition-all inline-flex items-center gap-2 text-sm shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>Launch SmartKrishi AI Chat</span>
            </Link>
          </div>

        </div>
      </section>

      {/* ================= MARKETPLACE PREVIEW ================= */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <span className="text-xs uppercase tracking-wider font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Fresh Farm Inventory
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
                Recently Listed Agricultural Produce
              </h2>
              <p className="text-slate-600 text-sm mt-1">
                Current listings from registered farmers with crop details.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="mt-4 md:mt-0 text-emerald-700 hover:text-emerald-800 font-bold text-sm flex items-center gap-1 group"
            >
              <span>View All Available Crops</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Crops Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {previewCrops.length > 0 ? previewCrops.map((crop) => (
              <div
                key={crop._id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group"
              >
                <div className="relative h-44 overflow-hidden bg-slate-100">
                  <img
                    src={crop.imageUrl}
                    alt={crop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-md text-emerald-800 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                    {crop.qualityGrade}
                  </span>
                  <span className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-medium px-2 py-0.5 rounded flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-400" />
                    {crop.location?.district}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {crop.category}
                    </span>
                    <h3 className="font-bold text-slate-900 text-base mt-1 line-clamp-1">
                      {crop.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Available: <strong>{crop.quantity} {crop.unit}</strong>
                    </p>
                  </div>

                  <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-600 font-semibold">Asking Price</p>
                      <p className="text-lg font-extrabold text-emerald-700">
                        ₹{crop.expectedPricePerUnit}<span className="text-xs font-normal text-slate-500">/{crop.unit}</span>
                      </p>
                    </div>

                    <Link
                      to="/marketplace"
                      className="bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 font-semibold text-xs px-3.5 py-2 rounded-lg transition-colors"
                    >
                      Make Offer
                    </Link>
                  </div>
                </div>
              </div>
            )) : (
              <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                {previewError || 'No available crop listings right now.'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= CALL TO ACTION FOOTER BANNER ================= */}
      <section className="bg-emerald-800 text-white py-16">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold">
            Ready to Transform Your Farm Selling Experience?
          </h2>
          <p className="text-emerald-100 text-sm sm:text-base max-w-2xl mx-auto">
            Join Krishi Intelli AI today to unlock fair price discovery, direct buyer communication, and pooled shared freight.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              to="/register"
              className="bg-white text-emerald-900 hover:bg-emerald-50 font-bold px-6 py-3 rounded-xl transition-all shadow-md text-sm"
            >
              Create Free Account
            </Link>
            <Link
              to="/marketplace"
              className="bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-500 font-semibold px-6 py-3 rounded-xl transition-all text-sm"
            >
              Explore Live Marketplace
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
};

export default LandingPage;
