import mongoose from 'mongoose';
import User from '../models/User.js';
import Crop from '../models/Crop.js';
import Offer from '../models/Offer.js';
import Vehicle from '../models/Vehicle.js';
import TransportBooking from '../models/TransportBooking.js';
import SharedTransportGroup from '../models/SharedTransportGroup.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { calculateSoloFare, recalculateSharedGroup } from '../services/sharedTransportService.js';
import { calculateProfit } from '../services/profitCalculatorService.js';

const seedModels = [
  User,
  Crop,
  Offer,
  Vehicle,
  TransportBooking,
  SharedTransportGroup,
  Conversation,
  Message,
];

const demoAccountEmails = [
  'farmer@krishi.com',
  'suresh@krishi.com',
  'meera@krishi.com',
  'buyer@krishi.com',
  'greenmart@krishi.com',
  'pune-buyer@krishi.com',
  'transporter@krishi.com',
];

const demoVehicleRegistrations = ['MH 12 QX 4521', 'MH 11 TR 8892'];

const coordinates = (latitude, longitude) => ({ latitude, longitude });
const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const buildAiAnalysis = ({ quantity, price, expectedPrice }) => {
  const estimatedTransportCost = Math.round(quantity * 1.5);
  const estimatedPackagingCost = Math.round(quantity * 0.8);
  const estimatedOtherExpenses = 150;
  const profit = calculateProfit({
    quantity,
    sellingPrice: price,
    transportCost: estimatedTransportCost,
    packagingCost: estimatedPackagingCost,
    otherExpenses: estimatedOtherExpenses,
  });
  const priceRatio = Math.round((price / expectedPrice) * 100);

  return {
    grossRevenue: profit.grossRevenue,
    estimatedTransportCost,
    estimatedPackagingCost,
    estimatedOtherExpenses,
    netProfit: profit.netProfit,
    profitPerUnit: profit.profitPerUnit,
    verdict: priceRatio >= 95 ? 'Favorable' : priceRatio >= 85 ? 'Moderate' : 'Below Target',
    recommendation: `This offer is ${priceRatio}% of the listed price, with estimated net proceeds of ₹${profit.netProfit.toLocaleString()} after freight, packaging, and market expenses.`,
    suggestedCounterPrice: Math.max(price, Math.round(expectedPrice * 0.95 * 100) / 100),
  };
};

const createOffer = async ({
  crop,
  buyer,
  farmer,
  price,
  quantity,
  expectedPrice,
  status,
  message,
  negotiationHistory,
}) => Offer.create({
  crop: crop._id,
  buyer: buyer._id,
  farmer: farmer._id,
  offeredPrice: price,
  offeredQuantity: quantity,
  unit: 'kg',
  message,
  status,
  negotiationHistory,
  aiAnalysis: buildAiAnalysis({ quantity, price, expectedPrice }),
});

const createConversation = async ({ farmer, buyer, crop, offer, messages }) => {
  const last = messages[messages.length - 1];
  const conversation = await Conversation.create({
    participants: [farmer._id, buyer._id],
    crop: crop._id,
    offer: offer._id,
    lastMessage: {
      text: last.text,
      sender: last.sender._id,
      createdAt: last.createdAt,
    },
  });

  await Message.insertMany(messages.map((message) => ({
    conversation: conversation._id,
    sender: message.sender._id,
    text: message.text,
    read: message.read ?? true,
    createdAt: message.createdAt,
    updatedAt: message.createdAt,
  })));

  return conversation;
};

