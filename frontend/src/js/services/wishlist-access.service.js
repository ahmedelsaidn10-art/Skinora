import { getWishlist } from './wishlist.service.js';

export async function requireVerifiedWishlistAccess() {
  try {
    return await getWishlist();
  } catch (error) {
    if (error.status === 401 || error.status === 403 || error.code === 'ACCOUNT_NOT_FOUND') {
      try {
        sessionStorage.setItem('skinoraAuthNotice', 'Sign in with a verified email to use your wishlist.');
      } catch {
        // Navigation still works if session storage is unavailable.
      }
      window.location.replace('/pages/customer/login.html');
      return null;
    }
    throw error;
  }
}
