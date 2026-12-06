import { mountCustomerLayout } from '../../layout.js';
import { getOrder } from '../../services/orders.service.js';
import { redirectToCartLogin } from '../../services/cart.service.js';

function money(value) {
  return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;
}

function safeImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, window.location.origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function renderItems(items) {
  const container = document.getElementById('confirmation-items');
  const rows = items.map((item) => {
    const row = document.createElement('div');
    row.className = 'flex items-center gap-gutter-md';
    const imageUrl = safeImageUrl(item.image);
    if (imageUrl) {
      const imageWrap = document.createElement('div');
      imageWrap.className = 'w-16 aspect-[4/5] rounded overflow-hidden bg-warm-beige border border-outline-variant shrink-0';
      const image = document.createElement('img');
      image.src = imageUrl;
      image.alt = item.name || 'Skinora product';
      image.className = 'w-full h-full object-cover object-center';
      image.loading = 'lazy';
      imageWrap.append(image);
      row.append(imageWrap);
    }
    const details = document.createElement('div');
    details.className = 'flex-1 min-w-0 flex flex-col gap-gutter-xs';
    const name = document.createElement('h3');
    name.className = 'font-headline text-title-md text-dark-brown';
    name.textContent = item.name || 'Skinora Product';
    const quantity = document.createElement('p');
    quantity.className = 'font-body text-body-sm text-on-surface-muted tabular-nums';
    quantity.textContent = `Qty: ${Math.max(1, Math.floor(Number(item.quantity) || 1))} · ${money(item.price)} each`;
    details.append(name, quantity);
    const lineTotal = document.createElement('span');
    lineTotal.className = 'font-body text-title-md text-dark-brown tabular-nums shrink-0';
    lineTotal.textContent = money((Number(item.price) || 0) * Math.max(1, Math.floor(Number(item.quantity) || 1)));
    row.append(details, lineTotal);
    return row;
  });
  container.replaceChildren(...rows);
}

function showUnavailable() {
  document.getElementById('confirmation-content').classList.add('hidden');
  document.getElementById('order-unavailable').classList.remove('hidden');
}

function initCopyButton(orderNumber) {
  const button = document.getElementById('copy-order-btn');
  const feedback = document.getElementById('copy-feedback');
  const icon = document.getElementById('copy-order-icon');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(orderNumber);
      icon.textContent = 'check';
      feedback.classList.remove('hidden');
    } catch {
      feedback.textContent = 'Copy is unavailable in this browser. You can select the order ID above.';
      feedback.classList.remove('hidden');
    }
    window.setTimeout(() => {
      icon.textContent = 'content_copy';
      feedback.classList.add('hidden');
    }, 2200);
  });
}

async function renderConfirmation() {
  const query = new URLSearchParams(window.location.search);
  const orderNumber = query.get('order');
  if (!orderNumber) {
    showUnavailable();
    return;
  }
  try {
    const order = await getOrder(orderNumber);
    const justPlaced = query.get('placed') === '1';
    if (!justPlaced) {
      document.getElementById('confirmation-title').textContent = 'Order Details';
      document.getElementById('confirmation-description').textContent = 'Review the details of your Skinora order.';
      document.getElementById('delivery-info-section').classList.add('hidden');
    }
    document.getElementById('delivery-name').textContent = order.customer?.fullName || '—';
    document.getElementById('delivery-phone').textContent = order.customer?.phone || '—';
    document.getElementById('delivery-address').textContent = order.customer?.address || '—';
    document.getElementById('order-id-text').textContent = order.orderNumber;
    document.getElementById('order-number-card').textContent = order.orderNumber;
    document.getElementById('order-date').textContent = new Intl.DateTimeFormat('en-EG', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(order.createdAt));
    document.getElementById('order-status').textContent = String(order.status || 'pending').replace(/^./, (letter) => letter.toUpperCase());
    renderItems(Array.isArray(order.items) ? order.items : []);
    document.getElementById('confirmation-subtotal').textContent = money(order.subtotal);
    document.getElementById('confirmation-shipping').textContent = money(order.shipping);
    document.getElementById('confirmation-total').textContent = money(order.total);
    initCopyButton(order.orderNumber);
  } catch (error) {
    if (!redirectToCartLogin(error)) showUnavailable();
  }
}

mountCustomerLayout('shop');
renderConfirmation();
