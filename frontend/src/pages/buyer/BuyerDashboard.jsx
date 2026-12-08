import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { offersAPI, cropsAPI, analyticsAPI } from '../../services/api';
import { 
  ShoppingBag, 
  Search, 
  TrendingUp, 
  MessageSquare, 
  Clock, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  Building,
  DollarSign
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const BuyerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    marketplaceCrops: 0,
    totalOffersSent: 0,
    pendingNegotiations: 0,
    acceptedPurchases: 0,
    totalSpent: 0,
    reliabilityScore: null,
  });
  const [recentBids, setRecentBids] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBuyerData = async () => {
      setLoading(true);
      try {
        const statsRes = await analyticsAPI.getDashboardStats();
        if (statsRes.data?.stats) setStats(statsRes.data.stats);

        const bidsRes = await offersAPI.getBuyerOffers();
        if (bidsRes.data?.offers) setRecentBids(bidsRes.data.offers.slice(0, 4));
      } catch (err) {
        console.error('Failed to load buyer dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    loadBuyerData();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading buyer dashboard..." size="large" />;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Banner */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="bg-blue-950/40 text-blue-200 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider border border-blue-400/30">
              Buyer Portal • {user?.businessType || 'APMC Trader'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {user?.name}!
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm max-w-xl">
              Source farm-fresh produce directly from smallholder farmers across Maharashtra with zero intermediate brokerage.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/marketplace"
              className="bg-white text-blue-900 hover:bg-blue-50 font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all shadow-sm flex items-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              <span>Browse Produce</span>
            </Link>
            <Link
              to="/buyer/offers"
              className="bg-blue-950/60 hover:bg-blue-950 text-white border border-blue-400/40 font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>My Sent Offers</span>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
          
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Live Crops</span>
              <Search className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">{stats.marketplaceCrops}</p>
            <p className="text-[11px] text-slate-400 mt-1">Available for bidding</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Pending Bids</span>
              <Clock className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-600">{stats.pendingNegotiations}</p>
            <p className="text-[11px] text-slate-400 mt-1">Awaiting farmer reply</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Finalized Deals</span>
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700">{stats.acceptedPurchases}</p>
            <p className="text-[11px] text-slate-400 mt-1">Accepted orders</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Total Purchases</span>
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-blue-600">₹{stats.totalSpent.toLocaleString()}</p>
            <p className="text-[11px] text-slate-400 mt-1">Direct farm procurement</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Offer Reliability</span>
              <CheckCircle2 className="w-5 h-5 text-indigo-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700">
              {stats.reliabilityScore == null ? '—' : `${stats.reliabilityScore}%`}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              {stats.reliabilityScore == null ? 'No resolved offers yet' : 'Based on resolved offers'}
            </p>
          </div>

        </div>

        {/* Sent Bids Summary */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Sent Bids & Negotiation Status
              </h2>
              <p className="text-xs text-slate-500">
                Track your active purchase offers and farmer responses
              </p>
            </div>
            <Link
              to="/buyer/offers"
              className="text-xs font-bold text-blue-700 hover:text-blue-800 flex items-center gap-1"
            >
              <span>View All ({stats.totalOffersSent})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentBids.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              You haven't placed any offers yet. Explore the marketplace to bid on fresh produce!
            </div>
          ) : (
            <div className="space-y-3">
              {recentBids.map((bid) => (
                <div
                  key={bid._id}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-bold text-slate-700">
                      Produce: {bid.crop?.name || 'Produce'}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 mt-0.5">
                      ₹{bid.offeredPrice}/{bid.unit} for {bid.offeredQuantity} {bid.unit}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Farmer: <strong>{bid.farmer?.name || 'Verified Farmer'}</strong> • Deal Value: ₹{(bid.offeredPrice * bid.offeredQuantity).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                      bid.status === 'accepted' ? 'bg-emerald-100 text-emerald-800'
                      : bid.status === 'rejected' ? 'bg-red-100 text-red-800'
                      : bid.status === 'countered_by_farmer' ? 'bg-purple-100 text-purple-800 border border-purple-300 animate-pulse'
                      : 'bg-amber-100 text-amber-800'
                    }`}>
                      {bid.status.replace(/_/g, ' ')}
                    </span>

                    <Link
                      to="/buyer/offers"
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors"
                    >
                      Manage Bid
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default BuyerDashboard;
