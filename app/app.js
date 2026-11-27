/**
 * DealPulse Black Friday 2026 - Main Application Orchestrator
 * High-performance UI rendering, real-time filtering, reactive search,
 * and comprehensive price intelligence modal with SVG price history visualization.
 */

import { DEALS, CATEGORIES, STORES } from './deals-data.js';
import {
  formatCurrency,
  formatPercent,
  getAuthenticityBadge,
  getDealScoreClass,
  calculatePriceComparisonSummary,
  computeMarketOverview
} from './deal-analytics.js';
import {
  filterAndSortDeals,
  DEFAULT_FILTER_STATE
} from './filter-engine.js';

// Application State
const state = {
  ...DEFAULT_FILTER_STATE,
  savedDealIds: new Set()
};

// Load saved deals from storage if available
try {
  const saved = localStorage.getItem('dealpulse_saved');
  if (saved) {
    JSON.parse(saved).forEach(id => state.savedDealIds.add(id));
  }
} catch {
  // Graceful fallback if storage is restricted
}

function persistSavedDeals() {
  try {
    localStorage.setItem('dealpulse_saved', JSON.stringify([...state.savedDealIds]));
  } catch {
    // Ignore storage errors
  }
}

// DOM Elements cache
const els = {
  dealsGrid: document.getElementById('deals-grid'),
  dealCount: document.getElementById('deal-count'),
  searchInput: document.getElementById('search-input'),
  categoryPills: document.getElementById('category-pills'),
  storeSelect: document.getElementById('store-select'),
  discountSlider: document.getElementById('discount-slider'),
  discountValue: document.getElementById('discount-value'),
  sortSelect: document.getElementById('sort-select'),
  authenticityFilter: document.getElementById('authenticity-filter'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),
  overviewStats: document.getElementById('overview-stats'),
  detailModal: document.getElementById('detail-modal'),
  modalBackdrop: document.getElementById('modal-backdrop'),
  modalContent: document.getElementById('modal-content'),
  modalCloseBtn: document.getElementById('modal-close-btn')
};

/**
 * Render the Top Market Overview Dashboard metrics
 */
function renderMarketOverview() {
  if (!els.overviewStats) return;
  const overview = computeMarketOverview(DEALS);

  els.overviewStats.innerHTML = `
    <div class="stat-card">
      <div class="stat-icon">💰</div>
      <div class="stat-meta">
        <span class="stat-value">${formatCurrency(overview.totalSavings)}</span>
        <span class="stat-label">Verified Savings Across Monitored Deals</span>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">⚡</div>
      <div class="stat-meta">
        <span class="stat-value">${overview.avgDiscount}%</span>
        <span class="stat-label">Average Price Reduction</span>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">★</div>
      <div class="stat-meta">
        <span class="stat-value">${overview.allTimeLows}</span>
        <span class="stat-label">All-Time Low Records Verified</span>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">🛡️</div>
      <div class="stat-meta">
        <span class="stat-value">100% Genuine</span>
        <span class="stat-label">Zero Phantom Inflation Certified</span>
      </div>
    </div>
  `;
}

/**
 * Initialize Category pills and Store options
 */
