import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Leaf,
  LocateFixed,
  MapPin,
  Package,
  RefreshCw,
  Route,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { transportAPI } from '../services/api';
import {
  distanceBetweenCoordinatesKm,
  formatEta,
  getCurrentCoordinates,
  getDrivingRoute,
  isValidCoordinates,
} from '../utils/transportRouting';
import LoadingSpinner from '../components/common/LoadingSpinner';

const cardMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

const formatDeparture = (date) => new Date(date).toLocaleString('en-IN', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const SharedTransportHubPage = () => {
  const { user, isAuthenticated, role } = useAuth();
  const [groups, setGroups] = useState([]);
  const [etaByGroup, setEtaByGroup] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [cargoWeight, setCargoWeight] = useState('');
  const [cropName, setCropName] = useState('');
  const [pickupVillage, setPickupVillage] = useState(user?.location?.village || '');
  const [pickupCoordinates, setPickupCoordinates] = useState(null);
  const [pickupStatus, setPickupStatus] = useState('idle');
  const [locationError, setLocationError] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joinSuccess, setJoinSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fareQuote, setFareQuote] = useState(null);
  const [fareLoading, setFareLoading] = useState(false);

  const openGroups = useMemo(() => groups.filter((group) => (
    ['open', 'matched'].includes(group.status) &&
    Number(group.remainingCapacityKg) > 0
  )), [groups]);

  const fetchSharedTrips = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');

    try {
      const response = await transportAPI.getSharedTrips();
      setGroups(response.data?.groups || []);
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Shared trips could not be loaded. Check your connection and try again.');
      console.error('Failed to load shared transport trips:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSharedTrips();
  }, []);

  useEffect(() => {
    let active = true;
    const calculateEtas = async () => {
      const estimates = await Promise.all(openGroups.map(async (group) => {
        const origin = group.route?.pickupCoordinates;
        const destination = group.route?.destinationCoordinates;
        if (!isValidCoordinates(origin) || !isValidCoordinates(destination)) {
          return [group._id, null];
        }
        try {
          const route = await getDrivingRoute(origin, destination);
          return [group._id, route];
        } catch {
          return [group._id, null];
        }
      }));
      if (active) setEtaByGroup(Object.fromEntries(estimates));
    };

    if (openGroups.length) calculateEtas();
    return () => { active = false; };
  }, [openGroups]);

  useEffect(() => {
    let active = true;
    const calculateFare = async () => {
      const weight = Number(cargoWeight);
      const vehicle = selectedGroup?.vehicle;
      const distanceKm = Number(selectedGroup?.route?.estimatedDistanceKm);
      if (!vehicle || !weight || weight < 10 || !distanceKm || !Number.isFinite(distanceKm)) {
        setFareQuote(null);
        return;
      }

      setFareLoading(true);
      try {
        const response = await transportAPI.getFareQuote({
          distanceKm,
          farePerKm: vehicle.farePerKm,
          baseFare: vehicle.baseFare,
          weightKg: weight,
        });
        if (active) setFareQuote(response.data?.quote || null);
      } catch (error) {
        if (active) {
          setFareQuote(null);
          setJoinError(error.response?.data?.message || 'The fare estimate is temporarily unavailable.');
        }
      } finally {
        if (active) setFareLoading(false);
      }
    };

    calculateFare();
    return () => { active = false; };
  }, [cargoWeight, selectedGroup]);

  const pickupDistanceToGroup = selectedGroup && isValidCoordinates(pickupCoordinates)
    ? Math.max(...(selectedGroup.members || []).map((member) => (
      isValidCoordinates(member.pickupCoordinates)
        ? distanceBetweenCoordinatesKm(pickupCoordinates, member.pickupCoordinates)
        : Infinity
    )))
    : null;
  const pickupIsCompatible = pickupDistanceToGroup !== null && pickupDistanceToGroup <= 3;
  const estimatedShare = selectedGroup && Number(cargoWeight) > 0
    ? Math.round(
      (Number(cargoWeight) / (Number(selectedGroup.currentTotalWeightKg) + Number(cargoWeight))) *
      Number(selectedGroup.totalTripFare)
    )
    : null;
  const estimatedSavings = fareQuote && estimatedShare !== null
    ? Math.max(0, Number(fareQuote.totalSoloFare) - estimatedShare)
    : null;

  const detectPickup = async () => {
    setPickupStatus('locating');
    setLocationError('');
    try {
      const coordinates = await getCurrentCoordinates();
      setPickupCoordinates(coordinates);
      setPickupStatus('located');
    } catch (error) {
      setPickupStatus('error');
      setLocationError(error.message);
    }
  };

  const openJoinModal = (group) => {
    setSelectedGroup(group);
    setCargoWeight('');
    setCropName('');
    setPickupVillage(user?.location?.village || '');
    setPickupCoordinates(null);
    setPickupStatus('idle');
    setLocationError('');
    setJoinError('');
    setJoinSuccess('');
    setFareQuote(null);
    if (isAuthenticated && role === 'farmer') detectPickup();
  };

  const handleJoinTrip = async (event) => {
    event.preventDefault();
    if (!isAuthenticated || role !== 'farmer') {
      setJoinError('Sign in with a Farmer account to join this trip.');
      return;
    }

    const weight = Number(cargoWeight);
    if (!weight || weight < 10) {
      setJoinError('Enter your cargo weight (at least 10 kg) to continue.');
      return;
    }
    if (weight > selectedGroup.remainingCapacityKg) {
      setJoinError(`This trip has room for ${Number(selectedGroup.remainingCapacityKg).toLocaleString()} kg more.`);
      return;
    }
    if (!isValidCoordinates(pickupCoordinates)) {
      setJoinError('Allow location access so we can confirm your pickup is close to this trip.');
      return;
    }
    if (!pickupIsCompatible) {
      setJoinError('Your current pickup point is more than 3 km from this trip’s farmer pickups. Choose a closer trip.');
      return;
    }
    if (!isValidCoordinates(selectedGroup.route?.destinationCoordinates)) {
      setJoinError('This trip is missing its delivery location. Refresh the trips or choose another one.');
      return;
    }

    setSubmitting(true);
    setJoinError('');
    try {
      const response = await transportAPI.joinSharedTrip(selectedGroup._id, {
        weightKg: weight,
        cropName: cropName || 'Agricultural Produce',
        pickupVillage,
        pickupLocation: {
          village: pickupVillage,
          district: selectedGroup.route.originDistrict,
          state: user?.location?.state || 'Maharashtra',
          coordinates: pickupCoordinates,
        },
        destinationLocation: {
          mandiOrAddress: selectedGroup.route.destinationMandi,
          district: selectedGroup.route.destinationDistrict,
          state: user?.location?.state || 'Maharashtra',
          coordinates: selectedGroup.route.destinationCoordinates,
        },
      });

      setJoinSuccess(response.data?.message || 'Your place on the shared trip is requested.');
      await fetchSharedTrips(true);
      setTimeout(() => {
        setSelectedGroup(null);
        setJoinSuccess('');
      }, 1800);
    } catch (error) {
      setJoinError(error.response?.data?.message || 'This trip could not be joined. Refresh the list and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LazyMotion features={domAnimation}>
    <main className="min-h-screen bg-[#f7f9f6] px-4 py-6 sm:px-6 sm:py-9">
      <div className="mx-auto max-w-7xl">
        <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-950 via-emerald-950 to-teal-900 p-6 text-white shadow-xl shadow-emerald-950/10 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-lime-300/10 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                <Users className="h-4 w-4" /> Shared by nearby farmers
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Good harvests travel together.</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-100/85 sm:text-base">
                Find a trip with room for your produce. Pickup points and delivery destinations must be close to the group route.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => fetchSharedTrips(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/15 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <Link
                to="/farmer/transport"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-emerald-950 transition hover:bg-emerald-50"
              >
                Plan a new trip <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="relative mt-7 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs text-emerald-50">
              <ShieldCheck className="h-4 w-4 text-lime-300" /> Capacity checked before joining
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs text-emerald-50">
              <MapPin className="h-4 w-4 text-lime-300" /> GPS pickup, no coordinates to type
            </span>
          </div>
        </header>

        <div className="mb-5 mt-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Live departures</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">Trips with space for your crop</h2>
            <p className="mt-1 text-sm text-slate-600">See departure time, route and the remaining load space before you join.</p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm sm:self-auto">
            <Truck className="h-4 w-4 text-emerald-700" /> {openGroups.length} open {openGroups.length === 1 ? 'trip' : 'trips'}
          </div>
        </div>

        <AnimatePresence>
          {loadError && (
            <m.div {...cardMotion} role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span>{loadError}</span>
              <button onClick={() => fetchSharedTrips(true)} className="inline-flex items-center gap-1.5 font-bold">
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Try again
              </button>
            </m.div>
          )}
        </AnimatePresence>

        {loading ? (
          <LoadingSpinner message="Finding trips with open cargo space…" size="large" />
        ) : openGroups.length === 0 ? (
          <m.section {...cardMotion} className="rounded-3xl border border-dashed border-emerald-200 bg-white px-6 py-12 text-center shadow-sm">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Truck className="h-7 w-7" />
            </span>
            <h3 className="mt-4 text-xl font-bold text-slate-950">No shared trips are open right now</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
              You can request shared transport and we’ll look for nearby farmers heading to the same destination.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/farmer/transport" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800">
                Request a shared match <ArrowRight className="h-4 w-4" />
              </Link>
              <button onClick={() => fetchSharedTrips(true)} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                Check again
              </button>
            </div>
          </m.section>
        ) : (
          <m.div className="grid gap-5 lg:grid-cols-2">
            {openGroups.map((group, index) => {
              const capacity = Number(group.maxVehicleCapacityKg) || 1;
              const used = Number(group.currentTotalWeightKg) || 0;
              const remaining = Number(group.remainingCapacityKg) || 0;
              const capacityPercent = Math.min(100, Math.round((used / capacity) * 100));
              const eta = etaByGroup[group._id];
              return (
                <m.article
                  key={group._id}
                  {...cardMotion}
                  transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.2) }}
                  className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg hover:shadow-slate-900/5"
                >
                  <div className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                          <Route className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Space available
                          </span>
                          <h3 className="mt-0.5 font-bold text-slate-950">
                            {group.route?.originVillage || group.route?.originDistrict}
                            {' → '}
                            {group.route?.destinationMandi || group.route?.destinationDistrict}
                          </h3>
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold capitalize text-emerald-800">
                        {group.status}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-slate-50 p-3.5">
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <CalendarDays className="h-3.5 w-3.5" /> Departure
                        </span>
                        <p className="mt-1.5 text-sm font-bold text-slate-900">{formatDeparture(group.scheduledDate)}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3.5">
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Clock3 className="h-3.5 w-3.5" /> Travel time
                        </span>
                        <p className="mt-1.5 text-sm font-bold text-slate-900">
                          {Object.prototype.hasOwnProperty.call(etaByGroup, group._id)
                            ? eta ? formatEta(eta.durationMinutes) : 'ETA unavailable'
                            : 'Calculating…'}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3.5">
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Package className="h-3.5 w-3.5" /> Remaining space
                        </span>
                        <p className="mt-1.5 text-sm font-extrabold text-emerald-800">{remaining.toLocaleString()} kg</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3.5">
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Truck className="h-3.5 w-3.5" /> Vehicle
                        </span>
                        <p className="mt-1.5 truncate text-sm font-bold text-slate-900">{group.vehicle?.vehicleType || 'Transport vehicle'}</p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">Cargo space used</span>
                        <span className="text-slate-500">{used.toLocaleString()} / {capacity.toLocaleString()} kg</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <m.div
                          initial={{ width: 0 }}
                          animate={{ width: `${capacityPercent}%` }}
                          transition={{ duration: 0.6 }}
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-500"
                        />
                      </div>
                    </div>

                    {group.members?.length > 0 && (
                      <details className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                        <summary className="cursor-pointer text-xs font-bold text-slate-800">
                          Farmers already on this trip ({group.members.length})
                        </summary>
                        <div className="mt-3 space-y-2">
                          {group.members.map((member, memberIndex) => (
                            <div key={member._id || member.booking || memberIndex} className="flex items-start justify-between gap-3 text-xs">
                              <span className="text-slate-600">
                                <strong className="text-slate-800">{member.farmer?.name || `Farmer ${memberIndex + 1}`}</strong>
                                {' · '}{member.cropName || 'Produce'} · {Number(member.weightKg).toLocaleString()} kg
                              </span>
                              <span className="shrink-0 font-semibold text-emerald-800">
                                ₹{Number(member.sharedAllocatedFare || 0).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Users className="h-4 w-4 text-emerald-700" />
                        {group.members?.length || 0} farmers sharing the trip
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-500">Whole trip fare · shared by cargo weight</p>
                        <p className="text-lg font-extrabold text-slate-950">₹{Number(group.totalTripFare || 0).toLocaleString()}</p>
                      </div>
                    </div>
                    {(group.transporter?.name || group.transporter?.phone) && (
                      <p className="mt-3 text-xs text-slate-600">
                        Transport partner: <strong className="text-slate-800">{group.transporter?.name || 'Assigned transporter'}</strong>
                        {group.transporter?.phone && <span> · {group.transporter.phone}</span>}
                      </p>
                    )}
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50/70 px-3 py-2.5 text-xs leading-5 text-emerald-950">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      Your share is calculated by cargo weight and confirmed when you join.
                    </p>
                  </div>

                  <div className="mt-auto flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <ShieldCheck className="h-4 w-4 text-emerald-700" />
                      Capacity checked before booking
                    </div>
                    {isAuthenticated && role === 'farmer' ? (
                      <button
                        onClick={() => openJoinModal(group)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"
                      >
                        Join trip <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <Link
                        to="/login"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"
                      >
                        Sign in to join <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                </m.article>
              );
            })}
          </m.div>
        )}

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Route distance and travel time are estimates from OpenStreetMap. Shared pickup and delivery points are verified by the transport service.
        </p>
      </div>

      <AnimatePresence>
        {selectedGroup && (
          <m.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !submitting) setSelectedGroup(null);
            }}
          >
            <m.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="join-trip-title"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-800">
                    <Users className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="join-trip-title" className="text-xl font-extrabold text-slate-950">Join this shared trip</h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {selectedGroup.route?.originDistrict} → {selectedGroup.route?.destinationMandi || selectedGroup.route?.destinationDistrict}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedGroup(null)}
                  disabled={submitting}
                  aria-label="Close join trip dialog"
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Available space</p>
                  <p className="mt-1 font-extrabold text-emerald-800">{Number(selectedGroup.remainingCapacityKg).toLocaleString()} kg</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Departure</p>
                  <p className="mt-1 font-bold text-slate-900">{formatDeparture(selectedGroup.scheduledDate)}</p>
                </div>
              </div>

              {joinSuccess && (
                <div role="status" className="mt-4 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {joinSuccess}
                </div>
              )}
              {joinError && (
                <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {joinError}
                </div>
              )}

              <form onSubmit={handleJoinTrip} className="mt-5 space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-800">Crop or produce</span>
                  <div className="relative">
                    <Leaf className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      value={cropName}
                      onChange={(event) => setCropName(event.target.value)}
                      placeholder="e.g. Tomatoes"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Your cargo weight <span className="font-normal text-slate-500">(kg)</span></span>
                    <div className="relative">
                      <Package className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="number"
                        required
                        min={10}
                        max={selectedGroup.remainingCapacityKg}
                        value={cargoWeight}
                        onChange={(event) => setCargoWeight(event.target.value)}
                        placeholder="Enter load"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                      />
                    </div>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Pickup village</span>
                    <input
                      value={pickupVillage}
                      onChange={(event) => setPickupVillage(event.target.value)}
                      placeholder="Farm village"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </label>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                        <LocateFixed className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Farm pickup GPS</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {pickupStatus === 'located'
                            ? 'Your pickup location is ready.'
                            : pickupStatus === 'locating'
                              ? 'Finding your location…'
                              : 'We’ll use your device location to check the trip.'}
                        </p>
                      </div>
                    </div>
                    {pickupStatus !== 'located' && (
                      <button
                        type="button"
                        onClick={detectPickup}
                        disabled={pickupStatus === 'locating'}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                      >
                        <LocateFixed className="h-4 w-4" />
                        {pickupStatus === 'locating' ? 'Locating…' : 'Detect my pickup'}
                      </button>
                    )}
                  </div>
                  {pickupStatus === 'located' && (
                    <p className={`mt-3 flex items-center gap-1.5 text-xs font-semibold ${
                      pickupIsCompatible ? 'text-emerald-800' : 'text-amber-800'
                    }`}>
                      {pickupIsCompatible
                        ? <CheckCircle2 className="h-4 w-4" />
                        : <AlertCircle className="h-4 w-4" />}
                      {pickupIsCompatible
                        ? `Pickup is about ${pickupDistanceToGroup.toFixed(1)} km from existing pickups.`
                        : 'Pickup must be within 3 km of the farmers on this trip.'}
                    </p>
                  )}
                  {locationError && <p role="alert" className="mt-2 text-xs text-rose-700">{locationError}</p>}
                </div>

                {Number(cargoWeight) >= 10 && Number(cargoWeight) <= Number(selectedGroup.remainingCapacityKg) && (
                  <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-violet-800">Estimated share for your cargo</p>
                        <p className="mt-1 text-2xl font-extrabold text-violet-950">
                          {estimatedShare === null ? 'Calculating…' : `₹${estimatedShare.toLocaleString()}`}
                        </p>
                      </div>
                      {fareLoading && <RefreshCw className="h-4 w-4 animate-spin text-violet-700" />}
                    </div>
                    {estimatedSavings !== null && (
                      <p className="mt-1 text-xs font-semibold text-emerald-800">
                        About ₹{estimatedSavings.toLocaleString()} less than a dedicated trip
                      </p>
                    )}
                    <p className="mt-2 border-t border-violet-100 pt-2 text-[11px] leading-5 text-violet-900/75">
                      Estimate uses the group fare split by cargo weight. Final capacity and fare are confirmed when you join.
                    </p>
                  </div>
                )}

                {isAuthenticated && role !== 'farmer' && (
                  <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Shared trips can only be joined from a Farmer account.</p>
                )}

                <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedGroup(null)}
                    disabled={submitting}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Not now
                  </button>
                  {isAuthenticated && role === 'farmer' ? (
                    <button
                      type="submit"
                      disabled={submitting || pickupStatus === 'locating' || !pickupIsCompatible}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? 'Joining trip…' : 'Join this trip'}
                      {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                    </button>
                  ) : (
                    <Link to="/login" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800">
                      Sign in as Farmer <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </form>
            </m.section>
          </m.div>
        )}
      </AnimatePresence>
    </main>
    </LazyMotion>
  );
};

export default SharedTransportHubPage;
