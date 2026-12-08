import mongoose from 'mongoose';
import Crop from './src/models/Crop.js';
import { calculateProfit, compareOffers } from './src/services/profitCalculatorService.js';
import {
  calculateSoloFare,
  getSharedBookingCompatibility,
  haversineDistanceKm,
  isValidCoordinates,
  recalculateSharedGroup,
  selectCapacityCompatibleBookings,
} from './src/services/sharedTransportService.js';
import { processAIQuery } from './src/services/aiService.js';

console.log('===============================================================');
console.log('🧪 KRISHI INTELLI AI — AUTOMATED LOGIC & UNIT TEST SUITE 🧪');
console.log('===============================================================\n');

let totalTests = 0;
let passedTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passedTests++;
  } else {
    console.error(`❌ FAIL: ${testName}`);
  }
}

// ==================== TEST 1: PROFIT CALCULATOR ====================
console.log('[1/4] Testing Profit Calculator Formulas (Requirement 4.F)...');

const fin1 = calculateProfit({
  quantity: 1000,
  sellingPrice: 32,
  transportCost: 1500,
  packagingCost: 800,
  otherExpenses: 200,
});

assert(fin1.grossRevenue === 32000, 'Gross Revenue = 1000 * 32 = 32,000');
assert(fin1.totalExpenses === 2500, 'Total Expenses = 1500 + 800 + 200 = 2,500');
assert(fin1.netProfit === 29500, 'Net Profit = 32,000 - 2,500 = 29,500');
assert(fin1.profitPerUnit === 29.5, 'Profit Per Unit = 29,500 / 1000 = 29.5');
assert(fin1.marginPercent === 92.2, 'Margin % = 29,500 / 32,000 * 100 = 92.2%');

// Test zero quantity handling
const zeroFin = calculateProfit({ quantity: 0, sellingPrice: 50 });
assert(zeroFin.profitPerUnit === 0, 'Safe zero quantity handling prevents NaN/division by zero');

// ==================== TEST 2: SHARED FREIGHT POOLING ====================
console.log('\n[2/4] Testing Shared Transportation Cost Splitting (Requirement 7)...');

const soloA = calculateSoloFare({ distanceKm: 150, farePerKm: 28, baseFare: 600, weightKg: 800 });
assert(soloA.totalSoloFare > 0, `Solo trip fare calculated: ₹${soloA.totalSoloFare}`);

const mockGroup = {
  title: 'Pune to Mumbai Pooled Trip',
  maxVehicleCapacityKg: 3500,
  totalTripFare: 4800,
  route: { estimatedDistanceKm: 150, originDistrict: 'Pune', destinationDistrict: 'Mumbai' },
  status: 'open',
  members: [
    { farmer: 'farmerA', weightKg: 800, individualSoloFare: 2900, sharedAllocatedFare: 0, savings: 0 },
    { farmer: 'farmerB', weightKg: 1200, individualSoloFare: 3600, sharedAllocatedFare: 0, savings: 0 }
  ]
};

recalculateSharedGroup(mockGroup);

assert(mockGroup.currentTotalWeightKg === 2000, 'Consolidated cargo weight = 800 + 1200 = 2000 kg');
assert(mockGroup.remainingCapacityKg === 1500, 'Remaining capacity = 3500 - 2000 = 1500 kg');
assert(mockGroup.members[0].sharedAllocatedFare === 1920, 'Farmer A proportional share (800/2000 * 4800) = ₹1,920');
assert(mockGroup.members[1].sharedAllocatedFare === 2880, 'Farmer B proportional share (1200/2000 * 4800) = ₹2,880');
assert(mockGroup.members[0].savings === 980, 'Farmer A saved ₹980 compared to solo booking (34% savings)');
assert(mockGroup.members[1].savings === 720, 'Farmer B saved ₹720 compared to solo booking (20% savings)');
assert(mockGroup.totalSavingsAllFarmers === 1700, 'Total combined farmer savings across pooled trip = ₹1,700');

console.log('\n[3/4] Testing Farmer-to-Farmer Shared Transport Matching...');

