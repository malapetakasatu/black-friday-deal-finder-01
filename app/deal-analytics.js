/**
 * DealPulse Black Friday 2026 - Deal Analytics & Intelligence Engine
 * Calculations for deal score badges, multi-retailer price comparisons, currency formatting,
 * and price verification metrics.
 */

/**
 * Format numeric value as USD currency
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  if (typeof amount !== 'number' || isNaN(amount)) return '$0.00';
  return '$' + amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Format numeric percentage
 * @param {number} pct
 * @returns {string}
 */
export function formatPercent(pct) {
  if (typeof pct !== 'number' || isNaN(pct)) return '0%';
  return `${Math.round(pct)}% OFF`;
}

/**
 * Return badge visual metadata based on authenticity signal
 * @param {string} signal
 * @returns {{ label: string, cssClass: string, icon: string, description: string }}
 */
export function getAuthenticityBadge(signal) {
  switch (signal) {
    case 'ALL_TIME_LOW':
      return {
        label: 'ALL-TIME LOW',
        cssClass: 'badge-all-time-low',
        icon: '★',
        description: 'Verified lowest historical price ever recorded across all tracking indexes.'
      };
    case 'GENUINE_DEAL':
      return {
        label: 'GENUINE DEAL',
        cssClass: 'badge-genuine-deal',
        icon: '✓',
        description: 'Authentic price reduction against stable 90-day MSRP baseline.'
      };
    case 'STRONG_SALE':
      return {
        label: 'STRONG SALE',
        cssClass: 'badge-strong-sale',
        icon: '⚡',
        description: 'Competitive discount beating median retail price during Q4.'
      };
    default:
      return {
        label: 'VERIFIED DEAL',
        cssClass: 'badge-verified',
        icon: '●',
        description: 'Algorithmically verified price reduction.'
      };
  }
}

/**
 * Get CSS badge class for deal score (85-99)
 * @param {number} score
 * @returns {string}
 */
export function getDealScoreClass(score) {
  if (score >= 96) return 'score-tier-diamond';
  if (score >= 92) return 'score-tier-platinum';
  if (score >= 88) return 'score-tier-gold';
  return 'score-tier-standard';
}

/**
 * Analyzes competitor pricing array to determine market edge
 * @param {object} deal
 * @returns {{ isLowest: boolean, bestCompetitor: object | null, priceGap: number, savingsVsAverage: number, totalMonitored: number }}
 */
export function calculatePriceComparisonSummary(deal) {
  if (!deal.competitorPrices || !deal.competitorPrices.length) {
    return {
      isLowest: true,
      bestCompetitor: null,
      priceGap: 0,
      savingsVsAverage: deal.dollarSavings,
      totalMonitored: 1
    };
  }

  const validCompetitors = deal.competitorPrices.filter(c => typeof c.price === 'number');
  const competitorMin = Math.min(...validCompetitors.map(c => c.price));
  const competitorAvg = validCompetitors.reduce((acc, c) => acc + c.price, 0) / validCompetitors.length;
  
  const isLowest = deal.salePrice <= competitorMin;
  const bestCompetitor = validCompetitors.find(c => c.price === competitorMin) || null;
  const priceGap = Math.abs(competitorMin - deal.salePrice);
  const savingsVsAverage = Math.max(0, competitorAvg - deal.salePrice);

  return {
    isLowest,
    bestCompetitor,
    priceGap,
    savingsVsAverage,
    totalMonitored: validCompetitors.length + 1
  };
}

/**
 * Aggregates site-wide intelligence overview metrics
 * @param {Array<object>} deals
 * @returns {{ totalDeals: number, totalSavings: number, avgDiscount: number, allTimeLows: number, topSavingsDeal: object }}
 */
export function computeMarketOverview(deals) {
  if (!deals || deals.length === 0) {
    return {
      totalDeals: 0,
      totalSavings: 0,
      avgDiscount: 0,
      allTimeLows: 0,
      topSavingsDeal: null
    };
  }

  let totalSavings = 0;
  let totalDiscountPct = 0;
  let allTimeLows = 0;
  let topSavingsDeal = deals[0];

  for (const deal of deals) {
    totalSavings += deal.dollarSavings;
    totalDiscountPct += deal.discountPercent;
    if (deal.authenticitySignal === 'ALL_TIME_LOW') {
      allTimeLows++;
    }
    if (deal.dollarSavings > topSavingsDeal.dollarSavings) {
      topSavingsDeal = deal;
    }
  }

  return {
    totalDeals: deals.length,
    totalSavings,
    avgDiscount: Math.round(totalDiscountPct / deals.length),
    allTimeLows,
    topSavingsDeal
  };
}
