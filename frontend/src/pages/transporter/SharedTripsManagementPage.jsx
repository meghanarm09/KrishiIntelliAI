import React, { useState, useEffect } from 'react';
import { transportAPI } from '../../services/api';
import { Truck, Users, CheckCircle2, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const SharedTripsManagementPage = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchTrips = async () => {
    setLoading(true);
    try {
      const res = await transportAPI.getMySharedTrips();
      if (res.data?.groups) {
        setGroups(res.data.groups);
      }
    } catch (err) {
      console.error('Failed to load shared trips:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const updateStatus = async (groupId, status) => {
    setActionMessage('');
    setActionError('');
    try {
      const res = await transportAPI.updateSharedTripStatus(groupId, status);
      if (res.data?.success) {
        setActionMessage(res.data.message);
        fetchTrips();
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to update shared trip status');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="border-b border-slate-200 pb-5">
          <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
            <Users className="w-3.5 h-3.5 text-amber-600" />
            <span>Multi-Farmer Freight Aggregation</span>
          </div>

          {actionMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs">
              {actionMessage}
            </div>
          )}
          {actionError && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs">
              {actionError}
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Shared Pooled Freight Trips
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Review automatically matched farmer requests, cargo capacity, pickup locations, and shared fare allocations.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading pooled freight trips..." size="large" />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No shared trips active"
            description="Active shared trips will appear here with payload capacity metrics."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {groups.map((group) => {
              const capacityPercent = Math.min(
                100,
                Math.round(((group.currentTotalWeightKg || 0) / (group.maxVehicleCapacityKg || 1)) * 100)
              );

              return (
                <div
                  key={group._id}
                  className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all space-y-4"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                        Route: {group.route?.originVillage || group.route?.originDistrict} ➔ {group.route?.destinationMandi || group.route?.destinationDistrict}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                        {group.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Pickup: {group.route?.originVillage || group.route?.originDistrict}, {group.route?.originDistrict}
                        {' · '}Destination: {group.route?.destinationMandi}, {group.route?.destinationDistrict}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Pickup date: {new Date(group.scheduledDate).toLocaleDateString('en-IN')}
                        {' · '}Route estimate: {group.route?.estimatedDistanceKm} km
                      </p>
                    </div>

                    <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full uppercase">
                      {group.status}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-700">Consolidated Cargo</span>
                      <span className="text-emerald-700">
                        {group.currentTotalWeightKg} / {group.maxVehicleCapacityKg} kg ({capacityPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200">
                      <div
                        className="bg-emerald-600 h-full rounded-full transition-all"
                        style={{ width: `${capacityPercent}%` }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Available remaining space: <strong>{group.remainingCapacityKg} kg</strong>
                    </p>
                  </div>

                  {/* Participating Farmers Roster */}
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Consolidated Produce Load Manifest:
                    </p>
                    <div className="space-y-2">
                      {group.members?.map((m, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex justify-between items-center text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800">
                              {m.farmer?.name || `Farmer ${idx + 1}`}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {m.weightKg} kg {m.cropName} • Pickup: {m.pickupVillage || group.route?.originDistrict}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-extrabold text-emerald-700">₹{m.sharedAllocatedFare}</p>
                            <p className="text-[10px] text-slate-400">Farmer Share</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                    <span className="text-slate-500">Total Transporter Revenue:</span>
                    <strong className="text-slate-900 text-sm">₹{group.totalTripFare?.toLocaleString()}</strong>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap justify-end gap-2">
                    {['requested', 'open', 'matched'].includes(group.status) ? (
                      <button
                        onClick={() => updateStatus(group._id, 'confirmed')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl"
                      >
                        Confirm Trip
                      </button>
                    ) : null}
                    {group.status === 'confirmed' ? (
                      <button
                        onClick={() => updateStatus(group._id, 'in_transit')}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl"
                      >
                        Mark In Transit
                      </button>
                    ) : null}
                    {group.status === 'in_transit' ? (
                      <button
                        onClick={() => updateStatus(group._id, 'completed')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl"
                      >
                        Mark Completed
                      </button>
                    ) : null}
                    {['open', 'matched', 'confirmed'].includes(group.status) ? (
                      <button
                        onClick={() => {
                          if (window.confirm('Cancel this shared trip?')) updateStatus(group._id, 'cancelled');
                        }}
                        className="bg-white text-red-600 border border-red-200 text-xs font-bold px-4 py-2 rounded-xl"
                      >
                        Cancel Trip
                      </button>
                    ) : null}
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};

export default SharedTripsManagementPage;