const longitudeOffsetForKm = (distanceKm, latitude) => (
  (distanceKm / (6371 * Math.cos((latitude * Math.PI) / 180))) * (180 / Math.PI)
);
const sharedBookingA = {
  weightKg: 500,
  pickupDate: new Date('2026-12-01T08:00:00Z'),
  pickupLocation: {
    coordinates: { latitude: 18, longitude: 73 },
  },
  destinationLocation: {
    coordinates: { latitude: 12.9, longitude: 77.5 },
  },
};
const sharedBookingB = {
  weightKg: 700,
  pickupDate: new Date('2026-12-02T08:00:00Z'),
  pickupLocation: {
    coordinates: { latitude: 18, longitude: 73 + longitudeOffsetForKm(2, 18) },
  },
  destinationLocation: {
    coordinates: { latitude: 12.9, longitude: 77.5 + longitudeOffsetForKm(2, 12.9) },
  },
};
const compatibility = getSharedBookingCompatibility(sharedBookingA, sharedBookingB);
assert(compatibility !== null, 'Farmers with 2 km pickup and destination separation and compatible dates match');
assert(Math.abs(haversineDistanceKm(
  sharedBookingA.pickupLocation.coordinates,
  sharedBookingB.pickupLocation.coordinates
) - 2) < 0.01, 'Pickup distance is calculated from GPS coordinates using Haversine');
assert(
  selectCapacityCompatibleBookings(sharedBookingA, [sharedBookingB], 2500).length === 2,
  'A 1,200 kg farmer group fits an available 2,500 kg vehicle'
);
assert(
  selectCapacityCompatibleBookings(sharedBookingA, [sharedBookingB], 1199).length === 0,
  'A vehicle below combined group weight is not selected'
);

const pickupWithinLimit = {
  ...sharedBookingB,
  pickupLocation: {
    coordinates: { latitude: 18, longitude: 73 + longitudeOffsetForKm(2.99, 18) },
  },
  destinationLocation: sharedBookingA.destinationLocation,
};
assert(
  getSharedBookingCompatibility(sharedBookingA, pickupWithinLimit) !== null,
  'Pickup separation below the 3 km maximum is accepted'
);

const pickupTooFar = {
  ...sharedBookingB,
  pickupLocation: {
    coordinates: { latitude: 18, longitude: 73 + longitudeOffsetForKm(3.01, 18) },
  },
};
assert(
  getSharedBookingCompatibility(sharedBookingA, pickupTooFar) === null,
  'Pickup separation above 3 km is rejected'
);

const destinationTooFar = {
  ...sharedBookingB,
  destinationLocation: {
    coordinates: { latitude: 12.9, longitude: 77.5 + longitudeOffsetForKm(3.01, 12.9) },
  },
};
assert(
  getSharedBookingCompatibility(sharedBookingA, destinationTooFar) === null,
  'Destination separation above 3 km is rejected'
);

const pickupDateTooFar = {
  ...sharedBookingB,
  pickupDate: new Date('2026-12-05T08:00:00Z'),
};
assert(
  getSharedBookingCompatibility(sharedBookingA, pickupDateTooFar) === null,
  'Pickup dates more than 3 days apart are rejected'
);
assert(
  !isValidCoordinates({ latitude: '', longitude: null }),
  'Missing GPS coordinates are rejected instead of treated as zero'
);

// ==================== TEST 3: SMARTKRISHI AI RULE ENGINE ====================
console.log('\n[4/4] Testing SmartKrishi AI Domain Engine (Requirement 8 & 9)...');

const createValidationCrop = (status) => new Crop({
  farmer: new mongoose.Types.ObjectId(),
  name: 'Validation Test Crop',
  quantity: 0,
  expectedPricePerUnit: 10,
  location: { district: 'Pune' },
  status,
});
assert(!createValidationCrop('sold').validateSync(), 'Sold crops can have zero remaining stock');
assert(Boolean(createValidationCrop('available').validateSync()?.errors.quantity), 'Available crops must keep positive stock');

async function testAI() {
  const qProfit = await processAIQuery({ prompt: 'Which offer gives me the highest profit?' });
  assert(qProfit.engine.includes('Domain Rule Engine'), 'AI uses Domain Rule Engine without requiring paid keys');
  assert(qProfit.reply.length > 50, 'AI generates analytical offer comparison reply');

  const qTransport = await processAIQuery({ prompt: 'Can I share transportation?' });
  assert(qTransport.reply.includes('Shared Transportation'), 'AI responds to shared freight pooling queries');

  const qStore = await processAIQuery({ prompt: 'Should I sell or store my crop for 2 months?' });
  assert(qStore.reply.includes('Sell vs. Store'), 'AI explains cold storage carrying cost model');

  const qEarn = await processAIQuery({ prompt: 'How much will I earn on 500 kg tomatoes at 35 per kg?' });
  assert(qEarn.data && qEarn.data.grossRevenue === 17500, 'AI correctly calculates revenue for 500 kg @ ₹35 (₹17,500)');
  assert(qEarn.data.netProfit > 0, 'AI outputs net profit after transport and packaging expenses');

  // ==================== SUMMARY ====================
  console.log('\n===============================================================');
  console.log(`📊 TEST SUITE SUMMARY: ${passedTests}/${totalTests} TESTS PASSED (${Math.round((passedTests/totalTests)*100)}%)`);
  console.log('===============================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

testAI();
