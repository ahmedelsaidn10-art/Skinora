import { getAdminCustomer, getAdminCustomers } from '../../services/admin-customers.service.js';
import { ApiError } from '../../services/api.service.js';

const customersGrid = document.getElementById('customers-grid');
const emptyState = document.getElementById('empty-state');
const countLabel = document.getElementById('customers-count-label');
const searchInput = document.getElementById('customer-search');
const sortSelect = document.getElementById('customer-sort');
const modal = document.getElementById('customer-details-modal');
const modalOrdersList = document.getElementById('modal-orders-list');
let customers = [];

function formatMoney(value) {
  return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;
}

function formatDate(value) {
  const date = new Date(value || '');
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

function badgeClass(status) {
  const classes = {
    pending: 'bg-warm-beige border-outline text-dark-brown',
    processing: 'bg-cream border-soft-taupe text-dark-brown',
    shipped: 'bg-on-surface-muted border-on-surface-muted text-white',
    delivered: 'bg-primary border-primary text-on-primary',
    cancelled: 'bg-cream border-error text-error',
  };
  return `inline-flex items-center px-gutter-sm py-gutter-xs rounded-full border font-body text-label-sm ${classes[status] || classes.pending}`;
}

function makeCard(customer) {
  const card = document.createElement('article');
  card.className = 'customer-card h-full bg-white border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md';
  card.dataset.name = customer.name;
  card.dataset.email = customer.email;
  card.dataset.registered = customer.registered || '';
  card.dataset.orders = String(customer.ordersCount || 0);

  const content = document.createElement('div');
  content.className = 'flex flex-col gap-gutter-sm';
  const heading = document.createElement('div');
  heading.className = 'flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-sm';
  const name = document.createElement('h2');
  name.className = 'font-headline text-headline-sm text-dark-brown';
  name.textContent = customer.name;
  const email = document.createElement('span');
  email.className = 'font-body text-body-sm text-on-surface-muted break-all';
  email.textContent = customer.email;
  heading.append(name, email);

  const stats = document.createElement('div');
  stats.className = 'flex flex-col gap-gutter-xs pt-gutter-xs';
  [
    ['Registered', formatDate(customer.registered)],
    ['Total Orders', String(customer.ordersCount || 0)],
    ['Delivered Value', formatMoney(customer.deliveredValue)],
    ['Account', customer.isActive ? (customer.isEmailVerified ? 'Verified' : 'Unverified') : 'Inactive'],
  ].forEach(([label, value]) => {
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-gutter-md';
    const key = document.createElement('span');
    key.className = 'font-body text-label-sm text-on-surface-muted';
    key.textContent = label;
    const val = document.createElement('span');
    val.className = 'font-body text-body-sm text-dark-brown tabular-nums';
    val.textContent = value;
    row.append(key, val);
    stats.append(row);
  });
  content.append(heading, stats);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'view-customer-btn w-full inline-flex items-center justify-center bg-transparent text-dark-brown border border-outline hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-sm rounded transition-colors';
  button.textContent = 'View Details';
  button.addEventListener('click', () => openCustomerModal(customer.id));
  card.append(content, button);
  return card;
}

function renderCustomers() {
  const query = (searchInput?.value || '').trim().toLowerCase();
  const sort = sortSelect?.value || 'newest';
  const visible = customers.filter((customer) => `${customer.name} ${customer.email}`.toLowerCase().includes(query));
  visible.sort((a, b) => sort === 'most-orders'
    ? (b.ordersCount || 0) - (a.ordersCount || 0)
    : sort === 'oldest'
      ? String(a.registered).localeCompare(String(b.registered))
      : String(b.registered).localeCompare(String(a.registered)));
  customersGrid.replaceChildren(...visible.map(makeCard));
  countLabel.textContent = `Showing ${visible.length} ${visible.length === 1 ? 'customer' : 'customers'}`;
  customersGrid.classList.toggle('hidden', visible.length === 0);
  emptyState.classList.toggle('hidden', visible.length !== 0);
}

function statusLabel(status) {
  return String(status || 'pending').replace(/^./, (letter) => letter.toUpperCase());
}

async function openCustomerModal(customerId) {
  const closeIcon = document.getElementById('modal-close-icon');
  modalOrdersList.replaceChildren();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
  document.getElementById('modal-customer-name').textContent = 'Loading customer...';
  try {
    const customer = await getAdminCustomer(customerId);
    document.getElementById('modal-customer-name').textContent = customer.name;
    document.getElementById('modal-customer-email').textContent = customer.email;
    document.getElementById('info-full-name').textContent = customer.name;
    document.getElementById('info-email').textContent = customer.email;
    document.getElementById('info-registered').textContent = formatDate(customer.registered);
    document.getElementById('stat-total-orders').textContent = String(customer.ordersCount || 0);
    document.getElementById('stat-delivered-orders').textContent = String(customer.deliveredOrdersCount || 0);
    document.getElementById('stat-cancelled-orders').textContent = String(customer.cancelledOrdersCount || 0);
    document.getElementById('stat-total-spent').textContent = formatMoney(customer.deliveredValue);
    if (!customer.orders?.length) {
      const note = document.createElement('p');
      note.className = 'text-body-sm text-on-surface-muted';
      note.textContent = 'This customer has not placed any orders yet.';
      modalOrdersList.append(note);
    }
    (customer.orders || []).forEach((order) => {
      const card = document.createElement('div');
      card.className = 'bg-white border border-outline-variant rounded-md p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm';
      const info = document.createElement('div');
      info.className = 'flex flex-col gap-gutter-xs';
      const topRow = document.createElement('div');
      topRow.className = 'flex flex-wrap items-center gap-gutter-sm';
      const number = document.createElement('span');
      number.className = 'font-mono text-mono-sm text-dark-brown tabular-nums';
      number.textContent = order.id;
      const date = document.createElement('span');
      date.className = 'font-body text-body-sm text-on-surface-muted tabular-nums';
      date.textContent = formatDate(order.date);
      const status = document.createElement('span');
      status.className = badgeClass(order.status);
      status.textContent = statusLabel(order.status);
      topRow.append(number, date, status);
      const amount = document.createElement('span');
      amount.className = 'font-body text-title-md text-dark-brown tabular-nums';
      amount.textContent = formatMoney(order.amount);
      info.append(topRow, amount);
      const link = document.createElement('a');
      link.href = `/pages/admin/orders.html?order=${encodeURIComponent(order.id)}`;
      link.className = 'inline-flex items-center justify-center bg-transparent text-dark-brown border border-outline hover:bg-warm-beige px-gutter-md py-gutter-xs rounded font-body text-label-lg shrink-0';
      link.textContent = 'View Order';
      card.append(info, link);
      modalOrdersList.append(card);
    });
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      window.location.replace('/pages/admin/login.html');
      return;
    }
    document.getElementById('modal-customer-name').textContent = 'Customer details unavailable';
    document.getElementById('modal-customer-email').textContent = error.message || 'Could not load this customer.';
  }
  closeIcon.focus();
}

