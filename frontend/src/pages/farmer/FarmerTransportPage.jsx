import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Leaf,
  LocateFixed,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { offersAPI, transportAPI } from '../../services/api';
import {
  distanceBetweenCoordinatesKm,
  formatEta,
  geocodeAddress,
  getCurrentCoordinates,
  getDrivingRoute,
  isValidCoordinates as coordinatesAreValid,
} from '../../utils/transportRouting';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const unitToKg = { kg: 1, quintal: 100, ton: 1000 };
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const normalized = (value) => String(value || '').trim().toLowerCase();
const offerQuantityKg = (offer) => Number(offer.offeredQuantity) * (unitToKg[offer.unit] || 1);
const tripShare = (group, weightKg) => Math.round(
  (Number(weightKg) / (Number(group.currentTotalWeightKg) + Number(weightKg))) * Number(group.totalTripFare)
);

const getTripCompatibility = (group, {
  pickupCoordinates,
  destinationCoordinates,
  pickupDate,
  weightKg,
}) => {
  if (
    !['open', 'matched'].includes(group.status) ||
    Number(group.remainingCapacityKg) < Number(weightKg)
  ) return false;

  const dateDifferenceDays = Math.abs(
    new Date(group.scheduledDate).getTime() - new Date(pickupDate).getTime()
  ) / (24 * 60 * 60 * 1000);
  if (!Number.isFinite(dateDifferenceDays) || dateDifferenceDays > 3) return false;

  return (group.members || []).every((member) => (
    coordinatesAreValid(member.pickupCoordinates) &&
    coordinatesAreValid(member.destinationCoordinates) &&
    distanceBetweenCoordinatesKm(pickupCoordinates, member.pickupCoordinates) <= 3 &&
    distanceBetweenCoordinatesKm(destinationCoordinates, member.destinationCoordinates) <= 3
  ));
};

