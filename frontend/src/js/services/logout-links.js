import { logout } from './auth.service.js';

function showLogoutError(message) {
  let notice = document.getElementById('logout-error-notice');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'logout-error-notice';
    notice.setAttribute('role', 'alert');
    notice.className = 'fixed bottom-6 right-6 z-[100] max-w-sm rounded-md border border-error bg-white px-5 py-4 font-body text-body-sm text-dark-brown shadow-lg';
    document.body.append(notice);
  }
  notice.textContent = `${message} Please try again.`;
}

document.querySelectorAll('a[href="/pages/admin/login.html"]').forEach((link) => {
  link.addEventListener('click', async (event) => {
    event.preventDefault();
    if (link.getAttribute('aria-busy') === 'true') return;

    link.setAttribute('aria-busy', 'true');
    link.classList.add('pointer-events-none', 'opacity-60');
    try {
      await logout();
      window.location.assign(link.href);
    } catch (error) {
      link.removeAttribute('aria-busy');
      link.classList.remove('pointer-events-none', 'opacity-60');
      showLogoutError(error.message || 'Could not sign out.');
    }
  });
});
