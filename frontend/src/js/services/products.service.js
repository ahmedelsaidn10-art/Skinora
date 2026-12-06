import { apiRequest } from './api.service.js';

export function getProducts({ featured = false, query, types = [], skinTypes = [], minPrice, maxPrice, sort, page } = {}) {
  const params = new URLSearchParams();
  if (featured) params.set('featured', 'true');
  if (query) params.set('q', query);
  types.forEach((value) => params.append('category', value));
  skinTypes.forEach((value) => params.append('skin_type', value));
  if (minPrice !== undefined) params.set('min_price', String(minPrice));
  if (maxPrice !== undefined) params.set('max_price', String(maxPrice));
  if (sort) params.set('sort', sort);
  if (page !== undefined) params.set('page', String(page));
  const serialized = params.toString();
  return apiRequest(`/products${serialized ? `?${serialized}` : ''}`);
}

export function getProduct(slug) {
  return apiRequest(`/products/${encodeURIComponent(slug)}`);
}
