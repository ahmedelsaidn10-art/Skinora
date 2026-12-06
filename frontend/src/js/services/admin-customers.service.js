import { apiRequest } from './api.service.js';

export function getAdminCustomers() {
  return apiRequest('/admin/customers');
}

export function getAdminCustomer(customerId) {
  return apiRequest(`/admin/customers/${encodeURIComponent(customerId)}`);
}
