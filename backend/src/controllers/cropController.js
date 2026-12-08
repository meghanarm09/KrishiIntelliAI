import Crop from '../models/Crop.js';

export const createCrop = async (req, res, next) => {
  try {
    const {
      name,
      category,
      variety,
      quantity,
      unit,
      expectedPricePerUnit,
      minAcceptablePrice,
      qualityGrade,
      harvestDate,
      availableFrom,
      location,
      description,
      imageUrl,
      organicCertified,
    } = req.body;

    if (!name || !quantity || !expectedPricePerUnit) {
      return res.status(400).json({
        success: false,
        message: 'Crop name, quantity, and expected price are required',
      });
    }
    if (Number(quantity) <= 0 || Number(expectedPricePerUnit) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity and expected price must be greater than zero',
      });
    }

    const crop = await Crop.create({
      farmer: req.user._id,
      name,
      category: category || 'Vegetables',
      variety: variety || 'Standard Hybrid',
      quantity: Number(quantity),
      unit: unit || 'kg',
      expectedPricePerUnit: Number(expectedPricePerUnit),
      minAcceptablePrice: minAcceptablePrice ? Number(minAcceptablePrice) : Number(expectedPricePerUnit) * 0.85,
      qualityGrade: qualityGrade || 'Grade A (Premium)',
      harvestDate: harvestDate || Date.now(),
      availableFrom: availableFrom || Date.now(),
      location: location || req.user.location || { district: 'Pune', state: 'Maharashtra' },
      description: description || '',
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80',
      organicCertified: Boolean(organicCertified),
      status: 'available',
    });

    res.status(201).json({
      success: true,
      message: 'Crop listing created successfully',
      crop,
    });
  } catch (error) {
    next(error);
  }
};

export const getCrops = async (req, res, next) => {
  try {
    const {
      search,
      category,
      district,
      state,
      qualityGrade,
      minPrice,
      maxPrice,
      minQuantity,
      status = 'available',
      sort = '-createdAt',
      limit = 50,
    } = req.query;

    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (district && district !== 'All') {
      query['location.district'] = new RegExp(district, 'i');
    }
    if (state && state !== 'All') {
      query['location.state'] = new RegExp(state, 'i');
    }

    if (qualityGrade && qualityGrade !== 'All') {
      query.qualityGrade = qualityGrade;
    }

    if (minQuantity) {
      query.quantity = { $gte: Number(minQuantity) };
    }

    if (minPrice || maxPrice) {
      query.expectedPricePerUnit = {};
      if (minPrice) query.expectedPricePerUnit.$gte = Number(minPrice);
      if (maxPrice) query.expectedPricePerUnit.$lte = Number(maxPrice);
    }

    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { variety: new RegExp(search, 'i') },
        { 'location.district': new RegExp(search, 'i') },
        { 'location.village': new RegExp(search, 'i') },
      ];
    }

    let sortOption = {};
    if (sort === 'price_asc') sortOption = { expectedPricePerUnit: 1 };
    else if (sort === 'price_desc') sortOption = { expectedPricePerUnit: -1 };
    else if (sort === 'qty_desc') sortOption = { quantity: -1 };
    else sortOption = { createdAt: -1 };

    const crops = await Crop.find(query)
      .populate('farmer', 'name phone location rating totalDeals')
      .sort(sortOption)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: crops.length,
      crops,
    });
  } catch (error) {
    next(error);
  }
};

export const getCropById = async (req, res, next) => {
  try {
    const crop = await Crop.findById(req.params.id).populate('farmer', 'name phone location rating totalDeals farmSizeAcres');
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }
    res.status(200).json({ success: true, crop });
  } catch (error) {
    next(error);
  }
};

export const getFarmerCrops = async (req, res, next) => {
  try {
    const crops = await Crop.find({ farmer: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: crops.length,
      crops,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCrop = async (req, res, next) => {
  try {
    let crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    if (crop.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this crop listing' });
    }

    const updatedData = { ...req.body };
    // Prevent overriding farmer ID
    delete updatedData.farmer;

    crop = await Crop.findByIdAndUpdate(req.params.id, updatedData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Crop listing updated successfully',
      crop,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCrop = async (req, res, next) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    if (crop.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this crop listing' });
    }

    await crop.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Crop listing removed successfully',
    });
  } catch (error) {
    next(error);
  }
};
