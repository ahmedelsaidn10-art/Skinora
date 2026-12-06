import { mountCustomerLayout } from '../../layout.js';
import { ApiError } from '../../services/api.service.js';
import { loginCustomer } from '../../services/auth.service.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ERROR_CLASS = 'border-error';
const NORMAL_CLASS = 'border-outline-variant';

function setError(input, errorMessage, visible) {
  input.classList.toggle(ERROR_CLASS, visible);
  input.classList.toggle(NORMAL_CLASS, !visible);
  input.setAttribute('aria-invalid', String(visible));
  errorMessage.classList.toggle('hidden', !visible);
}
function validate() {
  const email = document.getElementById('login-email');
  const password = document.getElementById('login-password');
  const emailInvalid = !EMAIL_PATTERN.test(email.value.trim());
  const passwordInvalid = !password.value;
  setError(email, document.getElementById('login-email-error'), emailInvalid);
  setError(password, document.getElementById('login-password-error'), passwordInvalid);
  const firstInvalid = emailInvalid ? email : passwordInvalid ? password : null;
  firstInvalid?.focus();
  return !firstInvalid;
}
function initPasswordToggle() {
  const input = document.getElementById('login-password');
  const button = document.getElementById('toggle-password-btn');
  const icon = document.getElementById('toggle-password-icon');
  button.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(show));
    button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    icon.textContent = show ? 'visibility_off' : 'visibility';
  });
}
function initNavigation() {
  const toggle = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-menu-drawer');
  const icon = document.getElementById('mobile-menu-icon');
  toggle?.addEventListener('click', () => {
    const open = drawer?.classList.contains('hidden');
    drawer?.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(Boolean(open)));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (icon) icon.textContent = open ? 'close' : 'menu';
  });
}

mountCustomerLayout('login');
initNavigation();
initPasswordToggle();
const form = document.getElementById('login-form');
const loginButton = form.querySelector('button[type="submit"]');
const loginButtonLabel = loginButton.querySelector('span');
const feedback = document.getElementById('login-feedback');
const feedbackText = document.getElementById('login-feedback-text');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  feedback.classList.add('hidden');
  if (!validate()) return;
  loginButton.disabled = true;
  loginButton.setAttribute('aria-busy', 'true');
  loginButtonLabel.textContent = 'Signing in...';
  try {
    await loginCustomer({
      email: document.getElementById('login-email').value.trim().toLowerCase(),
      password: document.getElementById('login-password').value,
    });
    window.location.href = '/';
  } catch (error) {
    if (error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED') {
      try {
        sessionStorage.setItem('skinoraPendingRegistration', JSON.stringify({
          email: document.getElementById('login-email').value.trim().toLowerCase(),
        }));
      } catch {
        // The verification page will ask the user to return to registration.
      }
      window.location.href = '/pages/customer/verify-otp.html';
      return;
    }
    feedbackText.textContent = error.message || 'We could not sign you in. Please try again.';
    feedback.classList.remove('hidden');
  } finally {
    loginButton.disabled = false;
    loginButton.removeAttribute('aria-busy');
    loginButtonLabel.textContent = 'Sign In';
  }
});
for (const [inputId, errorId] of [['login-email', 'login-email-error'], ['login-password', 'login-password-error']]) {
  const input = document.getElementById(inputId);
  input.addEventListener('input', () => setError(input, document.getElementById(errorId), false));
}

try {
  const notice = sessionStorage.getItem('skinoraAuthNotice');
  if (notice) {
    document.getElementById('login-feedback-text').textContent = notice;
    document.getElementById('login-feedback').classList.remove('hidden');
    sessionStorage.removeItem('skinoraAuthNotice');
  }
} catch {
  // The sign-in page remains usable if session storage is unavailable.
}
