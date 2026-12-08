import mongoose from 'mongoose';

const cropSchema = new mongoose.Schema({
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Crop name is required'],
    trim: true,
  },
  category: {
    type: String,
    required: true,
    enum: ['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Spices', 'Cash Crops'],
    default: 'Vegetables',
  },
  variety: {
    type: String,
    trim: true,
    default: 'Standard Hybrid',
  },
  quantity: {
    type: Number,
    required: [true, 'Available quantity is required'],
    validate: {
      validator(value) {
        return this.status === 'sold' ? value === 0 : value >= 1;
      },
      message: 'Quantity must be greater than zero unless the crop is sold',
    },
  },
  unit: {
    type: String,
    required: true,
    enum: ['kg', 'quintal', 'ton'],
    default: 'kg',
  },
  expectedPricePerUnit: {
    type: Number,
    required: [true, 'Expected price per unit is required'],
    min: [0.1, 'Price must be positive'],
  },
  minAcceptablePrice: {
    type: Number,
    default: function() {
      return this.expectedPricePerUnit * 0.85; // Default safety threshold for AI negotiation
    }
  },
  qualityGrade: {
    type: String,
    required: true,
    enum: ['Grade A (Premium)', 'Grade B (Standard)', 'Grade C (Fair)'],
    default: 'Grade A (Premium)',
  },
  harvestDate: {
    type: Date,
    default: Date.now,
  },
  availableFrom: {
    type: Date,
    default: Date.now,
  },
  location: {
    village: { type: String, default: '' },
    district: { type: String, required: true },
    state: { type: String, default: 'Maharashtra' },
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  imageUrl: {
    type: String,
    default: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80',
  },
  status: {
    type: String,
    enum: ['available', 'under_negotiation', 'sold', 'unlisted'],
    default: 'available',
  },
  organicCertified: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

cropSchema.index({ name: 'text', category: 1, 'location.district': 1, status: 1 });

export default mongoose.model('Crop', cropSchema);