function closeModal() {
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
}

searchInput.addEventListener('input', renderCustomers);
sortSelect.addEventListener('change', renderCustomers);
document.getElementById('reset-search-btn').addEventListener('click', () => {
  searchInput.value = '';
  sortSelect.value = 'newest';
  renderCustomers();
});
document.getElementById('modal-backdrop').addEventListener('click', closeModal);
document.getElementById('modal-close-icon').addEventListener('click', closeModal);
document.getElementById('modal-close-btn').addEventListener('click', closeModal);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
});

const sidebar = document.getElementById('admin-sidebar');
const backdrop = document.getElementById('sidebar-backdrop');
const openButton = document.getElementById('sidebar-open-btn');
const closeSidebar = () => {
  sidebar.classList.add('-translate-x-full');
  backdrop.classList.add('hidden');
  openButton.setAttribute('aria-expanded', 'false');
};
openButton.addEventListener('click', () => {
  sidebar.classList.remove('-translate-x-full');
  backdrop.classList.remove('hidden');
  openButton.setAttribute('aria-expanded', 'true');
});
document.getElementById('sidebar-close-btn').addEventListener('click', closeSidebar);
backdrop.addEventListener('click', closeSidebar);

getAdminCustomers().then((result) => {
  customers = result.items || [];
  renderCustomers();
}).catch((error) => {
  if (error instanceof ApiError && [401, 403].includes(error.status)) {
    window.location.replace('/pages/admin/login.html');
    return;
  }
  customers = [];
  customersGrid.classList.add('hidden');
  emptyState.classList.remove('hidden');
  emptyState.querySelector('h2').textContent = 'Customers could not be loaded.';
  emptyState.querySelector('p').textContent = error.message || 'Check the administrator account and try again.';
  countLabel.textContent = 'Customers could not be loaded';
});
