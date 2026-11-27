/**
 * DealPulse Black Friday 2026 - High-Performance Filter & Sort Engine
 * Tokenized multi-parameter search, category indexing, store matching, discount thresholds,
 * and sort optimizations.
 */

/**
 * Tokenize search query into normalized lowercase terms
 * @param {string} query
 * @returns {Array<string>}
 */
export function tokenizeQuery(query) {
  if (!query || typeof query !== 'string') return [];
  return query
    .toLowerCase()
    .trim()
    .split(/[\s,+/_-]+/)
    .filter(token => token.length > 0);
}

/**
 * Test whether a deal matches search tokens across its searchable fields
 * @param {object} deal
 * @param {Array<string>} tokens
 * @returns {boolean}
 */
export function matchesSearchTokens(deal, tokens) {
  if (tokens.length === 0) return true;

  const searchableText = [
    deal.name,
    deal.brand,
    deal.category,
    deal.store,
    deal.verdictRationale,
    ...(deal.specs || [])
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every(token => searchableText.includes(token));
}

/**
 * Default initial filter state
 */
export const DEFAULT_FILTER_STATE = {
  searchQuery: '',
  category: 'All',
  store: 'All Stores',
  minDiscount: 0,
  authenticity: 'ALL',
  sortBy: 'deal-rating'
};

/**
 * Filter and sort deals according to active criteria
 * @param {Array<object>} deals
 * @param {object} criteria
 * @returns {Array<object>}
 */
export function filterAndSortDeals(deals, criteria = {}) {
  const state = { ...DEFAULT_FILTER_STATE, ...criteria };
  const tokens = tokenizeQuery(state.searchQuery);

  // Filter pass
  const filtered = deals.filter(deal => {
    // Search query matching
    if (!matchesSearchTokens(deal, tokens)) {
      return false;
    }

    // Category matching
    if (state.category && state.category !== 'All') {
      if (deal.category.toLowerCase() !== state.category.toLowerCase()) {
        return false;
      }
    }

    // Store matching
    if (state.store && state.store !== 'All Stores') {
      if (deal.store.toLowerCase() !== state.store.toLowerCase()) {
        return false;
      }
    }

    // Minimum discount threshold
    if (typeof state.minDiscount === 'number' && state.minDiscount > 0) {
      if (deal.discountPercent < state.minDiscount) {
        return false;
      }
    }

    // Authenticity signal matching
    if (state.authenticity && state.authenticity !== 'ALL') {
      if (deal.authenticitySignal !== state.authenticity) {
        return false;
      }
    }

    return true;
  });

  // Sort pass
  return filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'discount-high':
        return b.discountPercent - a.discountPercent;
      case 'savings-high':
        return b.dollarSavings - a.dollarSavings;
      case 'price-low':
        return a.salePrice - b.salePrice;
      case 'price-high':
        return b.salePrice - a.salePrice;
      case 'deal-rating':
      default:
        // Primary sort: Deal Rating descending, Secondary sort: Discount percent descending
        if (b.dealRating !== a.dealRating) {
          return b.dealRating - a.dealRating;
        }
        return b.discountPercent - a.discountPercent;
    }
  });
}
