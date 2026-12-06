import { getAdminOrders, updateAdminOrderStatus } from '../../services/admin-orders.service.js';
import { ApiError } from '../../services/api.service.js';

const STATUS_LABELS = { pending: 'Pending', processing: 'Processing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
let orders = [];
let activeOrder = null;
let activeTrigger = null;
let pendingNewStatus = null;
const ordersList = document.getElementById('orders-list');
const emptyState = document.getElementById('empty-state');
const orderModal = document.getElementById('order-details-modal');
const confirmModal = document.getElementById('status-confirm-modal');
const searchInput = document.getElementById('order-search');
const statusFilter = document.getElementById('status-filter');
const dateFilter = document.getElementById('date-filter');
const sortSelect = document.getElementById('sort-select');

function normalizedStatus(value) {
  const key = String(value || 'pending').toLowerCase();
  return STATUS_LABELS[key] || key.replace(/^./, (letter) => letter.toUpperCase());
}

function money(value) {
  return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;
}

function dateValue(order) {
  const date = new Date(order.createdAt || order.date || '');
  return Number.isNaN(date.getTime()) ? null : date;
}

function localDateKey(date) {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateLabel(order) {
  const date = dateValue(order);
  return date ? new Intl.DateTimeFormat('en-EG', { year: 'numeric', month: 'short', day: 'numeric' }).format(date) : 'Date unavailable';
}

function orderId(order) {
  return String(order.orderNumber || order.id || 'Order');
}

function customerInfo(order) {
  if (order.customer && typeof order.customer === 'object') return order.customer;
  return { fullName: order.fullName || '', phone: order.phone || '', address: order.address || '' };
}

function orderItems(order) {
  return Array.isArray(order.items) ? order.items : [];
}

function itemCount(order) {
  return orderItems(order).reduce((sum, item) => sum + Math.max(1, Math.floor(Number(item.quantity) || 1)), 0);
}

function badgeClass(status) {
  const classes = {
    Pending: 'bg-warm-beige border border-outline text-dark-brown',
    Processing: 'bg-cream border border-soft-taupe text-dark-brown',
    Shipped: 'bg-on-surface-muted text-white',
    Delivered: 'bg-primary text-on-primary',
    Cancelled: 'bg-cream border border-error text-error',
  };
  return `order-status-badge inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-body text-label-sm ${classes[status] || classes.Pending}`;
}

function makeField(label, value, valueClass = 'font-body text-body-md text-dark-brown') {
  const wrapper = document.createElement('div');
  wrapper.className = 'flex min-w-0 flex-col gap-gutter-xs';
  const caption = document.createElement('span');
  caption.className = 'font-body text-label-sm text-on-surface-muted';
  caption.textContent = label;
  const data = document.createElement('span');
  data.className = `${valueClass} break-words`;
  data.textContent = value;
  wrapper.append(caption, data);
  return wrapper;
}

function makeOrderCard(order) {
  const id = orderId(order);
  const customer = customerInfo(order);
  const status = normalizedStatus(order.status);
  const card = document.createElement('article');
  card.className = 'order-card bg-white border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md';
  card.dataset.orderId = id;
  card.dataset.customer = String(customer.fullName || '');
  card.dataset.date = localDateKey(dateValue(order));
  card.dataset.status = status;

  const top = document.createElement('div');
  top.className = 'flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm';
  const identity = document.createElement('div');
  identity.className = 'flex flex-wrap items-center gap-gutter-md min-w-0';
  const number = document.createElement('span');
  number.className = 'font-mono text-mono-sm text-dark-brown tabular-nums break-all';
  number.textContent = id;
  const date = document.createElement('span');
  date.className = 'font-body text-body-sm text-on-surface-muted';
  date.textContent = dateLabel(order);
  identity.append(number, date);
  const badge = document.createElement('span');
  badge.className = badgeClass(status);
  badge.textContent = status;
  top.append(identity, badge);

  const summary = document.createElement('div');
  summary.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-center';
  summary.append(
    makeField('Customer', customer.fullName || 'Customer information unavailable'),
    makeField('Products', `${itemCount(order)} ${itemCount(order) === 1 ? 'product' : 'products'}`, 'font-body text-body-md text-dark-brown tabular-nums'),
    makeField('Payment Method', order.paymentMethod || 'Cash on Delivery'),
    makeField('Total Amount', money(order.total), 'font-body text-title-md text-dark-brown tabular-nums'),
  );

  const actions = document.createElement('div');
  actions.className = 'flex justify-end pt-gutter-sm border-t border-outline-variant';
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.viewOrder = id;
  button.className = 'view-details-btn w-full sm:w-auto inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-sm rounded';
  button.innerHTML = '<span class="font-body text-label-lg">View Details</span>';
  button.addEventListener('click', () => openOrderDetails(order, button));
  actions.append(button);
  card.append(top, summary, actions);
  return card;
}

function renderOrders() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const selectedStatus = statusFilter.value;
  const selectedDate = dateFilter.value;
  const sortOrder = sortSelect.value;
  const visible = orders.filter((order) => {
    const id = orderId(order).toLocaleLowerCase();
    const customer = String(customerInfo(order).fullName || '').toLocaleLowerCase();
    const status = normalizedStatus(order.status);
    const date = dateValue(order);
    return (!query || id.includes(query) || customer.includes(query))
      && (selectedStatus === 'all' || status === selectedStatus)
      && (!selectedDate || localDateKey(date) === selectedDate);
  }).sort((a, b) => {
    const difference = (dateValue(a)?.getTime() || 0) - (dateValue(b)?.getTime() || 0);
    return sortOrder === 'oldest' ? difference : -difference;
  });
  ordersList.replaceChildren(...visible.map(makeOrderCard));
  document.getElementById('orders-count-label').textContent = `Showing ${visible.length} ${visible.length === 1 ? 'order' : 'orders'}`;
  ordersList.classList.toggle('hidden', visible.length === 0);
  emptyState.classList.toggle('hidden', visible.length !== 0);
  emptyState.classList.toggle('flex', visible.length === 0);
}

function renderItems(order) {
  const rows = orderItems(order).map((item) => {
    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const row = document.createElement('div');
    row.className = 'grid grid-cols-[56px_minmax(0,1fr)_auto] sm:grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-gutter-sm sm:gap-gutter-md py-gutter-xs';
    const imageWrap = document.createElement('div');
    imageWrap.className = 'w-14 sm:w-16 aspect-square rounded overflow-hidden bg-warm-beige border border-outline-variant';
    if (typeof item.image === 'string' && item.image.startsWith('/') && !item.image.startsWith('//')) {
      const image = document.createElement('img');
      image.src = item.image;
      image.alt = String(item.name || 'Skinora product');
      image.loading = 'lazy';
      image.className = 'w-full h-full object-cover';
      imageWrap.append(image);
    }
    const description = document.createElement('div');
    description.className = 'min-w-0 flex flex-col gap-gutter-xs';
    const title = document.createElement('h4');
    title.className = 'font-body text-label-lg text-dark-brown break-words';
    title.textContent = String(item.name || 'Skinora Product');
    const quantityLine = document.createElement('p');
    quantityLine.className = 'font-body text-body-sm text-on-surface-muted tabular-nums';
    quantityLine.textContent = `Qty ${quantity} · ${money(item.price)} each`;
    description.append(title, quantityLine);
    const lineTotal = document.createElement('span');
    lineTotal.className = 'font-body text-body-md sm:text-title-md text-dark-brown tabular-nums text-right whitespace-nowrap';
    lineTotal.textContent = money((Number(item.price) || 0) * quantity);
    row.append(imageWrap, description, lineTotal);
    return row;
  });
  document.getElementById('modal-items-list').replaceChildren(...rows);
}

function openOrderDetails(order, trigger) {
  activeOrder = order;
  activeTrigger = trigger;
  const customer = customerInfo(order);
  const status = normalizedStatus(order.status);
  const itemsSubtotal = orderItems(order).reduce((sum, item) => sum + (Number(item.price) || 0) * Math.max(1, Math.floor(Number(item.quantity) || 1)), 0);
  const shipping = Number.isFinite(Number(order.shipping)) ? Number(order.shipping) : 70;
  const subtotal = Number.isFinite(Number(order.subtotal)) ? Number(order.subtotal) : itemsSubtotal;
  const total = Number.isFinite(Number(order.total)) ? Number(order.total) : subtotal + shipping;

  document.getElementById('modal-order-id').textContent = orderId(order);
  document.getElementById('modal-order-date').textContent = dateLabel(order);
  const badge = document.getElementById('modal-status-badge');
  badge.className = badgeClass(status);
  badge.textContent = status;
  document.getElementById('modal-customer-name').textContent = customer.fullName || 'Customer information unavailable';
  document.getElementById('modal-customer-phone').textContent = customer.phone || 'Phone number unavailable';
  document.getElementById('modal-customer-address').textContent = customer.address || 'Delivery address unavailable';
  document.getElementById('modal-payment-method').textContent = order.paymentMethod || 'Cash on Delivery';
  document.getElementById('modal-subtotal').textContent = money(subtotal);
  document.getElementById('modal-shipping').textContent = money(shipping);
  document.getElementById('modal-total').textContent = money(total);
  document.getElementById('modal-current-status-text').textContent = status;
  document.getElementById('modal-status-select').value = status;
  document.getElementById('details-feedback').classList.add('hidden');
  renderItems(order);
  orderModal.classList.remove('hidden');
  orderModal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
  document.getElementById('modal-close-icon').focus();
}

function closeOrderDetails() {
  orderModal.classList.add('hidden');
  orderModal.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
  activeOrder = null;
  activeTrigger?.focus();
  activeTrigger = null;
}

function openConfirmStatus() {
  if (!activeOrder) return;
  pendingNewStatus = document.getElementById('modal-status-select').value;
  if (pendingNewStatus === normalizedStatus(activeOrder.status)) return;
  document.getElementById('status-confirm-message').textContent = `Change order ${orderId(activeOrder)} from ${normalizedStatus(activeOrder.status)} to ${pendingNewStatus}?`;
  confirmModal.classList.remove('hidden');
  confirmModal.classList.add('flex');
  document.getElementById('status-confirm-cancel-btn').focus();
}

function closeConfirmStatus() {
  confirmModal.classList.add('hidden');
  confirmModal.classList.remove('flex');
  pendingNewStatus = null;
  document.getElementById('apply-status-btn').focus();
}

async function applyStatusChange() {
  if (!activeOrder || !pendingNewStatus) return;
  const nextStatus = pendingNewStatus.toLocaleLowerCase();
  const applyButton = document.getElementById('status-confirm-apply-btn');
  applyButton.disabled = true;
  try {
    const updated = await updateAdminOrderStatus(orderId(activeOrder), nextStatus);
    orders = orders.map((order) => orderId(order) === orderId(updated) ? updated : order);
    activeOrder = updated;
    const status = normalizedStatus(updated.status);
    document.getElementById('modal-current-status-text').textContent = status;
    document.getElementById('modal-status-select').value = status;
    const badge = document.getElementById('modal-status-badge');
    badge.className = badgeClass(status);
    badge.textContent = status;
    const feedback = document.getElementById('details-feedback');
    feedback.textContent = 'Order status updated.';
    feedback.classList.remove('hidden');
    closeConfirmStatus();
    renderOrders();
  } catch (error) {
    const feedback = document.getElementById('details-feedback');
    feedback.textContent = error.message || 'Could not update the order status. Please try again.';
    feedback.classList.remove('hidden');
    closeConfirmStatus();
  } finally {
    applyButton.disabled = false;
  }
}

function resetFilters() {
  searchInput.value = '';
  statusFilter.value = 'all';
  dateFilter.value = '';
  sortSelect.value = 'newest';
  renderOrders();
  searchInput.focus();
}

searchInput.addEventListener('input', renderOrders);
statusFilter.addEventListener('change', renderOrders);
dateFilter.addEventListener('change', renderOrders);
sortSelect.addEventListener('change', renderOrders);
document.getElementById('reset-filters-btn').addEventListener('click', resetFilters);
document.getElementById('apply-status-btn').addEventListener('click', openConfirmStatus);
document.getElementById('status-confirm-apply-btn').addEventListener('click', applyStatusChange);
document.getElementById('status-confirm-cancel-btn').addEventListener('click', closeConfirmStatus);
document.getElementById('status-confirm-backdrop').addEventListener('click', closeConfirmStatus);
document.getElementById('modal-close-icon').addEventListener('click', closeOrderDetails);
document.getElementById('modal-close-btn').addEventListener('click', closeOrderDetails);
document.getElementById('modal-backdrop').addEventListener('click', closeOrderDetails);

const sidebar = document.getElementById('admin-sidebar');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');
const sidebarOpenButton = document.getElementById('sidebar-open-btn');
function closeSidebar() {
  sidebar.classList.add('-translate-x-full');
  sidebarBackdrop.classList.add('hidden');
  sidebarOpenButton.setAttribute('aria-expanded', 'false');
}
sidebarOpenButton.addEventListener('click', () => {
  sidebar.classList.remove('-translate-x-full');
  sidebarBackdrop.classList.remove('hidden');
  sidebarOpenButton.setAttribute('aria-expanded', 'true');
  document.getElementById('sidebar-close-btn').focus();
});
document.getElementById('sidebar-close-btn').addEventListener('click', closeSidebar);
sidebarBackdrop.addEventListener('click', closeSidebar);
sidebar.querySelectorAll('nav a').forEach((link) => link.addEventListener('click', closeSidebar));

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!confirmModal.classList.contains('hidden')) closeConfirmStatus();
  else if (!orderModal.classList.contains('hidden')) closeOrderDetails();
  else closeSidebar();
});

document.getElementById('preview-data-note')?.classList.add('hidden');
document.getElementById('orders-count-label').textContent = 'Loading orders...';
getAdminOrders().then((result) => {
  orders = result.items || [];
  renderOrders();
}).catch((error) => {
  if (error instanceof ApiError && [401, 403].includes(error.status)) {
    window.location.replace('/pages/admin/login.html');
    return;
  }
  orders = [];
  ordersList.replaceChildren();
  ordersList.classList.add('hidden');
  emptyState.classList.add('hidden');
  emptyState.classList.remove('flex');
  document.getElementById('orders-count-label').textContent = 'Orders could not be loaded';
  const note = document.getElementById('preview-data-note');
  note.textContent = error.message || 'Could not load orders. Check the administrator account and try again.';
  note.classList.remove('hidden');
});
