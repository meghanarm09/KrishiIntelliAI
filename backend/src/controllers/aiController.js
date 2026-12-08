import { processAIQuery } from '../services/aiService.js';
import { calculateProfit } from '../services/profitCalculatorService.js';
import Crop from '../models/Crop.js';
import Offer from '../models/Offer.js';
import SharedTransportGroup from '../models/SharedTransportGroup.js';

export const queryAssistant = async (req, res, next) => {
  try {
    const { prompt, cropId, offerId } = req.body;

    if (!prompt || prompt.trim() === '') {
      return res.status(400).json({ success: false, message: 'Please provide a prompt/question for SmartKrishi AI' });
    }

    const response = await processAIQuery({
      prompt,
      user: req.user,
      cropId,
      offerId,
      Crop,
      Offer,
      SharedTransportGroup,
    });

    res.status(200).json({
      success: true,
      data: response,
    });
  } catch (error) {
    next(error);
  }
};

export const analyzeNegotiation = async (req, res, next) => {
  try {
    const { offerId } = req.params;
    const offer = await Offer.findById(offerId).populate('crop').populate('buyer', 'name');

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }
    const isParticipant =
      offer.farmer?.toString() === req.user._id.toString() ||
      offer.buyer?._id?.toString() === req.user._id.toString();
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized to analyze this offer' });
    }

    const analysis = await processAIQuery({
      prompt: `Analyze this offer of ₹${offer.offeredPrice} for ${offer.offeredQuantity} ${offer.unit} of ${offer.crop?.name}`,
      user: req.user,
      offerId,
      Offer,
      Crop,
    });

    res.status(200).json({
      success: true,
      analysis,
    });
  } catch (error) {
    next(error);
  }
};

export const sellVsStoreCalculator = async (req, res, next) => {
  try {
    const {
      quantityKg,
      currentSpotPrice,
      expectedFuturePrice,
      holdingMonths,
      monthlyStoragePerKg,
      spoilageLossPercent,
    } = req.body;

    const qty = Number(quantityKg);
    const spot = Number(currentSpotPrice);
    const future = Number(expectedFuturePrice);
    const months = Number(holdingMonths);
    const storageRate = Number(monthlyStoragePerKg);
    const lossPct = Number(spoilageLossPercent);

    if (
      !Number.isFinite(qty) || qty <= 0 ||
      !Number.isFinite(spot) || spot <= 0 ||
      !Number.isFinite(future) || future <= 0 ||
      !Number.isFinite(months) || months <= 0 || months > 12 ||
      !Number.isFinite(storageRate) || storageRate < 0 ||
      !Number.isFinite(lossPct) || lossPct < 0 || lossPct >= 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Enter positive quantity, current and expected prices, a duration up to 12 months, non-negative storage cost, and spoilage below 100%.',
      });
    }

    // Scenario A: Sell Now
    const sellNowGross = qty * spot;
    const sellNowLogistics = Math.round(qty * 1.5) + 150;
    const sellNowNet = sellNowGross - sellNowLogistics;

    // Scenario B: Store and Sell Later
    const survivingQty = qty * (1 - (lossPct / 100));
    const storeFutureGross = survivingQty * future;
    const storageFee = qty * storageRate * months;
    const storeFutureLogistics = Math.round(survivingQty * 1.5) + 200; // includes second handling
    const storeFutureNet = Math.round(storeFutureGross - storageFee - storeFutureLogistics);

    const netDifference = storeFutureNet - sellNowNet;
    const isStoreFavorable = netDifference > 0;
    const breakEvenFuturePrice = Math.round(((sellNowNet + storageFee + storeFutureLogistics) / survivingQty) * 100) / 100;

    res.status(200).json({
      success: true,
      calculation: {
        sellNow: {
          quantity: qty,
          spotPrice: spot,
          grossRevenue: sellNowGross,
          expenses: sellNowLogistics,
          netProfit: sellNowNet,
        },
        storeLater: {
          initialQuantity: qty,
          survivingQuantity: Math.round(survivingQty),
          weightLossKg: Math.round(qty - survivingQty),
          expectedPrice: future,
          storageExpenses: storageFee,
          logisticsExpenses: storeFutureLogistics,
          grossRevenue: Math.round(storeFutureGross),
          netProfit: storeFutureNet,
        },
        comparison: {
          netDifference,
          isStoreFavorable,
          breakEvenFuturePrice,
          requiredPriceSurgePercent: Math.round(((breakEvenFuturePrice - spot) / spot) * 100),
          verdict: isStoreFavorable
            ? `Storing is projected to yield ₹${netDifference.toLocaleString()} (+${Math.round((netDifference / sellNowNet) * 100)}%) additional profit if price hits ₹${future}/kg.`
            : `Selling now is safer and yields ₹${Math.abs(netDifference).toLocaleString()} more due to storage fees and ${lossPct}% spoilage loss. Break-even requires at least ₹${breakEvenFuturePrice}/kg.`,
        },
        disclaimer: 'Model based on user-provided future expectations and standard agricultural cold chain cost structures. Not a guaranteed price forecast.',
      }
    });
  } catch (error) {
    next(error);
  }
};

export const analyzeCropPrice = async (req, res, next) => {
  try {
    const { state, district, crop } = req.body;
    if (!state || !district || !crop) {
      return res.status(400).json({
        success: false,
        message: 'State, district, and crop are required',
      });
    }

    res.status(200).json({
      success: true,
      analysis: {
        state,
        district,
        crop,
        historicalMarketData: null,
        currentReferencePrice: null,
        trend: 'No verified market feed is configured',
        dateWiseOneMonth: [],
        bestEstimatedSellingPeriod: null,
        marketInsights: 'Historical market prices, date-wise trends, and selling recommendations require a verified government or mandi market-data feed.',
        aiGeneratedExplanation: 'This response deliberately does not invent prices or predictions. Connect an approved market-price API or trusted mandi dataset to enable analysis.',
        disclaimer: 'No fabricated market prices or predictions are displayed.',
      },
    });
  } catch (error) {
    next(error);
  }
};
