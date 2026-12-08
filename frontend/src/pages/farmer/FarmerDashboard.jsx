import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { cropsAPI, offersAPI, analyticsAPI, transportAPI } from '../../services/api';
import { 
  Sprout, 
  ShoppingBag, 
  TrendingUp, 
  Truck, 
  Sparkles, 
  ArrowRight, 
  Plus, 
  Calculator, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Scale
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const FarmerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalCrops: 0,
    activeCrops: 0,
    totalOffers: 0,
    pendingOffers: 0,
    acceptedDeals: 0,
    totalRevenue: 0,
    transportBookings: 0,
  });
  const [recentOffers, setRecentOffers] = useState([]);
  const [sharedTrips, setSharedTrips] = useState([]);
  const [pendingSharedRequests, setPendingSharedRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const statsRes = await analyticsAPI.getDashboardStats();
        if (statsRes.data?.stats) setStats(statsRes.data.stats);

        const offersRes = await offersAPI.getFarmerOffers();
        if (offersRes.data?.offers) setRecentOffers(offersRes.data.offers.slice(0, 3));

        const tripsRes = await transportAPI.getMySharedTrips();
        if (tripsRes.data?.groups) setSharedTrips(tripsRes.data.groups.slice(0, 2));

        const bookingsRes = await transportAPI.getFarmerBookings();
        if (bookingsRes.data?.bookings) {
          setPendingSharedRequests(bookingsRes.data.bookings.filter(
            (booking) => booking.isSharedRequest && !booking.sharedGroup
          ).slice(0, 3));
        }
      } catch (err) {
        console.error('Failed to load farmer dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading farmer dashboard..." size="large" />;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-emerald-800 to-green-700 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="bg-emerald-950/40 text-emerald-200 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider border border-emerald-500/30">
              Farmer Dashboard • {user?.location?.district}, {user?.location?.state}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Namaskar, {user?.name}!
            </h1>
            <p className="text-emerald-100 text-xs sm:text-sm max-w-xl">
              Manage your crop listings, evaluate buyer offers, and review shared transportation options.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/farmer/crops"
              className="bg-white text-emerald-900 hover:bg-emerald-50 font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all shadow-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>List New Crop</span>
            </Link>
            <Link
              to="/farmer/calculator"
              className="bg-emerald-900/60 hover:bg-emerald-900 text-white border border-emerald-400/40 font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center gap-1.5"
            >
              <Calculator className="w-4 h-4" />
              <span>Profit Calculator</span>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Active Listings</span>
              <Sprout className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">{stats.activeCrops}</p>
            <p className="text-[11px] text-slate-400 mt-1">Total crops: {stats.totalCrops}</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Pending Offers</span>
              <ShoppingBag className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-600">{stats.pendingOffers}</p>
            <p className="text-[11px] text-slate-400 mt-1">Total received: {stats.totalOffers}</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Finalized Sales</span>
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700">₹{stats.totalRevenue.toLocaleString()}</p>
            <p className="text-[11px] text-slate-400 mt-1">{stats.acceptedDeals} deals closed</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Freight Bookings</span>
              <Truck className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-blue-600">{stats.transportBookings}</p>
            <p className="text-[11px] text-slate-400 mt-1">Solo & shared freight</p>
          </div>

        </div>

        {/* 2-Column: Recent Buyer Offers & Shared Transport Opportunities */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Recent Offers (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Recent Buyer Offers & AI Guidance
                </h2>
                <p className="text-xs text-slate-500">
                  Negotiate or accept incoming bids on your produce
                </p>
              </div>
              <Link
                to="/farmer/offers"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <span>View All ({stats.totalOffers})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentOffers.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No active buyer offers received yet. Make sure your crops are listed on the marketplace!
              </div>
            ) : (
              <div className="space-y-3">
                {recentOffers.map((offer) => (
                  <div
                    key={offer._id}
                    className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 transition-all bg-slate-50/50 space-y-2.5"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">
                          {offer.crop?.name || 'Produce'}
                        </h4>
                        <p className="text-xs text-slate-500">
                          Buyer: <strong>{offer.buyer?.name || 'Buyer'}</strong>
                        </p>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                        offer.status === 'accepted' ? 'bg-emerald-100 text-emerald-800'
                        : offer.status === 'rejected' ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                      }`}>
                        {offer.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-white p-2.5 rounded-xl border border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-400">Bid Price:</span>
                        <p className="font-extrabold text-slate-900">₹{offer.offeredPrice}/{offer.unit}</p>
                      </div>
                      <div>
                        <span className="text-slate-400">Quantity:</span>
                        <p className="font-extrabold text-slate-900">{offer.offeredQuantity} {offer.unit}</p>
                      </div>
                      <div>
                        <span className="text-slate-400">Est. Net Profit:</span>
                        <p className="font-extrabold text-emerald-700">₹{offer.aiAnalysis?.netProfit?.toLocaleString() || 'Calculated'}</p>
                      </div>
                    </div>

                    {/* AI Recommendation Badge */}
                    {offer.aiAnalysis?.recommendation && (
                      <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{offer.aiAnalysis.recommendation}</span>
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <Link
                        to="/farmer/offers"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Respond & Negotiate
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Shared Freight Opportunities (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  My Shared Transport Requests
                </h2>
                <p className="text-xs text-slate-500">
                  Farmer matches, transporter responses, and shared costs
                </p>
              </div>
              <Link
                to="/farmer/transport"
                className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1"
              >
                <span>Browse All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {pendingSharedRequests.length > 0 && (
              <div className="space-y-2">
                {pendingSharedRequests.map((booking) => (
                  <div
                    key={booking._id}
                    className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-800">
                          {booking.pickupLocation?.village || booking.pickupLocation?.district}
                          {' → '}{booking.destinationLocation?.mandiOrAddress || booking.destinationLocation?.district}
                        </p>
                        <p className="mt-1 text-slate-500">
                          {booking.weightKg} kg · Pickup {new Date(booking.pickupDate).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Waiting for match
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sharedTrips.length === 0 && pendingSharedRequests.length === 0 && (
              <div className="text-center py-8 text-slate-400 text-xs">
                No matched shared requests yet. Request shared transport with real pickup and destination coordinates.
              </div>
            )}
            {sharedTrips.length > 0 && (
              <div className="space-y-3">
                {sharedTrips.map((trip) => (
                  <div
                    key={trip._id}
                    className="p-4 rounded-2xl border border-slate-200 bg-amber-50/30 space-y-2.5"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                          {trip.route?.originVillage || trip.route?.originDistrict} ➔ {trip.route?.destinationMandi || trip.route?.destinationDistrict}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {trip.members?.length || 0} farmers · {trip.currentTotalWeightKg} kg combined
                        </p>
                      </div>
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        {trip.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.round((trip.currentTotalWeightKg / trip.maxVehicleCapacityKg) * 100))}%`,
                        }}
                      ></div>
                    </div>

                    <div className="flex justify-between items-center pt-1 text-xs">
                      <span className="text-emerald-700 font-bold">
                        Your share: ₹{trip.members?.find((member) => (
                          String(member.farmer?._id || member.farmer) === String(user?._id)
                        ))?.sharedAllocatedFare?.toLocaleString() || 0}
                      </span>
                      <Link
                        to="/farmer/transport"
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 underline"
                      >
                        View request
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Profit Calculator Card */}
            <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <Calculator className="w-4 h-4 text-emerald-700" />
                <span>Interactive Mandi Profit Calculator</span>
              </div>
              <p className="text-emerald-800 text-[11px]">
                Input quantity, selling price, and transport expenses to instantly compute Gross Revenue, Net Profit, and Profit per Unit.
              </p>
              <Link
                to="/farmer/calculator"
                className="inline-block bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors shadow-sm"
              >
                Launch Calculator
              </Link>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

export default FarmerDashboard;
