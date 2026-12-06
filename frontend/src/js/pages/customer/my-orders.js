import { mountCustomerLayout } from '../../layout.js';
import { cancelOrder, getMyOrders } from '../../services/orders.service.js';
import { redirectToCartLogin } from '../../services/cart.service.js';

const CANCELLABLE_STATUSES = new Set(['pending', 'processing']);
const STATUS_LABELS = { pending: 'Pending', processing: 'Processing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
let orders = [];
let pendingCancellation = null;
let cancelReturnFocus = null;

function money(value) { return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`; }
function statusKey(order) { return String(order.status || 'pending').toLowerCase(); }
function statusLabel(order) { const key = statusKey(order); return STATUS_LABELS[key] || key.replace(/^./, (letter) => letter.toUpperCase()); }
function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-EG', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
}
function productCount(order) {
  const count = (Array.isArray(order.items) ? order.items : []).reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0);
  return `${count} ${count === 1 ? 'product' : 'products'}`;
}
function renderStats() {
  document.getElementById('stat-total-orders').textContent = String(orders.length);
  document.getElementById('stat-pending-orders').textContent = String(orders.filter((order) => statusKey(order) === 'pending').length);
  document.getElementById('stat-completed-orders').textContent = String(orders.filter((order) => statusKey(order) === 'delivered').length);
}
function makeCard(order) {
  const card = document.createElement('article');
  card.className = 'order-card bg-white border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md';
  card.dataset.orderId = String(order.orderNumber || '');
  const top = document.createElement('div'); top.className = 'flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md';
  const identity = document.createElement('div'); identity.className = 'flex flex-col gap-gutter-xs';
  const number = document.createElement('h2'); number.className = 'font-headline text-headline-sm text-dark-brown'; number.textContent = order.orderNumber || 'Order';
  const date = document.createElement('p'); date.className = 'font-body text-body-sm text-on-surface-muted'; date.textContent = dateLabel(order.createdAt);
  identity.append(number, date);
  const status = document.createElement('span'); status.className = 'inline-flex self-start items-center px-gutter-md py-gutter-xs rounded-full bg-warm-beige border border-outline-variant font-body text-label-sm text-dark-brown'; status.textContent = statusLabel(order);
  top.append(identity, status);

  const details = document.createElement('div'); details.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md border-t border-outline-variant pt-gutter-md';
  for (const [label, value] of [['Items', productCount(order)], ['Payment Method', order.paymentMethod || 'Cash on Delivery'], ['Total Amount', money(order.total)]]) {
    const wrap = document.createElement('div'); wrap.className = 'flex flex-col gap-gutter-xs';
    const term = document.createElement('span'); term.className = 'font-body text-label-sm text-on-surface-muted'; term.textContent = label;
    const data = document.createElement('span'); data.className = 'font-body text-body-md text-dark-brown tabular-nums'; data.textContent = value;
    wrap.append(term, data); details.append(wrap);
  }

  const actions = document.createElement('div'); actions.className = 'flex flex-col-reverse sm:flex-row justify-end gap-gutter-sm border-t border-outline-variant pt-gutter-md';
  if (CANCELLABLE_STATUSES.has(statusKey(order))) {
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.dataset.orderAction = 'cancel'; cancel.className = 'inline-flex items-center justify-center gap-gutter-xs bg-transparent text-dark-brown border border-outline hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-sm rounded transition-colors';
    const icon = document.createElement('span'); icon.className = 'material-symbols-outlined icon-light text-title-md'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = 'cancel';
    const text = document.createElement('span'); text.className = 'font-body text-label-lg'; text.textContent = 'Cancel Order'; cancel.append(icon, text); actions.append(cancel);
  }
  const view = document.createElement('a'); view.className = 'inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-sm rounded transition-colors';
  view.href = `/pages/customer/order-confirmation.html?order=${encodeURIComponent(order.orderNumber || '')}`;
  const viewIcon = document.createElement('span'); viewIcon.className = 'material-symbols-outlined icon-light text-title-md'; viewIcon.setAttribute('aria-hidden', 'true'); viewIcon.textContent = 'visibility';
  const viewText = document.createElement('span'); viewText.className = 'font-body text-label-lg'; viewText.textContent = 'View Details'; view.append(viewIcon, viewText); actions.append(view);
  card.append(top, details, actions);
  return card;
}
function renderOrders() {
  orders.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  const list = document.getElementById('orders-list');
  const empty = orders.length === 0;
  renderStats();
  list.replaceChildren(...orders.map(makeCard));
  document.getElementById('empty-orders-view').classList.toggle('hidden', !empty);
  document.getElementById('empty-orders-view').classList.toggle('flex', empty);
  document.getElementById('order-stats').classList.toggle('hidden', empty);
  list.classList.toggle('hidden', empty);
}
function showFeedback(message) {
  const feedback = document.getElementById('orders-feedback');
  feedback.textContent = message;
  feedback.classList.remove('hidden');
}
function openCancelModal(orderNumber, trigger) {
  pendingCancellation = orderNumber;
  cancelReturnFocus = trigger;
  document.getElementById('cancel-order-number').textContent = orderNumber;
  const modal = document.getElementById('cancel-order-modal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
  document.getElementById('cancel-modal-dismiss').focus();
}
function closeCancelModal({ restoreFocus = true } = {}) {
  const modal = document.getElementById('cancel-order-modal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
  pendingCancellation = null;
  if (restoreFocus) cancelReturnFocus?.focus();
  cancelReturnFocus = null;
}
async function confirmCancellation() {
  if (!pendingCancellation) return;
  const target = pendingCancellation;
  const button = document.getElementById('cancel-modal-confirm');
  button.disabled = true;
  try {
    const updated = await cancelOrder(target);
    orders = orders.map((order) => order.orderNumber === updated.orderNumber ? updated : order);
    closeCancelModal({ restoreFocus: false });
    renderOrders();
    showFeedback(`Order ${updated.orderNumber} was cancelled.`);
  } catch (error) {
    if (!redirectToCartLogin(error)) showFeedback(error.message || 'Could not cancel this order. Please try again.');
  } finally {
    button.disabled = false;
  }
}
function initNavigation() {
  const toggle = document.getElementById('mobile-menu-toggle'); const drawer = document.getElementById('mobile-menu-drawer'); const icon = document.getElementById('mobile-menu-icon');
  toggle?.addEventListener('click', () => {
    const open = drawer?.classList.contains('hidden'); drawer?.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(Boolean(open))); toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (icon) icon.textContent = open ? 'close' : 'menu';
  });
}

mountCustomerLayout('orders');
initNavigation();
showFeedback('Loading your orders…');
getMyOrders().then((result) => {
  orders = result.items || [];
  document.getElementById('orders-feedback').classList.add('hidden');
  renderOrders();
}).catch((error) => {
  if (!redirectToCartLogin(error)) showFeedback(error.message || 'Could not load your orders. Please try again.');
});
document.getElementById('orders-list').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-order-action="cancel"]');
  if (button) openCancelModal(button.closest('[data-order-id]')?.dataset.orderId, button);
});
document.getElementById('cancel-modal-dismiss').addEventListener('click', () => closeCancelModal());
document.getElementById('cancel-modal-confirm').addEventListener('click', confirmCancellation);
document.getElementById('cancel-order-modal').addEventListener('click', (event) => {
  if (event.target.id === 'cancel-order-modal') closeCancelModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && pendingCancellation) closeCancelModal();
});
