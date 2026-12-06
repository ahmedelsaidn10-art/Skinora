import { apiRequest, ApiError } from '../../services/api.service.js';

const sidebar = document.getElementById('admin-sidebar');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');
const sidebarOpenButton = document.getElementById('sidebar-open-btn');
const sidebarCloseButton = document.getElementById('sidebar-close-btn');
const orderModal = document.getElementById('order-details-modal');
const ordersList = document.getElementById('latest-orders-list');
const feedback = document.getElementById('dashboard-feedback');
const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const colors = {
  pending: 'bg-warm-beige border-outline text-dark-brown',
  processing: 'bg-cream border-soft-taupe text-dark-brown',
  shipped: 'bg-on-surface-muted border-on-surface-muted text-white',
  delivered: 'bg-primary border-primary text-on-primary',
  cancelled: 'bg-cream border-error text-error',
};
const modalFields = {
  id: document.getElementById('modal-order-id'),
  customer: document.getElementById('modal-customer-name'),
  date: document.getElementById('modal-order-date'),
  status: document.getElementById('modal-order-status'),
  total: document.getElementById('modal-order-total'),
};
let lastOrderTrigger = null;

function formatMoney(value) {
  return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;
}

function formatDate(value) {
  const date = new Date(value || '');
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

function label(status) {
  return String(status || '').replace(/^./, (letter) => letter.toUpperCase());
}

function showOrderDetails(order, trigger) {
  lastOrderTrigger = trigger;
  modalFields.id.textContent = order.orderNumber;
  modalFields.customer.textContent = order.customerName;
  modalFields.date.textContent = formatDate(order.createdAt);
  modalFields.status.textContent = label(order.status);
  modalFields.total.textContent = formatMoney(order.total);
  orderModal.classList.remove('hidden');
  orderModal.classList.add('flex');
  document.getElementById('modal-close-icon').focus();
}

function makeOrderCard(order) {
  const article = document.createElement('article');
  article.className = 'order-card bg-white border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md';
  const header = document.createElement('div');
  header.className = 'flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm';
  const identity = document.createElement('div');
  identity.className = 'flex items-center gap-gutter-md';
  const number = document.createElement('span');
  number.className = 'font-mono text-mono-sm text-dark-brown';
  number.textContent = order.orderNumber;
  const date = document.createElement('span');
  date.className = 'font-body text-body-sm text-on-surface-muted';
  date.textContent = formatDate(order.createdAt);
  identity.append(number, date);
  const status = document.createElement('span');
  status.className = `px-gutter-md py-gutter-xs rounded-full border font-body text-label-sm ${colors[order.status] || colors.pending}`;
  status.textContent = label(order.status);
  header.append(identity, status);

  const details = document.createElement('div');
  details.className = 'flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md';
  const fields = document.createElement('div');
  fields.className = 'grid grid-cols-2 gap-gutter-lg flex-1';
  [['Customer', order.customerName], ['Total', formatMoney(order.total)]].forEach(([title, value]) => {
    const block = document.createElement('div');
    block.className = 'flex flex-col gap-gutter-xs';
    const caption = document.createElement('span');
    caption.className = 'font-body text-label-sm text-on-surface-muted';
    caption.textContent = title;
    const text = document.createElement('span');
    text.className = title === 'Total' ? 'font-body text-title-md text-dark-brown' : 'font-body text-body-md text-dark-brown';
    text.textContent = value;
    block.append(caption, text);
    fields.append(block);
  });
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'inline-flex items-center justify-center border border-outline text-dark-brown hover:bg-warm-beige px-gutter-lg py-gutter-sm rounded shrink-0';
  button.textContent = 'View Details';
  button.addEventListener('click', () => showOrderDetails(order, button));
  details.append(fields, button);
  article.append(header, details);
  return article;
}

function updateStatusSummary(counts, total) {
  document.getElementById('dashboard-chart-total').textContent = String(total);
  const circumference = 2 * Math.PI * 60;
  let offset = 0;
  statuses.forEach((status) => {
    const count = Number(counts[status]) || 0;
    const segment = total ? circumference * count / total : 0;
    const circle = document.getElementById(`dashboard-donut-${status}`);
    circle.setAttribute('stroke-dasharray', `${segment} ${circumference}`);
    circle.setAttribute('stroke-dashoffset', String(-offset));
    offset += segment;
    const percent = total ? Math.round(count * 100 / total) : 0;
    document.getElementById(`dashboard-status-${status}`).textContent = `${count} (${percent}%)`;
  });
}

function renderDashboard(data) {
  const stats = data.stats || {};
  document.getElementById('dashboard-total-products').textContent = String(stats.totalProducts ?? 0);
  document.getElementById('dashboard-total-orders').textContent = String(stats.totalOrders ?? 0);
  document.getElementById('dashboard-total-customers').textContent = String(stats.totalCustomers ?? 0);
  document.getElementById('dashboard-pending-orders').textContent = String(stats.pendingOrders ?? 0);
  updateStatusSummary(data.statusCounts || {}, Number(stats.totalOrders) || 0);
  const orders = data.recentOrders || [];
  if (!orders.length) {
    const empty = document.createElement('p');
    empty.className = 'bg-white border border-outline-variant rounded-md p-gutter-lg text-body-sm text-on-surface-muted';
    empty.textContent = 'No orders have been placed yet.';
    ordersList.replaceChildren(empty);
  } else {
    ordersList.replaceChildren(...orders.map(makeOrderCard));
  }
}

function closeSidebar() {
  sidebar.classList.add('-translate-x-full');
  sidebarBackdrop.classList.add('hidden');
  sidebarOpenButton?.setAttribute('aria-expanded', 'false');
}

function openSidebar() {
  sidebar.classList.remove('-translate-x-full');
  sidebarBackdrop.classList.remove('hidden');
  sidebarOpenButton?.setAttribute('aria-expanded', 'true');
  sidebarCloseButton?.focus();
}

function closeOrderModal() {
  orderModal.classList.add('hidden');
  orderModal.classList.remove('flex');
  lastOrderTrigger?.focus();
}

sidebarOpenButton?.addEventListener('click', openSidebar);
sidebarCloseButton?.addEventListener('click', closeSidebar);
sidebarBackdrop?.addEventListener('click', closeSidebar);
sidebar?.querySelectorAll('nav a').forEach((link) => link.addEventListener('click', closeSidebar));
document.getElementById('modal-backdrop')?.addEventListener('click', closeOrderModal);
document.getElementById('modal-close-icon')?.addEventListener('click', closeOrderModal);
document.getElementById('modal-close-btn')?.addEventListener('click', closeOrderModal);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeSidebar();
    if (!orderModal.classList.contains('hidden')) closeOrderModal();
  }
});

apiRequest('/dashboard/admin').then(renderDashboard).catch((error) => {
  if (error instanceof ApiError && [401, 403].includes(error.status)) {
    window.location.replace('/pages/admin/login.html');
    return;
  }
  feedback.textContent = error.message || 'Could not load dashboard data. Try again.';
  feedback.classList.remove('hidden');
});
