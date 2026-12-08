import Crop from '../models/Crop.js';
import Offer from '../models/Offer.js';
import TransportBooking from '../models/TransportBooking.js';
import SharedTransportGroup from '../models/SharedTransportGroup.js';
import Vehicle from '../models/Vehicle.js';
import User from '../models/User.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const user = req.user;

    if (user.role === 'farmer') {
      const totalCrops = await Crop.countDocuments({ farmer: user._id });
      const activeCrops = await Crop.countDocuments({ farmer: user._id, status: 'available' });
      const receivedOffers = await Offer.find({ farmer: user._id });
      const pendingOffers = receivedOffers.filter(o => ['pending', 'countered_by_buyer'].includes(o.status)).length;
      const acceptedOffers = receivedOffers.filter(o => o.status === 'accepted');

      const totalRevenue = acceptedOffers.reduce((sum, o) => sum + (o.offeredPrice * o.offeredQuantity), 0);
      const myBookings = await TransportBooking.countDocuments({ farmer: user._id });

      return res.status(200).json({
        success: true,
        stats: {
          totalCrops,
          activeCrops,
          totalOffers: receivedOffers.length,
          pendingOffers,
          acceptedDeals: acceptedOffers.length,
          totalRevenue,
          transportBookings: myBookings,
        }
      });
    }

    if (user.role === 'buyer') {
      const marketplaceCrops = await Crop.countDocuments({ status: 'available' });
      const sentOffers = await Offer.find({ buyer: user._id });
      const pendingOffers = sentOffers.filter(o => ['pending', 'countered_by_farmer'].includes(o.status)).length;
      const acceptedOffers = sentOffers.filter(o => o.status === 'accepted');
      const totalPurchased = acceptedOffers.reduce((sum, o) => sum + (o.offeredPrice * o.offeredQuantity), 0);
      const cancelledOffers = sentOffers.filter(o => o.status === 'cancelled').length;
      const rejectedOffers = sentOffers.filter(o => o.status === 'rejected').length;
      const resolvedOffers = acceptedOffers.length + cancelledOffers + rejectedOffers;
      const reliabilityScore = resolvedOffers === 0
        ? null
        : Math.round((acceptedOffers.length / resolvedOffers) * 100);

      return res.status(200).json({
        success: true,
        stats: {
          marketplaceCrops,
          totalOffersSent: sentOffers.length,
          pendingNegotiations: pendingOffers,
          acceptedPurchases: acceptedOffers.length,
          totalSpent: totalPurchased,
          reliabilityScore,
        }
      });
    }

    if (user.role === 'transporter') {
      const vehicles = await Vehicle.find({ transporter: user._id });
      const bookings = await TransportBooking.find({ transporter: user._id });
      const activeTrips = bookings.filter(b => ['accepted', 'in_transit'].includes(b.status)).length;
      const completedTrips = bookings.filter(b => b.status === 'delivered').length;
      const pendingRequests = bookings.filter(b => b.status === 'requested').length;
      const totalEarnings = bookings
        .filter(b => b.status === 'delivered')
        .reduce((sum, booking) => sum + booking.estimatedFare, 0);
      const sharedGroups = await SharedTransportGroup.countDocuments({ transporter: user._id });

      return res.status(200).json({
        success: true,
        stats: {
          fleetCount: vehicles.length,
          totalBookings: bookings.length,
          pendingRequests,
          activeTrips,
          completedTrips,
          totalEarnings,
          sharedTrips: sharedGroups,
        }
      });
    }

    res.status(200).json({ success: true, stats: {} });
  } catch (error) {
    next(error);
  }
};

export const getPublicStats = async (req, res, next) => {
  try {
    const totalFarmers = await User.countDocuments({ role: 'farmer' });
    const totalBuyers = await User.countDocuments({ role: 'buyer' });
    const totalTransporters = await User.countDocuments({ role: 'transporter' });
    const activeCrops = await Crop.countDocuments({ status: 'available' });
    const completedSharedTrips = await SharedTransportGroup.countDocuments({ status: 'completed' });
    const savings = await SharedTransportGroup.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$members' },
      { $group: { _id: null, averageSavingsPercent: { $avg: '$members.savingsPercent' } } },
    ]);
    const successfulDeals = await Offer.countDocuments({ status: 'accepted' });

    res.status(200).json({
      success: true,
      stats: {
        totalFarmers,
        totalBuyers,
        totalTransporters,
        activeCrops,
        sharedTripsCompleted: completedSharedTrips,
        successfulDeals,
        averageLogisticsSavingsPercent: savings[0]?.averageSavingsPercent ?? null,
      }
    });
  } catch (error) {
    next(error);
  }
};
