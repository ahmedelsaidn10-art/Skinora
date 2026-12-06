import { ApiError } from '../../services/api.service.js';
import { loginAdmin } from '../../services/auth.service.js';

const form = document.getElementById('admin-login-form');
const emailInput = document.getElementById('admin-email');
const passwordInput = document.getElementById('admin-password');
const toggleBtn = document.getElementById('toggle-password-btn');
const toggleIcon = document.getElementById('toggle-password-icon');
const emailError = document.getElementById('email-error');
const passwordError = document.getElementById('password-error');
const banner = document.getElementById('login-info-banner');
const feedbackText = document.getElementById('login-feedback-text');
const submitButton = document.getElementById('login-submit-btn');
const submitLabel = document.getElementById('login-btn-label');

if (toggleBtn && passwordInput && toggleIcon) {
  toggleBtn.addEventListener('click', () => {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    toggleIcon.textContent = show ? 'visibility_off' : 'visibility';
    toggleBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  banner.classList.add('hidden');
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const validEmail = isValidEmail(email);
  emailError.classList.toggle('hidden', validEmail);
  passwordError.classList.toggle('hidden', Boolean(password));
  if (!validEmail || !password) return;

  submitButton.disabled = true;
  submitButton.setAttribute('aria-busy', 'true');
  submitLabel.textContent = 'Signing in...';
  try {
    await loginAdmin({
      email,
      password,
      rememberMe: document.getElementById('remember-me')?.checked ?? false,
    });
    window.location.href = '/pages/admin/dashboard.html';
  } catch (error) {
    if (error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED') {
      feedbackText.textContent = 'This administrator account must be verified before signing in.';
    } else {
      feedbackText.textContent = error.message || 'We could not sign you in. Please try again.';
    }
    banner.classList.remove('hidden');
    banner.classList.add('flex');
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute('aria-busy');
    submitLabel.textContent = 'Login to Dashboard';
  }
});
