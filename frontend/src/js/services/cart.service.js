import { apiRequest } from './api.service.js';

export function getCart() {
  return apiRequest('/cart');
}

export function addCartItem(productSlug, quantity = 1) {
  return apiRequest('/cart/items', {
    method: 'POST',
    body: { productSlug, quantity },
  });
}

export function setCartItemQuantity(productSlug, quantity) {
  return apiRequest(`/cart/items/${encodeURIComponent(productSlug)}`, {
    method: 'PATCH',
    body: { quantity },
  });
}

export function removeCartItem(productSlug) {
  return apiRequest(`/cart/items/${encodeURIComponent(productSlug)}`, { method: 'DELETE' });
}

export function clearCart() {
  return apiRequest('/cart', { method: 'DELETE' });
}

export function redirectToCartLogin(error) {
  if (![401, 403].includes(error?.status) && error?.code !== 'ACCOUNT_NOT_FOUND') return false;
  try {
    sessionStorage.setItem('skinoraAuthNotice', 'Sign in with your verified account to use your cart.');
  } catch {
    // Navigation still works if session storage is unavailable.
  }
  window.location.replace('/pages/customer/login.html');
  return true;
}
