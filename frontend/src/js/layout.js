import { renderNavbar } from './components/customer/navbar.js';
import { renderFooter } from './components/customer/footer.js';
import { getWishlist } from './services/wishlist.service.js';
import { getCart } from './services/cart.service.js';

export function mountCustomerLayout(activePage = 'home') {
  document.querySelector('#customer-navbar')?.insertAdjacentHTML('afterbegin', renderNavbar({ activePage }));
  document.querySelector('#customer-footer')?.insertAdjacentHTML('afterbegin', renderFooter());
  initAccountMenu();
  syncCartCount();
  syncWishlistCount(0);
  getWishlist().then(({ count }) => syncWishlistCount(count)).catch(() => syncWishlistCount(0));
  window.addEventListener('skinora:cart-updated', (event) => syncCartCount(event.detail?.count));
}

function initAccountMenu() {
  const toggle = document.getElementById('account-menu-toggle');
  const menu = document.getElementById('account-menu');
  const wrapper = document.getElementById('account-menu-wrap');
  if (!toggle || !menu || !wrapper) return;

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = menu.classList.contains('hidden');
    menu.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (event) => {
    if (wrapper.contains(event.target)) return;
    menu.classList.add('hidden');
    toggle.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menu.classList.contains('hidden')) return;
    menu.classList.add('hidden');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  });
}

function syncWishlistCount(count = 0) {
  for (const id of ['wishlist-count', 'mobile-wishlist-count']) {
    const badge = document.getElementById(id);
    if (!badge) continue;
    badge.textContent = String(count);
    badge.classList.toggle('hidden', count === 0);
  }
}

function syncCartCount(count = null) {
  if (count === null) {
    getCart().then((cart) => setCartBadges(cart.count)).catch(() => setCartBadges(0));
    return;
  }
  setCartBadges(Number(count) || 0);
}

function setCartBadges(count) {
  for (const id of ['cart-count', 'mobile-cart-count']) {
    const badge = document.getElementById(id);
    if (badge) badge.textContent = String(count);
  }
}

