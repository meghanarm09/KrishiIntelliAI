import Vehicle from '../models/Vehicle.js';
import Crop from '../models/Crop.js';
import Offer from '../models/Offer.js';
import TransportBooking from '../models/TransportBooking.js';
import SharedTransportGroup from '../models/SharedTransportGroup.js';
import {
  calculateSoloFare,
  getSharedBookingCompatibility,
  isValidCoordinates,
  recalculateSharedGroup,
  selectCapacityCompatibleBookings,
} from '../services/sharedTransportService.js';

// ==================== VEHICLE MANAGEMENT ====================

export const createVehicle = async (req, res, next) => {
  try {
    const { vehicleType, registrationNumber, maxCapacityKg, farePerKm, baseFare, supportedRoutes } = req.body;

    if (!registrationNumber || !maxCapacityKg) {
      return res.status(400).json({ success: false, message: 'Registration number and max capacity are required' });
    }

    const existing = await Vehicle.findOne({ registrationNumber: registrationNumber.toUpperCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A vehicle with this registration number already exists' });
    }

    const vehicle = await Vehicle.create({
      transporter: req.user._id,
      vehicleType: vehicleType || 'Mini Truck (Tata Ace / 1.5 Ton)',
      registrationNumber: registrationNumber.toUpperCase().trim(),
      maxCapacityKg: Number(maxCapacityKg),
      availableCapacityKg: Number(maxCapacityKg),
      farePerKm: Number(farePerKm) || 25,
      baseFare: Number(baseFare) || 500,
      supportedRoutes: supportedRoutes || [{ fromDistrict: 'Pune', toDistrict: 'Mumbai', estimatedDistanceKm: 150 }],
      status: 'available',
    });
    const sharedGroups = await createPendingSharedTransportGroups();

    res.status(201).json({
      success: true,
      message: 'Vehicle added to fleet successfully',
      vehicle,
      sharedGroups,
    });
  } catch (error) {
    next(error);
  }
};

export const getTransporterVehicles = async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ transporter: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: vehicles.length, vehicles });
  } catch (error) {
    next(error);
  }
};

export const getAllAvailableVehicles = async (req, res, next) => {
  try {
    const { district, minCapacity } = req.query;
    const query = { status: 'available' };

    if (minCapacity) {
      query.availableCapacityKg = { $gte: Number(minCapacity) };
    }

    if (district) {
      query.$or = [
        { 'supportedRoutes.fromDistrict': district },
        { 'supportedRoutes.toDistrict': district },
      ];
    }

    const vehicles = await Vehicle.find(query)
      .populate('transporter', 'name phone rating')
      .sort({ farePerKm: 1 });

    res.status(200).json({ success: true, count: vehicles.length, vehicles });
  } catch (error) {
    next(error);
  }
};

export const updateVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    if (vehicle.transporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized to modify this vehicle' });
    }

    const editableFields = ['vehicleType', 'registrationNumber', 'farePerKm', 'baseFare', 'status', 'supportedRoutes'];
    for (const field of editableFields) {
      if (req.body[field] !== undefined) {
        vehicle[field] = field === 'registrationNumber'
          ? String(req.body[field]).toUpperCase().trim()
          : req.body[field];
      }
    }

    if (req.body.registrationNumber !== undefined) {
      const duplicate = await Vehicle.findOne({
        registrationNumber: vehicle.registrationNumber,
        _id: { $ne: vehicle._id },
      });
      if (duplicate) {
        return res.status(409).json({ success: false, message: 'A vehicle with this registration number already exists' });
      }
    }

    const previousMaxCapacity = vehicle.maxCapacityKg;
    const usedCapacity = Math.max(0, previousMaxCapacity - vehicle.availableCapacityKg);
    if (req.body.maxCapacityKg !== undefined) {
      const requestedCapacity = Number(req.body.maxCapacityKg);
      if (!Number.isFinite(requestedCapacity) || requestedCapacity < 100) {
        return res.status(400).json({ success: false, message: 'Capacity must be at least 100 kg' });
      }
      vehicle.maxCapacityKg = requestedCapacity;
      vehicle.availableCapacityKg = Math.max(
        0,
        vehicle.maxCapacityKg - usedCapacity
      );
    }
    if (vehicle.availableCapacityKg === 0 && vehicle.status === 'available') vehicle.status = 'busy';
    await vehicle.save();
    const sharedGroups = vehicle.status === 'available'
      ? await createPendingSharedTransportGroups()
      : [];

    res.status(200).json({ success: true, message: 'Vehicle updated', vehicle, sharedGroups });
  } catch (error) {
    next(error);
  }
};

