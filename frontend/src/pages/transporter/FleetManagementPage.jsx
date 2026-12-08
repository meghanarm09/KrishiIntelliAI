import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { transportAPI } from '../../services/api';
import { Truck, Plus, CheckCircle2, AlertCircle, X, Edit, ShieldCheck } from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const FleetManagementPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  
  // Form State
  const [vehicleType, setVehicleType] = useState('Mini Truck (Tata Ace / 1.5 Ton)');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [maxCapacityKg, setMaxCapacityKg] = useState(1500);
  const [farePerKm, setFarePerKm] = useState(25);
  const [baseFare, setBaseFare] = useState(500);
  const [status, setStatus] = useState('available');

  const [submitting, setSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState('');
  const [formError, setFormError] = useState('');

  const fetchFleet = async () => {
    setLoading(true);
    try {
      const res = await transportAPI.getMyVehicles();
      if (res.data?.vehicles) {
        setVehicles(res.data.vehicles);
      }
    } catch (err) {
      console.error('Failed to load fleet:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFleet();
  }, []);

  const openAddModal = () => {
    setEditingVehicleId(null);
    setVehicleType('Mini Truck (Tata Ace / 1.5 Ton)');
    setRegistrationNumber('');
    setMaxCapacityKg(1500);
    setFarePerKm(25);
    setBaseFare(500);
    setStatus('available');
    setFormError('');
    setFormSuccess('');
    setIsModalOpen(true);
  };

  const openEditModal = (v) => {
    setEditingVehicleId(v._id);
    setVehicleType(v.vehicleType);
    setRegistrationNumber(v.registrationNumber);
    setMaxCapacityKg(v.maxCapacityKg);
    setFarePerKm(v.farePerKm);
    setBaseFare(v.baseFare);
    setStatus(v.status);
    setFormError('');
    setFormSuccess('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    setFormSuccess('');

    try {
      const vehicleData = {
        vehicleType,
        registrationNumber: registrationNumber.toUpperCase().trim(),
        maxCapacityKg: Number(maxCapacityKg),
        farePerKm: Number(farePerKm),
        baseFare: Number(baseFare),
        status,
      };

      if (editingVehicleId) {
        await transportAPI.updateVehicle(editingVehicleId, vehicleData);
        setFormSuccess('Vehicle updated successfully!');
      } else {
        await transportAPI.createVehicle(vehicleData);
        setFormSuccess('Vehicle added to fleet successfully!');
      }

      fetchFleet();
      setTimeout(() => setIsModalOpen(false), 1500);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save vehicle');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
              <Truck className="w-3.5 h-3.5 text-amber-600" />
              <span>Fleet Carrier Management</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Commercial Transport Fleet
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Register commercial trucks, set per-km fare cards, and manage vehicle capacities.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all shadow-sm flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle</span>
          </button>
        </div>

        {/* Fleet Grid */}
        {loading ? (
          <LoadingSpinner message="Loading your vehicle fleet..." size="large" />
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No vehicles registered yet"
            description="Add your first commercial carrier (Tata Ace, Eicher, Lorry) to begin accepting bookings."
            actionText="Add Vehicle to Fleet"
            onAction={openAddModal}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles.map((v) => (
              <div
                key={v._id}
                className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                        {v.registrationNumber}
                      </span>
                      <h3 className="font-bold text-slate-900 text-lg mt-0.5">
                        {v.vehicleType}
                      </h3>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                      v.status === 'available' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {v.status}
                    </span>
                  </div>

                  <div className="mt-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-slate-400">Max Payload:</span>
                      <p className="font-extrabold text-slate-800 text-sm">{v.maxCapacityKg.toLocaleString()} kg</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Mileage Rate:</span>
                      <p className="font-extrabold text-emerald-700 text-sm">₹{v.farePerKm} / km</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Base Mobilization:</span>
                      <p className="font-bold text-slate-700">₹{v.baseFare}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Available Payload:</span>
                      <p className="font-bold text-slate-700">{v.availableCapacityKg} kg</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => openEditModal(v)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Vehicle / Rate</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ADD / EDIT VEHICLE MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingVehicleId ? 'Update Vehicle Details' : 'Add Vehicle to Fleet'}
                </h3>
              </div>

              {formSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-center gap-2 mb-3">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Vehicle Type
                  </label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 font-semibold"
                  >
                    <option value="Mini Truck (Tata Ace / 1.5 Ton)">Mini Truck (Tata Ace / 1.5 Ton)</option>
                    <option value="Medium Commercial (Eicher / 3.5 Ton)">Medium Commercial (Eicher / 3.5 Ton)</option>
                    <option value="Heavy Lorry (10-15 Ton)">Heavy Lorry (10-15 Ton)</option>
                    <option value="Tractor Trolley (3 Ton)">Tractor Trolley (3 Ton)</option>
                    <option value="Refrigerated Van (2.5 Ton)">Refrigerated Van (2.5 Ton)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Registration Number (RTO) *
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="MH 12 AB 1234"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl uppercase font-bold focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Payload Capacity (kg) *
                    </label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={maxCapacityKg}
                      onChange={(e) => setMaxCapacityKg(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Fare per km (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min={10}
                      value={farePerKm}
                      onChange={(e) => setFarePerKm(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Base Fare (₹)
                    </label>
                    <input
                      type="number"
                      min={100}
                      value={baseFare}
                      onChange={(e) => setBaseFare(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="available">Available</option>
                      <option value="busy">Busy / On Route</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-sm disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : 'Save Vehicle'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default FleetManagementPage;
