import { addWishlistItem, getWishlist, removeWishlistItem } from '../../services/wishlist.service.js';
import { requireVerifiedWishlistAccess } from '../../services/wishlist-access.service.js';
import { addCartItem, redirectToCartLogin } from '../../services/cart.service.js';

let savedWishlist = [];
let wishlistSessionAuthorized = false;
let initialized = false;

function productFromCard(button) {
  const card = button.closest('.product-card, article');
  const name = card?.dataset.name || card?.querySelector('h3')?.textContent.trim() || 'Skinora Product';
  const anchor = card?.querySelector('h3 a[href], a[href*="product-details"]');
  let slug = card?.dataset.slug || '';
  if (!slug) {
    try {
      slug = new URL(anchor?.href || '', window.location.href).searchParams.get('id') || '';
    } catch {
      slug = '';
    }
  }
  return { slug, name: name.replace(/\s+/g, ' ') };
}

function setWishlistButtonState(button, isSaved, name) {
  const icon = button.querySelector('.material-symbols-outlined');
  button.setAttribute('aria-pressed', String(isSaved));
  button.setAttribute('aria-label', `${isSaved ? 'Remove' : 'Add'} ${name} ${isSaved ? 'from' : 'to'} wishlist`);
  icon?.classList.toggle('icon-filled', isSaved);
  icon?.classList.toggle('icon-light', !isSaved);
}

function updateWishlistBadges() {
  for (const id of ['wishlist-count', 'mobile-wishlist-count']) {
    const badge = document.getElementById(id);
    if (!badge) continue;
    badge.textContent = String(savedWishlist.length);
    badge.classList.toggle('hidden', savedWishlist.length === 0);
  }
}

export function syncWishlistProductCards() {
  document.querySelectorAll('.wishlist-toggle').forEach((button) => {
    const { slug, name } = productFromCard(button);
    const isSaved = savedWishlist.some((entry) => entry.id === slug);
    setWishlistButtonState(button, isSaved, name);
  });
}

export function initProductCardActions() {
  if (initialized) return;
  initialized = true;

  getWishlist().then((wishlist) => {
    savedWishlist = wishlist.items || [];
    wishlistSessionAuthorized = true;
    syncWishlistProductCards();
    updateWishlistBadges();
  }).catch(() => {
    savedWishlist = [];
    updateWishlistBadges();
  });

  document.addEventListener('click', async (event) => {
    const cartButton = event.target.closest?.('.add-to-cart-btn');
    if (cartButton) {
      const { slug } = productFromCard(cartButton);
      if (!slug) return;
      cartButton.disabled = true;
      try {
        const cart = await addCartItem(slug, 1);
        window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: cart.count } }));
        const label = cartButton.querySelector('[data-design-text-token="label-lg"], .font-body');
        if (label) {
          const originalLabel = label.textContent;
          label.textContent = 'Added';
          window.setTimeout(() => { if (label.isConnected) label.textContent = originalLabel; }, 1200);
        }
      } catch (error) {
        if (!redirectToCartLogin(error)) {
          const label = cartButton.querySelector('[data-design-text-token="label-lg"], .font-body');
          if (label) {
            const originalLabel = label.textContent;
            label.textContent = 'Try Again';
            window.setTimeout(() => { if (label.isConnected) label.textContent = originalLabel; }, 1500);
          }
        }
      } finally {
        cartButton.disabled = false;
      }
      return;
    }

    const wishlistButton = event.target.closest?.('.wishlist-toggle');
    if (!wishlistButton) return;
    const { slug, name } = productFromCard(wishlistButton);
    if (!slug) return;
    wishlistButton.disabled = true;

    try {
      if (!wishlistSessionAuthorized) {
        const wishlist = await requireVerifiedWishlistAccess();
        if (!wishlist) return;
        savedWishlist = wishlist.items || [];
        wishlistSessionAuthorized = true;
      }
      const exists = savedWishlist.some((item) => item.id === slug);
      const wishlist = exists ? await removeWishlistItem(slug) : await addWishlistItem(slug);
      savedWishlist = wishlist.items || [];
      syncWishlistProductCards();
      updateWishlistBadges();
    } catch {
      wishlistButton.setAttribute('aria-label', 'Could not update wishlist. Try again.');
      window.setTimeout(() => setWishlistButtonState(wishlistButton, false, name), 1500);
    } finally {
      wishlistButton.disabled = false;
    }
  });
}
