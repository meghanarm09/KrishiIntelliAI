import express from 'express';
import { getDashboardStats, getPublicStats } from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/public', getPublicStats);
router.get('/dashboard', protect, getDashboardStats);

export default router;
