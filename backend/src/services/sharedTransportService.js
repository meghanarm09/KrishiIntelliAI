/**
 * Shared Transportation Service
 * Handles intelligent matching, pooled fare calculations, proportional cost splitting, and capacity tracking
 */

export const MAX_SHARED_LOCATION_DISTANCE_KM = 3;
export const MAX_SHARED_PICKUP_DATE_VARIANCE_DAYS = 3;

const EARTH_RADIUS_KM = 6371;

export const isValidCoordinates = (coordinates) => (
  coordinates !== null &&
  typeof coordinates === 'object' &&
  coordinates.latitude !== null &&
  coordinates.longitude !== null &&
  String(coordinates.latitude).trim() !== '' &&
  String(coordinates.longitude).trim() !== '' &&
  Number.isFinite(Number(coordinates.latitude)) &&
  Number.isFinite(Number(coordinates.longitude)) &&
  Number(coordinates.latitude) >= -90 &&
  Number(coordinates.latitude) <= 90 &&
  Number(coordinates.longitude) >= -180 &&
  Number(coordinates.longitude) <= 180
);

export const haversineDistanceKm = (first, second) => {
  if (!isValidCoordinates(first) || !isValidCoordinates(second)) {
    return Infinity;
  }

  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(Number(second.latitude) - Number(first.latitude));
  const longitudeDifference = toRadians(Number(second.longitude) - Number(first.longitude));
  const firstLatitude = toRadians(Number(first.latitude));
  const secondLatitude = toRadians(Number(second.latitude));
  const haversine = Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(firstLatitude) * Math.cos(secondLatitude) *
    Math.sin(longitudeDifference / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, haversine)));
};

export const getSharedBookingCompatibility = (first, second) => {
  const firstPickup = first.pickupLocation?.coordinates;
  const secondPickup = second.pickupLocation?.coordinates;
  const firstDestination = first.destinationLocation?.coordinates;
  const secondDestination = second.destinationLocation?.coordinates;
  const firstDate = new Date(first.pickupDate).getTime();
  const secondDate = new Date(second.pickupDate).getTime();

  if (
    !isValidCoordinates(firstPickup) ||
    !isValidCoordinates(secondPickup) ||
    !isValidCoordinates(firstDestination) ||
    !isValidCoordinates(secondDestination) ||
    !Number.isFinite(firstDate) ||
    !Number.isFinite(secondDate)
  ) {
    return null;
  }

  const pickupDistanceKm = haversineDistanceKm(firstPickup, secondPickup);
  const destinationDistanceKm = haversineDistanceKm(firstDestination, secondDestination);
  const pickupDateDifferenceDays = Math.abs(firstDate - secondDate) / (24 * 60 * 60 * 1000);

  if (
    pickupDistanceKm > MAX_SHARED_LOCATION_DISTANCE_KM ||
    destinationDistanceKm > MAX_SHARED_LOCATION_DISTANCE_KM ||
    pickupDateDifferenceDays > MAX_SHARED_PICKUP_DATE_VARIANCE_DAYS
  ) {
    return null;
  }

  return {
    pickupDistanceKm,
    destinationDistanceKm,
    pickupDateDifferenceDays,
  };
};

export const selectCapacityCompatibleBookings = (anchor, candidates, capacityKg) => {
  const capacity = Number(capacityKg);
  const anchorWeight = Number(anchor.weightKg);
  if (!Number.isFinite(capacity) || !Number.isFinite(anchorWeight) || anchorWeight <= 0 || anchorWeight > capacity) {
    return [];
  }

  const compatibleCandidates = candidates
    .filter((candidate) => (
      Number.isFinite(Number(candidate.weightKg)) &&
      Number(candidate.weightKg) > 0 &&
      getSharedBookingCompatibility(anchor, candidate) !== null
    ))
    .sort((first, second) => Number(first.weightKg) - Number(second.weightKg));

  const selected = [anchor];
  let totalWeightKg = anchorWeight;

  for (const candidate of compatibleCandidates) {
    if (
      selected.every((member) => getSharedBookingCompatibility(member, candidate) !== null) &&
      totalWeightKg + Number(candidate.weightKg) <= capacity
    ) {
      selected.push(candidate);
      totalWeightKg += Number(candidate.weightKg);
    }
  }

  return selected.length >= 2 ? selected : [];
};

