/**
 * products.js — Product Listing Page Logic
 * =========================================
 * Handles everything on index.html:
 *  1. Fetch all products from FakeStore API
 *  2. Render product cards (with clickable links to product.html)
 *  3. Build category filter buttons from API data
 *  4. Debounced search bar (re-filters after pause in typing)
 *  5. Category filtering
 *  6. Skeleton loading / Error / No-Results states
 *  7. Navbar scroll effect + Back-to-Top button
 *
 * Dependencies: utils.js (must load before this file)
 */

/* ─── STATE ─────────────────────────────────────────── */
let allProducts    = [];     // Full product list from API
let activeCategory = 'all';  // Currently selected filter
let searchQuery    = '';     // Current search text


/* ─── DOM REFERENCES ────────────────────────────────── */
const productGrid    = document.getElementById('productGrid');
const skeletonGrid   = document.getElementById('skeletonGrid');
const errorState     = document.getElementById('errorState');
const noResults      = document.getElementById('noResults');
const filterBar      = document.getElementById('filterBar');
const productCount   = document.getElementById('productCount');
const searchInput    = document.getElementById('searchInput');
const searchClear    = document.getElementById('searchClear');
const mobileInput    = document.getElementById('mobileSearchInput');
const retryBtn       = document.getElementById('retryBtn');
const hamburger      = document.getElementById('hamburger');
const mobileSearch   = document.getElementById('mobileSearch');
const backToTop      = document.getElementById('backToTop');


/* ─── 1. FETCH PRODUCTS ─────────────────────────────── */
/**
 * Fetches all products from the FakeStore API.
 * Shows skeleton placeholders while loading, error state on failure.
 */
async function fetchProducts() {
  showSkeleton(); // Show skeleton placeholders
  hideError();    // Hide any previous error

  try {
    const res = await fetch('https://fakestoreapi.com/products');

    if (!res.ok) throw new Error(`HTTP error: ${res.status}`);

    const data = await res.json();
    allProducts = data;

    buildFilterButtons(data);
    renderProducts(data);
    hideSkeleton();

  } catch (err) {
    console.error('Failed to fetch products:', err);
    hideSkeleton();
    showError();
  }
}


/* ─── 2. RENDER PRODUCT CARDS ───────────────────────── */
/**
 * Takes an array of products and builds HTML cards.
 * Both the image and title are wrapped in <a> tags that
 * link to the product detail page (product.html?id=...).
 *
 * @param {Array} products - Array of product objects to display
 */
function renderProducts(products) {
  // Update count label
  productCount.textContent =
    `${products.length} product${products.length !== 1 ? 's' : ''}`;

  // No matches? Show empty state.
  if (products.length === 0) {
    productGrid.innerHTML = '';
    noResults.style.display = 'flex';
    return;
  }

  noResults.style.display = 'none';

  // Build card HTML for each product
  productGrid.innerHTML = products.map(product => `
    <div class="product-card" data-id="${product.id}">

      <!-- Clickable image → product detail page -->
      <a class="card-img-link" href="product.html?id=${product.id}">
        <div class="card-img-wrapper">
          <span class="card-category-badge">${product.category}</span>
          <img
            src="${product.image}"
            alt="${escapeHTML(product.title)}"
            loading="lazy"
          />
        </div>
      </a>

      <!-- Card Body: clickable title, rating, price, button -->
      <div class="card-body">
        <a class="card-title-link" href="product.html?id=${product.id}">
          <h3 class="card-title">${escapeHTML(product.title)}</h3>
        </a>

        <!-- Star Rating -->
        <div class="card-rating">
          ${getStarsHTML(product.rating.rate, product.rating.count)}
        </div>

        <!-- Price + Add to Cart -->
        <div class="card-footer">
          <span class="card-price">$${product.price.toFixed(2)}</span>
          <button
            class="add-to-cart-btn"
            data-id="${product.id}"
            aria-label="Add ${escapeHTML(product.title)} to cart"
          >
            <i class="fas fa-plus"></i> Add
          </button>
        </div>
      </div>

    </div>
  `).join('');

  attachCartButtonListeners();
}


