import { mountCustomerLayout } from '../../layout.js';

import { getCart, redirectToCartLogin } from '../../services/cart.service.js';
import { createOrder } from '../../services/orders.service.js';

const SHIPPING_FEE = 70;
const ERROR_CLASS = 'border-error';
const NORMAL_CLASS = 'border-outline-variant';
let cartItems = [];

function money(value) { return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`; }
function itemQuantity(item) { return Math.max(1, Math.floor(Number(item.quantity) || 1)); }
function itemPrice(item) { return Math.max(0, Number(item.price) || 0); }
function updateCartBadges(count) {
  for (const id of ['cart-count', 'mobile-cart-count']) {
    const badge = document.getElementById(id);
    if (badge) badge.textContent = String(count);
  }
}
function renderItems(cart) {
  const container = document.getElementById('checkout-items');
  const rows = cart.map((item) => {
    const row = document.createElement('div'); row.className = 'flex items-center gap-gutter-md';
    const image = item.image ? document.createElement('img') : null;
    if (image) { image.src = item.image; image.alt = item.name || 'Skinora product'; image.loading = 'lazy'; image.className = 'w-16 h-20 object-cover rounded border border-outline-variant bg-white shrink-0'; }
    const details = document.createElement('div'); details.className = 'flex-1 min-w-0';
    const name = document.createElement('p'); name.className = 'font-body text-label-lg text-dark-brown'; name.textContent = item.name || 'Skinora Product';
    const quantity = document.createElement('p'); quantity.className = 'font-body text-body-sm text-on-surface-muted'; quantity.textContent = `Quantity: ${itemQuantity(item)}`;
    details.append(name, quantity);
    const lineTotal = document.createElement('span'); lineTotal.className = 'font-body text-label-lg text-dark-brown tabular-nums whitespace-nowrap'; lineTotal.textContent = money(itemPrice(item) * itemQuantity(item));
    if (image) row.append(image);
    row.append(details, lineTotal); return row;
  });
  container.replaceChildren(...rows);
}
function renderSummary(cart = cartItems) {
  cartItems = cart;
  const empty = cart.length === 0;
  const form = document.getElementById('checkout-form'); const emptyState = document.getElementById('checkout-empty-state');
  form?.classList.toggle('hidden', empty);
  if (emptyState) { emptyState.classList.toggle('hidden', !empty); emptyState.classList.toggle('flex', empty); }
  renderItems(cart);
  const subtotal = cart.reduce((sum, item) => sum + itemPrice(item) * itemQuantity(item), 0); const shipping = empty ? 0 : SHIPPING_FEE;
  document.getElementById('checkout-subtotal').textContent = money(subtotal);
  document.getElementById('checkout-shipping').textContent = money(shipping);
  document.getElementById('checkout-total').textContent = money(subtotal + shipping);
  updateCartBadges(cart.reduce((sum, item) => sum + itemQuantity(item), 0));
}
function setFieldError(input, messageElement, hasError) {
  input.classList.toggle(ERROR_CLASS, hasError); input.classList.toggle(NORMAL_CLASS, !hasError);
  input.setAttribute('aria-invalid', String(hasError)); messageElement.classList.toggle('hidden', !hasError);
}
function validateForm() {
  const name = document.getElementById('checkout-name'); const phone = document.getElementById('checkout-phone'); const address = document.getElementById('checkout-address');
  const fields = [
    { input: name, error: document.getElementById('error-name'), invalid: !name.value.trim() },
    { input: phone, error: document.getElementById('error-phone'), invalid: !/^\d{10,15}$/.test(phone.value.replace(/\D/g, '')) },
    { input: address, error: document.getElementById('error-address'), invalid: !address.value.trim() },
  ];
  fields.forEach(({ input, error, invalid }) => setFieldError(input, error, invalid));
  const firstInvalid = fields.find(({ invalid }) => invalid); if (firstInvalid) firstInvalid.input.focus();
  return !firstInvalid;
}
function showFeedback(message) {
  const feedback = document.getElementById('checkout-feedback'); feedback.textContent = message; feedback.classList.remove('hidden');
}
async function submitOrder(event) {
  event.preventDefault(); const cart = cartItems;
  if (!cart.length) { renderSummary(); return; }
  document.getElementById('checkout-feedback').classList.add('hidden'); if (!validateForm()) return;
  const deliveryDetails = {
    fullName: document.getElementById('checkout-name').value.trim(),
    phone: document.getElementById('checkout-phone').value.trim(),
    address: document.getElementById('checkout-address').value.trim(),
  };
  const submitButton = document.getElementById('confirm-order-btn');
  submitButton.disabled = true;
  submitButton.querySelector('span')?.replaceChildren(document.createTextNode('Placing Order…'));
  try {
    const order = await createOrder(deliveryDetails);
    window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: 0 } }));
    window.location.href = `/pages/customer/order-confirmation.html?order=${encodeURIComponent(order.orderNumber)}&placed=1`;
  } catch (error) {
    if (!redirectToCartLogin(error)) showFeedback(error.message || 'Could not place your order. Your cart is still available; please try again.');
    submitButton.disabled = false;
    submitButton.querySelector('span')?.replaceChildren(document.createTextNode('Confirm Order'));
  }
}
mountCustomerLayout('shop');
getCart().then((cart) => renderSummary(cart.items)).catch((error) => {
  if (!redirectToCartLogin(error)) showFeedback(error.message || 'Could not load your cart. Please try again.');
});
document.getElementById('checkout-form')?.addEventListener('submit', submitOrder);
for (const id of ['checkout-name', 'checkout-phone', 'checkout-address']) {
  const input = document.getElementById(id);
  input?.addEventListener('input', () => { const error = document.getElementById(`error-${id.replace('checkout-', '')}`); if (error) setFieldError(input, error, false); });
}

