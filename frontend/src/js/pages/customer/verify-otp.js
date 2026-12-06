import { mountCustomerLayout } from '../../layout.js';
import { ApiError } from '../../services/api.service.js';
import { resendEmailOtp, verifyEmailOtp } from '../../services/auth.service.js';

mountCustomerLayout('login');

const form = document.querySelector('#otp-form');
const codeInput = document.querySelector('#otp-code');
const message = document.querySelector('#otp-message');
const resendButton = document.querySelector('#resend-otp');
const emailLabel = document.querySelector('#otp-email');
const verifyButton = form?.querySelector('button[type="submit"]');
let pendingEmail = '';

try {
  const pending = JSON.parse(sessionStorage.getItem('skinoraPendingRegistration') || 'null');
  if (pending?.email) {
    pendingEmail = String(pending.email).trim().toLowerCase();
    emailLabel.textContent = pendingEmail;
  }
} catch {
  emailLabel.textContent = 'your email address';
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle('text-error', isError);
  message.classList.toggle('text-on-surface-muted', !isError);
}
function setBusy(button, busy, idleText, busyText) {
  button.disabled = busy;
  button.setAttribute('aria-busy', String(busy));
  button.querySelector('span').textContent = busy ? busyText : idleText;
}

codeInput?.addEventListener('input', () => {
  codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 6);
  showMessage('');
});

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage('');
  if (!pendingEmail) {
    showMessage('Return to registration and create your account first.', true);
    return;
  }
  if (!/^\d{6}$/.test(codeInput.value)) {
    showMessage('Enter the 6-digit verification code.', true);
    codeInput.focus();
    return;
  }

  setBusy(verifyButton, true, 'Verify Email', 'Verifying…');
  try {
    await verifyEmailOtp({ email: pendingEmail, code: codeInput.value });
    try {
      sessionStorage.removeItem('skinoraPendingRegistration');
      sessionStorage.setItem('skinoraAuthNotice', 'Your email is verified. You can now sign in.');
    } catch {
      // Verification succeeded on the server; navigation can still continue.
    }
    showMessage('Email verified. Taking you to sign in…');
    window.setTimeout(() => { window.location.href = '/pages/customer/login.html'; }, 900);
  } catch (error) {
    showMessage(error.message || 'We could not verify this code. Please try again.', true);
  } finally {
    setBusy(verifyButton, false, 'Verify Email', 'Verifying…');
  }
});

resendButton?.addEventListener('click', async () => {
  if (!pendingEmail) {
    showMessage('Return to registration and create your account first.', true);
    return;
  }
  resendButton.disabled = true;
  try {
    await resendEmailOtp(pendingEmail);
    showMessage('A new verification code has been sent to your email.');
    codeInput.value = '';
    codeInput.focus();
  } catch (error) {
    showMessage(error.message || 'We could not send another code. Please try again.', true);
  } finally {
    resendButton.disabled = false;
  }
});
