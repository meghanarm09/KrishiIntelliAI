import express from 'express';
import {
  createVehicle,
  getTransporterVehicles,
  getAllAvailableVehicles,
  updateVehicle,
  calculateFareQuote,
  createBooking,
  getFarmerBookings,
  getTransporterBookings,
  updateBookingStatus,
  cancelBooking,
  matchSharedTransportRequests,
  getMySharedTransportGroups,
  getSharedOpportunities,
  getSharedGroupDetails,
  joinSharedGroup,
  updateSharedGroupStatus,
} from '../controllers/transportController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public / Quote
router.post('/fare-quote', calculateFareQuote);
router.get('/shared-trips/my', protect, authorize('farmer', 'transporter'), getMySharedTransportGroups);
router.get('/shared-trips', getSharedOpportunities);
router.get('/shared-trips/:id', getSharedGroupDetails);
router.get('/vehicles/available', getAllAvailableVehicles);

// Protected routes
router.use(protect);

// Transporter Fleet
router.post('/vehicles', authorize('transporter'), createVehicle);
router.get('/vehicles/my-fleet', authorize('transporter'), getTransporterVehicles);
router.put('/vehicles/:id', authorize('transporter'), updateVehicle);

// Bookings
router.post('/bookings', authorize('farmer'), createBooking);
router.get('/bookings/farmer', authorize('farmer'), getFarmerBookings);
router.get('/bookings/transporter', authorize('transporter'), getTransporterBookings);
router.put('/bookings/:id/status', authorize('transporter'), updateBookingStatus);
router.put('/bookings/:id/cancel', authorize('farmer'), cancelBooking);

// Shared Transport Actions
router.post('/shared-trips/match', authorize('transporter'), matchSharedTransportRequests);
router.post('/shared-trips/:groupId/join', authorize('farmer'), joinSharedGroup);
router.put('/shared-trips/:id/status', authorize('transporter'), updateSharedGroupStatus);

export default router;
