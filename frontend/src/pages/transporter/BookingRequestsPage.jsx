import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { transportAPI } from '../../services/api';
import { 
  Package, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Truck, 
  AlertCircle,
  Phone
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const BookingRequestsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await transportAPI.getTransporterBookings();
      if (res.data?.bookings) {
        setBookings(res.data.bookings);
      }
    } catch (err) {
      console.error('Failed to load transporter bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleUpdateStatus = async (id, status) => {
    setActionError('');
    try {
      const res = await transportAPI.updateBookingStatus(id, status);
      if (res.data?.success) {
        setActionSuccess(`Booking marked as ${status.replace('_', ' ')}`);
        fetchBookings();
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
              <Package className="w-3.5 h-3.5 text-amber-600" />
              <span>Freight Booking Dispatch</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Transit Booking Requests
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Manage incoming farm produce pickups, accept requests, and update transit status to delivered.
            </p>
          </div>

          <button
            onClick={fetchBookings}
            className="text-xs font-bold text-amber-700 bg-white border border-slate-300 hover:bg-slate-50 px-3.5 py-2 rounded-xl shadow-sm"
          >
            Refresh Requests
          </button>
        </div>

        {actionSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs flex items-center gap-2 shadow-sm animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs flex items-center gap-2 shadow-sm animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {loading ? (
          <LoadingSpinner message="Loading incoming transit bookings..." size="large" />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No booking requests yet"
            description="When farmers request produce transport on your routes, assignments will appear here."
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => (
              <div
                key={b._id}
                className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {b.isShared ? '🤝 Pooled Shared Transport Member' : '🚚 Solo Carrier Hire'}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                      {b.pickupLocation?.village ? `${b.pickupLocation.village}, ` : ''}{b.pickupLocation?.district} ➔ {b.destinationLocation?.district}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Delivery Mandi: <strong>{b.destinationLocation?.mandiOrAddress}</strong>
                    </p>
                  </div>

                  <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider self-start sm:self-auto ${
                    b.status === 'delivered' ? 'bg-emerald-100 text-emerald-800'
                    : b.status === 'in_transit' ? 'bg-blue-100 text-blue-800 animate-pulse'
                    : b.status === 'accepted' ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                    : b.status === 'rejected' ? 'bg-red-100 text-red-800'
                    : 'bg-amber-100 text-amber-800'
                  }`}>
                    {b.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400">Farmer:</span>
                    <p className="font-extrabold text-slate-800">{b.farmer?.name || 'Farmer'}</p>
                    <p className="text-[11px] text-slate-500">{b.farmer?.phone}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Cargo Load:</span>
                    <p className="font-extrabold text-slate-800">{b.weightKg} kg</p>
                    <p className="text-[11px] text-slate-500">{b.crop?.name || 'Produce'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Agreed Fare:</span>
                    <p className="font-extrabold text-emerald-700">₹{b.estimatedFare?.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Scheduled Date:</span>
                    <p className="font-semibold text-slate-700">
                      {new Date(b.pickupDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>

                {b.notes && (
                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <strong>Farmer Special Instructions:</strong> {b.notes}
                  </p>
                )}

                {b.isShared && b.sharedGroup && (
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3.5 text-xs space-y-2">
                    <p className="font-bold text-emerald-900">
                      Shared group status: {b.sharedGroup.status}
                    </p>
                    <p className="text-slate-700">
                      {b.sharedGroup.currentTotalWeightKg} kg combined across {b.sharedGroup.members?.length} farmers
                      {' · '}Estimated shared trip cost: ₹{b.sharedGroup.totalTripFare?.toLocaleString()}
                    </p>
                    <Link
                      to="/transporter/shared-trips"
                      className="inline-flex font-bold text-emerald-800 underline"
                    >
                      Review shared group request
                    </Link>
                  </div>
                )}

                {/* Dispatch Status Update Actions */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 justify-end">
                  {!b.isShared && b.status === 'requested' && (
                    <>
                      <button
                        onClick={() => handleUpdateStatus(b._id, 'rejected')}
                        className="bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold px-4 py-2 rounded-xl text-xs transition-colors"
                      >
                        Decline
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(b._id, 'accepted')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition-colors shadow-sm"
                      >
                        Accept Booking
                      </button>
                    </>
                  )}

                  {!b.isShared && b.status === 'accepted' && (
                    <button
                      onClick={() => handleUpdateStatus(b._id, 'in_transit')}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition-colors shadow-sm flex items-center gap-1.5"
                    >
                      <Truck className="w-4 h-4" />
                      <span>Mark In-Transit (Dispatched)</span>
                    </button>
                  )}

                  {!b.isShared && b.status === 'in_transit' && (
                    <button
                      onClick={() => handleUpdateStatus(b._id, 'delivered')}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition-colors shadow-sm flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Mandi Delivery</span>
                    </button>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default BookingRequestsPage;
