import { apiRequest } from './api.service.js';

export function getWishlist() {
  return apiRequest('/wishlist');
}

export function addWishlistItem(productSlug) {
  return apiRequest('/wishlist/items', {
    method: 'POST',
    body: { productSlug },
  });
}

export function removeWishlistItem(productSlug) {
  return apiRequest(`/wishlist/items/${encodeURIComponent(productSlug)}`, {
    method: 'DELETE',
  });
}
