import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { transportAPI, analyticsAPI } from '../../services/api';
import { 
  Truck, 
  Package, 
  TrendingUp, 
  Users, 
  Clock, 
  ArrowRight, 
  Plus, 
  CheckCircle2, 
  MapPin, 
  ShieldCheck 
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const TransporterDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    fleetCount: 0,
    totalBookings: 0,
    pendingRequests: 0,
    activeTrips: 0,
    completedTrips: 0,
    totalEarnings: 0,
    sharedTrips: 0,
  });
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTransporterData = async () => {
      setLoading(true);
      try {
        const [statsRes, fleetRes, bookingsRes] = await Promise.all([
          analyticsAPI.getDashboardStats(),
          transportAPI.getMyVehicles(),
          transportAPI.getTransporterBookings(),
        ]);

        if (statsRes.data?.stats) setStats(statsRes.data.stats);
        if (fleetRes.data?.vehicles) setVehicles(fleetRes.data.vehicles);
        if (bookingsRes.data?.bookings) setBookings(bookingsRes.data.bookings.slice(0, 4));
      } catch (err) {
        console.error('Failed to load transporter dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    loadTransporterData();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading transporter fleet dashboard..." size="large" />;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Banner */}
        <div className="bg-gradient-to-r from-amber-800 to-orange-700 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="bg-amber-950/40 text-amber-200 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider border border-amber-400/30">
              Transporter Fleet Hub • {user?.location?.district}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {user?.name}!
            </h1>
            <p className="text-amber-100 text-xs sm:text-sm max-w-xl">
              Maximize your vehicle revenue with shared agricultural freight pooling and direct farmer dispatch bookings.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/transporter/vehicles"
              className="bg-white text-amber-950 hover:bg-amber-50 font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all shadow-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Vehicle</span>
            </Link>
            <Link
              to="/transporter/requests"
              className="bg-amber-950/60 hover:bg-amber-950 text-white border border-amber-400/40 font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center gap-1.5"
            >
              <Package className="w-4 h-4" />
              <span>Booking Requests</span>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 sm:gap-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Fleet Size</span>
              <Truck className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">{stats.fleetCount}</p>
            <p className="text-[11px] text-slate-400 mt-1">Registered carriers</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Pending Requests</span>
              <Package className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-700">{stats.pendingRequests}</p>
            <p className="text-[11px] text-slate-400 mt-1">Awaiting your response</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Active In-Transit</span>
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-blue-600">{stats.activeTrips}</p>
            <p className="text-[11px] text-slate-400 mt-1">Dispatched deliveries</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Trip Earnings</span>
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700">₹{stats.totalEarnings.toLocaleString()}</p>
            <p className="text-[11px] text-slate-400 mt-1">Completed bookings only</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Completed Trips</span>
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700">{stats.completedTrips}</p>
            <p className="text-[11px] text-slate-400 mt-1">Mandi drop-offs</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Shared Trips</span>
              <Users className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{stats.sharedTrips}</p>
            <p className="text-[11px] text-slate-400 mt-1">Multi-farmer pooled</p>
          </div>
        </div>

        {/* 2-Columns: Fleet Status & Incoming Bookings */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Fleet Vehicles (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Fleet Carrier Status
                </h2>
                <p className="text-xs text-slate-500">Commercial vehicles in your service</p>
              </div>
              <Link
                to="/transporter/vehicles"
                className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
              >
                <span>Manage Fleet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {vehicles.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No vehicles registered. Add your trucks to receive farmer booking requests.
              </div>
            ) : (
              <div className="space-y-3">
                {vehicles.map((v) => (
                  <div
                    key={v._id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex justify-between items-center"
                  >
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {v.vehicleType}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {v.registrationNumber} • Rate: <strong>₹{v.farePerKm}/km</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold text-slate-800 block">
                        {v.maxCapacityKg} kg max
                      </span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase">
                        {v.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Incoming Bookings (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Recent Booking Requests
                </h2>
                <p className="text-xs text-slate-500">Farmer cargo transit assignments</p>
              </div>
              <Link
                to="/transporter/requests"
                className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
              >
                <span>View All ({bookings.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {bookings.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No incoming booking requests currently.
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b._id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">
                          {b.pickupLocation?.district} ➔ {b.destinationLocation?.district}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {b.isShared ? 'Shared group' : 'Solo booking'} · Farmer: {b.farmer?.name || 'Farmer'}
                          {' · '}Cargo: <strong>{b.weightKg} kg</strong>
                        </p>
                      </div>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                        ₹{b.estimatedFare}
                      </span>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-xs">
                      <span className="capitalize text-slate-500">
                        {b.isShared ? 'Shared request status' : 'Booking status'}:
                        {' '}<strong>{b.sharedGroup?.status || b.status}</strong>
                      </span>
                      <Link
                        to="/transporter/requests"
                        className="text-amber-700 font-bold hover:underline"
                      >
                        Update Status
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};

export default TransporterDashboard;
