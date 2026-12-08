import mongoose from 'mongoose';

const coordinatesSchema = new mongoose.Schema({
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
}, { _id: false });

const sharedMemberSchema = new mongoose.Schema({
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TransportBooking',
  },
  cropName: {
    type: String,
    default: 'Produce',
  },
  weightKg: {
    type: Number,
    required: true,
    min: 1,
  },
  individualSoloFare: {
    type: Number,
    required: true,
  },
  sharedAllocatedFare: {
    type: Number,
    required: true,
  },
  savings: {
    type: Number,
    default: 0,
  },
  savingsPercent: {
    type: Number,
    default: 0,
  },
  pickupVillage: {
    type: String,
    default: '',
  },
  pickupCoordinates: { type: coordinatesSchema, default: undefined },
  destinationCoordinates: { type: coordinatesSchema, default: undefined },
  pickupDate: {
    type: Date,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
});

const sharedTransportGroupSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  route: {
    originDistrict: { type: String, required: true },
    originVillage: { type: String, default: '' },
    pickupCoordinates: { type: coordinatesSchema, default: undefined },
    destinationDistrict: { type: String, required: true },
    destinationMandi: { type: String, default: 'Central APMC Market' },
    destinationCoordinates: { type: coordinatesSchema, default: undefined },
    estimatedDistanceKm: { type: Number, default: 60 },
  },
  scheduledDate: {
    type: Date,
    required: true,
  },
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true,
  },
  transporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  maxVehicleCapacityKg: {
    type: Number,
    required: true,
  },
  currentTotalWeightKg: {
    type: Number,
    default: 0,
  },
  remainingCapacityKg: {
    type: Number,
    default: 0,
  },
  totalTripFare: {
    type: Number,
    required: true,
  },
  totalSavingsAllFarmers: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['requested', 'open', 'matched', 'confirmed', 'in_transit', 'completed', 'cancelled'],
    default: 'open',
  },
  members: [sharedMemberSchema],
}, {
  timestamps: true,
});

sharedTransportGroupSchema.index({ 'route.originDistrict': 1, 'route.destinationDistrict': 1, status: 1 });

export default mongoose.model('SharedTransportGroup', sharedTransportGroupSchema);
