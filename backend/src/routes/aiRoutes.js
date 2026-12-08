import express from 'express';
import { queryAssistant, analyzeNegotiation, sellVsStoreCalculator, analyzeCropPrice } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/query', queryAssistant);
router.get('/analyze-offer/:offerId', analyzeNegotiation);
router.post('/sell-vs-store', sellVsStoreCalculator);
router.post('/crop-price-analysis', analyzeCropPrice);

export default router;