export const seedDatabase = async ({ allowExistingData = false } = {}) => {
  const counts = await Promise.all(seedModels.map((Model) => Model.countDocuments({})));
  const populatedCollections = seedModels
    .filter((_, index) => counts[index] > 0)
    .map((Model) => Model.collection.collectionName);

  if (populatedCollections.length > 0 && !allowExistingData) {
    console.info(
      `[Seed] Skipping sample data; existing records found in: ${populatedCollections.join(', ')}.`
    );
    return { seeded: false, reason: 'database-not-empty' };
  }

  if (populatedCollections.length > 0) {
    const [existingAccounts, existingVehicles] = await Promise.all([
      User.countDocuments({ email: { $in: demoAccountEmails } }),
      Vehicle.countDocuments({ registrationNumber: { $in: demoVehicleRegistrations } }),
    ]);

    if (existingAccounts > 0 || existingVehicles > 0) {
      console.info('[Seed] Skipping additive seed; one or more sample accounts or vehicle registrations already exist.');
      return { seeded: false, reason: 'sample-records-already-exist' };
    }
  }

  console.info(
    populatedCollections.length > 0
      ? '[Seed] Additive seeding enabled; existing records will be preserved.'
      : '[Seed] Relevant collections are empty; creating linked sample records.'
  );

  const [farmer1, farmer2, farmer3, buyer1, buyer2, buyer3, transporter] = await User.create([
    {
      name: 'Ramesh Patil',
      email: 'farmer@krishi.com',
      password: 'password123',
      role: 'farmer',
      phone: '+91 98220 12345',
      location: {
        village: 'Baramati',
        taluka: 'Baramati',
        district: 'Pune',
        state: 'Maharashtra',
        pincode: '413102',
        coordinates: coordinates(18.1517, 74.5775),
      },
      farmSizeAcres: 8.5,
      rating: 4.9,
      totalDeals: 18,
    },
    {
      name: 'Suresh Deshmukh',
      email: 'suresh@krishi.com',
      password: 'password123',
      role: 'farmer',
      phone: '+91 98221 54321',
      location: {
        village: 'Malegaon Budruk',
        taluka: 'Baramati',
        district: 'Pune',
        state: 'Maharashtra',
        pincode: '413115',
        coordinates: coordinates(18.1455, 74.6042),
      },
      farmSizeAcres: 12,
      rating: 4.8,
      totalDeals: 24,
    },
    {
      name: 'Meera Jadhav',
      email: 'meera@krishi.com',
      password: 'password123',
      role: 'farmer',
      phone: '+91 98222 65432',
      location: {
        village: 'Satara',
        taluka: 'Satara',
        district: 'Satara',
        state: 'Maharashtra',
        pincode: '415001',
        coordinates: coordinates(17.6805, 74.0183),
      },
      farmSizeAcres: 6,
      rating: 4.7,
      totalDeals: 11,
    },
    {
      name: 'Amit Traders',
      email: 'buyer@krishi.com',
      password: 'password123',
      role: 'buyer',
      phone: '+91 98901 67890',
      location: {
        village: 'Vashi APMC',
        taluka: 'Navi Mumbai',
        district: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400703',
        mandiOrAddress: 'Vashi Agricultural Produce Market',
        coordinates: coordinates(19.077, 72.9985),
      },
      businessType: 'Wholesale Mandi Commission Agent',
      rating: 4.7,
      totalDeals: 42,
    },
    {
      name: 'GreenMart Fresh',
      email: 'greenmart@krishi.com',
      password: 'password123',
      role: 'buyer',
      phone: '+91 99222 98765',
      location: {
        village: 'Vashi APMC',
        taluka: 'Navi Mumbai',
        district: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400703',
        mandiOrAddress: 'Vashi Wholesale Market, Gate 2',
        coordinates: coordinates(19.079, 73.000),
      },
      businessType: 'Retail Chain Buyer',
      rating: 4.9,
      totalDeals: 65,
    },
    {
      name: 'Pune Fresh Produce',
      email: 'pune-buyer@krishi.com',
      password: 'password123',
      role: 'buyer',
      phone: '+91 99223 11223',
      location: {
        village: 'Gultekdi APMC',
        taluka: 'Haveli',
        district: 'Pune',
        state: 'Maharashtra',
        pincode: '411037',
        mandiOrAddress: 'Pune APMC Market Yard',
        coordinates: coordinates(18.5018, 73.8656),
      },
      businessType: 'Produce Wholesaler',
      rating: 4.8,
      totalDeals: 29,
    },
    {
      name: 'Santosh Jadhav Logistics',
      email: 'transporter@krishi.com',
      password: 'password123',
      role: 'transporter',
      phone: '+91 98500 54321',
      location: {
        village: 'Hadapsar',
        taluka: 'Haveli',
        district: 'Pune',
        state: 'Maharashtra',
        pincode: '411028',
      },
      operatingDistricts: ['Pune', 'Mumbai', 'Satara'],
      rating: 4.9,
      totalDeals: 58,
    },
  ]);

  const [cropTomato, cropOnion, cropGrapes, cropPotato] = await Crop.create([
    {
      farmer: farmer1._id,
      name: 'Baramati Red Tomatoes',
      category: 'Vegetables',
      variety: 'Abhinav Hybrid',
      quantity: 1800,
      unit: 'kg',
      expectedPricePerUnit: 32,
      minAcceptablePrice: 28,
      qualityGrade: 'Grade A (Premium)',
      harvestDate: daysFromNow(-2),
      availableFrom: daysFromNow(-1),
      location: { village: 'Baramati', district: 'Pune', state: 'Maharashtra' },
      description: 'Freshly harvested, firm tomatoes graded for wholesale delivery.',
      organicCertified: false,
      status: 'available',
    },
    {
      farmer: farmer2._id,
      name: 'Malegaon Red Onions',
      category: 'Vegetables',
      variety: 'Garwa Red',
      quantity: 2200,
      unit: 'kg',
      expectedPricePerUnit: 26,
      minAcceptablePrice: 23,
      qualityGrade: 'Grade A (Premium)',
      harvestDate: daysFromNow(-4),
      availableFrom: daysFromNow(-2),
      location: { village: 'Malegaon Budruk', district: 'Pune', state: 'Maharashtra' },
      description: 'Cured red onions with dry skins and good storage quality.',
      organicCertified: false,
      status: 'available',
    },
    {
      farmer: farmer3._id,
      name: 'Satara Thompson Grapes',
      category: 'Fruits',
      variety: 'Thompson Seedless',
      quantity: 1400,
      unit: 'kg',
      expectedPricePerUnit: 46,
      minAcceptablePrice: 40,
      qualityGrade: 'Grade A (Premium)',
      harvestDate: daysFromNow(-1),
      availableFrom: daysFromNow(0),
      location: { village: 'Satara', district: 'Satara', state: 'Maharashtra' },
      description: 'Freshly picked table grapes packed for careful transport.',
      organicCertified: false,
      status: 'available',
    },
    {
      farmer: farmer1._id,
      name: 'Jyoti Table Potatoes',
      category: 'Vegetables',
      variety: 'Kufri Jyoti',
      quantity: 2800,
      unit: 'kg',
      expectedPricePerUnit: 22,
      minAcceptablePrice: 19,
      qualityGrade: 'Grade B (Standard)',
      harvestDate: daysFromNow(-6),
      availableFrom: daysFromNow(-2),
      location: { village: 'Baramati', district: 'Pune', state: 'Maharashtra' },
      description: 'Clean, evenly graded table potatoes for retail and wholesale buyers.',
      organicCertified: false,
      status: 'available',
    },
  ]);

  const tomatoOffer = await createOffer({
    crop: cropTomato,
    buyer: buyer1,
    farmer: farmer1,
    price: 31,
    quantity: 800,
    expectedPrice: cropTomato.expectedPricePerUnit,
    status: 'accepted',
    message: 'Agreed for 800 kg with delivery to Vashi APMC.',
    negotiationHistory: [
      {
        sender: buyer1._id,
        role: 'buyer',
        price: 30,
        quantity: 800,
        message: 'Initial offer for 800 kg, with same-day payment after inspection.',
        createdAt: daysFromNow(-2),
      },
      {
        sender: farmer1._id,
        role: 'farmer',
        price: 31,
        quantity: 800,
        message: 'I can accept ₹31/kg for the Grade A harvest.',
        createdAt: daysFromNow(-1),
      },
      {
        sender: buyer1._id,
        role: 'buyer',
        price: 31,
        quantity: 800,
        message: 'Accepted at ₹31/kg.',
        createdAt: daysFromNow(-1),
      },
    ],
  });

  const onionOffer = await createOffer({
    crop: cropOnion,
    buyer: buyer2,
    farmer: farmer2,
    price: 24,
    quantity: 1200,
    expectedPrice: cropOnion.expectedPricePerUnit,
    status: 'accepted',
    message: 'Agreed for 1,200 kg with delivery to Vashi wholesale market.',
    negotiationHistory: [
      {
        sender: buyer2._id,
        role: 'buyer',
        price: 22,
        quantity: 1200,
        message: 'Initial offer for 1,200 kg.',
        createdAt: daysFromNow(-2),
      },
      {
        sender: farmer2._id,
        role: 'farmer',
        price: 24,
        quantity: 1200,
        message: 'Counter-offer at ₹24/kg for the cured onions.',
        createdAt: daysFromNow(-1),
      },
      {
        sender: buyer2._id,
        role: 'buyer',
        price: 24,
        quantity: 1200,
        message: 'Accepted at ₹24/kg.',
        createdAt: daysFromNow(-1),
      },
    ],
  });

  const grapeOffer = await createOffer({
    crop: cropGrapes,
    buyer: buyer3,
    farmer: farmer3,
    price: 43,
    quantity: 700,
    expectedPrice: cropGrapes.expectedPricePerUnit,
    status: 'accepted',
    message: 'Accepted for 700 kg with delivery to Pune APMC Market Yard.',
    negotiationHistory: [
      {
        sender: buyer3._id,
        role: 'buyer',
        price: 41,
        quantity: 700,
        message: 'Offer for a 700 kg lot delivered to Pune.',
        createdAt: daysFromNow(-2),
      },
      {
        sender: farmer3._id,
        role: 'farmer',
        price: 43,
        quantity: 700,
        message: 'Counter-offer at ₹43/kg for fresh-picked grapes.',
        createdAt: daysFromNow(-1),
      },
      {
        sender: buyer3._id,
        role: 'buyer',
        price: 43,
        quantity: 700,
        message: 'Accepted at ₹43/kg.',
        createdAt: daysFromNow(-1),
      },
    ],
  });

  cropTomato.quantity -= tomatoOffer.offeredQuantity;
  cropOnion.quantity -= onionOffer.offeredQuantity;
  cropGrapes.quantity -= grapeOffer.offeredQuantity;
  await Promise.all([cropTomato.save(), cropOnion.save(), cropGrapes.save()]);

  await createOffer({
    crop: cropPotato,
    buyer: buyer2,
    farmer: farmer1,
    price: 20,
    quantity: 500,
    expectedPrice: cropPotato.expectedPricePerUnit,
    status: 'pending',
    message: 'Please confirm availability for a 500 kg order.',
    negotiationHistory: [
      {
        sender: buyer2._id,
        role: 'buyer',
        price: 20,
        quantity: 500,
        message: 'Offer for 500 kg of table potatoes.',
        createdAt: daysFromNow(-1),
      },
    ],
  });

  await createOffer({
    crop: cropGrapes,
    buyer: buyer2,
    farmer: farmer3,
    price: 40,
    quantity: 300,
    expectedPrice: cropGrapes.expectedPricePerUnit,
    status: 'countered_by_farmer',
    message: 'Farmer countered the initial price.',
    negotiationHistory: [
      {
        sender: buyer2._id,
        role: 'buyer',
        price: 40,
        quantity: 300,
        message: 'Offer for a 300 kg trial order.',
        createdAt: daysFromNow(-1),
      },
      {
        sender: farmer3._id,
        role: 'farmer',
        price: 42,
        quantity: 300,
        message: 'Counter-offer at ₹42/kg.',
        createdAt: daysFromNow(0),
      },
    ],
  });

  const sharedVehicle = await Vehicle.create({
    transporter: transporter._id,
    vehicleType: 'Medium Commercial (Eicher / 3.5 Ton)',
    registrationNumber: 'MH 12 QX 4521',
    maxCapacityKg: 3500,
    availableCapacityKg: 1500,
    farePerKm: 28,
    baseFare: 600,
    supportedRoutes: [
      { fromDistrict: 'Pune', toDistrict: 'Mumbai', estimatedDistanceKm: 175 },
      { fromDistrict: 'Nashik', toDistrict: 'Mumbai', estimatedDistanceKm: 165 },
    ],
    status: 'available',
    isAvailableForSharing: true,
  });

  const dedicatedVehicle = await Vehicle.create({
    transporter: transporter._id,
    vehicleType: 'Mini Truck (Tata Ace / 1.5 Ton)',
    registrationNumber: 'MH 11 TR 8892',
    maxCapacityKg: 1500,
    availableCapacityKg: 1500,
    farePerKm: 22,
    baseFare: 400,
    supportedRoutes: [
      { fromDistrict: 'Satara', toDistrict: 'Pune', estimatedDistanceKm: 110 },
      { fromDistrict: 'Pune', toDistrict: 'Satara', estimatedDistanceKm: 110 },
    ],
    status: 'available',
    isAvailableForSharing: true,
  });

  const sharedPickupDate = daysFromNow(2);
  const baramatiPickup = coordinates(18.1517, 74.5775);
  const malegaonPickup = coordinates(18.1455, 74.6042);
  const vashiDestination1 = buyer1.location.coordinates;
  const vashiDestination2 = buyer2.location.coordinates;
  const sharedDistanceKm = 175;
  const tomatoFare = calculateSoloFare({
    distanceKm: sharedDistanceKm,
    farePerKm: sharedVehicle.farePerKm,
    baseFare: sharedVehicle.baseFare,
    weightKg: 800,
  });
  const onionFare = calculateSoloFare({
    distanceKm: sharedDistanceKm,
    farePerKm: sharedVehicle.farePerKm,
    baseFare: sharedVehicle.baseFare,
    weightKg: 1200,
  });

  const tomatoBookingId = new mongoose.Types.ObjectId();
  const onionBookingId = new mongoose.Types.ObjectId();
  const tomatoBooking = await TransportBooking.create({
    _id: tomatoBookingId,
    farmer: farmer1._id,
    transporter: transporter._id,
    vehicle: sharedVehicle._id,
    crop: cropTomato._id,
    offer: tomatoOffer._id,
    pickupLocation: {
      village: 'Baramati',
      district: 'Pune',
      state: 'Maharashtra',
      coordinates: baramatiPickup,
    },
    destinationLocation: {
      village: buyer1.location.village,
      mandiOrAddress: buyer1.location.mandiOrAddress,
      district: 'Mumbai',
      state: 'Maharashtra',
      coordinates: vashiDestination1,
    },
    pickupDate: sharedPickupDate,
    weightKg: 800,
    distanceKm: sharedDistanceKm,
    estimatedFare: 0,
    isShared: true,
    isSharedRequest: true,
    status: 'requested',
    notes: 'Accepted buyer offer; shared transport request sent to transporter.',
  });

  const onionBooking = await TransportBooking.create({
    _id: onionBookingId,
    farmer: farmer2._id,
    transporter: transporter._id,
    vehicle: sharedVehicle._id,
    crop: cropOnion._id,
    offer: onionOffer._id,
    pickupLocation: {
      village: 'Malegaon Budruk',
      district: 'Pune',
      state: 'Maharashtra',
      coordinates: malegaonPickup,
    },
    destinationLocation: {
      village: buyer2.location.village,
      mandiOrAddress: buyer2.location.mandiOrAddress,
      district: 'Mumbai',
      state: 'Maharashtra',
      coordinates: vashiDestination2,
    },
    pickupDate: sharedPickupDate,
    weightKg: 1200,
    distanceKm: sharedDistanceKm,
    estimatedFare: 0,
    isShared: true,
    isSharedRequest: true,
    status: 'requested',
    notes: 'Accepted buyer offer; shared transport request sent to transporter.',
  });

  const sharedTripFare = calculateSoloFare({
    distanceKm: sharedDistanceKm,
    farePerKm: sharedVehicle.farePerKm,
    baseFare: sharedVehicle.baseFare,
    weightKg: 2000,
  }).totalSoloFare;

  const sharedGroup = await SharedTransportGroup.create({
    title: 'Baramati and Malegaon to Vashi APMC',
    route: {
      originDistrict: 'Pune',
      originVillage: 'Baramati and Malegaon Budruk',
      pickupCoordinates: baramatiPickup,
      destinationDistrict: 'Mumbai',
      destinationMandi: 'Vashi Agricultural Produce Market',
      destinationCoordinates: vashiDestination1,
      estimatedDistanceKm: sharedDistanceKm,
    },
    scheduledDate: sharedPickupDate,
    vehicle: sharedVehicle._id,
    transporter: transporter._id,
    maxVehicleCapacityKg: sharedVehicle.maxCapacityKg,
    currentTotalWeightKg: 2000,
    remainingCapacityKg: 1500,
    totalTripFare: sharedTripFare,
    totalSavingsAllFarmers: 0,
    status: 'open',
    members: [
      {
        farmer: farmer1._id,
        booking: tomatoBooking._id,
        cropName: cropTomato.name,
        weightKg: 800,
        individualSoloFare: tomatoFare.totalSoloFare,
        sharedAllocatedFare: 0,
        pickupVillage: 'Baramati',
        pickupCoordinates: baramatiPickup,
        destinationCoordinates: vashiDestination1,
        pickupDate: sharedPickupDate,
      },
      {
        farmer: farmer2._id,
        booking: onionBooking._id,
        cropName: cropOnion.name,
        weightKg: 1200,
        individualSoloFare: onionFare.totalSoloFare,
        sharedAllocatedFare: 0,
        pickupVillage: 'Malegaon Budruk',
        pickupCoordinates: malegaonPickup,
        destinationCoordinates: vashiDestination2,
        pickupDate: sharedPickupDate,
      },
    ],
  });

  recalculateSharedGroup(sharedGroup);
  await sharedGroup.save();

  const tomatoMember = sharedGroup.members.find((member) => member.booking.equals(tomatoBooking._id));
  const onionMember = sharedGroup.members.find((member) => member.booking.equals(onionBooking._id));
  await Promise.all([
    TransportBooking.updateOne(
      { _id: tomatoBooking._id },
      {
        $set: {
          sharedGroup: sharedGroup._id,
          estimatedFare: tomatoMember.sharedAllocatedFare,
          fareCalculationBreakdown: {
            baseFare: sharedVehicle.baseFare,
            distanceCost: Math.round(sharedDistanceKm * sharedVehicle.farePerKm),
            soloEstimatedFare: tomatoMember.individualSoloFare,
            sharedDiscountPercent: tomatoMember.savingsPercent,
            savedAmount: tomatoMember.savings,
          },
        },
      }
    ),
    TransportBooking.updateOne(
      { _id: onionBooking._id },
      {
        $set: {
          sharedGroup: sharedGroup._id,
          estimatedFare: onionMember.sharedAllocatedFare,
          fareCalculationBreakdown: {
            baseFare: sharedVehicle.baseFare,
            distanceCost: Math.round(sharedDistanceKm * sharedVehicle.farePerKm),
            soloEstimatedFare: onionMember.individualSoloFare,
            sharedDiscountPercent: onionMember.savingsPercent,
            savedAmount: onionMember.savings,
          },
        },
      }
    ),
  ]);

  const grapeFare = calculateSoloFare({
    distanceKm: 110,
    farePerKm: dedicatedVehicle.farePerKm,
    baseFare: dedicatedVehicle.baseFare,
    weightKg: 700,
  });
  await TransportBooking.create({
    farmer: farmer3._id,
    transporter: transporter._id,
    vehicle: dedicatedVehicle._id,
    crop: cropGrapes._id,
    offer: grapeOffer._id,
    pickupLocation: {
      village: 'Satara',
      district: 'Satara',
      state: 'Maharashtra',
      coordinates: coordinates(17.6805, 74.0183),
    },
    destinationLocation: {
      village: buyer3.location.village,
      mandiOrAddress: buyer3.location.mandiOrAddress,
      district: 'Pune',
      state: 'Maharashtra',
      coordinates: buyer3.location.coordinates,
    },
    pickupDate: sharedPickupDate,
    weightKg: 700,
    distanceKm: 110,
    estimatedFare: grapeFare.totalSoloFare,
    fareCalculationBreakdown: {
      baseFare: grapeFare.baseFare,
      distanceCost: grapeFare.distanceCost,
      soloEstimatedFare: grapeFare.totalSoloFare,
      sharedDiscountPercent: 0,
      savedAmount: 0,
    },
    isShared: false,
    isSharedRequest: false,
    status: 'requested',
    notes: 'Accepted buyer offer; dedicated vehicle request awaiting transporter confirmation.',
  });

  await Vehicle.updateOne(
    { _id: dedicatedVehicle._id },
    { $inc: { availableCapacityKg: -700 } }
  );

  const now = new Date();
  await Promise.all([
    createConversation({
      farmer: farmer1,
      buyer: buyer1,
      crop: cropTomato,
      offer: tomatoOffer,
      messages: [
        {
          sender: buyer1,
          text: 'Are the Baramati tomatoes ready for the agreed 800 kg pickup?',
          createdAt: daysFromNow(-1),
        },
        {
          sender: farmer1,
          text: 'Yes, the Grade A tomatoes are packed and ready for the scheduled shared trip.',
          createdAt: new Date(now.getTime() - 60 * 60 * 1000),
        },
        {
          sender: buyer1,
          text: 'Thank you. Please send the vehicle update when the transporter confirms.',
          createdAt: new Date(now.getTime() - 30 * 60 * 1000),
          read: false,
        },
      ],
    }),
    createConversation({
      farmer: farmer2,
      buyer: buyer2,
      crop: cropOnion,
      offer: onionOffer,
      messages: [
        {
          sender: buyer2,
          text: 'We have accepted your price for 1,200 kg of onions.',
          createdAt: daysFromNow(-1),
        },
        {
          sender: farmer2,
          text: 'Confirmed. The onions will be ready at Malegaon Budruk for the shared pickup.',
          createdAt: new Date(now.getTime() - 45 * 60 * 1000),
        },
      ],
    }),
    createConversation({
      farmer: farmer3,
      buyer: buyer3,
      crop: cropGrapes,
      offer: grapeOffer,
      messages: [
        {
          sender: buyer3,
          text: 'We accepted the 700 kg grape offer for Pune APMC.',
          createdAt: daysFromNow(-1),
        },
        {
          sender: farmer3,
          text: 'Thank you. I can prepare the order for the requested pickup date.',
          createdAt: new Date(now.getTime() - 20 * 60 * 1000),
        },
      ],
    }),
  ]);

  console.info('[Seed] Created 3 farmers, 3 buyers, 1 transporter, listings, offers, and linked bookings.');
  console.info(
    `[Seed] Shared trip has ${sharedGroup.currentTotalWeightKg} kg across two farmers; pickup and destination coordinates are within the shared matching limits.`
  );
  console.info('[Seed] Sample login password for all seeded accounts: password123');

  return { seeded: true };
};
