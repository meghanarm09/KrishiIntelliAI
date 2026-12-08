import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import { Building, Phone, MapPin, CheckCircle2, AlertCircle, Save } from 'lucide-react';

const BuyerProfilePage = () => {
  const { user, updateUser } = useAuth();
  
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [businessType, setBusinessType] = useState(user?.businessType || 'Wholesaler / Mandi Trader');
  const [district, setDistrict] = useState(user?.location?.district || 'Mumbai');
  const [state, setState] = useState(user?.location?.state || 'Maharashtra');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.location?.mandiOrAddress || '');
  const [latitude, setLatitude] = useState(user?.location?.coordinates?.latitude?.toString() || '');
  const [longitude, setLongitude] = useState(user?.location?.coordinates?.longitude?.toString() || '');

  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [locationError, setLocationError] = useState('');

  const useCurrentLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('This browser does not support device location.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLatitude(String(coords.latitude));
        setLongitude(String(coords.longitude));
        setLocating(false);
      },
      (locationRequestError) => {
        setLocationError(locationRequestError.message || 'Could not read this device location.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    setError('');

    try {
      const res = await authAPI.updateProfile({
        name,
        phone,
        businessType,
        location: {
          district,
          state,
          mandiOrAddress: deliveryAddress,
          ...(latitude !== '' && longitude !== '' ? {
            coordinates: {
              latitude: Number(latitude),
              longitude: Number(longitude),
            },
          } : {}),
        },
      });

      if (res.data?.success) {
        updateUser(res.data.user);
        setSuccess('Buyer profile updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        
        <div className="border-b border-slate-200 pb-5">
          <div className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
            <Building className="w-3.5 h-3.5 text-blue-600" />
            <span>Buyer Profile</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Wholesale Trading Profile
          </h1>
        </div>

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Company / Trade Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Contact Phone
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Business Entity Type
                </label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-semibold"
                >
                  <option value="Wholesaler / Mandi Trader">Wholesaler / Mandi Trader</option>
                  <option value="Retail Supermarket Chain">Retail Supermarket Chain</option>
                  <option value="Food Processing Industry">Food Processing Industry</option>
                  <option value="Institutional Caterer">Institutional Caterer</option>
                  <option value="Agricultural Exporter">Agricultural Exporter</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Operating District / Mandi
                </label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  State
                </label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Buyer Delivery / Warehouse Address
              </label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Mandi, warehouse, or delivery point"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Farmers can use this saved address when booking transport for an accepted offer.
              </p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-700">Delivery point GPS location</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Set this while at the delivery point so accepted-offer transport can use it automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={locating}
                  className="rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-blue-700 disabled:opacity-60"
                >
                  {locating ? 'Getting location...' : 'Use this device location'}
                </button>
              </div>
              {latitude && longitude && (
                <p className="mt-2 text-[11px] text-slate-600">
                  Saved GPS: {latitude}, {longitude}
                </p>
              )}
              {locationError && <p role="alert" className="mt-2 text-xs text-red-700">{locationError}</p>}
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-sm text-xs sm:text-sm disabled:opacity-50 flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving Changes...' : 'Save Profile Details'}</span>
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};

export default BuyerProfilePage;