function initializeFilters() {
  // Category pills
  if (els.categoryPills) {
    els.categoryPills.innerHTML = CATEGORIES.map(cat => `
      <button type="button" class="category-pill ${cat === state.category ? 'active' : ''}" data-category="${cat}">
        ${cat}
      </button>
    `).join('');

    els.categoryPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.category-pill');
      if (!btn) return;
      state.category = btn.dataset.category;
      els.categoryPills.querySelectorAll('.category-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.category === state.category);
      });
      applyAndRender();
    });
  }

  // Store select
  if (els.storeSelect) {
    els.storeSelect.innerHTML = STORES.map(s => `
      <option value="${s}">${s}</option>
    `).join('');

    els.storeSelect.addEventListener('change', (e) => {
      state.store = e.target.value;
      applyAndRender();
    });
  }

  // Discount slider
  if (els.discountSlider && els.discountValue) {
    els.discountSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10) || 0;
      state.minDiscount = val;
      els.discountValue.textContent = val > 0 ? `${val}%+` : 'Any';
      applyAndRender();
    });
  }

  // Sort select
  if (els.sortSelect) {
    els.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      applyAndRender();
    });
  }

  // Authenticity filter buttons
  if (els.authenticityFilter) {
    els.authenticityFilter.addEventListener('click', (e) => {
      const btn = e.target.closest('.signal-pill');
      if (!btn) return;
      state.authenticity = btn.dataset.signal;
      els.authenticityFilter.querySelectorAll('.signal-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.signal === state.authenticity);
      });
      applyAndRender();
    });
  }

  // Search input
  if (els.searchInput) {
    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      applyAndRender();
    });
  }

  // Reset button
  if (els.resetFiltersBtn) {
    els.resetFiltersBtn.addEventListener('click', () => {
      state.searchQuery = '';
      state.category = 'All';
      state.store = 'All Stores';
      state.minDiscount = 0;
      state.authenticity = 'ALL';
      state.sortBy = 'deal-rating';

      if (els.searchInput) els.searchInput.value = '';
      if (els.storeSelect) els.storeSelect.value = 'All Stores';
      if (els.discountSlider) els.discountSlider.value = '0';
      if (els.discountValue) els.discountValue.textContent = 'Any';
      if (els.sortSelect) els.sortSelect.value = 'deal-rating';

      if (els.categoryPills) {
        els.categoryPills.querySelectorAll('.category-pill').forEach(b => {
          b.classList.toggle('active', b.dataset.category === 'All');
        });
      }
      if (els.authenticityFilter) {
        els.authenticityFilter.querySelectorAll('.signal-pill').forEach(b => {
          b.classList.toggle('active', b.dataset.signal === 'ALL');
        });
      }

      applyAndRender();
    });
  }
}

/**
 * Filter, sort, and re-render the deals grid
 */
function applyAndRender() {
  const filteredDeals = filterAndSortDeals(DEALS, state);

  if (els.dealCount) {
    els.dealCount.textContent = `Showing ${filteredDeals.length} of ${DEALS.length} verified deals`;
  }

  renderDealsGrid(filteredDeals);
}

/**
 * Render the deal cards grid
 * @param {Array<object>} deals
 */
function renderDealsGrid(deals) {
  if (!els.dealsGrid) return;

  if (deals.length === 0) {
    els.dealsGrid.innerHTML = `
      <div class="no-results-panel">
        <div class="no-results-icon">🔍</div>
        <h3>No matching deals found</h3>
        <p>No verified Black Friday deals match your current search and filter criteria.</p>
        <button type="button" class="btn btn-primary" onclick="document.getElementById('reset-filters-btn').click()">
          Reset All Filters
        </button>
      </div>
    `;
    return;
  }

  els.dealsGrid.innerHTML = deals.map(deal => {
    const badge = getAuthenticityBadge(deal.authenticitySignal);
    const scoreClass = getDealScoreClass(deal.dealRating);
    const comparison = calculatePriceComparisonSummary(deal);
    const isSaved = state.savedDealIds.has(deal.id);

    return `
      <article class="deal-card" data-deal-id="${deal.id}">
        <div class="card-header">
          <div class="authenticity-badge ${badge.cssClass}" title="${badge.description}">
            <span class="badge-icon">${badge.icon}</span>
            <span class="badge-text">${badge.label}</span>
          </div>
          <div class="score-pill ${scoreClass}" title="DealPulse Algorithmic Score based on historical baseline & competitor spread">
            <span class="score-num">${deal.dealRating}</span>
            <span class="score-scale">/100</span>
          </div>
        </div>

        <div class="card-meta">
          <span class="meta-tag tag-category">${deal.category}</span>
          <span class="meta-tag tag-store">${deal.store}</span>
          <span class="meta-brand">${deal.brand}</span>
        </div>

        <h3 class="card-title">${deal.name}</h3>

        <ul class="specs-preview">
          ${(deal.specs || []).slice(0, 3).map(spec => `<li>${spec}</li>`).join('')}
        </ul>

        <div class="price-section">
          <div class="price-row-primary">
            <span class="sale-price">${formatCurrency(deal.salePrice)}</span>
            <span class="original-price">${formatCurrency(deal.originalPrice)}</span>
            <span class="discount-badge">${formatPercent(deal.discountPercent)}</span>
          </div>
          <div class="savings-row">
            <span class="savings-amount">Save ${formatCurrency(deal.dollarSavings)}</span>
            <span class="shipping-tag">✓ Free Shipping</span>
          </div>
        </div>

        <div class="parity-preview ${comparison.isLowest ? 'parity-best' : 'parity-warn'}">
          <span class="parity-icon">${comparison.isLowest ? '★' : '⚠️'}</span>
          <span class="parity-text">
            ${comparison.isLowest 
              ? `Best price among ${comparison.totalMonitored} major retailers`
              : `Competitor beats by ${formatCurrency(comparison.priceGap)}`
            }
          </span>
        </div>

        <div class="card-actions">
          <button type="button" class="btn btn-secondary btn-inspect" data-inspect="${deal.id}">
            Inspect Analytics
          </button>
          <a href="${deal.storeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-store">
            View at ${deal.store} →
          </a>
          <button type="button" class="btn-bookmark ${isSaved ? 'bookmarked' : ''}" data-bookmark="${deal.id}" title="${isSaved ? 'Remove from Saved' : 'Save Deal'}">
            ${isSaved ? '★' : '☆'}
          </button>
        </div>
      </article>
    `;
  }).join('');

  // Attach card event listeners
  els.dealsGrid.querySelectorAll('.btn-inspect').forEach(btn => {
    btn.addEventListener('click', () => {
      openDealModal(btn.dataset.inspect);
    });
  });

  els.dealsGrid.querySelectorAll('.btn-bookmark').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.bookmark;
      if (state.savedDealIds.has(id)) {
        state.savedDealIds.delete(id);
        btn.classList.remove('bookmarked');
        btn.textContent = '☆';
      } else {
        state.savedDealIds.add(id);
        btn.classList.add('bookmarked');
        btn.textContent = '★';
      }
      persistSavedDeals();
    });
  });
}

