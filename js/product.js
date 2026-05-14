/**
 * product.js — Product Detail Page Logic
 * =======================================
 * Handles everything on product.html:
 *  1. Read product ID from URL (?id=...)
 *  2. Fetch that product from FakeStore API
 *  3. Render the full detail page (image, title, price, description, etc.)
 *  4. Quantity picker [−] qty [+]
 *  5. Add to Cart with chosen quantity
 *  6. Skeleton loading + error state
 *  7. Breadcrumb (Home › Category › Product title)
 *
 * Dependencies: utils.js (must load before this file)
 */

/* ─── STATE ─────────────────────────────────────────── */
let currentProduct = null;
let pickedQty      = 1;


/* ─── DOM REFERENCES ────────────────────────────────── */
const detailContainer = document.getElementById('detailContainer');
const detailSkeleton  = document.getElementById('detailSkeleton');
const detailError     = document.getElementById('detailError');
const breadcrumb      = document.getElementById('breadcrumb');


/* ─── 1. GET PRODUCT ID FROM URL ────────────────────── */
function getProductIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get('id'), 10);
  return Number.isNaN(id) ? null : id;
}


/* ─── 2. FETCH PRODUCT ─────────────────────────────── */
async function fetchProduct() {
  const id = getProductIdFromUrl();

  if (!id) {
    showError();
    return;
  }

  showSkeleton();
  hideError();

  try {
    const res = await fetch(`https://fakestoreapi.com/products/${id}`);
    if (!res.ok) throw new Error(`HTTP error: ${res.status}`);

    const product = await res.json();

    // FakeStore returns null body (not an error) for invalid IDs
    if (!product || !product.id) {
      throw new Error('Product not found');
    }

    currentProduct = product;
    renderProduct(product);
    hideSkeleton();

  } catch (err) {
    console.error('Failed to fetch product:', err);
    hideSkeleton();
    showError();
  }
}


/* ─── 3. RENDER DETAIL PAGE ─────────────────────────── */
function renderProduct(p) {
  // Update <title>
  document.title = `${p.title} — ShopEase`;

  // Breadcrumb
  if (breadcrumb) {
    breadcrumb.innerHTML = `
      <a href="index.html">Home</a>
      <i class="fas fa-chevron-right"></i>
      <a href="index.html#products">${escapeHTML(p.category)}</a>
      <i class="fas fa-chevron-right"></i>
      <span class="current">${escapeHTML(p.title)}</span>
    `;
  }

  // Main detail layout
  detailContainer.innerHTML = `
    <div class="detail-layout">

      <!-- LEFT: large image -->
      <div class="detail-image-wrapper">
        <img src="${p.image}" alt="${escapeHTML(p.title)}" />
      </div>

      <!-- RIGHT: details -->
      <div class="detail-info">
        <span class="detail-category-badge">${escapeHTML(p.category)}</span>
        <h1 class="detail-title">${escapeHTML(p.title)}</h1>

        <div class="detail-rating">
          ${getStarsHTML(p.rating.rate, p.rating.count)}
        </div>

        <div class="detail-price">$${p.price.toFixed(2)}</div>

        <p class="detail-description">${escapeHTML(p.description)}</p>

        <!-- Quantity picker + Add to Cart -->
        <div class="detail-actions">
          <div class="detail-qty">
            <button class="qty-btn" id="qtyDecrease" aria-label="Decrease quantity">−</button>
            <span class="qty-display" id="qtyDisplay">1</span>
            <button class="qty-btn" id="qtyIncrease" aria-label="Increase quantity">+</button>
          </div>

          <button class="detail-add-btn" id="detailAddBtn">
            <i class="fas fa-cart-plus"></i> Add to Cart
          </button>
        </div>

        <!-- Trust strip -->
        <div class="detail-trust">
          <span><i class="fas fa-truck"></i> Free shipping over $50</span>
          <span><i class="fas fa-rotate-left"></i> 30-day returns</span>
          <span><i class="fas fa-shield-halved"></i> Secure checkout</span>
        </div>
      </div>
    </div>
  `;

  attachDetailListeners();
}


/* ─── 4. QTY PICKER + ADD-TO-CART LISTENERS ─────────── */
function attachDetailListeners() {
  pickedQty = 1;

  const qtyDisplay  = document.getElementById('qtyDisplay');
  const qtyDecrease = document.getElementById('qtyDecrease');
  const qtyIncrease = document.getElementById('qtyIncrease');
  const addBtn      = document.getElementById('detailAddBtn');

  qtyDecrease.addEventListener('click', () => {
    if (pickedQty > 1) {
      pickedQty -= 1;
      qtyDisplay.textContent = pickedQty;
    }
  });

  qtyIncrease.addEventListener('click', () => {
    pickedQty += 1;
    qtyDisplay.textContent = pickedQty;
  });

  addBtn.addEventListener('click', () => {
    if (!currentProduct) return;

    addToCart(currentProduct, pickedQty);

    // Visual feedback
    addBtn.classList.add('added');
    addBtn.innerHTML = '<i class="fas fa-check"></i> Added to Cart';

    setTimeout(() => {
      addBtn.classList.remove('added');
      addBtn.innerHTML = '<i class="fas fa-cart-plus"></i> Add to Cart';
    }, 1400);

    showToast(
      `Added ${pickedQty} × "${currentProduct.title.slice(0, 28)}..." to cart!`
    );
  });
}


/* ─── HELPERS: SKELETON / ERROR ─────────────────────── */
function showSkeleton() {
  if (!detailSkeleton) return;

  detailSkeleton.innerHTML = `
    <div class="detail-skeleton">
      <div class="skeleton-img"></div>
      <div class="skeleton-body">
        <div class="skeleton-line short"></div>
        <div class="skeleton-line full"></div>
        <div class="skeleton-line full"></div>
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line tall"></div>
        <div class="skeleton-line full"></div>
        <div class="skeleton-line full"></div>
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line tall"></div>
      </div>
    </div>
  `;
  detailSkeleton.style.display = 'block';
  if (detailContainer) detailContainer.style.display = 'none';
}

function hideSkeleton() {
  if (detailSkeleton) detailSkeleton.style.display = 'none';
  if (detailContainer) detailContainer.style.display = 'block';
}

function showError() { detailError.style.display = 'flex'; }
function hideError() { detailError.style.display = 'none'; }


/* ─── NAVBAR SCROLL SHADOW ──────────────────────────── */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (navbar) {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  }
});


/* ─── INIT ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', fetchProduct);
