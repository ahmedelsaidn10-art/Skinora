import { getProducts } from '../../services/products.service.js';
import { createProductCard } from '../../components/customer/product-card.js';
import { initProductCardActions, syncWishlistProductCards } from '../../components/customer/product-card-actions.js';

export function initHomePage() {
  initProductCardActions();

  const siteHeader = document.querySelector('#customer-navbar > header');
  const updateHeaderOnScroll = () => siteHeader?.classList.toggle('is-scrolled', window.scrollY > 24);
  updateHeaderOnScroll();
  window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });

  const menuToggle = document.getElementById('mobile-menu-toggle');
  const menuIcon = document.getElementById('mobile-menu-icon');
  const menuDrawer = document.getElementById('mobile-menu-drawer');

  function closeMobileMenu() {
    if (!menuToggle || !menuIcon || !menuDrawer) return;
    menuDrawer.classList.add('hidden');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');
    menuIcon.textContent = 'menu';
  }

  menuToggle?.addEventListener('click', () => {
    if (!menuToggle || !menuIcon || !menuDrawer) return;
    const isOpen = !menuDrawer.classList.contains('hidden');
    menuDrawer.classList.toggle('hidden', isOpen);
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
    menuIcon.textContent = isOpen ? 'menu' : 'close';
  });
  menuDrawer?.querySelectorAll('.mobile-nav-link').forEach((link) => link.addEventListener('click', closeMobileMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMobileMenu();
  });
}

export async function loadHomeProducts() {
  const grid = document.getElementById('home-products-grid');
  if (!grid) return;
  const loading = document.createElement('p');
  loading.className = 'col-span-full py-8 text-center font-body text-body-md text-on-surface-muted';
  loading.textContent = 'Loading products...';
  grid.replaceChildren(loading);
  try {
    const { items } = await getProducts();
    const homeItems = ['Oily Skin', 'Dry Skin', 'Combination Skin']
      .flatMap((skinType) => items.filter((product) => product.skinType === skinType).slice(0, 2));
    grid.replaceChildren(...homeItems.map((product) => createProductCard(product, { home: true })));
    syncWishlistProductCards();
  } catch (error) {
    grid.replaceChildren();
    const message = document.createElement('p');
    message.className = 'col-span-full py-8 text-center font-body text-body-md text-on-surface-muted';
    message.textContent = error.message || 'Products could not be loaded. Please try again.';
    grid.appendChild(message);
  }
}
