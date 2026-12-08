import mongoose from 'mongoose';

const offerSchema = new mongoose.Schema({
  crop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Crop',
    required: true,
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  offeredPrice: {
    type: Number,
    required: [true, 'Offered price is required'],
    min: [0.1, 'Price must be positive'],
  },
  offeredQuantity: {
    type: Number,
    required: [true, 'Offered quantity is required'],
    min: [1, 'Quantity must be at least 1'],
  },
  unit: {
    type: String,
    enum: ['kg', 'quintal', 'ton'],
    default: 'kg',
  },
  message: {
    type: String,
    trim: true,
    default: '',
  },
  status: {
    type: String,
    enum: ['pending', 'countered_by_farmer', 'countered_by_buyer', 'accepted', 'rejected', 'cancelled'],
    default: 'pending',
  },
  negotiationHistory: [
    {
      sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      role: { type: String, enum: ['farmer', 'buyer'] },
      price: { type: Number, required: true },
      quantity: { type: Number, required: true },
      message: { type: String, default: '' },
      createdAt: { type: Date, default: Date.now },
    }
  ],
  aiAnalysis: {
    grossRevenue: { type: Number, default: 0 },
    estimatedTransportCost: { type: Number, default: 0 },
    estimatedPackagingCost: { type: Number, default: 0 },
    estimatedOtherExpenses: { type: Number, default: 0 },
    netProfit: { type: Number, default: 0 },
    profitPerUnit: { type: Number, default: 0 },
    verdict: { type: String, default: 'Evaluating' }, // 'Favorable', 'Moderate', 'Below Target'
    recommendation: { type: String, default: '' },
    suggestedCounterPrice: { type: Number, default: 0 },
  },
}, {
  timestamps: true,
});

offerSchema.index({ crop: 1, buyer: 1, farmer: 1, status: 1 });

export default mongoose.model('Offer', offerSchema);