const formatDate = (date) => new Date(date).toLocaleDateString('en-IN', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

const cardMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

const FarmerTransportPage = () => {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState('bookings');
  const [step, setStep] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [acceptedOffers, setAcceptedOffers] = useState([]);
  const [sharedGroups, setSharedGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [cropName, setCropName] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [pickupVillage, setPickupVillage] = useState(user?.location?.village || '');
  const [pickupDistrict, setPickupDistrict] = useState(user?.location?.district || '');
  const [pickupCoordinates, setPickupCoordinates] = useState(null);
  const [pickupStatus, setPickupStatus] = useState('idle');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [destinationDistrict, setDestinationDistrict] = useState('');
  const [destinationState, setDestinationState] = useState(user?.location?.state || 'India');
  const [destinationCoordinates, setDestinationCoordinates] = useState(null);
  const [pickupDate, setPickupDate] = useState(today);
  const [notes, setNotes] = useState('');

  const [route, setRoute] = useState(null);
  const [routeStatus, setRouteStatus] = useState('idle');
  const [routeError, setRouteError] = useState('');
  const [vehicleOptions, setVehicleOptions] = useState([]);
  const [vehicleError, setVehicleError] = useState('');
  const [selectedMode, setSelectedMode] = useState('dedicated');

  const selectedOffer = acceptedOffers.find((offer) => offer._id === selectedOfferId);
  const selectedVehicle = vehicleOptions[0] || null;
  const matchingGroups = useMemo(() => {
    if (
      !route ||
      selectedOffer ||
      !pickupCoordinates ||
      !destinationCoordinates ||
      !weightKg
    ) return [];
    return sharedGroups
      .filter((group) => getTripCompatibility(group, {
        pickupCoordinates,
        destinationCoordinates,
        pickupDate: route.pickupDate,
        weightKg,
      }))
      .sort((first, second) => (
        tripShare(first, Number(weightKg)) - tripShare(second, Number(weightKg))
      ));
  }, [
    destinationCoordinates,
    destinationDistrict,
    pickupCoordinates,
    pickupDate,
    pickupDistrict,
    route,
    selectedOffer,
    sharedGroups,
    weightKg,
  ]);
  const matchingGroup = matchingGroups[0] || null;
  const canJoinMatchingGroup = Boolean(matchingGroup && !selectedOffer);
  const sharedEstimatedFare = canJoinMatchingGroup
    ? tripShare(matchingGroup, Number(weightKg))
    : null;
  const sharedSavings = sharedEstimatedFare !== null && selectedVehicle
    ? Math.max(0, selectedVehicle.quote.totalSoloFare - sharedEstimatedFare)
    : null;
  const canRequestShared = !selectedOffer ||
    coordinatesAreValid(selectedOffer.buyer?.location?.coordinates);
  const recommendedMode = sharedEstimatedFare !== null && (!selectedVehicle || sharedSavings > 0)
    ? 'shared'
    : selectedVehicle
      ? 'dedicated'
      : canRequestShared
        ? 'shared'
        : 'none';

  const loadTransportData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      transportAPI.getFarmerBookings(),
      transportAPI.getVehicles(),
      offersAPI.getFarmerOffers(),
      transportAPI.getSharedTrips(),
    ]);

    if (results[0].status === 'fulfilled') {
      setBookings(results[0].value.data?.bookings || []);
    }
    if (results[1].status === 'fulfilled') {
      setVehicles(results[1].value.data?.vehicles || []);
    }
    if (results[2].status === 'fulfilled') {
      setAcceptedOffers((results[2].value.data?.offers || [])
        .filter((offer) => offer.status === 'accepted'));
    }
    if (results[3].status === 'fulfilled') {
      setSharedGroups(results[3].value.data?.groups || []);
    }

    const failedRequests = results.filter((result) => result.status === 'rejected');
    if (failedRequests.length) {
      setLoadError('Some transport details could not be loaded. Check your connection and refresh.');
      console.error('Failed to load transport data:', failedRequests.map((result) => result.reason));
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadTransportData();
  }, []);

  const locatePickup = async () => {
    setPickupStatus('locating');
    setRouteError('');
    try {
      const currentCoordinates = await getCurrentCoordinates();
      setPickupCoordinates(currentCoordinates);
      setPickupStatus('located');
    } catch (error) {
      setPickupStatus('error');
      setRouteError(error.message);
    }
  };

  const startBooking = () => {
    setActiveView('new');
    setStep(1);
    setActionError('');
    setActionSuccess('');
    if (!pickupCoordinates) locatePickup();
  };

  const resetRouteOptions = () => {
    setRoute(null);
    setVehicleOptions([]);
    setRouteError('');
    setVehicleError('');
  };

  const handleAcceptedOfferChange = (offerId) => {
    const offer = acceptedOffers.find((item) => item._id === offerId);
    setSelectedOfferId(offerId);
    resetRouteOptions();

    if (!offer) {
      setCropName('');
      setWeightKg('');
      setPickupVillage(user?.location?.village || '');
      setPickupDistrict(user?.location?.district || '');
      setDestinationAddress('');
      setDestinationDistrict('');
      setDestinationState(user?.location?.state || 'India');
      setDestinationCoordinates(null);
      return;
    }

    const buyerLocation = offer.buyer?.location || {};
    const cropLocation = offer.crop?.location || {};
    setCropName(offer.crop?.name || 'Produce');
    setWeightKg(String(offerQuantityKg(offer)));
    setPickupVillage(cropLocation.village || user?.location?.village || '');
    setPickupDistrict(cropLocation.district || user?.location?.district || '');
    setDestinationAddress(
      buyerLocation.mandiOrAddress || buyerLocation.village || offer.buyer?.name || ''
    );
    setDestinationDistrict(buyerLocation.district || '');
    setDestinationState(buyerLocation.state || user?.location?.state || 'India');
    if (coordinatesAreValid(buyerLocation.coordinates)) {
      setDestinationCoordinates(buyerLocation.coordinates);
    } else {
      setDestinationCoordinates(null);
    }
  };

  const handleDestinationAddressChange = (value) => {
    setDestinationAddress(value);
    if (!selectedOfferId) {
      setDestinationCoordinates(null);
    }
    resetRouteOptions();
  };

  const prepareRouteAndOptions = async () => {
    setActionError('');
    setRouteError('');
    setVehicleError('');
    setRouteStatus('calculating');
    let locatingPickup = false;

    try {
      if (!pickupDistrict.trim() || !destinationDistrict.trim()) {
        throw new Error('Add the pickup and delivery districts to plan the trip.');
      }
      if (!Number(weightKg) || Number(weightKg) < 10) {
        throw new Error('Enter cargo weighing at least 10 kg.');
      }
      if (selectedOffer && Number(weightKg) > offerQuantityKg(selectedOffer)) {
        throw new Error(`This offer covers up to ${offerQuantityKg(selectedOffer)} kg.`);
      }
      let originPoint = pickupCoordinates;
      if (!coordinatesAreValid(originPoint)) {
        locatingPickup = true;
        setPickupStatus('locating');
        originPoint = await getCurrentCoordinates();
        setPickupCoordinates(originPoint);
        setPickupStatus('located');
        locatingPickup = false;
      }

      let destinationPoint = destinationCoordinates;
      if (!coordinatesAreValid(destinationPoint)) {
        destinationPoint = await geocodeAddress(
          `${destinationAddress}, ${destinationDistrict}, ${destinationState}, India`
        );
        setDestinationCoordinates(destinationPoint);
      }
      if (!destinationAddress.trim()) {
        throw new Error('Add a delivery address or select an accepted buyer offer.');
      }

      const routeEstimate = await getDrivingRoute(originPoint, destinationPoint);
      const routeDetails = {
        ...routeEstimate,
        destinationCoordinates: destinationPoint,
        pickupDate: new Date(pickupDate || today),
      };
      setRoute(routeDetails);
      setRouteStatus('ready');

      const compatibleVehicles = vehicles.filter((vehicle) => {
        if (vehicle.status !== 'available') return false;
        if (Number(vehicle.availableCapacityKg) < Number(weightKg)) return false;
        const supportedRoutes = vehicle.supportedRoutes || [];
        return !supportedRoutes.length || supportedRoutes.some((item) => (
          normalized(item.fromDistrict) === normalized(pickupDistrict) &&
          normalized(item.toDistrict) === normalized(destinationDistrict)
        ));
      });

      const quotedVehicles = await Promise.allSettled(compatibleVehicles.map(async (vehicle) => {
        const registeredRoute = (vehicle.supportedRoutes || []).find((item) => (
          normalized(item.fromDistrict) === normalized(pickupDistrict) &&
          normalized(item.toDistrict) === normalized(destinationDistrict)
        ));
        const distanceKm = Number(registeredRoute?.estimatedDistanceKm) || routeEstimate.distanceKm;
        const quoteResponse = await transportAPI.getFareQuote({
          distanceKm,
          farePerKm: vehicle.farePerKm,
          baseFare: vehicle.baseFare,
          weightKg: Number(weightKg),
        });
        if (!quoteResponse.data?.quote) throw new Error('Vehicle fare estimate was unavailable.');
        return {
          vehicle,
          quote: quoteResponse.data.quote,
          distanceKm,
        };
      }));
      const availableOptions = quotedVehicles
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value)
        .sort((first, second) => first.quote.totalSoloFare - second.quote.totalSoloFare);

      setVehicleOptions(availableOptions);
      setVehicleError(
        availableOptions.length
          ? ''
          : compatibleVehicles.length
            ? 'Vehicle prices are temporarily unavailable. You can still request shared transport.'
            : 'No registered vehicle currently has enough capacity for this load and route.'
      );
      setSelectedMode('dedicated');
      setStep(2);
    } catch (error) {
      if (locatingPickup) setPickupStatus('error');
      setRouteStatus('error');
      setRouteError(error.message || 'We could not plan this route. Check the locations and try again.');
    }
  };

  const handleJoinTrip = async () => {
    if (!matchingGroup) return;
    if (selectedOffer) {
      setActionError('To keep this accepted offer linked to the booking, send a shared request instead of joining an existing trip.');
      return;
    }

    setSubmitting(true);
    setActionError('');
    try {
      const response = await transportAPI.joinSharedTrip(matchingGroup._id, {
        weightKg: Number(weightKg),
        cropName: cropName || 'Agricultural Produce',
        pickupVillage,
        pickupLocation: {
          village: pickupVillage,
          district: pickupDistrict,
          state: user?.location?.state || 'Maharashtra',
          coordinates: pickupCoordinates,
        },
        destinationLocation: {
          mandiOrAddress: destinationAddress,
          district: destinationDistrict,
          state: destinationState,
          coordinates: destinationCoordinates,
        },
      });
      setActionSuccess(response.data?.message || 'You joined the shared trip.');
      setActiveView('bookings');
      await loadTransportData(true);
    } catch (error) {
      setActionError(error.response?.data?.message || 'This trip could not be joined. Refresh the available trips and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookingSubmit = async () => {
    if (selectedMode === 'shared' && canJoinMatchingGroup) {
      await handleJoinTrip();
      return;
    }

    setSubmitting(true);
    setActionError('');
    setActionSuccess('');

    try {
      if (selectedMode === 'dedicated' && !selectedVehicle) {
        throw new Error('There is no suitable dedicated vehicle for this trip. Choose shared transport or try later.');
      }
      if (selectedMode === 'shared' && selectedOffer && !coordinatesAreValid(selectedOffer.buyer?.location?.coordinates)) {
        throw new Error('Ask the buyer to save delivery GPS in their profile before requesting a shared match.');
      }

      const response = await transportAPI.createBooking({
        vehicleId: selectedMode === 'dedicated' ? selectedVehicle.vehicle._id : undefined,
        sharedRequest: selectedMode === 'shared',
        offerId: selectedOfferId || undefined,
        pickupLocation: {
          village: pickupVillage,
          district: pickupDistrict,
          state: user?.location?.state || 'Maharashtra',
          coordinates: selectedMode === 'shared' ? pickupCoordinates : undefined,
        },
        destinationLocation: {
          mandiOrAddress: destinationAddress,
          district: destinationDistrict,
          state: destinationState,
          coordinates: selectedMode === 'shared' ? destinationCoordinates : undefined,
        },
        weightKg: Number(weightKg),
        distanceKm: selectedVehicle?.distanceKm || route.distanceKm,
        pickupDate: pickupDate || new Date(),
        notes: notes || cropName,
      });

      setActionSuccess(response.data?.message || 'Your transport request has been sent.');
      setActiveView('bookings');
      setStep(1);
      await loadTransportData(true);
    } catch (error) {
      setActionError(error.response?.data?.message || error.message || 'Your transport request could not be sent. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel this transport request?')) return;
    try {
      await transportAPI.cancelBooking(bookingId);
      await loadTransportData(true);
    } catch (error) {
      setActionError(error.response?.data?.message || 'This booking could not be cancelled. Please try again.');
    }
  };

  const displayBooking = () => (
    <div className="space-y-5">
      {loading ? (
        <LoadingSpinner message="Loading your transport requests..." size="large" />
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-emerald-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Truck className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">Your next trip starts here</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
            Book a dedicated truck or find farmers heading to the same market. We’ll help plan the route.
          </p>
          <button
            onClick={startBooking}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"
          >
            Plan a transport trip <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {bookings.map((booking) => (
            <m.article
              key={booking._id}
              {...cardMotion}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    booking.isSharedRequest ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700'
                  }`}>
                    {booking.isSharedRequest ? <Users className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">
                      {booking.isSharedRequest ? 'Shared transport' : 'Dedicated truck'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {booking.pickupLocation?.district} → {booking.destinationLocation?.district}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold capitalize text-amber-800">
                  {String(booking.status || 'requested').replaceAll('_', ' ')}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Cargo</p>
                  <p className="mt-1 font-semibold text-slate-900">{Number(booking.weightKg).toLocaleString()} kg</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Estimated fare</p>
                  <p className="mt-1 font-semibold text-emerald-800">
                    {booking.isSharedRequest && !booking.sharedGroup
                      ? 'Price after match'
                      : `₹${Number(booking.estimatedFare || 0).toLocaleString()}`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pickup day</p>
                  <p className="mt-1 font-semibold text-slate-900">{formatDate(booking.pickupDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Transporter</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {booking.transporter?.name || (booking.isSharedRequest ? 'Finding a match' : 'Assigned')}
                  </p>
                </div>
              </div>

              {booking.sharedGroup && (
                <div className="mt-3 rounded-2xl border border-violet-100 bg-violet-50/60 p-4 text-sm">
                  <p className="font-bold text-violet-950">
                    {booking.sharedGroup.currentTotalWeightKg?.toLocaleString()} kg pooled
                    <span className="ml-1 font-medium text-violet-800">
                      · Trip estimate ₹{booking.sharedGroup.totalTripFare?.toLocaleString()}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-violet-800">
                    {booking.sharedGroup.route?.originVillage || booking.sharedGroup.route?.originDistrict}
                    {' → '}
                    {booking.sharedGroup.route?.destinationMandi || booking.sharedGroup.route?.destinationDistrict}
                  </p>
                  {booking.sharedGroup.members?.length > 0 && (
                    <details className="mt-3 border-t border-violet-100 pt-3">
                      <summary className="cursor-pointer text-xs font-bold text-violet-900">
                        See farmers and cargo split ({booking.sharedGroup.members.length})
                      </summary>
                      <div className="mt-2 space-y-2">
                        {booking.sharedGroup.members.map((member, index) => (
                          <div key={member._id || member.booking || index} className="flex items-start justify-between gap-3 text-xs">
                            <span className="text-slate-700">
                              <strong>{member.farmer?.name || `Farmer ${index + 1}`}</strong>
                              {' · '}{member.cropName || 'Produce'} · {Number(member.weightKg).toLocaleString()} kg
                            </span>
                            <span className="shrink-0 font-semibold text-violet-900">
                              ₹{Number(member.sharedAllocatedFare || 0).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              )}

              {['requested', 'accepted'].includes(booking.status) && (
                <button
                  onClick={() => handleCancelBooking(booking._id)}
                  className="mt-4 text-xs font-semibold text-rose-700 hover:text-rose-900"
                >
                  Cancel request
                </button>
              )}
            </m.article>
          ))}
        </div>
      )}
    </div>
  );

  const displayFleet = () => (
    <div className="space-y-4">
      {vehicles.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Truck className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="mt-3 font-bold text-slate-900">No vehicles to show yet</h2>
          <p className="mt-1 text-sm text-slate-600">Available transporter vehicles will appear here when registered.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((vehicle) => (
            <m.article
              key={vehicle._id}
              {...cardMotion}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Truck className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold capitalize text-emerald-800">
                  {vehicle.status}
                </span>
              </div>
              <h3 className="mt-4 font-bold text-slate-900">{vehicle.vehicleType}</h3>
              <p className="mt-1 text-xs text-slate-500">{vehicle.registrationNumber}</p>
              <div className="mt-4 flex justify-between rounded-2xl bg-slate-50 p-3 text-sm">
                <span className="text-slate-600">Load limit</span>
                <strong className="text-slate-900">{Number(vehicle.maxCapacityKg).toLocaleString()} kg</strong>
              </div>
              <p className="mt-3 text-xs text-slate-600">
                Rate card: <strong>₹{Number(vehicle.farePerKm).toLocaleString()}/km</strong>
              </p>
              <p className="mt-3 text-xs text-slate-600">
                Fleet partner: <strong>{vehicle.transporter?.name || 'Verified transporter'}</strong>
                {vehicle.transporter?.phone && <span> · {vehicle.transporter.phone}</span>}
              </p>
            </m.article>
          ))}
        </div>
      )}
    </div>
  );

  const displayBookingFlow = () => (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0">
        <div className="mb-5 flex items-center justify-between gap-4">
          <button
            onClick={() => {
              if (step === 1) setActiveView('bookings');
              else setStep(step - 1);
            }}
            className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" /> {step === 1 ? 'My requests' : 'Back'}
          </button>
          <div className="flex items-center gap-2" aria-label={`Step ${step} of 3`}>
            {[1, 2, 3].map((number) => (
              <React.Fragment key={number}>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  step >= number ? 'bg-emerald-700 text-white' : 'bg-white text-slate-400 ring-1 ring-slate-200'
                }`}>
                  {step > number ? <Check className="h-4 w-4" /> : number}
                </span>
                {number < 3 && <span className={`h-0.5 w-7 ${step > number ? 'bg-emerald-600' : 'bg-slate-200'}`} />}
              </React.Fragment>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <m.div key="trip-details" {...cardMotion} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Step 1 · Trip details</p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Where is your harvest going?</h2>
                <p className="mt-1 text-sm text-slate-600">Choose an accepted offer or enter the delivery point. We’ll find your route.</p>
              </div>

              <div className="space-y-5">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-800">Accepted buyer offer <span className="font-normal text-slate-400">(optional)</span></span>
                  <select
                    value={selectedOfferId}
                    onChange={(event) => handleAcceptedOfferChange(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                  >
                    <option value="">Book without an accepted offer</option>
                    {acceptedOffers.map((offer) => (
                      <option key={offer._id} value={offer._id}>
                        {offer.crop?.name || 'Produce'} · {offer.buyer?.name || 'Buyer'} · {offer.offeredQuantity} {offer.unit}
                      </option>
                    ))}
                  </select>
                  {acceptedOffers.length === 0 && (
                    <span className="mt-1.5 block text-xs text-slate-500">Accepted offers will show here when available.</span>
                  )}
                  {selectedOffer && (
                    <span className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                      <BadgeCheck className="h-4 w-4" /> Crop, quantity and buyer destination filled from the accepted offer.
                    </span>
                  )}
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Crop</span>
                    <div className="relative">
                      <Leaf className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={cropName}
                        onChange={(event) => setCropName(event.target.value)}
                        readOnly={Boolean(selectedOffer)}
                        placeholder="e.g. Tomatoes"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 read-only:text-slate-500"
                      />
                    </div>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Cargo weight <span className="font-normal text-slate-500">(kg)</span></span>
                    <div className="relative">
                      <Package className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="number"
                        min="10"
                        max={selectedOffer ? offerQuantityKg(selectedOffer) : undefined}
                        value={weightKg}
                        onChange={(event) => {
                          setWeightKg(event.target.value);
                          resetRouteOptions();
                        }}
                        placeholder="Enter your load"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                      />
                    </div>
                    {selectedOffer && (
                      <span className="mt-1.5 block text-xs text-slate-500">
                        Up to {offerQuantityKg(selectedOffer).toLocaleString()} kg from this accepted offer.
                      </span>
                    )}
                  </label>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                        <LocateFixed className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Farm pickup location</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {pickupStatus === 'located'
                            ? `GPS detected near ${pickupVillage || pickupDistrict || 'your current location'}`
                            : pickupStatus === 'locating'
                              ? 'Finding your current location…'
                              : `${pickupVillage || 'Farm'}${pickupDistrict ? ` · ${pickupDistrict}` : ''}`}
                        </p>
                      </div>
                    </div>
                    {pickupStatus !== 'located' && (
                      <button
                        type="button"
                        onClick={locatePickup}
                        disabled={pickupStatus === 'locating'}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                      >
                        <LocateFixed className="h-4 w-4" />
                        {pickupStatus === 'locating' ? 'Locating…' : 'Detect pickup GPS'}
                      </button>
                    )}
                  </div>
                  <p className="mt-3 text-[11px] leading-5 text-slate-600">
                    Allow location access when asked. Be near the farm pickup point for the best match.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Pickup district</span>
                    <input
                      value={pickupDistrict}
                      onChange={(event) => {
                        setPickupDistrict(event.target.value);
                        resetRouteOptions();
                      }}
                      placeholder="Farm district"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Pickup village</span>
                    <input
                      value={pickupVillage}
                      onChange={(event) => setPickupVillage(event.target.value)}
                      placeholder="Village or farm name"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Delivery address or mandi</span>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={destinationAddress}
                        onChange={(event) => handleDestinationAddressChange(event.target.value)}
                        readOnly={Boolean(selectedOffer)}
                        placeholder="Buyer warehouse, mandi, or delivery point"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 read-only:text-slate-500"
                      />
                    </div>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Delivery district</span>
                    <input
                      value={destinationDistrict}
                      onChange={(event) => {
                        setDestinationDistrict(event.target.value);
                        if (!selectedOfferId) setDestinationCoordinates(null);
                        resetRouteOptions();
                      }}
                      readOnly={Boolean(selectedOffer)}
                      placeholder="Destination district"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 read-only:text-slate-500"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-800">Delivery state</span>
                    <input
                      value={destinationState}
                      onChange={(event) => {
                        setDestinationState(event.target.value);
                        if (!selectedOfferId) setDestinationCoordinates(null);
                        resetRouteOptions();
                      }}
                      readOnly={Boolean(selectedOffer)}
                      placeholder="Delivery state"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 read-only:text-slate-500"
                    />
                  </label>
                </div>

                {selectedOffer && !selectedOffer.buyer?.location?.coordinates && (
                  <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>The buyer hasn’t saved delivery GPS yet. Dedicated routing can use the address; shared matching needs the buyer to save the delivery point in their profile.</span>
                  </div>
                )}

                <label className="block max-w-xs">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-800">Preferred pickup day</span>
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date"
                      min={today}
                      value={pickupDate}
                      onChange={(event) => {
                        setPickupDate(event.target.value);
                        resetRouteOptions();
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>
                </label>

                {routeError && (
                  <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {routeError}
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[11px] text-slate-500">Map route estimates use OpenStreetMap.</p>
                  <button
                    type="button"
                    onClick={prepareRouteAndOptions}
                    disabled={routeStatus === 'calculating' || pickupStatus === 'locating'}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                  >
                    {routeStatus === 'calculating' ? 'Finding the best route…' : 'Find my transport options'}
                    {routeStatus === 'calculating'
                      ? <RefreshCw className="h-4 w-4 animate-spin" />
                      : <ArrowRight className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </m.div>
          )}

          {step === 2 && (
            <m.div key="transport-options" {...cardMotion} className="space-y-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Step 2 · Choose a ride</p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Your route is ready</h2>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-emerald-700" />{pickupDistrict} → {destinationDistrict}</span>
                  <span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-emerald-700" />{route?.distanceKm} km by road</span>
                  <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-emerald-700" />{formatEta(route?.durationMinutes)}</span>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <m.button
                  type="button"
                  onClick={() => setSelectedMode('dedicated')}
                  whileHover={{ y: -3 }}
                  className={`relative rounded-3xl border-2 p-5 text-left shadow-sm transition sm:p-6 ${
                    selectedMode === 'dedicated'
                      ? 'border-emerald-600 bg-white ring-4 ring-emerald-100'
                      : 'border-slate-200 bg-white hover:border-emerald-200'
                  }`}
                >
                  {recommendedMode === 'dedicated' && (
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                      <Sparkles className="h-3 w-3" /> AI pick
                    </span>
                  )}
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                    <Truck className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-950">Dedicated Truck</h3>
                  <p className="mt-1 max-w-xs text-sm text-slate-600">A vehicle reserved for your harvest, selected automatically for your route and cargo.</p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Estimated price</p>
                      <p className="mt-1 text-xl font-extrabold text-slate-950">
                        {selectedVehicle ? `₹${selectedVehicle.quote.totalSoloFare.toLocaleString()}` : 'Unavailable'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Estimated arrival</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">{formatEta(route?.durationMinutes)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-start gap-2 text-xs">
                    {selectedVehicle ? (
                      <>
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                        <span className="text-slate-600">
                          Best fit: {selectedVehicle.vehicle.vehicleType} · {Number(selectedVehicle.vehicle.availableCapacityKg).toLocaleString()} kg available
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <span className="text-amber-800">{vehicleError}</span>
                      </>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                    <span className="font-semibold text-slate-700">Your savings</span>
                    <span className="font-bold text-slate-500">No pooling discount</span>
                  </div>
                  {selectedMode === 'dedicated' && (
                    <span className="absolute bottom-5 right-5 text-emerald-700"><CheckCircle2 className="h-5 w-5" /></span>
                  )}
                </m.button>

                <m.button
                  type="button"
                  onClick={() => setSelectedMode('shared')}
                  whileHover={{ y: -3 }}
                  disabled={Boolean(selectedOffer && !coordinatesAreValid(selectedOffer.buyer?.location?.coordinates))}
                  className={`relative rounded-3xl border-2 p-5 text-left shadow-sm transition disabled:cursor-not-allowed disabled:opacity-70 sm:p-6 ${
                    selectedMode === 'shared'
                      ? 'border-violet-600 bg-white ring-4 ring-violet-100'
                      : 'border-slate-200 bg-white hover:border-violet-200'
                  }`}
                >
                  {recommendedMode === 'shared' && (
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                      <Sparkles className="h-3 w-3" /> AI pick
                    </span>
                  )}
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-800">
                    <Users className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-950">Shared Transport</h3>
                  <p className="mt-1 max-w-xs text-sm text-slate-600">Share a trip with farmers going to a nearby pickup and the same destination.</p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-violet-50 p-3">
                      <p className="text-[11px] text-violet-700">Your estimated share</p>
                      <p className="mt-1 text-xl font-extrabold text-violet-950">
                        {sharedEstimatedFare !== null ? `₹${sharedEstimatedFare.toLocaleString()}` : 'After match'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-violet-50 p-3">
                      <p className="text-[11px] text-violet-700">Estimated arrival</p>
                      <p className="mt-1 text-sm font-bold text-violet-950">{formatEta(route?.durationMinutes)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-start gap-2 text-xs">
                    {sharedEstimatedFare !== null ? (
                      <>
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                        <span className="text-violet-900">
                          {matchingGroup.title} · save about ₹{sharedSavings?.toLocaleString()} versus a dedicated ride.
                        </span>
                      </>
                    ) : (
                      <>
                        <Users className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                        <span className="text-slate-600">
                          {selectedOffer && !selectedOffer.buyer?.location?.coordinates
                            ? 'Ask the buyer to save delivery GPS before requesting a shared match.'
                            : 'No compatible trip yet. Request a match and see the shared fare once a group is formed.'}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                    <span className="font-semibold text-slate-700">Available matches</span>
                    <span className="font-bold text-violet-800">
                      {matchingGroups.length ? `${matchingGroups.length} trip${matchingGroups.length === 1 ? '' : 's'}` : 'Find a group'}
                    </span>
                  </div>
                  {selectedMode === 'shared' && (
                    <span className="absolute bottom-5 right-5 text-violet-700"><CheckCircle2 className="h-5 w-5" /></span>
                  )}
                </m.button>
              </div>

              {selectedMode === 'shared' && selectedOffer && matchingGroup && (
                <div role="status" className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
                  <strong>Accepted offer protected.</strong> We’ll send this as a shared request with the offer attached. The group’s final fare is confirmed after matching.
                </div>
              )}
              {selectedMode === 'shared' && selectedOffer && !selectedOffer.buyer?.location?.coordinates && (
                <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Shared matching needs the buyer’s saved delivery GPS. Dedicated booking can still use the buyer’s saved address.
                </div>
              )}

              {routeError && (
                <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{routeError}</div>
              )}
              {vehicleError && !selectedVehicle && selectedMode === 'dedicated' && (
                <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{vehicleError}</div>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Change trip details
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={selectedMode === 'dedicated' && !selectedVehicle}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Review booking <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </m.div>
          )}

          {step === 3 && (
            <m.div key="booking-review" {...cardMotion} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Step 3 · Review</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Ready to send your request?</h2>
              <p className="mt-1 text-sm text-slate-600">Check the trip details before we send it to the transporter.</p>

              <div className="mt-6 rounded-2xl bg-slate-50 p-5">
                <div className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    selectedMode === 'shared' ? 'bg-violet-100 text-violet-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {selectedMode === 'shared' ? <Users className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
                  </span>
                  <div>
                    <p className="font-bold text-slate-950">{selectedMode === 'shared' ? 'Shared Transport' : 'Dedicated Truck'}</p>
                    <p className="text-xs text-slate-500">{cropName || 'Agricultural produce'} · {Number(weightKg).toLocaleString()} kg</p>
                  </div>
                </div>
                <div className="my-4 h-px bg-slate-200" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">Pickup</p>
                    <p className="mt-1 font-semibold text-slate-900">{pickupVillage || pickupDistrict} · {pickupDistrict}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Delivery</p>
                    <p className="mt-1 font-semibold text-slate-900">{destinationAddress} · {destinationDistrict}, {destinationState}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Route & ETA</p>
                    <p className="mt-1 font-semibold text-slate-900">{route?.distanceKm} km · {formatEta(route?.durationMinutes)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Pickup day</p>
                    <p className="mt-1 font-semibold text-slate-900">{formatDate(pickupDate)}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800" />
                <div className="text-sm">
                  <p className="font-bold text-emerald-950">
                    {selectedMode === 'shared'
                      ? canJoinMatchingGroup
                        ? `Estimated share ₹${sharedEstimatedFare?.toLocaleString()} · save about ₹${sharedSavings?.toLocaleString()}.`
                        : 'Shared fare confirmed after matching'
                      : 'Best available vehicle selected'}
                  </p>
                  <p className="mt-1 text-emerald-900">
                    {selectedMode === 'shared' && canJoinMatchingGroup
                      ? matchingGroup.title
                      : selectedMode === 'shared'
                      ? 'Your request will be matched with compatible farmers. Final share depends on the matched group and vehicle.'
                      : `${selectedVehicle?.vehicle.vehicleType} · estimated total ₹${selectedVehicle?.quote.totalSoloFare.toLocaleString()}.`}
                  </p>
                </div>
              </div>

              <label className="mt-4 block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-800">Pickup notes <span className="font-normal text-slate-500">(optional)</span></span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Anything the driver should know about your harvest or pickup?"
                  className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                />
              </label>

              {actionError && (
                <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {actionError}
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <button
                  onClick={() => setStep(2)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Back to options
                </button>
                <button
                  onClick={handleBookingSubmit}
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                >
                  {submitting
                    ? selectedMode === 'shared' && canJoinMatchingGroup ? 'Joining trip…' : 'Sending request…'
                    : selectedMode === 'shared' && canJoinMatchingGroup
                      ? 'Join matched shared trip'
                      : selectedMode === 'shared'
                        ? 'Request shared transport'
                        : 'Send booking request'}
                  {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </section>

      <aside className="space-y-4">
        <div className="rounded-3xl bg-slate-950 p-5 text-white shadow-sm">
          <div className="flex items-center gap-2 text-amber-300">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">SmartKrishi suggestion</span>
          </div>
          <h3 className="mt-3 text-lg font-extrabold">
            {route
              ? recommendedMode === 'shared'
                ? sharedSavings > 0
                  ? 'Share this route to save'
                  : 'Find a shared ride for this route'
                : recommendedMode === 'dedicated'
                  ? 'Dedicated truck is the best fit'
                  : 'No suitable vehicle found yet'
              : 'We’ll compare the options for you'}
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            {route
              ? recommendedMode === 'shared' && sharedSavings > 0
                ? `A compatible trip could save about ₹${sharedSavings.toLocaleString()} at your current cargo weight.`
                : recommendedMode === 'shared'
                  ? 'No suitable dedicated vehicle is ready for this load. Request shared transport and we’ll look for nearby farmers.'
                  : recommendedMode === 'dedicated'
                    ? 'Your cargo fits a registered vehicle. We chose the lowest current quote for your route.'
                    : 'Ask the buyer to save a delivery GPS point before requesting shared matching, or try again later for a vehicle.'
              : 'Route, cargo weight and available vehicles are checked before we recommend a ride.'}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-bold text-slate-900">Your details stay simple</p>
          <ul className="mt-3 space-y-3 text-xs leading-5 text-slate-600">
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />Pickup GPS detected from your device.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />Accepted offer details are filled in for you.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />Vehicle capacity and fare checked automatically.</li>
          </ul>
        </div>
      </aside>
    </div>
  );

  return (
    <LazyMotion features={domAnimation}>
    <main className="min-h-screen bg-[#f7f9f6] px-4 py-6 sm:px-6 sm:py-9">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 p-6 text-white shadow-xl shadow-emerald-950/10 sm:p-9">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                <Truck className="h-4 w-4" /> Farm-to-market transport
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Move your harvest, simply.</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100/85 sm:text-base">
                Tell us what you’re moving. We’ll find your route and compare dedicated and shared rides.
              </p>
            </div>
            {activeView !== 'new' && (
              <button
                onClick={startBooking}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-emerald-950 shadow-sm transition hover:bg-emerald-50"
              >
                <Package className="h-4 w-4" /> Plan a trip <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
          {activeView !== 'new' && (
            <div className="mt-7 flex flex-wrap gap-2">
              {[
                ['bookings', 'My requests'],
                ['fleet', 'Available vehicles'],
              ].map(([view, label]) => (
                <button
                  key={view}
                  onClick={() => setActiveView(view)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    activeView === view ? 'bg-white text-emerald-950' : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  {label}
                </button>
              ))}
              <Link
                to="/shared-transport"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/15"
              >
                Browse shared trips <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </header>

        <AnimatePresence>
          {loadError && (
            <m.div {...cardMotion} role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span>{loadError}</span>
              <button onClick={() => loadTransportData(true)} className="inline-flex shrink-0 items-center gap-1.5 font-bold">
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </m.div>
          )}
          {actionSuccess && activeView !== 'new' && (
            <m.div {...cardMotion} role="status" className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
              <CheckCircle2 className="h-5 w-5" /> {actionSuccess}
            </m.div>
          )}
        </AnimatePresence>

        {activeView === 'new'
          ? displayBookingFlow()
          : activeView === 'fleet'
            ? displayFleet()
            : displayBooking()}

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Road distance and travel time are estimates from OpenStreetMap. Final fare and vehicle availability are confirmed by the transport service.
        </p>
      </div>
    </main>
    </LazyMotion>
  );
};

export default FarmerTransportPage;
