import { apiRequest } from './api.service.js';

export function getMyProfile() {
  return apiRequest('/profile');
}

export function updateMyProfile({ fullName }) {
  return apiRequest('/profile', { method: 'PATCH', body: { fullName } });
}

export function changeMyPassword({ currentPassword, newPassword }) {
  return apiRequest('/profile/password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
}
