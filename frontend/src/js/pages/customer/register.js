import { mountCustomerLayout } from '../../layout.js';
import { ApiError } from '../../services/api.service.js';
import { registerCustomer } from '../../services/auth.service.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*\d).{8,}$/;
const ERROR_CLASS = 'border-error';
const NORMAL_CLASS = 'border-outline-variant';

function setError(input, errorMessage, visible) {
  input.classList.toggle(ERROR_CLASS, visible);
  input.classList.toggle(NORMAL_CLASS, !visible);
  input.setAttribute('aria-invalid', String(visible));
  errorMessage.classList.toggle('hidden', !visible);
}
function validate() {
  const name = document.getElementById('reg-name');
  const email = document.getElementById('reg-email');
  const password = document.getElementById('reg-password');
  const confirm = document.getElementById('reg-confirm');
  const fields = [
    { input: name, error: document.getElementById('reg-name-error'), invalid: !name.value.trim() || name.value.trim().length > 160 },
    { input: email, error: document.getElementById('reg-email-error'), invalid: !EMAIL_PATTERN.test(email.value.trim()) },
    { input: password, error: document.getElementById('reg-password-error'), invalid: !PASSWORD_PATTERN.test(password.value) },
    { input: confirm, error: document.getElementById('reg-confirm-error'), invalid: !confirm.value || confirm.value !== password.value },
  ];
  fields.forEach(({ input, error, invalid }) => setError(input, error, invalid));
  const firstInvalid = fields.find(({ invalid }) => invalid);
  firstInvalid?.input.focus();
  return !firstInvalid;
}
function initPasswordToggles() {
  document.querySelectorAll('.pwd-toggle-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.toggleTarget);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(show));
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      button.querySelector('.material-symbols-outlined').textContent = show ? 'visibility_off' : 'visibility';
    });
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
initPasswordToggles();
const form = document.getElementById('register-form');
const feedback = document.getElementById('register-feedback');
const submitButton = document.getElementById('reg-submit-btn');
const submitLabel = submitButton.querySelector('span');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  feedback.classList.add('hidden');
  if (!validate()) return;

  const pending = {
    fullName: document.getElementById('reg-name').value.trim(),
    email: document.getElementById('reg-email').value.trim().toLowerCase(),
  };
  try {
    sessionStorage.setItem('skinoraPendingRegistration', JSON.stringify(pending));
  } catch {
    feedback.textContent = 'Your browser could not continue registration. Please enable session storage and try again.';
    feedback.classList.remove('hidden');
    return;
  }

  submitButton.disabled = true;
  submitButton.setAttribute('aria-busy', 'true');
  submitLabel.textContent = 'Creating account…';
  try {
    await registerCustomer({
      fullName: pending.fullName,
      email: pending.email,
      password: document.getElementById('reg-password').value,
    });
    window.location.href = '/pages/customer/verify-otp.html';
  } catch (error) {
    if (error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED') {
      window.location.href = '/pages/customer/verify-otp.html';
      return;
    }
    feedback.textContent = error.message || 'We could not create your account. Please try again.';
    feedback.classList.remove('hidden');
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute('aria-busy');
    submitLabel.textContent = 'Create Account';
  }
});

for (const [inputId, errorId] of [['reg-name', 'reg-name-error'], ['reg-email', 'reg-email-error'], ['reg-password', 'reg-password-error'], ['reg-confirm', 'reg-confirm-error']]) {
  const input = document.getElementById(inputId);
  input.addEventListener('input', () => setError(input, document.getElementById(errorId), false));
}
