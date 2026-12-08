import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema({
  transporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  vehicleType: {
    type: String,
    required: [true, 'Vehicle type is required'],
    enum: [
      'Mini Truck (Tata Ace / 1.5 Ton)',
      'Medium Commercial (Eicher / 3.5 Ton)',
      'Heavy Lorry (10-15 Ton)',
      'Tractor Trolley (3 Ton)',
      'Refrigerated Van (2.5 Ton)'
    ],
    default: 'Mini Truck (Tata Ace / 1.5 Ton)',
  },
  registrationNumber: {
    type: String,
    required: [true, 'Registration number is required'],
    trim: true,
    uppercase: true,
  },
  maxCapacityKg: {
    type: Number,
    required: [true, 'Max capacity in kg is required'],
    min: [100, 'Capacity must be at least 100 kg'],
  },
  availableCapacityKg: {
    type: Number,
    required: true,
    min: 0,
  },
  farePerKm: {
    type: Number,
    required: [true, 'Fare per km is required'],
    min: [1, 'Fare per km must be positive'],
    default: 25,
  },
  baseFare: {
    type: Number,
    default: 500,
  },
  supportedRoutes: [
    {
      fromDistrict: { type: String, required: true },
      toDistrict: { type: String, required: true },
      estimatedDistanceKm: { type: Number, default: 50 }
    }
  ],
  status: {
    type: String,
    enum: ['available', 'busy', 'maintenance'],
    default: 'available',
  },
  isAvailableForSharing: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

vehicleSchema.index({ transporter: 1, status: 1 });

export default mongoose.model('Vehicle', vehicleSchema);
