/**
 * utils.js — Shared Utility Functions
 * =====================================
 * Used by products.js, cart.js, and product.js.
 * Must be loaded FIRST in HTML via <script src="js/utils.js">.
 *
 * Responsibilities:
 *  - Read/write the cart array in localStorage
 *  - Show toast notifications
 *  - Update the cart badge count in the navbar
 *  - Generate star HTML from a numeric rating
 *  - Debounce helper (used by search bar)
 *  - Generic HTML escape helper (XSS-safe)
 */

/* ─── CART STORAGE KEY ─────────────────────────────── */
// All cart data lives under this key in localStorage
const CART_KEY = 'shopease_cart';


/* ─── GET CART ─────────────────────────────────────── */
/**
 * Reads the current cart from localStorage.
 * Returns an empty array if nothing is stored yet.
 * @returns {Array} Array of cart item objects
 */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    // If JSON is corrupted, reset to empty cart
    return [];
  }
}


/* ─── SAVE CART ────────────────────────────────────── */
/**
 * Writes the given cart array back to localStorage.
 * Also updates the navbar badge so it stays in sync.
 * @param {Array} cart - The cart array to save
 */
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge(cart);
}


/* ─── ADD TO CART ──────────────────────────────────── */
/**
 * Adds a product to the cart, or increments its quantity
 * if it's already in the cart.
 *
 * @param {Object} product  - A product object from the FakeStore API
 *   { id, title, price, image, category, rating }
 * @param {number} quantity - Optional quantity to add (default 1).
 *                            Used by the product-detail page where the
 *                            user can pick a quantity before adding.
 */
function addToCart(product, quantity = 1) {
  const cart = getCart();

  // Check if this product is already in the cart
  const existingIndex = cart.findIndex(item => item.id === product.id);

  if (existingIndex !== -1) {
    // Product found → increase quantity by the requested amount
    cart[existingIndex].quantity += quantity;
  } else {
    // New product → add it with the requested quantity
    cart.push({ ...product, quantity });
  }

  saveCart(cart);
}


/* ─── UPDATE CART BADGE ────────────────────────────── */
/**
 * Updates the little number bubble on the cart icon.
 * Shows the total number of individual items (not unique products).
 * @param {Array} cart - The current cart array
 */
function updateCartBadge(cart) {
  const badge = document.getElementById('cartBadge');
  if (!badge) return; // Some pages might not have this element

  // Sum up all item quantities
  const total = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = total;

  // Hide badge if cart is empty (cleaner look)
  badge.style.display = total === 0 ? 'none' : 'flex';
}


/* ─── SHOW TOAST ───────────────────────────────────── */
/**
 * Shows a small notification at the bottom-right of the screen.
 * Auto-hides after 2.5 seconds.
 *
 * @param {string} message - Text to display in the toast
 * @param {'success'|'error'} type - Changes the accent color
 */
function showToast(message, type = 'success') {
  const toast    = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  if (!toast || !toastMsg) return;

  // Set message and border color based on type
  toastMsg.textContent = message;
  toast.style.borderLeftColor = type === 'error'
    ? 'var(--danger)'
    : 'var(--success)';

  // Show it
  toast.classList.add('show');

  // Auto-hide after 2.5 seconds
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}


/* ─── GENERATE STARS ───────────────────────────────── */
/**
 * Converts a numeric rating (e.g. 4.3) into star HTML.
 * Uses filled (★) and empty (☆) star characters.
 *
 * @param {number} rating - Numeric rating, 0–5
 * @param {number} count  - Number of reviews
 * @returns {string} HTML string for the star row
 */
function getStarsHTML(rating, count) {
  const fullStars  = Math.floor(rating);
  const halfStar   = rating % 1 >= 0.5 ? 1 : 0;
  const emptyStars = 5 - fullStars - halfStar;

  const stars =
    '★'.repeat(fullStars) +
    (halfStar ? '½' : '') +
    '☆'.repeat(emptyStars);

  return `
    <span class="stars">${stars}</span>
    <span class="rating-count">${rating} (${count})</span>
  `;
}


/* ─── DEBOUNCE ─────────────────────────────────────── */
/**
 * Returns a debounced version of the given function.
 * The new function postpones its execution until `delay` ms
 * have passed since the last call. Used to throttle the
 * search input so we don't re-filter on every keystroke.
 *
 * @param {Function} fn    - Function to debounce
 * @param {number}   delay - Delay in milliseconds (default 300)
 * @returns {Function} A debounced version of fn
 */
function debounce(fn, delay = 300) {
  let timerId;
  return function debounced(...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn.apply(this, args), delay);
  };
}


/* ─── ESCAPE HTML ──────────────────────────────────── */
/**
 * Prevents XSS by escaping special HTML characters.
 * Always use this when inserting user-controlled text into innerHTML.
 *
 * @param {string} str - Raw string to escape
 * @returns {string} Safe HTML string
 */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}


/* ─── INIT BADGE ON PAGE LOAD ──────────────────────── */
// When any page loads, immediately reflect the saved cart count
document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge(getCart());
});
