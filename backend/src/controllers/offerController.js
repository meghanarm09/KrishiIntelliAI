import Offer from '../models/Offer.js';
import Crop from '../models/Crop.js';
import { calculateProfit } from '../services/profitCalculatorService.js';

export const createOffer = async (req, res, next) => {
  try {
    const { cropId, offeredPrice, offeredQuantity, message } = req.body;

    if (!cropId || !offeredPrice || !offeredQuantity) {
      return res.status(400).json({
        success: false,
        message: 'Crop ID, offered price, and quantity are required',
      });
    }

    const crop = await Crop.findById(cropId).populate('farmer');
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    if (crop.status === 'sold') {
      return res.status(400).json({ success: false, message: 'This crop listing has already been sold' });
    }

    if (Number(offeredQuantity) > crop.quantity) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity (${offeredQuantity} ${crop.unit}) exceeds available stock (${crop.quantity} ${crop.unit})`,
      });
    }

    const existingOffer = await Offer.findOne({
      crop: cropId,
      buyer: req.user._id,
      status: { $in: ['pending', 'countered_by_farmer', 'countered_by_buyer'] },
    });
    if (existingOffer) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active offer for this crop. Use My Offers to revise it.',
      });
    }

    // Prevent farmer from offering on their own crop
    if (crop.farmer._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot place an offer on your own crop listing' });
    }

    // AI Financial Analysis
    const qty = Number(offeredQuantity);
    const price = Number(offeredPrice);
    const transport = Math.round(qty * 1.5);
    const packaging = Math.round(qty * 0.8);
    const other = 120;
    const fin = calculateProfit({ quantity: qty, sellingPrice: price, transportCost: transport, packagingCost: packaging, otherExpenses: other });

    let verdict = 'Moderate';
    let recommendation = '';
    const ratio = price / crop.expectedPricePerUnit;
    if (ratio >= 0.95) {
      verdict = 'Favorable';
      recommendation = `High value offer! Within ${Math.round(ratio * 100)}% of asking price. Net profit is ₹${fin.netProfit.toLocaleString()}. Highly recommended to accept.`;
    } else if (ratio >= 0.82) {
      verdict = 'Moderate';
      const counterTarget = Math.round((price + crop.expectedPricePerUnit) / 2);
      recommendation = `Competitive offer, but slightly below target. Consider counter-offering at ₹${counterTarget}/${crop.unit} to optimize returns.`;
    } else {
      verdict = 'Below Target';
      recommendation = `Offer is significantly below your target of ₹${crop.expectedPricePerUnit}/${crop.unit}. Counter at least ₹${crop.minAcceptablePrice}/${crop.unit} or wait for better bids.`;
    }

    const offer = await Offer.create({
      crop: crop._id,
      buyer: req.user._id,
      farmer: crop.farmer._id,
      offeredPrice: price,
      offeredQuantity: qty,
      unit: crop.unit,
      message: message || '',
      status: 'pending',
      negotiationHistory: [
        {
          sender: req.user._id,
          role: 'buyer',
          price,
          quantity: qty,
          message: message || 'Initial offer placed',
          createdAt: new Date(),
        }
      ],
      aiAnalysis: {
        grossRevenue: fin.grossRevenue,
        estimatedTransportCost: transport,
        estimatedPackagingCost: packaging,
        estimatedOtherExpenses: other,
        netProfit: fin.netProfit,
        profitPerUnit: fin.profitPerUnit,
        verdict,
        recommendation,
        suggestedCounterPrice: Math.round((price + crop.expectedPricePerUnit) / 2),
      }
    });

    // Update crop status to under_negotiation if still available
    if (crop.status === 'available') {
      crop.status = 'under_negotiation';
      await crop.save();
    }

    res.status(201).json({
      success: true,
      message: 'Offer submitted successfully to farmer',
      offer,
    });
  } catch (error) {
    next(error);
  }
};

export const getFarmerOffers = async (req, res, next) => {
  try {
    const offers = await Offer.find({ farmer: req.user._id })
      .populate('crop')
      .populate('buyer', 'name email phone location businessType rating')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: offers.length,
      offers,
    });
  } catch (error) {
    next(error);
  }
};

export const getBuyerOffers = async (req, res, next) => {
  try {
    const offers = await Offer.find({ buyer: req.user._id })
      .populate('crop')
      .populate('farmer', 'name email phone location rating')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: offers.length,
      offers,
    });
  } catch (error) {
    next(error);
  }
};

export const acceptOffer = async (req, res, next) => {
  try {
    const offer = await Offer.findById(req.params.id).populate('crop');
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    const isFarmer = req.user._id.toString() === offer.farmer.toString();
    const isBuyer = req.user._id.toString() === offer.buyer.toString();

    if (!isFarmer && !isBuyer) {
      return res.status(403).json({ success: false, message: 'Unauthorized to act on this offer' });
    }

    if (isFarmer && !['pending', 'countered_by_buyer'].includes(offer.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only a pending offer or buyer counter-offer can be accepted by the farmer.',
      });
    }

    if (isBuyer && offer.status !== 'countered_by_farmer') {
      return res.status(400).json({
        success: false,
        message: 'A buyer can only accept a counter-offer made by the farmer.',
      });
    }

    if (offer.status === 'accepted') {
      return res.status(400).json({ success: false, message: 'This offer is already accepted and closed' });
    }

    if (['rejected', 'cancelled'].includes(offer.status)) {
      return res.status(400).json({ success: false, message: `Cannot accept an offer that was ${offer.status}` });
    }

    const crop = await Crop.findById(offer.crop._id);
    if (!crop || crop.status === 'sold') {
      return res.status(400).json({ success: false, message: 'The associated crop is no longer available' });
    }

    // Deduct crop quantity or mark as sold
    if (crop.quantity <= offer.offeredQuantity) {
      crop.quantity = 0;
      crop.status = 'sold';
    } else {
      crop.quantity -= offer.offeredQuantity;
      crop.status = crop.quantity > 0 ? 'available' : 'sold';
    }
    await crop.save();

    offer.status = 'accepted';
    offer.negotiationHistory.push({
      sender: req.user._id,
      role: req.user.role,
      price: offer.offeredPrice,
      quantity: offer.offeredQuantity,
      message: `Offer accepted by ${req.user.name} (${req.user.role})! Deal finalized.`,
      createdAt: new Date(),
    });
    await offer.save();

    // Auto-cancel or update other pending offers that now exceed remaining stock
    if (crop.status === 'sold') {
      await Offer.updateMany(
        { crop: crop._id, _id: { $ne: offer._id }, status: { $in: ['pending', 'countered_by_farmer', 'countered_by_buyer'] } },
        { status: 'cancelled' }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Offer accepted successfully! Deal finalized.',
      offer,
      remainingCropQuantity: crop.quantity,
    });
  } catch (error) {
    next(error);
  }
};

export const rejectOffer = async (req, res, next) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    const isFarmer = req.user._id.toString() === offer.farmer.toString();
    const isBuyer = req.user._id.toString() === offer.buyer.toString();

    if (!isFarmer && !isBuyer) {
      return res.status(403).json({ success: false, message: 'Unauthorized to reject this offer' });
    }

    if (offer.status === 'accepted') {
      return res.status(400).json({ success: false, message: 'Cannot reject an already accepted deal' });
    }

    offer.status = 'rejected';
    offer.negotiationHistory.push({
      sender: req.user._id,
      role: req.user.role,
      price: offer.offeredPrice,
      quantity: offer.offeredQuantity,
      message: req.body.reason || `Offer declined by ${req.user.name}`,
      createdAt: new Date(),
    });
    await offer.save();

    // Check if there are other pending offers on this crop
    const pendingCount = await Offer.countDocuments({
      crop: offer.crop,
      status: { $in: ['pending', 'countered_by_farmer', 'countered_by_buyer'] },
    });
    if (pendingCount === 0) {
      await Crop.findByIdAndUpdate(offer.crop, { status: 'available' });
    }

    res.status(200).json({
      success: true,
      message: 'Offer declined successfully',
      offer,
    });
  } catch (error) {
    next(error);
  }
};

export const counterOffer = async (req, res, next) => {
  try {
    const { counterPrice, counterQuantity, message } = req.body;

    if (!counterPrice) {
      return res.status(400).json({ success: false, message: 'Counter price is required' });
    }

    const offer = await Offer.findById(req.params.id).populate('crop');
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    if (['accepted', 'rejected', 'cancelled'].includes(offer.status)) {
      return res.status(400).json({ success: false, message: `Cannot counter an offer that is already ${offer.status}` });
    }

    const isFarmer = req.user._id.toString() === offer.farmer.toString();
    const isBuyer = req.user._id.toString() === offer.buyer.toString();

    if (!isFarmer && !isBuyer) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const newPrice = Number(counterPrice);
    const newQty = counterQuantity ? Number(counterQuantity) : offer.offeredQuantity;
    if (!Number.isFinite(newPrice) || newPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Counter price must be greater than zero' });
    }
    if (!Number.isFinite(newQty) || newQty <= 0) {
      return res.status(400).json({ success: false, message: 'Counter quantity must be greater than zero' });
    }
    if (offer.crop && newQty > offer.crop.quantity) {
      return res.status(400).json({
        success: false,
        message: `Counter quantity exceeds available crop stock (${offer.crop.quantity} ${offer.crop.unit})`,
      });
    }

    offer.offeredPrice = newPrice;
    offer.offeredQuantity = newQty;
    offer.status = isFarmer ? 'countered_by_farmer' : 'countered_by_buyer';

    offer.negotiationHistory.push({
      sender: req.user._id,
      role: req.user.role,
      price: newPrice,
      quantity: newQty,
      message: message || `Counter-offer from ${req.user.name} (${req.user.role}): ₹${newPrice}`,
      createdAt: new Date(),
    });

    // Update AI calculations
    const transport = Math.round(newQty * 1.5);
    const packaging = Math.round(newQty * 0.8);
    const fin = calculateProfit({ quantity: newQty, sellingPrice: newPrice, transportCost: transport, packagingCost: packaging, otherExpenses: 120 });

    offer.aiAnalysis = {
      grossRevenue: fin.grossRevenue,
      estimatedTransportCost: transport,
      estimatedPackagingCost: packaging,
      estimatedOtherExpenses: 120,
      netProfit: fin.netProfit,
      profitPerUnit: fin.profitPerUnit,
      verdict: isFarmer ? 'Countered by Farmer' : 'Countered by Buyer',
      recommendation: `Revised price: ₹${newPrice}. Net profit updated to ₹${fin.netProfit.toLocaleString()}.`,
      suggestedCounterPrice: newPrice,
    };

    await offer.save();

    res.status(200).json({
      success: true,
      message: 'Counter-offer submitted successfully',
      offer,
    });
  } catch (error) {
    next(error);
  }
};
