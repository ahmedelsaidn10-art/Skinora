import { mountCustomerLayout } from '../../layout.js';
import { logout } from '../../services/auth.service.js';
import { changeMyPassword, getMyProfile, updateMyProfile } from '../../services/profile.service.js';

mountCustomerLayout('profile');

const readView = document.getElementById('profile-read-view');
const editForm = document.getElementById('edit-name-form');
const editButton = document.getElementById('edit-name-btn');
const nameInput = document.getElementById('edit-full-name-input');
const nameError = document.getElementById('edit-name-error');
const displayName = document.getElementById('display-full-name');
const nameFeedback = document.getElementById('profile-save-feedback');
const profileFeedbackText = nameFeedback.querySelector('[data-feedback-text]');
const profileEmail = document.getElementById('display-email');
const emailInput = document.getElementById('readonly-email-input');

getMyProfile().then((profile) => {
  displayName.textContent = profile.fullName;
  nameInput.value = profile.fullName;
  profileEmail.textContent = profile.email;
  emailInput.value = profile.email;
}).catch((error) => {
  if (error.status === 401 || error.status === 403 || error.code === 'ACCOUNT_NOT_FOUND') {
    try {
      sessionStorage.setItem('skinoraAuthNotice', 'Please sign in to view your profile.');
    } catch {
      // Redirect still works if session storage is unavailable.
    }
    window.location.replace('/pages/customer/login.html');
    return;
  }
  profileFeedbackText.textContent = error.message || 'Could not load your profile.';
  nameFeedback.classList.remove('hidden');
});

function closeNameEditor() {
  editForm.classList.add('hidden');
  editForm.classList.remove('flex');
  readView.classList.remove('hidden');
  editButton.classList.remove('hidden');
  nameError.classList.add('hidden');
}

editButton.addEventListener('click', () => {
  nameFeedback.classList.add('hidden');
  nameInput.value = displayName.textContent.trim();
  readView.classList.add('hidden');
  editForm.classList.remove('hidden');
  editForm.classList.add('flex');
  editButton.classList.add('hidden');
  nameInput.focus();
});

document.getElementById('cancel-edit-name-btn').addEventListener('click', closeNameEditor);
editForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const nextName = nameInput.value.trim();
  if (!nextName) {
    nameError.classList.remove('hidden');
    nameInput.focus();
    return;
  }
  const submitButton = editForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const profile = await updateMyProfile({ fullName: nextName });
    displayName.textContent = profile.fullName;
    nameInput.value = profile.fullName;
    closeNameEditor();
    profileFeedbackText.textContent = 'Your name has been updated.';
    nameFeedback.classList.remove('hidden');
  } catch (error) {
    nameError.textContent = error.message || 'Could not save your name. Please try again.';
    nameError.classList.remove('hidden');
  } finally {
    submitButton.disabled = false;
  }
});
nameInput.addEventListener('input', () => nameError.classList.add('hidden'));

document.querySelectorAll('[data-toggle-password]').forEach((button) => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.togglePassword);
    const icon = button.querySelector('.material-symbols-outlined');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(show));
    button.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${input.labels?.[0]?.textContent.toLowerCase() || 'password'}`);
    icon.textContent = show ? 'visibility_off' : 'visibility';
  });
});

const passwordForm = document.getElementById('change-password-form');
const currentPassword = document.getElementById('current-password');
const newPassword = document.getElementById('new-password');
const confirmPassword = document.getElementById('confirm-new-password');
const passwordFields = [
  [currentPassword, document.getElementById('current-password-error'), (value) => !value.trim()],
  [newPassword, document.getElementById('new-password-error'), (value) => value.length < 8 || !/\d/.test(value)],
  [confirmPassword, document.getElementById('confirm-new-password-error'), (value) => !value || value !== newPassword.value],
];
passwordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  document.getElementById('password-save-feedback').classList.add('hidden');
  let firstInvalid = null;
  for (const [input, error, invalid] of passwordFields) {
    const hasError = invalid(input.value);
    error.classList.toggle('hidden', !hasError);
    input.setAttribute('aria-invalid', String(hasError));
    if (hasError && !firstInvalid) firstInvalid = input;
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  const submitButton = passwordForm.querySelector('button[type="submit"]');
  const passwordFeedback = document.getElementById('password-save-feedback');
  const passwordFeedbackText = passwordFeedback.querySelector('[data-feedback-text]');
  submitButton.disabled = true;
  try {
    await changeMyPassword({ currentPassword: currentPassword.value, newPassword: newPassword.value });
    passwordForm.reset();
    passwordForm.querySelectorAll('[data-toggle-password]').forEach((button) => {
      button.setAttribute('aria-pressed', 'false');
      button.querySelector('.material-symbols-outlined').textContent = 'visibility';
      button.setAttribute('aria-label', `Show ${button.dataset.togglePassword.replaceAll('-', ' ')}`);
    });
    passwordFeedbackText.textContent = 'Your password has been updated.';
    passwordFeedback.classList.remove('hidden');
  } catch (error) {
    passwordFeedbackText.textContent = error.message || 'Could not update your password. Please try again.';
    passwordFeedback.classList.remove('hidden');
  } finally {
    submitButton.disabled = false;
  }
});
passwordFields.forEach(([input, error]) => input.addEventListener('input', () => {
  error.classList.add('hidden');
  input.setAttribute('aria-invalid', 'false');
}));

const menuToggle = document.getElementById('mobile-menu-toggle');
const menuDrawer = document.getElementById('mobile-menu-drawer');
const menuIcon = document.getElementById('mobile-menu-icon');
menuToggle?.addEventListener('click', () => {
  const open = menuDrawer.classList.contains('hidden');
  menuDrawer.classList.toggle('hidden', !open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menuIcon.textContent = open ? 'close' : 'menu';
});

const logoutModal = document.getElementById('logout-confirm-modal');
const closeLogoutModal = () => {
  logoutModal.classList.add('hidden');
  logoutModal.classList.remove('flex');
};
document.querySelectorAll('[data-open-logout-modal]').forEach((trigger) => trigger.addEventListener('click', () => {
  accountMenu?.classList.add('hidden');
  accountToggle?.setAttribute('aria-expanded', 'false');
  logoutModal.classList.remove('hidden');
  logoutModal.classList.add('flex');
  document.getElementById('logout-cancel-btn').focus();
}));
document.getElementById('logout-backdrop').addEventListener('click', closeLogoutModal);
document.getElementById('logout-cancel-btn').addEventListener('click', closeLogoutModal);
document.getElementById('logout-confirm-btn').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const errorNotice = document.getElementById('logout-error');
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  errorNotice.classList.add('hidden');
  try {
    await logout();
    window.location.assign('/pages/customer/login.html');
  } catch (error) {
    errorNotice.textContent = error.message || 'Could not sign out. Please try again.';
    errorNotice.classList.remove('hidden');
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !logoutModal.classList.contains('hidden')) closeLogoutModal();
});
