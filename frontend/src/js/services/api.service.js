import { beginInitialPageLoading } from '../components/shared/loader.js';

const localApiPort = import.meta.env.VITE_API_PORT || '5002';
const localApiOrigin = `${window.location.protocol}//${window.location.hostname || '127.0.0.1'}:${localApiPort}`;
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || `${localApiOrigin}/api/v1`).replace(/\/$/, '');

let pendingActionButton = null;

function trackActionButton(button) {
  if (!(button instanceof HTMLButtonElement)) return;
  const action = { button };
  pendingActionButton = action;
  window.setTimeout(() => {
    if (pendingActionButton === action) pendingActionButton = null;
  }, 0);
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  trackActionButton(target?.closest('button'));
}, true);

document.addEventListener('submit', (event) => {
  const submitter = event.submitter instanceof HTMLButtonElement
    ? event.submitter
    : document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
  trackActionButton(submitter);
}, true);

function startButtonLoading(button) {
  if (!button) return () => {};

  const originalDisabled = button.disabled;
  const originalAriaBusy = button.getAttribute('aria-busy');
  const spinner = document.createElement('span');
  spinner.className = 'api-request-spinner';
  spinner.setAttribute('aria-hidden', 'true');

  if (!document.getElementById('api-request-spinner-styles')) {
    const style = document.createElement('style');
    style.id = 'api-request-spinner-styles';
    style.textContent = '@keyframes api-request-spin{to{transform:rotate(360deg)}}.api-request-spinner{display:inline-block;width:.9em;height:.9em;flex:0 0 auto;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:api-request-spin .7s linear infinite}.api-request-loading{cursor:wait!important}';
    document.head.append(style);
  }

  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.classList.add('api-request-loading');
  button.insertBefore(spinner, button.firstChild);

  return () => {
    spinner.remove();
    button.disabled = originalDisabled;
    button.classList.remove('api-request-loading');
    if (originalAriaBusy === null) button.removeAttribute('aria-busy');
    else button.setAttribute('aria-busy', originalAriaBusy);
  };
}

export class ApiError extends Error {
  constructor(message, { code = 'REQUEST_FAILED', status = 0 } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  const action = pendingActionButton;
  pendingActionButton = null;
  const finishButtonLoading = startButtonLoading(action?.button);
  const finishPageLoading = action ? () => {} : beginInitialPageLoading();

  try {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        credentials: 'include',
        headers: body === undefined ? { Accept: 'application/json' } : {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal,
      });
    } catch {
      throw new ApiError('Could not reach Skinora. Make sure the backend is running and try again.', { code: 'NETWORK_ERROR' });
    }

    let payload = {};
    try {
      payload = await response.json();
    } catch {
      // Keep the HTTP status available when the server returns a non-JSON error.
    }
    if (!response.ok || payload.success === false) {
      throw new ApiError(payload.message || 'Something went wrong. Please try again.', {
        code: payload.error?.code || 'REQUEST_FAILED',
        status: response.status,
      });
    }
    return payload.data ?? {};
  } finally {
    finishButtonLoading();
    finishPageLoading();
  }
}
