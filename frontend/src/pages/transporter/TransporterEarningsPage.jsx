import React, { useEffect, useState } from 'react';
import { Banknote, CalendarDays, MapPin, Truck, AlertCircle } from 'lucide-react';
import { transportAPI } from '../../services/api';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(amount || 0);

const TransporterEarningsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    transportAPI.getTransporterBookings()
      .then((response) => {
        setBookings((response.data?.bookings || []).filter((booking) => booking.status === 'delivered'));
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.message || 'Could not load completed bookings.');
      })
      .finally(() => setLoading(false));
  }, []);

  const totalEarnings = bookings.reduce((total, booking) => total + (booking.estimatedFare || 0), 0);

  if (loading) return <LoadingSpinner message="Loading completed trip earnings..." size="large" />;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="border-b border-slate-200 pb-5">
        <p className="text-sm font-semibold text-amber-700">Transporter workspace</p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
          <Banknote className="h-6 w-6 text-emerald-700" /> Earnings
        </h1>
        <p className="mt-1 text-sm text-slate-500">Completed bookings only; amounts come from saved transport records.</p>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-slate-500">Completed-trip earnings</p>
        <p className="mt-2 text-3xl font-bold text-emerald-800">{formatCurrency(totalEarnings)}</p>
        <p className="mt-1 text-sm text-slate-500">{bookings.length} completed {bookings.length === 1 ? 'booking' : 'bookings'}</p>
      </section>

      {bookings.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No completed trips yet"
          description="Earnings appear here after a booking is marked delivered."
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Completed bookings</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {bookings.map((booking) => (
              <li key={booking._id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="flex items-center gap-2 font-semibold text-slate-900">
                    <MapPin className="h-4 w-4 text-amber-600" />
                    {booking.pickupLocation?.district} → {booking.destinationLocation?.district}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {booking.crop?.name || 'Produce'} · {booking.weightKg} kg · {booking.farmer?.name || 'Farmer'}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {booking.updatedAt ? new Date(booking.updatedAt).toLocaleDateString('en-IN') : 'Date unavailable'}
                  </p>
                </div>
                <p className="text-lg font-bold text-emerald-800">{formatCurrency(booking.estimatedFare)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default TransporterEarningsPage;
