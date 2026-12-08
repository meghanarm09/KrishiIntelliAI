import mongoose from 'mongoose';

const coordinatesSchema = new mongoose.Schema({
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
}, { _id: false });

const transportBookingSchema = new mongoose.Schema({
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  transporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  crop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Crop',
  },
  offer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
  },
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
  },
  pickupLocation: {
    village: { type: String, default: '' },
    district: { type: String, required: true },
    state: { type: String, default: 'Maharashtra' },
    coordinates: { type: coordinatesSchema, default: undefined },
  },
  destinationLocation: {
    mandiOrAddress: { type: String, default: 'APMC Market' },
    district: { type: String, required: true },
    state: { type: String, default: 'Maharashtra' },
    coordinates: { type: coordinatesSchema, default: undefined },
  },
  pickupDate: {
    type: Date,
    default: Date.now,
  },
  weightKg: {
    type: Number,
    required: [true, 'Cargo weight in kg is required'],
    min: [10, 'Minimum weight is 10 kg'],
  },
  distanceKm: {
    type: Number,
    default: 50,
  },
  estimatedFare: {
    type: Number,
    required: true,
    min: 0,
  },
  fareCalculationBreakdown: {
    baseFare: { type: Number, default: 0 },
    distanceCost: { type: Number, default: 0 },
    soloEstimatedFare: { type: Number, default: 0 },
    sharedDiscountPercent: { type: Number, default: 0 },
    savedAmount: { type: Number, default: 0 },
  },
  isShared: {
    type: Boolean,
    default: false,
  },
  isSharedRequest: {
    type: Boolean,
    default: false,
  },
  sharedGroup: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SharedTransportGroup',
  },
  status: {
    type: String,
    enum: ['requested', 'accepted', 'rejected', 'in_transit', 'delivered', 'cancelled'],
    default: 'requested',
  },
  notes: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

transportBookingSchema.index({ farmer: 1, transporter: 1, status: 1 });

export default mongoose.model('TransportBooking', transportBookingSchema);
