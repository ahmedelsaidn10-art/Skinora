import { mountCustomerLayout } from '../../layout.js';
import { clearCart, getCart, redirectToCartLogin, removeCartItem, setCartItemQuantity } from '../../services/cart.service.js';
const SHIPPING_FEE = 70;
const PRODUCT_DETAILS_URL = '/pages/customer/product-details.html';
const SHOP_URL = '/pages/customer/shop.html';

const CART_ITEM_CLASSES = 'cart-item bg-white border border-outline-variant rounded-md p-gutter-md sm:p-gutter-lg flex flex-col sm:flex-row gap-gutter-md sm:gap-gutter-lg items-start sm:items-center';
const REMOVE_BUTTON_CLASSES = 'remove-item-btn inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-muted hover:text-dark-brown hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors shrink-0';

let cartItems = [];

function money(value) {
  return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function updateHeaderCount(count) {
  for (const id of ['cart-count', 'mobile-cart-count']) {
    const badge = document.getElementById(id);
    if (badge) badge.textContent = String(count);
  }
}

function productLink(item) {
  const url = new URL(PRODUCT_DETAILS_URL, window.location.origin);
  if (item.id) url.searchParams.set('id', item.id);
  return `${url.pathname}${url.search}`;
}

function renderItem(item, index) {
  const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
  const price = Math.max(0, Number(item.price) || 0);
  const name = item.name || 'Skinora Product';
  const article = makeElement('article', CART_ITEM_CLASSES);
  article.dataset.cartIndex = String(index);

  const imageLink = makeElement('a', 'w-24 sm:w-28 aspect-[4/5] rounded overflow-hidden bg-warm-beige border border-outline-variant shrink-0');
  imageLink.href = productLink(item);
  if (item.image) {
    const image = document.createElement('img');
    image.src = item.image;
    image.alt = name;
    image.loading = 'lazy';
    image.className = 'w-full h-full object-cover object-center';
    imageLink.appendChild(image);
  }
  article.appendChild(imageLink);

  const info = makeElement('div', 'flex-1 w-full flex flex-col gap-gutter-md');
  const top = makeElement('div', 'flex items-start justify-between gap-gutter-md');
  const description = makeElement('div', 'flex flex-col gap-gutter-xs');
  const title = makeElement('h2', 'font-headline text-headline-sm text-dark-brown', name);
  const category = makeElement('p', 'font-body text-body-sm text-on-surface-muted', item.type || 'Skinora skincare');
  const size = makeElement('p', 'font-body text-body-sm text-on-surface-muted tabular-nums', `Size: ${item.size || 'See product details'}`);
  description.append(title, category, size);

  const remove = makeElement('button', REMOVE_BUTTON_CLASSES);
  remove.type = 'button';
  remove.dataset.cartAction = 'remove';
  remove.setAttribute('aria-label', `Remove ${name}`);
  const removeIcon = makeElement('span', 'material-symbols-outlined icon-light text-title-md', 'delete');
  removeIcon.setAttribute('aria-hidden', 'true');
  remove.appendChild(removeIcon);
  top.append(description, remove);

  const controls = makeElement('div', 'flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-outline-variant');
  const unitWrap = makeElement('div', 'flex items-center gap-gutter-sm');
  unitWrap.append(makeElement('span', 'font-body text-body-sm text-on-surface-muted', 'Unit:'), makeElement('span', 'font-body text-body-md text-dark-brown tabular-nums', money(price)));

  const quantityControl = makeElement('div', 'inline-flex items-center border border-outline-variant rounded bg-cream');
  const decrease = makeElement('button', 'qty-dec w-9 h-9 inline-flex items-center justify-center text-dark-brown hover:bg-warm-beige disabled:opacity-40 transition-colors');
  decrease.type = 'button';
  decrease.dataset.cartAction = 'decrease';
  decrease.setAttribute('aria-label', `Decrease ${name} quantity`);
  decrease.disabled = quantity <= 1;
  const minusIcon = makeElement('span', 'material-symbols-outlined icon-light text-title-md', 'remove');
  minusIcon.setAttribute('aria-hidden', 'true');
  decrease.appendChild(minusIcon);
  const quantityValue = makeElement('span', 'item-qty w-10 text-center font-body text-body-md text-dark-brown tabular-nums', String(quantity));
  quantityValue.setAttribute('aria-live', 'polite');
  const increase = makeElement('button', 'qty-inc w-9 h-9 inline-flex items-center justify-center text-dark-brown hover:bg-warm-beige transition-colors');
  increase.type = 'button';
  increase.dataset.cartAction = 'increase';
  increase.setAttribute('aria-label', `Increase ${name} quantity`);
  const plusIcon = makeElement('span', 'material-symbols-outlined icon-light text-title-md', 'add');
  plusIcon.setAttribute('aria-hidden', 'true');
  increase.appendChild(plusIcon);
  quantityControl.append(decrease, quantityValue, increase);

  const totalWrap = makeElement('div', 'flex items-center gap-gutter-xs');
  totalWrap.append(makeElement('span', 'font-body text-body-sm text-on-surface-muted', 'Total:'), makeElement('span', 'item-line-total font-body text-title-md text-dark-brown tabular-nums', money(price * quantity)));
  controls.append(unitWrap, quantityControl, totalWrap);
  info.append(top, controls);
  article.appendChild(info);
  return article;
}

function renderCart(cart = cartItems) {
  cartItems = cart;
  const itemsContainer = document.getElementById('cart-items');
  const activeView = document.getElementById('cart-active-view');
  const emptyView = document.getElementById('empty-cart-view');
  if (!itemsContainer || !activeView || !emptyView) return;

  const itemCount = cart.reduce((sum, item) => sum + Math.max(1, Math.floor(Number(item.quantity) || 1)), 0);
  updateHeaderCount(itemCount);
  itemsContainer.replaceChildren(...cart.map(renderItem));

  const isEmpty = cart.length === 0;
  activeView.classList.toggle('hidden', isEmpty);
  emptyView.classList.toggle('hidden', !isEmpty);
  emptyView.classList.toggle('flex', isEmpty);

  const subtotal = cart.reduce((sum, item) => sum + (Math.max(0, Number(item.price) || 0) * Math.max(1, Math.floor(Number(item.quantity) || 1))), 0);
  const shipping = isEmpty ? 0 : SHIPPING_FEE;
  document.getElementById('summary-subtotal').textContent = money(subtotal);
  document.getElementById('summary-shipping').textContent = money(shipping);
  document.getElementById('summary-total').textContent = money(subtotal + shipping);
}

function showFeedback(message) {
  const feedback = document.getElementById('cart-feedback');
  if (feedback) feedback.textContent = message;
}

function initCartActions() {
  document.getElementById('cart-items')?.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-cart-action]');
    if (!button) return;
    const article = button.closest('[data-cart-index]');
    const index = Number(article?.dataset.cartIndex);
    const item = cartItems[index];
    if (!Number.isInteger(index) || !item) return;
    const action = button.dataset.cartAction;
    button.disabled = true;
    try {
      const result = action === 'remove'
        ? await removeCartItem(item.id)
        : await setCartItemQuantity(item.id, Math.max(1, Number(item.quantity) + (action === 'increase' ? 1 : -1)));
      renderCart(result.items);
      window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: result.count } }));
      showFeedback(action === 'remove' ? 'Item removed from your cart.' : 'Cart quantity updated.');
    } catch (error) {
      if (!redirectToCartLogin(error)) showFeedback(error.message || 'Could not update your cart. Please try again.');
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById('proceed-checkout-btn')?.addEventListener('click', () => {
    if (cartItems.length === 0) return;
    window.location.href = '/pages/customer/checkout.html';
  });

  document.getElementById('clear-cart-btn')?.addEventListener('click', async () => {
    try {
      const result = await clearCart();
      renderCart(result.items);
      window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: result.count } }));
    } catch (error) {
      if (!redirectToCartLogin(error)) showFeedback(error.message || 'Could not clear your cart. Please try again.');
    }
  });
}

function initNavigation() {
  const toggle = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-menu-drawer');
  const icon = document.getElementById('mobile-menu-icon');
  toggle?.addEventListener('click', () => {
    const open = drawer?.classList.contains('hidden');
    drawer?.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(Boolean(open)));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (icon) icon.textContent = open ? 'close' : 'menu';
  });

}

mountCustomerLayout('cart');
initNavigation();
initCartActions();
getCart().then((cart) => renderCart(cart.items)).catch((error) => {
  if (!redirectToCartLogin(error)) showFeedback(error.message || 'Could not load your cart. Please try again.');
});
