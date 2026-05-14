/**
 * cart.js — Cart Page Logic
 * ==========================
 * Handles everything on cart.html:
 *  1. Render cart items from localStorage
 *  2. Increase / decrease item quantity
 *  3. Remove individual items
 *  4. Clear entire cart
 *  5. Calculate subtotal, tax, shipping, total
 *  6. Free shipping progress bar
 *  7. Checkout modal (order confirmation)
 *  8. Navbar scroll effect
 *
 * Dependencies: utils.js (must load before this file)
 */

/* ─── DOM REFERENCES ────────────────────────────────── */
const cartItemsList = document.getElementById('cartItemsList');
const emptyCart     = document.getElementById('emptyCart');
const cartLayout    = document.getElementById('cartLayout');
const clearCartBtn  = document.getElementById('clearCartBtn');
const checkoutBtn   = document.getElementById('checkoutBtn');
const modalOverlay  = document.getElementById('modalOverlay');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const itemCount     = document.getElementById('itemCount');
const subtotalEl    = document.getElementById('subtotal');
const shippingEl    = document.getElementById('shippingCost');
const taxEl         = document.getElementById('taxAmount');
const totalEl       = document.getElementById('totalAmount');
const shippingMsg   = document.getElementById('shippingMsg');
const progressFill  = document.getElementById('progressFill');
const orderIdEl     = document.getElementById('orderId');

const TAX_RATE          = 0.08;   // 8% tax
const FREE_SHIPPING_MIN = 50;     // Orders over $50 get free shipping
const SHIPPING_FLAT     = 5.99;   // Flat shipping fee below threshold


/* ─── MAIN: RENDER CART PAGE ─────────────────────────── */
function renderCart() {
  const cart = getCart();

  if (cart.length === 0) {
    emptyCart.style.display   = 'flex';
    cartLayout.style.display  = 'none';
    return;
  }

  emptyCart.style.display  = 'none';
  cartLayout.style.display = 'grid';

  cartItemsList.innerHTML = cart.map((item) => `
    <div class="cart-item" data-id="${item.id}">

      <!-- Product Image → link to detail page -->
      <a href="product.html?id=${item.id}">
        <img
          class="cart-item-img"
          src="${item.image}"
          alt="${escapeHTML(item.title)}"
        />
      </a>

      <!-- Product Info -->
      <div class="cart-item-details">
        <a href="product.html?id=${item.id}" class="cart-item-title-link">
          <p class="cart-item-title">${escapeHTML(item.title)}</p>
        </a>
        <p class="cart-item-category">${item.category}</p>
        <p class="cart-item-price">
          $${(item.price * item.quantity).toFixed(2)}
          ${item.quantity > 1
            ? `<span style="color:var(--text-muted);font-size:0.78rem;margin-left:4px">
                ($${item.price.toFixed(2)} each)
              </span>`
            : ''}
        </p>
      </div>

      <!-- Quantity Controls: [−] qty [+] -->
      <div class="qty-controls">
        <button
          class="qty-btn"
          data-action="decrease"
          data-id="${item.id}"
          aria-label="Decrease quantity"
        >−</button>

        <span class="qty-display">${item.quantity}</span>

        <button
          class="qty-btn"
          data-action="increase"
          data-id="${item.id}"
          aria-label="Increase quantity"
        >+</button>
      </div>

      <!-- Remove Item Button -->
      <button
        class="remove-btn"
        data-id="${item.id}"
        aria-label="Remove item"
        title="Remove"
      >
        <i class="fas fa-trash-can"></i>
      </button>

    </div>
  `).join('');

  updateSummary(cart);
  attachCartListeners();
}


/* ─── UPDATE ORDER SUMMARY ───────────────────────────── */
function updateSummary(cart) {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  const shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FLAT;
  const tax      = subtotal * TAX_RATE;
  const total    = subtotal + shipping + tax;

  itemCount.textContent   = totalItems;
  subtotalEl.textContent  = `$${subtotal.toFixed(2)}`;
  taxEl.textContent       = `$${tax.toFixed(2)}`;
  totalEl.textContent     = `$${total.toFixed(2)}`;

  if (shipping === 0) {
    shippingEl.textContent = 'FREE';
    shippingEl.style.color = 'var(--success)';
  } else {
    shippingEl.textContent = `$${shipping.toFixed(2)}`;
    shippingEl.style.color = 'var(--text-primary)';
  }

  updateShippingProgress(subtotal);
}


/* ─── FREE SHIPPING PROGRESS BAR ───────────────────── */
function updateShippingProgress(subtotal) {
  const remaining = FREE_SHIPPING_MIN - subtotal;
  const pct = Math.min((subtotal / FREE_SHIPPING_MIN) * 100, 100);

  if (remaining > 0) {
    shippingMsg.textContent =
      `Add $${remaining.toFixed(2)} more for FREE shipping!`;
  } else {
    shippingMsg.textContent = '🎉 You qualify for FREE shipping!';
  }

  progressFill.style.width = `${pct}%`;
}


/* ─── ATTACH BUTTON LISTENERS ───────────────────────── */
function attachCartListeners() {
  document.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id     = parseInt(btn.dataset.id, 10);
      const action = btn.dataset.action;
      changeQuantity(id, action);
    });
  });

  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id, 10);
      removeItem(id);
    });
  });
}


/* ─── CHANGE QUANTITY ───────────────────────────────── */
function changeQuantity(id, action) {
  let cart = getCart();

  const index = cart.findIndex(item => item.id === id);
  if (index === -1) return;

  if (action === 'increase') {
    cart[index].quantity += 1;
  } else {
    cart[index].quantity -= 1;
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }
  }

  saveCart(cart);
  renderCart();
}


/* ─── REMOVE SINGLE ITEM ────────────────────────────── */
function removeItem(id) {
  let cart = getCart().filter(item => item.id !== id);
  saveCart(cart);
  showToast('Item removed from cart.', 'error');
  renderCart();
}


/* ─── CLEAR ENTIRE CART ─────────────────────────────── */
if (clearCartBtn) {
  clearCartBtn.addEventListener('click', () => {
    if (!confirm('Remove all items from your cart?')) return;
    saveCart([]);
    showToast('Cart cleared!', 'error');
    renderCart();
  });
}


/* ─── CHECKOUT BUTTON → MODAL ───────────────────────── */
if (checkoutBtn) {
  checkoutBtn.addEventListener('click', () => {
    const orderId = 'SE-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    if (orderIdEl) orderIdEl.textContent = orderId;
    modalOverlay.classList.add('open');
  });
}


/* ─── CLOSE MODAL ────────────────────────────────────── */
function closeModal() {
  modalOverlay.classList.remove('open');
  saveCart([]);
  window.location.href = 'index.html';
}

if (modalCloseBtn) {
  modalCloseBtn.addEventListener('click', closeModal);
}

if (modalOverlay) {
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalOverlay?.classList.contains('open')) {
    closeModal();
  }
});


/* ─── NAVBAR SCROLL SHADOW ───────────────────────────── */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (navbar) {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  }
});


/* ─── INIT ON PAGE LOAD ──────────────────────────────── */
document.addEventListener('DOMContentLoaded', renderCart);
