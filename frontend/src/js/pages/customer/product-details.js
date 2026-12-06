import { mountCustomerLayout } from '../../layout.js';
import { addWishlistItem, getWishlist, removeWishlistItem } from '../../services/wishlist.service.js';
import { requireVerifiedWishlistAccess } from '../../services/wishlist-access.service.js';
import { getProduct } from '../../services/products.service.js';
import { addCartItem, redirectToCartLogin } from '../../services/cart.service.js';

let PRODUCT = null;

function updateHeaderCount(id, value) {
  const badge = document.getElementById(id);
  if (badge) badge.textContent = String(value);
}

function renderProductDetails() {
  document.title = `${PRODUCT.name} | Skinora`;
  const fields = {
    'breadcrumb-product': PRODUCT.name,
    'product-title': PRODUCT.name,
    'product-price': `EGP ${PRODUCT.price.toLocaleString('en-EG')}`,
    'product-summary': PRODUCT.summary,
    'product-type': PRODUCT.category,
    'product-skin-type': PRODUCT.skinType,
    'product-key-ingredients': PRODUCT.keyIngredients,
    'product-size': PRODUCT.size,
    'stock-count': PRODUCT.stock,
    'product-detail-description': PRODUCT.details,
    'product-detail-ingredients': PRODUCT.keyIngredients,
  };
  Object.entries(fields).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = String(value);
  });

  const mainImage = document.getElementById('product-main-image');
  if (mainImage) {
    mainImage.src = PRODUCT.image;
    mainImage.alt = `${PRODUCT.name} product photo`;
  }
}

function initNavigation() {
  const header = document.querySelector('#customer-navbar > header');
  const updateHeaderOnScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 24);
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
    if (!menuIcon || !menuDrawer) return;
    const open = menuDrawer.classList.contains('hidden');
    menuDrawer.classList.toggle('hidden', !open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuIcon.textContent = open ? 'close' : 'menu';
  });
  menuDrawer?.querySelectorAll('.mobile-nav-link').forEach((link) => link.addEventListener('click', closeMobileMenu));

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeMobileMenu();
  });

}

function initQuantityAndCart() {
  const output = document.getElementById('quantity-value');
  const feedback = document.getElementById('product-feedback');
  const addButton = document.getElementById('add-product-to-cart');
  let quantity = 1;

  document.getElementById('quantity-decrease')?.addEventListener('click', () => {
    quantity = Math.max(1, quantity - 1);
    if (output) output.value = String(quantity);
  });
  document.getElementById('quantity-increase')?.addEventListener('click', () => {
    quantity = Math.min(PRODUCT.stock, quantity + 1);
    if (output) output.value = String(quantity);
    if (quantity === PRODUCT.stock && feedback) feedback.textContent = `Only ${PRODUCT.stock} items are available.`;
  });

  addButton?.addEventListener('click', async () => {
    addButton.disabled = true;
    try {
      const cart = await addCartItem(PRODUCT.id, quantity);
      updateHeaderCount('cart-count', cart.count);
      updateHeaderCount('mobile-cart-count', cart.count);
      window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: cart.count } }));
      if (feedback) feedback.textContent = `${quantity} ${quantity === 1 ? 'product' : 'products'} added to your bag.`;
      const label = document.getElementById('add-cart-label');
      if (label) {
        label.textContent = 'Added to Bag';
        window.setTimeout(() => { if (label.isConnected) label.textContent = 'Add to Cart'; }, 1400);
      }
    } catch (error) {
      if (!redirectToCartLogin(error) && feedback) feedback.textContent = error.message || 'Could not update your cart. Please try again.';
    } finally {
      addButton.disabled = false;
    }
  });
}

