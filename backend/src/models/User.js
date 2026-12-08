import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const coordinatesSchema = new mongoose.Schema({
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide your full name'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Please provide an email address'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false, // Don't return password by default
  },
  role: {
    type: String,
    required: true,
    enum: ['farmer', 'buyer', 'transporter'],
  },
  phone: {
    type: String,
    default: '',
    trim: true,
  },
  location: {
    village: { type: String, default: '' },
    taluka: { type: String, default: '' },
    district: { type: String, default: 'Pune' },
    state: { type: String, default: 'Maharashtra' },
    pincode: { type: String, default: '' },
    mandiOrAddress: { type: String, default: '' },
    coordinates: { type: coordinatesSchema, default: undefined },
  },
  // Role specific details
  farmSizeAcres: { type: Number, default: 0 }, // For farmer
  businessType: { type: String, default: 'Wholesaler / Mandi Trader' }, // For buyer
  operatingDistricts: [{ type: String }], // For transporter
  rating: { type: Number, default: null },
  totalDeals: { type: Number, default: 0 },
}, {
  timestamps: true,
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);