// ==================== BOOKINGS & FARE CALCULATION ====================

export const calculateFareQuote = async (req, res, next) => {
  try {
    const { distanceKm = 50, farePerKm = 25, baseFare = 500, weightKg = 100 } = req.body;
    const values = [distanceKm, farePerKm, baseFare, weightKg].map(Number);
    if (
      values.some((value) => !Number.isFinite(value)) ||
      values[0] <= 0 ||
      values[1] <= 0 ||
      values[2] < 0 ||
      values[3] <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Distance, fare per km, and cargo weight must be positive; base fare cannot be negative.',
      });
    }
    const solo = calculateSoloFare({ distanceKm, farePerKm, baseFare, weightKg });

    res.status(200).json({
      success: true,
      quote: {
        ...solo,
        sharedQuoteAvailable: false,
        disclaimer: 'Solo fare estimate only. A shared fare requires a current route-compatible trip and capacity check.',
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createBooking = async (req, res, next) => {
  try {
    const {
      vehicleId,
      cropId,
      offerId,
      pickupLocation,
      destinationLocation,
      weightKg,
      distanceKm,
      pickupDate,
      notes,
      sharedRequest = false,
    } = req.body;

    const weight = Number(weightKg);
    const distance = Number(distanceKm);
    const isSharedRequest = sharedRequest === true;
    let bookingPickupLocation = pickupLocation;
    let bookingDestinationLocation = destinationLocation;
    let bookingCropId = cropId;
    let acceptedOffer = null;

    if (offerId) {
      acceptedOffer = await Offer.findOne({
        _id: offerId,
        farmer: req.user._id,
        status: 'accepted',
      })
        .populate('crop')
        .populate('buyer', 'name location');
      if (!acceptedOffer) {
        return res.status(400).json({
          success: false,
          message: 'Only an accepted buyer offer belonging to your account can be booked for transport.',
        });
      }

      const unitToKg = { kg: 1, quintal: 100, ton: 1000 };
      const acceptedQuantityKg = acceptedOffer.offeredQuantity * unitToKg[acceptedOffer.unit];
      if (weight > acceptedQuantityKg) {
        return res.status(400).json({
          success: false,
          message: `Cargo weight cannot exceed the accepted offer quantity of ${acceptedQuantityKg} kg.`,
        });
      }

      const buyerLocation = acceptedOffer.buyer.location;
      const cropLocation = acceptedOffer.crop.location;
      bookingCropId = acceptedOffer.crop._id;
      bookingPickupLocation = {
        ...pickupLocation,
        village: cropLocation.village || pickupLocation?.village || '',
        district: cropLocation.district,
        state: cropLocation.state,
      };
      bookingDestinationLocation = {
        village: buyerLocation.village || '',
        mandiOrAddress: buyerLocation.mandiOrAddress || buyerLocation.village || acceptedOffer.buyer.name,
        district: buyerLocation.district,
        state: buyerLocation.state,
        coordinates: buyerLocation.coordinates,
      };
    }

    if (!bookingPickupLocation?.district || !bookingDestinationLocation?.district || !Number.isFinite(weight) || weight < 10) {
      return res.status(400).json({
        success: false,
        message: 'Pickup district, destination district, and cargo weight of at least 10 kg are required.',
      });
    }
    if (!Number.isFinite(distance) || distance <= 0) {
      return res.status(400).json({ success: false, message: 'A positive route distance in kilometres is required.' });
    }

    if (isSharedRequest && (
      !isValidCoordinates(bookingPickupLocation.coordinates) ||
      !isValidCoordinates(bookingDestinationLocation.coordinates)
    )) {
      return res.status(400).json({
        success: false,
        message: 'Valid latitude and longitude coordinates are required for both pickup and destination to request shared transport.',
      });
    }

    if (!isSharedRequest && !vehicleId) {
      return res.status(400).json({ success: false, message: 'Select an available vehicle for this booking.' });
    }

    let selectedVehicle = null;
    let vehicle = null;
    if (!isSharedRequest) {
      selectedVehicle = await Vehicle.findById(vehicleId);
      if (!selectedVehicle || selectedVehicle.status !== 'available') {
        return res.status(400).json({ success: false, message: 'The selected vehicle is unavailable.' });
      }

      const normalizedOrigin = bookingPickupLocation.district.trim().toLowerCase();
      const normalizedDestination = bookingDestinationLocation.district.trim().toLowerCase();
      const supportedRoutes = selectedVehicle.supportedRoutes || [];
      const matchingRoute = supportedRoutes.find((route) =>
        route.fromDistrict.trim().toLowerCase() === normalizedOrigin &&
        route.toDistrict.trim().toLowerCase() === normalizedDestination
      );
      if (supportedRoutes.length > 0 && !matchingRoute) {
        return res.status(400).json({ success: false, message: 'The selected vehicle does not serve this route.' });
      }
      if (matchingRoute?.estimatedDistanceKm && distance !== matchingRoute.estimatedDistanceKm) {
        return res.status(400).json({
          success: false,
          message: `Use the vehicle route distance of ${matchingRoute.estimatedDistanceKm} km.`,
        });
      }
    }

    if (bookingCropId) {
      const crop = await Crop.findOne({ _id: bookingCropId, farmer: req.user._id });
      if (!crop) {
        return res.status(404).json({ success: false, message: 'The selected crop was not found in your listings.' });
      }
      const unitToKg = { kg: 1, quintal: 100, ton: 1000 };
      const cropQuantityKg = crop.quantity * unitToKg[crop.unit];
      if (weight > cropQuantityKg) {
        return res.status(400).json({ success: false, message: 'Cargo weight exceeds the selected crop quantity.' });
      }
    }

    let fareInfo = null;
    if (!isSharedRequest) {
      vehicle = await Vehicle.findOneAndUpdate(
        {
          _id: selectedVehicle._id,
          status: 'available',
          availableCapacityKg: { $gte: weight },
        },
        { $inc: { availableCapacityKg: -weight } },
        { new: true }
      );
      if (!vehicle) {
        return res.status(409).json({ success: false, message: 'Vehicle capacity changed or is insufficient. Refresh and try again.' });
      }
      if (vehicle.availableCapacityKg === 0) {
        await Vehicle.updateOne({ _id: vehicle._id, availableCapacityKg: 0 }, { $set: { status: 'busy' } });
      }

      fareInfo = calculateSoloFare({
        distanceKm: distance,
        farePerKm: vehicle.farePerKm,
        baseFare: vehicle.baseFare,
        weightKg: weight,
      });
    }

    let booking;
    try {
      booking = await TransportBooking.create({
        farmer: req.user._id,
        transporter: vehicle?.transporter || null,
        vehicle: vehicle?._id || null,
        crop: bookingCropId || null,
        offer: acceptedOffer?._id || null,
        pickupLocation: bookingPickupLocation,
        destinationLocation: bookingDestinationLocation,
        weightKg: weight,
        distanceKm: distance,
        pickupDate: pickupDate || Date.now(),
        estimatedFare: fareInfo?.totalSoloFare || 0,
        fareCalculationBreakdown: fareInfo ? {
          baseFare: fareInfo.baseFare,
          distanceCost: fareInfo.distanceCost,
          soloEstimatedFare: fareInfo.totalSoloFare,
          sharedDiscountPercent: 0,
          savedAmount: 0,
        } : undefined,
        isShared: false,
        isSharedRequest,
        status: 'requested',
        notes: notes || '',
      });
    } catch (error) {
      if (vehicle) {
        const restoredVehicle = await Vehicle.findByIdAndUpdate(
          vehicle._id,
          { $inc: { availableCapacityKg: weight } },
          { new: true }
        );
        if (restoredVehicle?.status === 'busy' && restoredVehicle.availableCapacityKg > 0) {
          restoredVehicle.status = 'available';
          await restoredVehicle.save();
        }
      }
      throw error;
    }

    let matchedGroups = [];
    if (isSharedRequest) {
      matchedGroups = await createPendingSharedTransportGroups();
      booking = await TransportBooking.findById(booking._id)
        .populate('transporter', 'name phone rating')
        .populate('vehicle')
        .populate('crop', 'name quantity unit')
        .populate('offer', 'offeredQuantity unit status buyer')
        .populate('sharedGroup');
    }
    const matchedGroup = matchedGroups.find((group) =>
      group.members.some((member) => member.booking.toString() === booking._id.toString())
    );

    res.status(201).json({
      success: true,
      message: isSharedRequest
        ? matchedGroup
          ? 'Shared transport group matched and booking requests were sent to the transporter.'
          : 'Shared transport request saved. It will be matched when compatible farmers and a vehicle are available.'
        : 'Transport booking request submitted successfully',
      booking,
      matchedGroup: matchedGroup || null,
    });
  } catch (error) {
    next(error);
  }
};

export const getFarmerBookings = async (req, res, next) => {
  try {
    const bookings = await TransportBooking.find({ farmer: req.user._id })
      .populate('transporter', 'name phone rating')
      .populate('vehicle')
      .populate('crop', 'name quantity unit')
      .populate({
        path: 'sharedGroup',
        populate: [
          { path: 'members.farmer', select: 'name phone' },
          { path: 'transporter', select: 'name phone rating' },
          { path: 'vehicle' },
        ],
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

export const getTransporterBookings = async (req, res, next) => {
  try {
    const bookings = await TransportBooking.find({ transporter: req.user._id })
      .populate('farmer', 'name phone location')
      .populate('vehicle')
      .populate('crop', 'name quantity unit')
      .populate('sharedGroup')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const booking = await TransportBooking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (req.user.role !== 'transporter' || booking.transporter?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the assigned transporter can update this booking' });
    }
    if (booking.sharedGroup) {
      return res.status(400).json({
        success: false,
        message: 'Update shared bookings from the shared trip request so every farmer receives the same status.',
      });
    }

    const allowedTransitions = {
      requested: ['accepted', 'rejected'],
      accepted: ['in_transit'],
      in_transit: ['delivered'],
    };
    if (!allowedTransitions[booking.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update a booking from "${booking.status}" to "${status}".`,
      });
    }

    booking.status = status;
    await booking.save();

    if (booking.vehicle) {
      const vehicle = await Vehicle.findById(booking.vehicle);
      if (vehicle) {
        if (['rejected', 'delivered'].includes(status)) {
          vehicle.availableCapacityKg = Math.min(
            vehicle.maxCapacityKg,
            vehicle.availableCapacityKg + booking.weightKg
          );
        }
        if (['rejected', 'delivered'].includes(status) || status === 'accepted') {
          vehicle.status = vehicle.availableCapacityKg > 0 ? 'available' : 'busy';
        }
        await vehicle.save();
      }
    }
    if (['rejected', 'delivered'].includes(status)) {
      await createPendingSharedTransportGroups();
    }

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${status}`,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await TransportBooking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (['in_transit', 'delivered'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel a booking that is already in transit or delivered' });
    }

    if (!['requested', 'accepted'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: 'Only a pending or accepted booking can be cancelled.' });
    }

    if (booking.isShared && booking.sharedGroup) {
      const group = await SharedTransportGroup.findById(booking.sharedGroup);
      if (!group || !['requested', 'open', 'matched'].includes(group.status)) {
        return res.status(400).json({
          success: false,
          message: 'This shared trip can no longer be changed by one farmer. Contact the assigned transporter.',
        });
      }

      const previousGroupWeight = group.currentTotalWeightKg;
      group.members = group.members.filter((member) => (
        member.booking?.toString() !== booking._id.toString()
      ));
      booking.status = 'cancelled';
      await booking.save();

      const vehicle = await Vehicle.findById(group.vehicle);
      if (group.members.length < 2) {
        const remainingBookingIds = group.members.map((member) => member.booking).filter(Boolean);
        await TransportBooking.updateMany(
          { _id: { $in: remainingBookingIds }, status: 'requested' },
          {
            $set: { isShared: false, estimatedFare: 0 },
            $unset: { sharedGroup: 1, vehicle: 1, transporter: 1 },
          }
        );
        booking.sharedGroup = undefined;
        booking.isShared = false;
        await booking.save();
        await group.deleteOne();
        if (vehicle) await restoreReservedVehicleCapacity(vehicle._id, previousGroupWeight);
      } else {
        recalculateSharedGroup(group);
        await group.save();
        for (const member of group.members) {
          await TransportBooking.updateOne(
            { _id: member.booking, sharedGroup: group._id, status: 'requested' },
            {
              $set: {
                estimatedFare: member.sharedAllocatedFare,
                'fareCalculationBreakdown.sharedDiscountPercent': member.savingsPercent,
                'fareCalculationBreakdown.savedAmount': member.savings,
              },
            }
          );
        }
        if (vehicle) await restoreReservedVehicleCapacity(vehicle._id, booking.weightKg);
      }

      await createPendingSharedTransportGroups();
      return res.status(200).json({ success: true, message: 'Shared transport request cancelled successfully', booking });
    }

    booking.status = 'cancelled';
    await booking.save();

    if (booking.vehicle) {
      const vehicle = await Vehicle.findById(booking.vehicle);
      if (vehicle) {
        vehicle.availableCapacityKg = Math.min(
          vehicle.maxCapacityKg,
          vehicle.availableCapacityKg + booking.weightKg
        );
        vehicle.status = 'available';
        await vehicle.save();
      }
    }
    await createPendingSharedTransportGroups();
    res.status(200).json({ success: true, message: 'Booking cancelled successfully', booking });
  } catch (error) {
    next(error);
  }
};

// ==================== SHARED TRANSPORTATION POOLING ====================

const restoreReservedVehicleCapacity = async (vehicleId, weightKg) => {
  const vehicle = await Vehicle.findByIdAndUpdate(
    vehicleId,
    { $inc: { availableCapacityKg: weightKg } },
    { new: true }
  );
  if (vehicle?.status === 'busy' && vehicle.availableCapacityKg > 0) {
    vehicle.status = 'available';
    await vehicle.save();
  }
};

const createPendingSharedTransportGroups = async () => {
  const ungroupedBookings = await TransportBooking.find({
    isSharedRequest: true,
    isShared: false,
    status: 'requested',
    sharedGroup: { $exists: false },
  })
    .populate('farmer', 'name phone location')
    .populate('crop', 'name')
    .sort({ pickupDate: 1, createdAt: 1 });

  const pendingBookings = [...ungroupedBookings];
  const groups = [];

  for (const anchor of ungroupedBookings) {
    const anchorIndex = pendingBookings.findIndex((booking) => booking._id.equals(anchor._id));
    if (anchorIndex === -1) continue;

    const compatibleCandidates = pendingBookings
      .filter((booking) => (
        !booking._id.equals(anchor._id) &&
        getSharedBookingCompatibility(anchor, booking) !== null
      ))
      .sort((first, second) => {
        const firstCompatibility = getSharedBookingCompatibility(anchor, first);
        const secondCompatibility = getSharedBookingCompatibility(anchor, second);
        return (
          firstCompatibility.pickupDistanceKm + firstCompatibility.destinationDistanceKm -
          secondCompatibility.pickupDistanceKm - secondCompatibility.destinationDistanceKm
        );
      });

    if (compatibleCandidates.length === 0) continue;

    const vehicles = await Vehicle.find({
      status: 'available',
      isAvailableForSharing: true,
      availableCapacityKg: { $gte: anchor.weightKg },
    }).sort({ availableCapacityKg: -1, createdAt: 1 });

    let groupCreated = false;
    for (const vehicle of vehicles) {
      const selectedBookings = selectCapacityCompatibleBookings(
        anchor,
        compatibleCandidates,
        vehicle.availableCapacityKg
      );
      if (selectedBookings.length < 2) continue;

      const totalWeightKg = selectedBookings.reduce((total, booking) => total + booking.weightKg, 0);
      const reservedVehicle = await Vehicle.findOneAndUpdate(
        {
          _id: vehicle._id,
          status: 'available',
          isAvailableForSharing: true,
          availableCapacityKg: { $gte: totalWeightKg },
        },
        { $inc: { availableCapacityKg: -totalWeightKg } },
        { new: true }
      );
      if (!reservedVehicle) continue;

      let group;
      try {
        const routeDistanceKm = Math.max(...selectedBookings.map((booking) => booking.distanceKm));
        const totalTripFare = calculateSoloFare({
          distanceKm: routeDistanceKm,
          farePerKm: vehicle.farePerKm,
          baseFare: vehicle.baseFare,
          weightKg: totalWeightKg,
        }).totalSoloFare;
        const members = selectedBookings.map((booking) => ({
          farmer: booking.farmer._id,
          booking: booking._id,
          cropName: booking.crop?.name || 'Produce',
          weightKg: booking.weightKg,
          individualSoloFare: calculateSoloFare({
            distanceKm: booking.distanceKm,
            farePerKm: vehicle.farePerKm,
            baseFare: vehicle.baseFare,
            weightKg: booking.weightKg,
          }).totalSoloFare,
          sharedAllocatedFare: 0,
          pickupVillage: booking.pickupLocation.village || '',
          pickupCoordinates: booking.pickupLocation.coordinates,
          destinationCoordinates: booking.destinationLocation.coordinates,
          pickupDate: booking.pickupDate,
        }));
        const firstBooking = selectedBookings[0];

        group = await SharedTransportGroup.create({
          title: `${selectedBookings.map((booking) => (
            booking.pickupLocation.village || booking.pickupLocation.district
          )).join(' + ')} to ${firstBooking.destinationLocation.mandiOrAddress || firstBooking.destinationLocation.district}`,
          route: {
            originDistrict: firstBooking.pickupLocation.district,
            originVillage: firstBooking.pickupLocation.village || '',
            pickupCoordinates: firstBooking.pickupLocation.coordinates,
            destinationDistrict: firstBooking.destinationLocation.district,
            destinationMandi: firstBooking.destinationLocation.mandiOrAddress || firstBooking.destinationLocation.district,
            destinationCoordinates: firstBooking.destinationLocation.coordinates,
            estimatedDistanceKm: routeDistanceKm,
          },
          scheduledDate: firstBooking.pickupDate,
          vehicle: vehicle._id,
          transporter: vehicle.transporter,
          maxVehicleCapacityKg: vehicle.availableCapacityKg,
          currentTotalWeightKg: totalWeightKg,
          remainingCapacityKg: vehicle.availableCapacityKg - totalWeightKg,
          totalTripFare,
          status: 'requested',
          members,
        });
        recalculateSharedGroup(group);
        await group.save();

        const bookingIds = selectedBookings.map((booking) => booking._id);
        const updateResult = await TransportBooking.updateMany(
          {
            _id: { $in: bookingIds },
            isSharedRequest: true,
            isShared: false,
            status: 'requested',
            sharedGroup: { $exists: false },
          },
          {
            $set: {
              isShared: true,
              sharedGroup: group._id,
              vehicle: vehicle._id,
              transporter: vehicle.transporter,
            },
          }
        );

        if (updateResult.modifiedCount !== selectedBookings.length) {
          await TransportBooking.updateMany(
            { sharedGroup: group._id },
            {
              $set: { isShared: false },
              $unset: { sharedGroup: 1, vehicle: 1, transporter: 1 },
            }
          );
          await group.deleteOne();
          await restoreReservedVehicleCapacity(vehicle._id, totalWeightKg);
          continue;
        }

        for (const booking of selectedBookings) {
          const member = group.members.find((item) => item.booking.equals(booking._id));
          await TransportBooking.updateOne(
            { _id: booking._id, sharedGroup: group._id },
            {
              $set: {
                estimatedFare: member.sharedAllocatedFare,
                fareCalculationBreakdown: {
                  baseFare: vehicle.baseFare,
                  distanceCost: Math.round(booking.distanceKm * vehicle.farePerKm),
                  soloEstimatedFare: member.individualSoloFare,
                  sharedDiscountPercent: member.savingsPercent,
                  savedAmount: member.savings,
                },
              },
            }
          );
        }

        if (reservedVehicle.availableCapacityKg === 0) {
          await Vehicle.updateOne(
            { _id: reservedVehicle._id, availableCapacityKg: 0 },
            { $set: { status: 'busy' } }
          );
        }

        const selectedIds = new Set(bookingIds.map((id) => id.toString()));
        for (let index = pendingBookings.length - 1; index >= 0; index -= 1) {
          if (selectedIds.has(pendingBookings[index]._id.toString())) {
            pendingBookings.splice(index, 1);
          }
        }

        groups.push(group);
        groupCreated = true;
        break;
      } catch (error) {
        if (group) {
          await TransportBooking.updateMany(
            { sharedGroup: group._id },
            {
              $set: { isShared: false },
              $unset: { sharedGroup: 1, vehicle: 1, transporter: 1 },
            }
          );
          await group.deleteOne();
        }
        await restoreReservedVehicleCapacity(vehicle._id, totalWeightKg);
        throw error;
      }
    }

    if (!groupCreated) {
      const currentAnchorIndex = pendingBookings.findIndex((booking) => booking._id.equals(anchor._id));
      if (currentAnchorIndex !== -1) pendingBookings.splice(currentAnchorIndex, 1);
    }
  }

  return groups;
};

export const matchSharedTransportRequests = async (req, res, next) => {
  try {
    const groups = await createPendingSharedTransportGroups();
    res.status(200).json({
      success: true,
      message: groups.length
        ? `Matched ${groups.length} shared transport group${groups.length === 1 ? '' : 's'}.`
        : 'No compatible pending farmer requests and available vehicles were found.',
      count: groups.length,
      groups,
    });
  } catch (error) {
    next(error);
  }
};

export const getSharedOpportunities = async (req, res, next) => {
  try {
    const { originDistrict, destinationDistrict, weightKg } = req.query;
    const query = { status: { $in: ['open', 'matched'] } };
    if (originDistrict && originDistrict !== 'All') {
      query['route.originDistrict'] = new RegExp(originDistrict, 'i');
    }
    if (destinationDistrict && destinationDistrict !== 'All') {
      query['route.destinationDistrict'] = new RegExp(destinationDistrict, 'i');
    }

    let groups = await SharedTransportGroup.find(query)
      .populate('vehicle')
      .populate('transporter', 'name phone rating')
      .populate('members.farmer', 'name phone location')
      .sort({ scheduledDate: 1 });
    groups = groups.filter((group) => group.members.length > 0 && group.members.every((member) => (
      isValidCoordinates(member.pickupCoordinates) &&
      isValidCoordinates(member.destinationCoordinates)
    )));

    if (weightKg) {
      groups = groups.filter(g => g.remainingCapacityKg >= Number(weightKg));
    }

    res.status(200).json({
      success: true,
      count: groups.length,
      groups,
    });
  } catch (error) {
    next(error);
  }
};

export const getMySharedTransportGroups = async (req, res, next) => {
  try {
    const query = req.user.role === 'transporter'
      ? { transporter: req.user._id }
      : { 'members.farmer': req.user._id };
    const groups = await SharedTransportGroup.find(query)
      .populate('vehicle')
      .populate('transporter', 'name phone rating')
      .populate('members.farmer', 'name phone location')
      .populate('members.booking')
      .sort({ scheduledDate: 1, createdAt: -1 });

    res.status(200).json({ success: true, count: groups.length, groups });
  } catch (error) {
    next(error);
  }
};

export const getSharedGroupDetails = async (req, res, next) => {
  try {
    const group = await SharedTransportGroup.findById(req.params.id)
      .populate('vehicle')
      .populate('transporter', 'name phone rating')
      .populate('members.farmer', 'name phone location')
      .populate('members.booking');

    if (!group) {
      return res.status(404).json({ success: false, message: 'Shared transport group not found' });
    }

    res.status(200).json({ success: true, group });
  } catch (error) {
    next(error);
  }
};

export const joinSharedGroup = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const {
      weightKg,
      cropName = 'Produce',
      pickupVillage = '',
      pickupLocation,
      destinationLocation,
    } = req.body;

    const weight = Number(weightKg);
    if (!weight || weight <= 0) {
      return res.status(400).json({ success: false, message: 'Valid cargo weight in kg is required' });
    }
    if (
      !isValidCoordinates(pickupLocation?.coordinates) ||
      !isValidCoordinates(destinationLocation?.coordinates)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid pickup and destination coordinates are required to join a shared group.',
      });
    }

    const group = await SharedTransportGroup.findById(groupId).populate('members.booking');
    if (!group) {
      return res.status(404).json({ success: false, message: 'Shared transport group not found' });
    }

    if (!['open', 'matched'].includes(group.status)) {
      return res.status(400).json({ success: false, message: `Cannot join group with status "${group.status}"` });
    }

    // Capacity validation
    if (weight > group.remainingCapacityKg) {
      return res.status(400).json({
        success: false,
        message: `Your cargo (${weight} kg) exceeds remaining capacity of ${group.remainingCapacityKg} kg on this vehicle.`,
      });
    }

    // Duplicate check: check if farmer is already a member
    const alreadyMember = group.members.some(
      m => m.farmer && m.farmer.toString() === req.user._id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'You have already joined this shared transportation trip.',
      });
    }

    const routeDistanceKm = Number(group.route.estimatedDistanceKm);
    if (!Number.isFinite(routeDistanceKm) || routeDistanceKm <= 0) {
      return res.status(409).json({
        success: false,
        message: 'This shared group has no valid route distance and cannot accept another farmer.',
      });
    }
    const candidateBooking = {
      pickupLocation,
      destinationLocation,
      pickupDate: group.scheduledDate,
    };
    const isCompatibleWithEveryMember = group.members.every((member) => {
      const existingBooking = {
        pickupLocation: {
          coordinates: member.pickupCoordinates || member.booking?.pickupLocation?.coordinates,
        },
        destinationLocation: {
          coordinates: member.destinationCoordinates || member.booking?.destinationLocation?.coordinates,
        },
        pickupDate: member.pickupDate || member.booking?.pickupDate || group.scheduledDate,
      };
      return getSharedBookingCompatibility(candidateBooking, existingBooking) !== null;
    });
    if (!isCompatibleWithEveryMember) {
      return res.status(400).json({
        success: false,
        message: 'Pickup and destination must each be within 3 km of every farmer already in this group.',
      });
    }

    const vehicle = await Vehicle.findById(group.vehicle);
    if (!vehicle) {
      return res.status(409).json({ success: false, message: 'The assigned vehicle is no longer available.' });
    }

    const solo = calculateSoloFare({
      distanceKm: routeDistanceKm,
      farePerKm: vehicle.farePerKm,
      baseFare: vehicle.baseFare,
      weightKg: weight,
    });

    const booking = await TransportBooking.create({
      farmer: req.user._id,
      transporter: group.transporter,
      vehicle: group.vehicle,
      pickupLocation: {
        ...pickupLocation,
        village: pickupVillage || pickupLocation.village || req.user.location?.village || '',
      },
      destinationLocation: {
        ...destinationLocation,
      },
      weightKg: weight,
      distanceKm: routeDistanceKm,
      estimatedFare: solo.totalSoloFare,
      pickupDate: group.scheduledDate,
      isShared: true,
      isSharedRequest: true,
      sharedGroup: group._id,
      status: 'requested',
      notes: `Pooled transport: ${cropName}`,
    });

    group.members.push({
      farmer: req.user._id,
      booking: booking._id,
      cropName,
      weightKg: weight,
      individualSoloFare: solo.totalSoloFare,
      sharedAllocatedFare: Math.round(solo.totalSoloFare * 0.6),
      pickupVillage: pickupVillage || req.user.location?.village || '',
      pickupCoordinates: pickupLocation.coordinates,
      destinationCoordinates: destinationLocation.coordinates,
      pickupDate: group.scheduledDate,
      joinedAt: new Date(),
    });

    recalculateSharedGroup(group);
    await group.save();

    const updatedMember = group.members.find(m => m.farmer.toString() === req.user._id.toString());
    if (updatedMember) {
      booking.estimatedFare = updatedMember.sharedAllocatedFare;
      booking.fareCalculationBreakdown = {
        baseFare: solo.baseFare,
        distanceCost: solo.distanceCost,
        soloEstimatedFare: solo.totalSoloFare,
        sharedDiscountPercent: updatedMember.savingsPercent,
        savedAmount: updatedMember.savings,
      };
      await booking.save();
    }

    const reservedVehicle = await Vehicle.findOneAndUpdate(
      { _id: group.vehicle, availableCapacityKg: { $gte: weight } },
      { $inc: { availableCapacityKg: -weight } },
      { new: true }
    );
    if (!reservedVehicle) {
      group.members = group.members.filter((member) => member.booking.toString() !== booking._id.toString());
      recalculateSharedGroup(group);
      await group.save();
      await booking.deleteOne();
      return res.status(409).json({
        success: false,
        message: 'Vehicle capacity was reserved by another booking. Please refresh shared trips.',
      });
    }
    if (reservedVehicle.availableCapacityKg === 0) {
      await Vehicle.updateOne(
        { _id: reservedVehicle._id, availableCapacityKg: 0 },
        { $set: { status: 'busy' } }
      );
    }

    res.status(200).json({
      success: true,
      message: `Successfully joined shared transport group! You saved ₹${updatedMember?.savings || 0} (${updatedMember?.savingsPercent || 0}% discount).`,
      group,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const updateSharedGroupStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const group = await SharedTransportGroup.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Shared trip not found' });
    }
    if (group.transporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the assigned transporter can update this shared trip' });
    }

    const allowedTransitions = {
      requested: ['confirmed', 'cancelled'],
      open: ['confirmed', 'cancelled'],
      matched: ['confirmed', 'cancelled'],
      confirmed: ['in_transit', 'cancelled'],
      in_transit: ['completed'],
    };
    if (!allowedTransitions[group.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update a shared trip from "${group.status}" to "${status}".`,
      });
    }

    const statusesToRelease = status === 'completed' ? ['in_transit'] : ['requested', 'accepted'];
    const bookingsToRelease = ['cancelled', 'completed'].includes(status)
      ? await TransportBooking.find({
        sharedGroup: group._id,
        status: { $in: statusesToRelease },
      }).select('weightKg')
      : [];
    const capacityToRelease = bookingsToRelease.reduce((total, booking) => total + booking.weightKg, 0);

    group.status = status;
    await group.save();

    if (status === 'cancelled') {
      await TransportBooking.updateMany(
        { sharedGroup: group._id, status: { $in: ['requested', 'accepted'] } },
        { status: 'cancelled' }
      );
    } else if (status === 'confirmed') {
      await TransportBooking.updateMany(
        { sharedGroup: group._id, status: 'requested' },
        { status: 'accepted' }
      );
    } else if (status === 'in_transit') {
      await TransportBooking.updateMany(
        { sharedGroup: group._id, status: 'accepted' },
        { status: 'in_transit' }
      );
    } else if (status === 'completed') {
      await TransportBooking.updateMany(
        { sharedGroup: group._id, status: 'in_transit' },
        { status: 'delivered' }
      );
    }

    if (capacityToRelease > 0) {
      const vehicle = await Vehicle.findById(group.vehicle);
      if (vehicle) {
        vehicle.availableCapacityKg = Math.min(
          vehicle.maxCapacityKg,
          vehicle.availableCapacityKg + capacityToRelease
        );
        if (vehicle.status === 'busy' && vehicle.availableCapacityKg > 0) {
          vehicle.status = 'available';
        }
        await vehicle.save();
      }
    }
    if (['cancelled', 'completed'].includes(status)) {
      await createPendingSharedTransportGroups();
    }

    res.status(200).json({
      success: true,
      message: `Shared trip status updated to ${status}`,
      group,
    });
  } catch (error) {
    next(error);
  }
};
