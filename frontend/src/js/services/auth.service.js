import { apiRequest } from './api.service.js';

export function registerCustomer({ fullName, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName, email, password },
  });
}

export function verifyEmailOtp({ email, code }) {
  return apiRequest('/auth/verify-otp', {
    method: 'POST',
    body: { email, code },
  });
}

export function resendEmailOtp(email) {
  return apiRequest('/auth/resend-otp', {
    method: 'POST',
    body: { email },
  });
}

export function loginCustomer({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function loginAdmin({ email, password, rememberMe }) {
  return apiRequest('/auth/admin/login', {
    method: 'POST',
    body: { email, password, rememberMe },
  });
}

export function logout() {
  return apiRequest('/auth/logout', { method: 'POST', body: {} });
}