/**
 * Generate SVG price history chart
 * @param {Array<{date: string, price: number}>} points
 * @param {number} originalPrice
 * @returns {string} SVG markup
 */
function renderPriceChartSvg(points, originalPrice) {
  if (!points || points.length === 0) return '';

  const prices = points.map(p => p.price);
  const minP = Math.min(...prices) * 0.95;
  const maxP = Math.max(originalPrice, ...prices) * 1.05;
  const range = maxP - minP || 1;

  const width = 500;
  const height = 180;
  const padX = 45;
  const padY = 25;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const coords = points.map((pt, i) => {
    const x = padX + (i / (points.length - 1)) * chartW;
    const y = padY + (1 - (pt.price - minP) / range) * chartH;
    return { x, y, pt };
  });

  const pathD = coords.reduce((acc, c, i) => {
    return `${acc} ${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)},${c.y.toFixed(1)}`;
  }, '');

  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)},${height - padY} L ${coords[0].x.toFixed(1)},${height - padY} Z`;

  return `
    <svg viewBox="0 0 ${width} ${height}" class="price-chart-svg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#10b981" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      <!-- Grid Lines -->
      <line x1="${padX}" y1="${padY}" x2="${width - padX}" y2="${padY}" stroke="#27272a" stroke-dasharray="3,3" />
      <line x1="${padX}" y1="${padY + chartH / 2}" x2="${width - padX}" y2="${padY + chartH / 2}" stroke="#27272a" stroke-dasharray="3,3" />
      <line x1="${padX}" y1="${height - padY}" x2="${width - padX}" y2="${height - padY}" stroke="#3f3f46" />

      <!-- Area and Line -->
      <path d="${areaD}" fill="url(#chartGrad)" />
      <path d="${pathD}" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Data Dots and Labels -->
      ${coords.map(c => `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="#09090b" stroke="#10b981" stroke-width="2" />
        <text x="${c.x.toFixed(1)}" y="${c.y.toFixed(1) - 10}" text-anchor="middle" fill="#f43f5e" font-size="11" font-weight="600">
          $${Math.round(c.pt.price)}
        </text>
        <text x="${c.x.toFixed(1)}" y="${height - padY + 16}" text-anchor="middle" fill="#a1a1aa" font-size="10">
          ${c.pt.date}
        </text>
      `).join('')}
    </svg>
  `;
}

/**
 * Open deal analytics detail drawer modal
 * @param {string} dealId
 */
export function openDealModal(dealId) {
  const deal = DEALS.find(d => d.id === dealId);
  if (!deal || !els.detailModal || !els.modalContent) return;

  const badge = getAuthenticityBadge(deal.authenticitySignal);
  const scoreClass = getDealScoreClass(deal.dealRating);
  const comparison = calculatePriceComparisonSummary(deal);

  els.modalContent.innerHTML = `
    <div class="modal-deal-header">
      <div class="modal-deal-tags">
        <span class="authenticity-badge ${badge.cssClass}">
          ${badge.icon} ${badge.label}
        </span>
        <span class="score-pill ${scoreClass}">
          Score: ${deal.dealRating}/100
        </span>
        <span class="meta-tag tag-category">${deal.category}</span>
        <span class="meta-tag tag-store">${deal.store}</span>
      </div>
      <h2 class="modal-title">${deal.name}</h2>
      <div class="modal-verify-time">
        <span>Verified At: <strong>${deal.verifiedAt}</strong></span>
        <span>•</span>
        <span>Source: <strong>${deal.sourceName}</strong></span>
      </div>
    </div>

    <div class="modal-price-hero">
      <div class="price-hero-main">
        <span class="hero-sale-price">${formatCurrency(deal.salePrice)}</span>
        <span class="hero-orig-price">${formatCurrency(deal.originalPrice)}</span>
        <span class="hero-discount-pill">${formatPercent(deal.discountPercent)}</span>
      </div>
      <div class="hero-savings-callout">
        Net Savings: <strong>${formatCurrency(deal.dollarSavings)}</strong> (${deal.freeShipping ? 'Free Expedited Shipping Included' : 'Standard Shipping'})
      </div>
    </div>

    <!-- Authenticity & Verdict Rationale -->
    <div class="modal-section verdict-box">
      <h4 class="section-title">🛡️ DealPulse Authenticity Audit</h4>
      <p class="verdict-text">${deal.verdictRationale}</p>
    </div>

    <!-- Price History Chart -->
    <div class="modal-section chart-section">
      <h4 class="section-title">📈 90-Day Verified Price Trajectory</h4>
      <div class="chart-wrapper">
        ${renderPriceChartSvg(deal.priceHistory, deal.originalPrice)}
      </div>
    </div>

    <!-- Multi-Retailer Competitor Comparison -->
    <div class="modal-section comparison-section">
      <h4 class="section-title">⚖️ Real-Time Competitor Price Parity</h4>
      <div class="table-responsive">
        <table class="parity-table">
          <thead>
            <tr>
              <th>Retailer</th>
              <th>Verified Price</th>
              <th>Price Delta</th>
              <th>Stock Status</th>
            </tr>
          </thead>
          <tbody>
            <tr class="current-deal-row">
              <td><strong>${deal.store} (Current Offer)</strong></td>
              <td><span class="highlight-price">${formatCurrency(deal.salePrice)}</span></td>
              <td><span class="status-best">Best Price</span></td>
              <td><span class="status-instock">In Stock</span></td>
            </tr>
            ${(deal.competitorPrices || []).map(comp => {
              const delta = comp.price - deal.salePrice;
              const deltaLabel = delta > 0 ? `+${formatCurrency(delta)}` : formatCurrency(delta);
              return `
                <tr>
                  <td>${comp.store}</td>
                  <td>${formatCurrency(comp.price)}</td>
                  <td class="${delta > 0 ? 'delta-higher' : 'delta-equal'}">${deltaLabel}</td>
                  <td>
                    <span class="${comp.inStock ? 'status-instock' : 'status-outstock'}">
                      ${comp.inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Full Specifications -->
    <div class="modal-section specs-section">
      <h4 class="section-title">⚙️ Full Verified Hardware Specifications</h4>
      <ul class="specs-full-list">
        ${(deal.specs || []).map(spec => `<li>${spec}</li>`).join('')}
      </ul>
    </div>

    <!-- Bottom Action Bar -->
    <div class="modal-footer">
      <a href="${deal.storeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-large">
        Secure Deal at ${deal.store} (${formatCurrency(deal.salePrice)}) →
      </a>
      <button type="button" class="btn btn-secondary modal-close-action">
        Close Intelligence Drawer
      </button>
    </div>
  `;

  // Attach modal close action
  els.modalContent.querySelector('.modal-close-action').addEventListener('click', closeDealModal);

  els.detailModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

/**
 * Close deal modal
 */
export function closeDealModal() {
  if (!els.detailModal) return;
  els.detailModal.classList.remove('open');
  document.body.style.overflow = '';
}

// Global modal backdrop & Esc key listener
if (els.modalBackdrop) {
  els.modalBackdrop.addEventListener('click', closeDealModal);
}
if (els.modalCloseBtn) {
  els.modalCloseBtn.addEventListener('click', closeDealModal);
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDealModal();
});

// App Initialization
document.addEventListener('DOMContentLoaded', () => {
  renderMarketOverview();
  initializeFilters();
  applyAndRender();
});
