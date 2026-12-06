import { apiRequest } from './api.service.js';

export function createOrder({ fullName, phone, address }) {
  return apiRequest('/orders', {
    method: 'POST',
    body: { fullName, phone, address },
  });
}

export function getOrder(orderNumber) {
  return apiRequest(`/orders/${encodeURIComponent(orderNumber)}`);
}

export function getMyOrders() {
  return apiRequest('/orders');
}

export function cancelOrder(orderNumber) {
  return apiRequest(`/orders/${encodeURIComponent(orderNumber)}/cancel`, { method: 'POST', body: {} });
}