function initWishlist() {
  const button = document.getElementById('product-wishlist-toggle');
  const icon = button?.querySelector('.material-symbols-outlined');
  let wishlistSessionAuthorized = false;
  let savedWishlist = [];

  function updateWishlist(items = savedWishlist) {
    savedWishlist = items;
    const isSaved = savedWishlist.some((item) => item.id === PRODUCT.id);
    button?.setAttribute('aria-pressed', String(isSaved));
    button?.setAttribute('aria-label', isSaved ? 'Remove from wishlist' : 'Add to wishlist');
    icon?.classList.toggle('icon-filled', isSaved);
    icon?.classList.toggle('icon-light', !isSaved);
    for (const id of ['wishlist-count', 'mobile-wishlist-count']) {
      const badge = document.getElementById(id);
      if (!badge) continue;
      badge.textContent = String(savedWishlist.length);
      badge.classList.toggle('hidden', savedWishlist.length === 0);
    }
  }

  updateWishlist();
  getWishlist().then((wishlist) => {
    wishlistSessionAuthorized = true;
    updateWishlist(wishlist.items);
  }).catch(() => {});

  button?.addEventListener('click', async () => {
    button.disabled = true;
    if (!wishlistSessionAuthorized) {
      try {
        const wishlist = await requireVerifiedWishlistAccess();
        if (!wishlist) return;
        updateWishlist(wishlist.items);
        wishlistSessionAuthorized = true;
      } catch {
        const feedback = document.getElementById('product-feedback');
        if (feedback) feedback.textContent = 'Wishlist is unavailable right now. Please try again.';
        button.disabled = false;
        return;
      }
    }
    const exists = savedWishlist.some((item) => item.id === PRODUCT.id);
    try {
      const wishlist = exists
        ? await removeWishlistItem(PRODUCT.id)
        : await addWishlistItem(PRODUCT.id);
      updateWishlist(wishlist.items);
      const feedback = document.getElementById('product-feedback');
      if (feedback) feedback.textContent = exists ? 'Removed from your wishlist.' : 'Added to your wishlist.';
    } catch (error) {
      const feedback = document.getElementById('product-feedback');
      if (feedback) feedback.textContent = error.message || 'Could not update your wishlist. Please try again.';
    } finally {
      button.disabled = false;
    }
  });
}

function normalizeProduct(data) {
  return {id:data.slug,slug:data.slug,name:data.name,price:Number(data.price),image:data.image,gallery:(data.gallery||[]).map(item=>item.image).filter(Boolean),stock:Number(data.stock)||0,category:data.category,skinType:data.skinType||'?',keyIngredients:data.keyIngredients||'?',size:data.size||'?',summary:data.description,details:data.description};
}

function showProductUnavailable(message) {
  const main = document.querySelector('main');
  const details = main?.querySelector('section[aria-labelledby="product-title"]');
  details?.classList.add('hidden');
  main?.querySelector('section[aria-labelledby="additional-info-title"]')?.classList.add('hidden');
  const panel = document.createElement('section');
  panel.className = 'mx-auto my-16 max-w-2xl px-page-margin text-center';
  const heading = document.createElement('h1');
  heading.className = 'font-headline text-headline-lg text-dark-brown';
  heading.textContent = 'Product unavailable';
  const text = document.createElement('p');
  text.className = 'mt-4 font-body text-body-md text-on-surface-muted';
  text.textContent = message;
  const link = document.createElement('a');
  link.className = 'mt-6 inline-flex rounded bg-primary px-gutter-lg py-gutter-md text-on-primary';
  link.href = '/pages/customer/shop.html';
  link.textContent = 'Back to Shop';
  panel.append(heading, text, link);
  main?.prepend(panel);
}

async function loadProductDetails() {
  const slug = new URLSearchParams(window.location.search).get('id');
  if (!slug) {
    showProductUnavailable('Choose a product from the shop to see its details.');
    return;
  }
  try {
    PRODUCT = normalizeProduct(await getProduct(slug));
    renderProductDetails();
    initQuantityAndCart();
    initWishlist();
  } catch (error) {
    showProductUnavailable(error.message || 'This product could not be loaded.');
  }
}

mountCustomerLayout('shop');
initNavigation();
loadProductDetails();
