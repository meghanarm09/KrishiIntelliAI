import express from 'express';
import {
  createOffer,
  getFarmerOffers,
  getBuyerOffers,
  acceptOffer,
  rejectOffer,
  counterOffer,
} from '../controllers/offerController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, authorize('buyer'), createOffer);
router.get('/farmer', protect, authorize('farmer'), getFarmerOffers);
router.get('/buyer', protect, authorize('buyer'), getBuyerOffers);
router.put('/:id/accept', protect, acceptOffer);
router.put('/:id/reject', protect, rejectOffer);
router.put('/:id/counter', protect, counterOffer);

export default router;
