import { apiRequest } from './api.service.js';

export function getAdminOrders() {
  return apiRequest('/admin/orders');
}

export function updateAdminOrderStatus(orderNumber, status) {
  return apiRequest(`/admin/orders/${encodeURIComponent(orderNumber)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}
