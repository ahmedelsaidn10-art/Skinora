import { apiRequest } from './api.service.js';

export function getAdminProducts() {
  return apiRequest('/admin/products');
}

export function getAdminImages() {
  return apiRequest('/admin/products/images');
}

export function getAdminProduct(slug) {
  return apiRequest(`/admin/products/${encodeURIComponent(slug)}`);
}

export function createAdminProduct(product) {
  return apiRequest('/admin/products', { method: 'POST', body: product });
}

export function updateAdminProduct(slug, product) {
  return apiRequest(`/admin/products/${encodeURIComponent(slug)}`, { method: 'PATCH', body: product });
}

export function deactivateAdminProduct(slug) {
  return apiRequest(`/admin/products/${encodeURIComponent(slug)}`, { method: 'DELETE' });
}
