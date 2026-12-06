import { mountCustomerLayout } from '../../layout.js';
import { removeWishlistItem } from '../../services/wishlist.service.js';
import { requireVerifiedWishlistAccess } from '../../services/wishlist-access.service.js';
import { addCartItem, redirectToCartLogin } from '../../services/cart.service.js';

const PRODUCT_DETAILS_URL = '/pages/customer/product-details.html';
let wishlistItems = [];

function money(value) {
  return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function updateBadges(wishlistCount = wishlistItems.length, cartCount = 0) {
  const wishlistBadge = document.getElementById('wishlist-count');
  const mobileWishlistBadge = document.getElementById('mobile-wishlist-count');
  const cartBadge = document.getElementById('cart-count');
  const mobileCartBadge = document.getElementById('mobile-cart-count');
  for (const badge of [wishlistBadge, mobileWishlistBadge]) {
    if (!badge) continue;
    badge.textContent = String(wishlistCount);
    badge.classList.toggle('hidden', wishlistCount === 0);
  }
  for (const badge of [cartBadge, mobileCartBadge]) {
    if (badge) badge.textContent = String(cartCount);
  }
}

function productUrl(item) {
  const url = new URL(PRODUCT_DETAILS_URL, window.location.origin);
  if (item.id) url.searchParams.set('id', item.id);
  return `${url.pathname}${url.search}`;
}

function renderCard(item) {
  const name = item.name || 'Skinora Product';
  const card = element('article', 'wishlist-card group h-full bg-white border border-outline-variant rounded-md overflow-hidden flex flex-col');
  card.dataset.productId = item.id || '';

  const imageArea = element('div', 'relative bg-warm-beige aspect-[4/5] overflow-hidden');
  const imageLink = element('a', 'block w-full h-full');
  imageLink.href = productUrl(item);
  if (item.image) {
    const image = document.createElement('img');
    image.src = item.image;
    image.alt = name;
    image.loading = 'lazy';
    image.className = 'w-full h-full object-cover object-center transition-transform duration-card-hover ease-card-hover group-hover:scale-105';
    imageLink.appendChild(image);
  }

  const remove = element('button', 'remove-wishlist-btn absolute top-gutter-md right-gutter-md w-10 h-10 rounded-full bg-white text-dark-brown border border-outline-variant flex items-center justify-center hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors');
  remove.type = 'button';
  remove.dataset.wishlistAction = 'remove';
  remove.setAttribute('aria-label', `Remove ${name} from wishlist`);
  remove.setAttribute('aria-pressed', 'true');
  remove.appendChild(element('span', 'material-symbols-outlined icon-filled text-title-md', 'favorite'));
  imageArea.append(imageLink, remove);

  const addButton = () => {
    const button = element('button', 'add-to-cart-btn w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-md rounded transition-colors');
    button.type = 'button';
    button.dataset.wishlistAction = 'add-to-cart';
    button.append(element('span', 'material-symbols-outlined icon-light text-title-md', 'shopping_bag'), element('span', 'font-body text-label-lg', 'Add to Cart'));
    return button;
  };
  const desktopAction = element('div', 'p-gutter-md lg:absolute lg:inset-x-0 lg:bottom-0 lg:opacity-0 lg:translate-y-2 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 lg:focus-within:opacity-100 lg:focus-within:translate-y-0 transition-all duration-state-change ease-state-change hidden lg:block');
  desktopAction.appendChild(addButton());
  imageArea.appendChild(desktopAction);

  const content = element('div', 'p-gutter-lg flex flex-col gap-gutter-md flex-1 justify-between');
  const header = element('header', 'flex flex-col gap-gutter-xs');
  const titleLink = element('a', 'hover:underline underline-offset-4');
  titleLink.href = productUrl(item);
  titleLink.appendChild(element('h2', 'font-headline text-headline-sm text-dark-brown', name));
  header.append(titleLink, element('span', 'font-body text-title-md text-dark-brown tabular-nums', money(item.price)));
  const mobileAction = element('footer', 'lg:hidden');
  mobileAction.appendChild(addButton());
  content.append(header, mobileAction);

  card.append(imageArea, content);
  return card;
}

function renderWishlist(wishlist = wishlistItems) {
  wishlistItems = wishlist;
  const grid = document.getElementById('wishlist-grid');
  const emptyView = document.getElementById('empty-wishlist-view');
  if (!grid || !emptyView) return;
  grid.replaceChildren(...wishlist.map(renderCard));
  const isEmpty = wishlist.length === 0;
  grid.classList.toggle('hidden', isEmpty);
  emptyView.classList.toggle('hidden', !isEmpty);
  emptyView.classList.toggle('flex', isEmpty);
  updateBadges(wishlist.length);
}

function announce(message) {
  const feedback = document.getElementById('wishlist-feedback');
  if (feedback) feedback.textContent = message;
}

async function addToCart(item, button) {
  button.disabled = true;
  try {
    const cart = await addCartItem(item.id, 1);
    updateBadges(undefined, cart.count);
    window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: cart.count } }));
    announce(`${item.name || 'Product'} added to your bag.`);
    const label = button.querySelector('.font-body');
    if (label) {
      label.textContent = 'Added';
      window.setTimeout(() => { if (label.isConnected) label.textContent = 'Add to Cart'; }, 1200);
    }
  } catch (error) {
    if (!redirectToCartLogin(error)) announce(error.message || 'Could not add this product to your cart.');
  } finally {
    button.disabled = false;
  }
}

function initWishlistActions() {
  document.getElementById('wishlist-grid')?.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-wishlist-action]');
    if (!button) return;
    const card = button.closest('[data-product-id]');
    const id = card?.dataset.productId;
    const item = wishlistItems.find((entry) => entry.id === id);
    if (!item) return;

    if (button.dataset.wishlistAction === 'remove') {
      button.disabled = true;
      try {
        const result = await removeWishlistItem(id);
        renderWishlist(result.items);
        announce(`${item.name || 'Product'} removed from your wishlist.`);
      } catch (error) {
        announce(error.message || 'Could not update your wishlist. Please try again.');
      } finally {
        button.disabled = false;
      }
      return;
    }
    if (button.dataset.wishlistAction === 'add-to-cart') await addToCart(item, button);
  });
}

mountCustomerLayout('shop');
initWishlistActions();
requireVerifiedWishlistAccess().then((wishlist) => {
  if (!wishlist) return;
  renderWishlist(wishlist.items);
}).catch((error) => {
  const feedback = document.getElementById('wishlist-feedback');
  if (feedback) {
    feedback.textContent = error.message || 'Could not load your wishlist. Please try again.';
    feedback.classList.remove('sr-only');
    feedback.classList.add('text-error');
  }
});
