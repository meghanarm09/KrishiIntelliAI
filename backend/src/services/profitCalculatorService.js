/**
 * Profit Calculator Service
 * Implements pure financial calculation functions for farmer produce sales
 */

export const calculateProfit = ({
  quantity = 0,
  sellingPrice = 0,
  transportCost = 0,
  packagingCost = 0,
  otherExpenses = 0,
}) => {
  const qty = Math.max(0, Number(quantity) || 0);
  const price = Math.max(0, Number(sellingPrice) || 0);
  const transport = Math.max(0, Number(transportCost) || 0);
  const packaging = Math.max(0, Number(packagingCost) || 0);
  const other = Math.max(0, Number(otherExpenses) || 0);

  const grossRevenue = Math.round((qty * price) * 100) / 100;
  const totalExpenses = Math.round((transport + packaging + other) * 100) / 100;
  const netProfit = Math.round((grossRevenue - totalExpenses) * 100) / 100;
  
  // Safe profit per unit calculation avoiding division by zero
  const profitPerUnit = qty > 0 ? Math.round((netProfit / qty) * 100) / 100 : 0;
  const marginPercent = grossRevenue > 0 ? Math.round(((netProfit / grossRevenue) * 100) * 10) / 10 : 0;

  return {
    quantity: qty,
    sellingPrice: price,
    grossRevenue,
    transportCost: transport,
    packagingCost: packaging,
    otherExpenses: other,
    totalExpenses,
    netProfit,
    profitPerUnit,
    marginPercent,
    isProfitable: netProfit > 0,
  };
};

/**
 * Compare multiple buyer offers with realistic transportation & packaging costs
 */
export const compareOffers = (offers, expectedPricePerUnit = 0) => {
  return offers.map(offer => {
    const qty = offer.offeredQuantity || 0;
    const price = offer.offeredPrice || 0;
    
    // Estimated benchmark logistics for comparison: ₹1.5/kg transport, ₹0.8/kg packaging
    const estTransport = Math.round(qty * 1.5);
    const estPackaging = Math.round(qty * 0.8);
    const estOther = 150; // standard market cess / unloading

    const financial = calculateProfit({
      quantity: qty,
      sellingPrice: price,
      transportCost: estTransport,
      packagingCost: estPackaging,
      otherExpenses: estOther,
    });

    const priceDiffPercent = expectedPricePerUnit > 0 
      ? Math.round(((price - expectedPricePerUnit) / expectedPricePerUnit) * 100 * 10) / 10 
      : 0;

    return {
      offerId: offer._id,
      buyerName: offer.buyer?.name || 'Buyer',
      offeredPrice: price,
      offeredQuantity: qty,
      expectedPricePerUnit,
      priceDiffPercent,
      ...financial,
    };
  }).sort((a, b) => b.netProfit - a.netProfit);
};