export const calculateSoloFare = ({ distanceKm = 50, farePerKm = 25, baseFare = 500, weightKg = 100 }) => {
  // Solo trip pays full vehicle mobilization cost plus small load factor
  const dist = Math.max(10, Number(distanceKm) || 50);
  const rate = Math.max(15, Number(farePerKm) || 25);
  const base = Math.max(200, Number(baseFare) || 500);
  const weight = Math.max(10, Number(weightKg) || 100);

  // Dedicated single-hire trip cost: Base + (dist * rate) + weight handling charge
  const distanceCost = dist * rate;
  const weightHandling = Math.round(weight * 0.15);
  const total = Math.round(base + distanceCost + weightHandling);

  return {
    baseFare: base,
    distanceCost,
    weightHandling,
    totalSoloFare: total,
  };
};

/**
 * Recalculate all members' fares and savings when group membership changes
 */
export const recalculateSharedGroup = (group) => {
  if (!group || !group.members || group.members.length === 0) {
    group.currentTotalWeightKg = 0;
    group.remainingCapacityKg = group.maxVehicleCapacityKg;
    group.totalSavingsAllFarmers = 0;
    return group;
  }

  const totalWeight = group.members.reduce((acc, m) => acc + (m.weightKg || 0), 0);
  group.currentTotalWeightKg = totalWeight;
  group.remainingCapacityKg = Math.max(0, group.maxVehicleCapacityKg - totalWeight);

  // Total trip fare for the transporter (Fair fixed package price for full pooled load)
  const tripFare = Number(group.totalTripFare) || 0;

  let totalSavings = 0;

  // Split fare proportionally based on cargo weight share
  group.members.forEach((member) => {
    const weightShare = totalWeight > 0 ? (member.weightKg / totalWeight) : (1 / group.members.length);
    // Proportional shared cost:
    const sharedFare = Math.round(tripFare * weightShare);
    member.sharedAllocatedFare = sharedFare;

    // Compare with solo fare:
    const soloFare = member.individualSoloFare || calculateSoloFare({
      distanceKm: group.route?.estimatedDistanceKm || 50,
      weightKg: member.weightKg,
    }).totalSoloFare;

    member.individualSoloFare = soloFare;
    const savings = Math.max(0, soloFare - sharedFare);
    member.savings = savings;
    member.savingsPercent = soloFare > 0 ? Math.round((savings / soloFare) * 100) : 0;
    totalSavings += savings;
  });

  group.totalSavingsAllFarmers = totalSavings;

  // If vehicle is >= 90% full, mark status as matched/full
  if (group.remainingCapacityKg <= (group.maxVehicleCapacityKg * 0.1)) {
    if (group.status === 'open') {
      group.status = 'matched';
    }
  } else if (group.status === 'matched') {
    group.status = 'open';
  }

  return group;
};

/**
 * Match a farmer's transport requirement with compatible active shared groups
 */
export const findCompatibleSharedGroups = (availableGroups, {
  pickupCoordinates,
  destinationCoordinates,
  weightKg,
  pickupDate,
}) => {
  const reqWeight = Number(weightKg) || 0;
  if (!isValidCoordinates(pickupCoordinates) || !isValidCoordinates(destinationCoordinates)) {
    return [];
  }

  return availableGroups.filter(group => {
    if (group.status !== 'open') return false;
    if (group.remainingCapacityKg < reqWeight) return false;

    const candidate = {
      pickupLocation: { coordinates: pickupCoordinates },
      destinationLocation: { coordinates: destinationCoordinates },
      pickupDate: pickupDate || group.scheduledDate,
    };
    const members = group.members || [];

    return members.length > 0 && members.every((member) => {
      const existing = {
        pickupLocation: { coordinates: member.pickupCoordinates },
        destinationLocation: { coordinates: member.destinationCoordinates },
        pickupDate: member.pickupDate || group.scheduledDate,
      };
      return getSharedBookingCompatibility(candidate, existing) !== null;
    });
  });
};
