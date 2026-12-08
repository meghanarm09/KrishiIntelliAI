import { calculateProfit } from './profitCalculatorService.js';

/**
 * SmartKrishi AI Service
 * Dual-engine: Domain-aware Rule Engine (default out-of-the-box) + Optional External AI Model connector
 */

export const processAIQuery = async ({ prompt, user, cropId = null, offerId = null, Crop = null, Offer = null, SharedTransportGroup = null }) => {
  const query = (prompt || '').toLowerCase().trim();

  // If external Gemini API is configured and enabled:
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '') {
    return await queryExternalGemini({ prompt, user, cropId, offerId });
  }

  // Domain Rule Engine with database context
  return await executeDomainRuleEngine({ query, originalPrompt: prompt, user, cropId, offerId, Crop, Offer, SharedTransportGroup });
};

/**
 * Domain-aware Rule-based AI Engine
 */
async function executeDomainRuleEngine({ query, originalPrompt, user, cropId, offerId, Crop, Offer, SharedTransportGroup }) {
  // 1. "Which offer gives me the highest profit?" / "compare offers"
  if (query.includes('highest profit') || query.includes('compare offer') || query.includes('best offer')) {
    let offers = [];
    try {
      if (user && user._id && Offer) {
        offers = await Offer.find({ farmer: user._id, status: { $in: ['pending', 'countered_by_buyer'] } })
          .populate('crop')
          .populate('buyer', 'name phone');
      }
    } catch (err) {
      // Database not active, fall back to benchmark comparison
    }

    // If offers found in database
    if (offers && offers.length > 0) {
      const analyzedOffers = offers.map(off => {
        const cropName = off.crop?.name || 'Produce';
        const expectedPrice = off.crop?.expectedPricePerUnit || 0;
        const offeredPrice = off.offeredPrice;
        const qty = off.offeredQuantity;

        const transportCost = Math.round(qty * 1.5);
        const packagingCost = Math.round(qty * 0.8);
        const otherCost = 150;

        const calc = calculateProfit({
          quantity: qty,
          sellingPrice: offeredPrice,
          transportCost,
          packagingCost,
          otherExpenses: otherCost,
        });

        return {
          offerId: off._id,
          cropName,
          buyerName: off.buyer?.name || 'Buyer',
          offeredPrice,
          expectedPrice,
          quantity: qty,
          grossRevenue: calc.grossRevenue,
          netProfit: calc.netProfit,
          profitPerUnit: calc.profitPerUnit,
          marginPercent: calc.marginPercent,
        };
      }).sort((a, b) => b.netProfit - a.netProfit);

      const best = analyzedOffers[0];

      return {
        engine: 'SmartKrishi Domain Rule Engine',
        reply: `Based on your current active offers, the most profitable offer is from **${best.buyerName}** for **${best.cropName}**.\n\n- **Offered Price:** ₹${best.offeredPrice}/kg (Quantity: ${best.quantity} kg)\n- **Gross Revenue:** ₹${best.grossRevenue.toLocaleString()}\n- **Estimated Net Profit:** **₹${best.netProfit.toLocaleString()}** (Net ₹${best.profitPerUnit}/kg after logistics & packaging)\n- **Profit Margin:** ${best.marginPercent}%\n\nThis offer yields the maximum bottom-line earnings after deducting estimated transportation and mandi handling fees.`,
        recommendations: [
          `Accept ${best.buyerName}'s offer to secure ₹${best.netProfit.toLocaleString()} net profit.`,
          analyzedOffers.length > 1 ? `Consider submitting a counter-offer to other buyers using this benchmark.` : 'Explore shared transportation to cut transport costs further.'
        ],
        data: analyzedOffers,
        disclaimer: 'Calculations are estimates using benchmark ₹1.5/kg logistics & standard packaging costs.'
      };
    }

    // Default comparative evaluation
    return {
      engine: 'SmartKrishi Domain Rule Engine',
      reply: `SmartKrishi Offer Comparison Framework:\n\nWhen evaluating buyer offers, the formula is:\n- **Gross Revenue** = Quantity × Offered Price\n- **Total Logistics Deductions** = Freight (₹1.5/kg) + Packaging Crates (₹0.8/kg) + APMC Cess\n- **True Net Profit** = Gross Revenue - Total Deductions\n\nRank your active offers in the **Buyer Offers** tab by net margin to identify which deal puts maximum cash in your pocket.`,
      recommendations: [
        'Review your listed expected prices against standard mandi benchmarks',
        'Compare offers in the Offers tab using the net profit column'
      ],
      data: null,
      disclaimer: 'Calculations are estimates based on standard agricultural logistics deductions.'
    };
  }

  // 2. "Should I accept this offer?" / "negotiate" / "counter-offer"
  if (query.includes('accept') || query.includes('should i take') || query.includes('counter') || query.includes('negotiat') || offerId) {
    let targetOffer = null;
    try {
      if (offerId && Offer) {
        targetOffer = await Offer.findById(offerId).populate('crop').populate('buyer', 'name');
      }
    } catch (err) {}

    if (targetOffer && targetOffer.crop) {
      const offeredPrice = targetOffer.offeredPrice;
      const expectedPrice = targetOffer.crop.expectedPricePerUnit;
      const qty = targetOffer.offeredQuantity;
      const minAcceptable = targetOffer.crop.minAcceptablePrice || (expectedPrice * 0.85);

      const transport = Math.round(qty * 1.5);
      const packaging = Math.round(qty * 0.8);
      const calc = calculateProfit({
        quantity: qty,
        sellingPrice: offeredPrice,
        transportCost: transport,
        packagingCost: packaging,
        otherExpenses: 120,
      });

      const priceRatio = offeredPrice / expectedPrice;
      let advice = '';
      let suggestedCounter = 0;

      if (priceRatio >= 0.95) {
        advice = `**Recommendation: Strongly Favorable — Accept the offer.**\n\nThe buyer's price of ₹${offeredPrice}/kg is within 95-100% of your asking price (₹${expectedPrice}/kg). Your estimated net profit is **₹${calc.netProfit.toLocaleString()}** (${calc.profitPerUnit}/kg net).\n\nAccepting now locks in timely sale without inventory spoilage or storage risk.`;
      } else if (priceRatio >= 0.82) {
        suggestedCounter = Math.round((offeredPrice + expectedPrice) / 2);
        advice = `**Recommendation: Moderate — Propose a Counter-Offer.**\n\nThe offered price (₹${offeredPrice}/kg) is somewhat below your target of ₹${expectedPrice}/kg, but covers baseline expenses. Rather than outright rejection, **recommend countering at ₹${suggestedCounter}/kg**.\n\nThis maintains active negotiation while securing an additional ₹${((suggestedCounter - offeredPrice) * qty).toLocaleString()} in revenue.`;
      } else {
        suggestedCounter = Math.max(minAcceptable, Math.round(expectedPrice * 0.9));
        advice = `**Recommendation: Below Fair Market Value — Negotiate Higher or Decline.**\n\nThe offered price of ₹${offeredPrice}/kg is substantially lower than your listed target of ₹${expectedPrice}/kg. After logistics and packaging expenses, your net margin drops to ₹${calc.profitPerUnit}/kg (${calc.marginPercent}%).\n\nWe recommend countering at **₹${suggestedCounter}/kg** or waiting for other mandi buyers.`;
      }

      return {
        engine: 'SmartKrishi Domain Rule Engine',
        reply: advice,
        recommendations: suggestedCounter > 0 ? [`Submit Counter-Offer: ₹${suggestedCounter}/kg`, 'Message buyer to highlight crop grade'] : ['Accept Offer in dashboard', 'Arrange transportation'],
        data: {
          offeredPrice,
          expectedPrice,
          suggestedCounter,
          netProfit: calc.netProfit,
          profitPerUnit: calc.profitPerUnit,
          marginPercent: calc.marginPercent,
          buyerName: targetOffer.buyer?.name,
        },
        disclaimer: 'Decision support estimate based on your listed price targets and standard cost ratios.'
      };
    }

    return {
      engine: 'SmartKrishi Domain Rule Engine',
      reply: `**AI Negotiation Framework:**\n\nWhen deciding whether to accept a buyer bid:\n1. **Above 95% of target:** **Accept.** Secures cash flow and eliminates post-harvest spoilage.\n2. **Between 82% - 95%:** **Submit a Counter-Offer.** Propose the midpoint between the buyer's bid and your asking price.\n3. **Below 82%:** **Decline or hold firm.** Verify if your minimum threshold covers input costs and transportation before committing.`,
      recommendations: [
        'Compare buyer bid against your listed asking price',
        'Use the Counter-Offer button in your Offers tab to propose a midpoint'
      ],
      data: null,
      disclaimer: 'Rule-based decision support logic.'
    };
  }

  // 3. "Can I share transportation?" / "shared transport" / "pooling"
  if (query.includes('share transport') || query.includes('shared transport') || query.includes('transport') || query.includes('pool') || query.includes('truck')) {
    let openGroups = [];
    try {
      if (SharedTransportGroup) {
        openGroups = await SharedTransportGroup.find({ status: { $in: ['open', 'matched'] } })
          .populate('vehicle')
          .populate('transporter', 'name phone');
      }
    } catch (err) {}

    if (openGroups && openGroups.length > 0) {
      const topGroup = openGroups[0];
      const origin = topGroup.route.originDistrict;
      const dest = topGroup.route.destinationDistrict;
      const remainKg = topGroup.remainingCapacityKg;

      return {
        engine: 'SmartKrishi Domain Rule Engine',
        reply: `**An active Shared Transportation opportunity is available.**\n\nThe trip runs from **${origin} to ${dest}** and currently has **${remainKg} kg of remaining capacity**. The server calculates each member's allocation from the trip fare and cargo weights; savings depend on the actual solo and shared fares.`,
        recommendations: [
          `Check the Shared Transport Hub to join the ${origin}-${dest} route`,
          `Ensure your cargo weight does not exceed ${remainKg} kg`,
          'Review the fare allocation and scheduled date before submitting a request'
        ],
        data: openGroups.map(g => ({
          title: g.title,
          route: `${g.route.originDistrict} to ${g.route.destinationDistrict}`,
          remainingCapacityKg: g.remainingCapacityKg,
          departure: g.scheduledDate,
          totalTripFare: g.totalTripFare,
          totalSavingsAllFarmers: g.totalSavingsAllFarmers,
        })),
        disclaimer: 'Capacity and savings are taken from the stored trip. The final fare is recalculated by the server when you join.'
      };
    }

    return {
      engine: 'SmartKrishi Domain Rule Engine',
      reply: `**No active Shared Transportation trip is currently recorded.**\n\nShared-trip availability, fares, and capacity depend on transporter vehicles and compatible farmer requests. View the current fare quote or ask a transporter to create a route group.`,
      recommendations: [
        'Visit the Shared Transport Hub to browse departure schedules',
        'Use the transport booking page to request a vehicle for your route'
      ],
      data: null,
      disclaimer: 'No route, fare, or savings estimate is shown without a current trip record.'
    };
  }

  // 4. "How much will I earn?" / "calculate profit" / "earnings"
  if (query.includes('how much will i earn') || query.includes('profit') || query.includes('earn') || query.includes('revenue')) {
    const numberMatches = originalPrompt.match(/\d+(\.\d+)?/g);
    let qty = 1000;
    let price = 28;

    if (numberMatches && numberMatches.length >= 2) {
      qty = parseFloat(numberMatches[0]);
      price = parseFloat(numberMatches[1]);
    }

    const transport = Math.round(qty * 1.5);
    const packaging = Math.round(qty * 0.8);
    const other = 150;
    const calc = calculateProfit({ quantity: qty, sellingPrice: price, transportCost: transport, packagingCost: packaging, otherExpenses: other });

    return {
      engine: 'SmartKrishi Domain Rule Engine',
      reply: `**Estimated Financial Earnings Breakdown:**\n\nFor **${qty} units** at **₹${price}/unit**:\n- **Gross Revenue:** ₹${calc.grossRevenue.toLocaleString()}\n- **Estimated Transport Cost:** ₹${calc.transportCost.toLocaleString()} (₹1.50/unit)\n- **Estimated Packaging Cost:** ₹${calc.packagingCost.toLocaleString()} (₹0.80/unit)\n- **Other Mandi Expenses:** ₹${calc.otherExpenses.toLocaleString()}\n- **Total Expenses:** ₹${calc.totalExpenses.toLocaleString()}\n- **Net Profit:** **₹${calc.netProfit.toLocaleString()}**\n- **Net Profit Per Unit:** **₹${calc.profitPerUnit}/unit** (${calc.marginPercent}% profit margin)\n\nTip: You can use our interactive **Profit Calculator** tab to test different selling prices and custom transport costs.`,
      recommendations: [
        'Test different expense scenarios in the Profit Calculator',
        'Compare offers from multiple verified buyers before finalizing'
      ],
      data: calc,
      disclaimer: 'Logistics costs are benchmark estimates. Actual rates depend on distance and vehicle type.'
    };
  }

  // 5. "Should I sell or store my crop?" / "sell vs store" / "cold storage"
  if (query.includes('sell or store') || query.includes('store') || query.includes('storage') || query.includes('hold')) {
    return {
      engine: 'SmartKrishi Domain Rule Engine',
      reply: `**Sell vs. Store Decision Analysis Framework:**\n\nStoring crops (e.g. onions, grains, potatoes) makes financial sense **only if** the expected price surge outweighs cold storage fees, weight loss (desiccation), and capital interest.\n\n### Typical 2-Month Storage Cost Model (Per 1,000 kg):\n1. **Cold Storage Rent:** ~₹1.80 to ₹2.50 per kg / month = **₹3,600 to ₹5,000**\n2. **Moisture / Spoilage Loss:** Typically 5% to 8% weight loss = **₹1,500 to ₹2,500** value drop\n3. **Double Handling & Extra Transport:** ~₹1,000\n4. **Break-Even Price Increase Needed:** **At least +25% to +30% higher** in 60 days.\n\n### Recommendation:\n- **Perishable vegetables (Tomatoes, Spinach, Chillies):** **Sell immediately** via active buyer offers.\n- **Semi-perishables (Onions, Potatoes):** If spot price is fair (>₹20/kg) and market supply is rising, selling now secures assured cash without risk of rot. Only store if you have contracted futures or government procurement windows.`,
      recommendations: [
        'Perishables: Sell promptly to prevent spoilage',
        'Grains / Pulses: Safe to store up to 6 months if moisture is below 12%',
        'Evaluate storage cost: Expect ₹2-3/kg monthly carrying costs'
      ],
      data: {
        breakEvenSurgePercent: '25% - 30%',
        monthlyStoragePerKg: '₹2.00',
        weightLossAllowance: '5% - 8%'
      },
      disclaimer: 'This is an economic decision model based on historical agricultural warehousing factors, not a guaranteed commodity market prediction.'
    };
  }

  // Default / General query
  return {
    engine: 'SmartKrishi Domain Rule Engine',
    reply: `Hello! I am **SmartKrishi AI**, your agricultural decision-support assistant.\n\nI can help you with:\n1. **Evaluating buyer offers** using their saved offer and crop data.\n2. **Counter-offer recommendations** based on the saved crop target and offer.\n3. **Shared transportation** using current trip capacity and stored fare allocations.\n4. **Profit calculations** using clearly stated expense assumptions.\n5. **Sell-versus-store simulations** using the values you provide.\n\nAsk a question about a current offer or trip, or enter your own values for an estimate.`,
    recommendations: [
      'Ask about your pending offers',
      'Calculate net profit with your custom expenses',
      'Check active shared transport routes'
    ],
    data: null
  };
}

/**
 * Optional External Gemini API integration
 */
async function queryExternalGemini({ prompt, user, cropId, offerId }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;

  const systemContext = `You are SmartKrishi AI, an agricultural marketplace, negotiation, and logistics assistant. Role: ${user?.role || 'farmer'}. Give practical, transparent financial advice for farmers. Do not invent unrealistic prices. Format with markdown.`;

  const payload = {
    contents: [
      {
        parts: [
          { text: `${systemContext}\n\nUser Question: ${prompt}` }
        ]
      }
    ]
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const result = await response.json();
  const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned no generated text.');
  }

  return {
    engine: 'Google Gemini AI (External API)',
    reply: text,
    recommendations: ['Review local mandi prices', 'Verify transport capacity before dispatch'],
    data: null,
    disclaimer: 'Generated via external AI model. Always verify local market conditions.'
  };
}