/* ─── 3. ADD-TO-CART BUTTON LISTENERS ──────────────── */
function attachCartButtonListeners() {
  document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Prevent the click from bubbling to the parent <a> wrapper
      e.preventDefault();
      e.stopPropagation();

      const productId = parseInt(btn.dataset.id, 10);
      const product = allProducts.find(p => p.id === productId);
      if (!product) return;

      // Add to cart (utils.js)
      addToCart(product);

      // Visual feedback: button briefly turns green
      btn.classList.add('added');
      btn.innerHTML = '<i class="fas fa-check"></i> Added';

      setTimeout(() => {
        btn.classList.remove('added');
        btn.innerHTML = '<i class="fas fa-plus"></i> Add';
      }, 1200);

      showToast(`"${product.title.slice(0, 30)}..." added to cart!`);
    });
  });
}


/* ─── 4. BUILD FILTER BUTTONS ───────────────────────── */
function buildFilterButtons(products) {
  const categories = [...new Set(products.map(p => p.category))];

  const buttonsHTML = categories.map(cat => `
    <button class="filter-btn" data-category="${cat}">${cat}</button>
  `).join('');

  filterBar.innerHTML = `
    <button class="filter-btn active" data-category="all">All</button>
    ${buttonsHTML}
  `;

  filterBar.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      filterBar.querySelectorAll('.filter-btn')
               .forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      activeCategory = btn.dataset.category;
      applyFilters();
    });
  });
}


/* ─── 5. APPLY SEARCH + CATEGORY FILTERS ───────────── */
function applyFilters() {
  let filtered = allProducts;

  if (activeCategory !== 'all') {
    filtered = filtered.filter(p => p.category === activeCategory);
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    filtered = filtered.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  renderProducts(filtered);
}


/* ─── 6. SEARCH INPUT LISTENERS (DEBOUNCED) ─────────── */
/**
 * Debounced filter runner: waits 250ms after the last keystroke
 * before actually re-filtering the grid. Prevents wasted work
 * when the user types quickly.
 */
const runFiltersDebounced = debounce(applyFilters, 250);

if (searchInput) {
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;

    // Sync mobile search box
    if (mobileInput) mobileInput.value = searchQuery;

    // Show/hide clear (×) button — immediate, not debounced
    searchClear.style.display = searchQuery ? 'block' : 'none';

    // Filtering itself is debounced
    runFiltersDebounced();
  });
}

if (searchClear) {
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    if (mobileInput) mobileInput.value = '';
    searchQuery = '';
    searchClear.style.display = 'none';
    // Clearing should feel instant → call applyFilters directly
    applyFilters();
    searchInput.focus();
  });
}

if (mobileInput) {
  mobileInput.addEventListener('input', () => {
    searchQuery = mobileInput.value;
    if (searchInput) searchInput.value = searchQuery;
    runFiltersDebounced();
  });
}


/* ─── 7. MOBILE HAMBURGER MENU ──────────────────────── */
if (hamburger) {
  hamburger.addEventListener('click', () => {
    const isOpen = mobileSearch.style.display === 'flex';
    mobileSearch.style.display = isOpen ? 'none' : 'flex';
    hamburger.classList.toggle('open', !isOpen);
  });
}


/* ─── 8. NAVBAR SCROLL EFFECT ───────────────────────── */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (navbar) {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  }

  if (backToTop) {
    backToTop.classList.toggle('visible', window.scrollY > 400);
  }
});

if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

if (retryBtn) {
  retryBtn.addEventListener('click', fetchProducts);
}


/* ─── HELPER: SHOW / HIDE STATES ────────────────────── */
/**
 * Show skeleton placeholders and hide the real product grid.
 * Builds 8 skeleton cards each time to keep the layout busy
 * while data loads.
 */
function showSkeleton() {
  if (!skeletonGrid) return;

  // Build 8 placeholder cards
  skeletonGrid.innerHTML = Array.from({ length: 8 }).map(() => `
    <div class="skeleton-card">
      <div class="skeleton-img"></div>
      <div class="skeleton-body">
        <div class="skeleton-line full"></div>
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line short"></div>
        <div class="skeleton-line tall"></div>
      </div>
    </div>
  `).join('');

  skeletonGrid.style.display = 'grid';
  if (productGrid) productGrid.style.display = 'none';
}

function hideSkeleton() {
  if (skeletonGrid) skeletonGrid.style.display = 'none';
  if (productGrid)  productGrid.style.display  = 'grid';
}

function showError() { errorState.style.display = 'flex'; }
function hideError() { errorState.style.display = 'none'; }


/* ─── KICK OFF ON PAGE LOAD ─────────────────────────── */
document.addEventListener('DOMContentLoaded', fetchProducts);
