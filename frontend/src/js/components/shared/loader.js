let pendingInitialRequests = 0;
let hideTimer = null;

function ensureIndicator() {
  let indicator = document.getElementById('initial-page-loader');
  if (indicator) return indicator;

  if (!document.getElementById('initial-page-loader-styles')) {
    const style = document.createElement('style');
    style.id = 'initial-page-loader-styles';
    style.textContent = `
      @keyframes skinora-loader-spin { to { transform: rotate(360deg); } }
      #initial-page-loader { position: fixed; top: 1rem; left: 50%; transform: translateX(-50%); z-index: 10000; display: inline-flex; align-items: center; gap: .6rem; padding: .7rem 1rem; border: 1px solid rgba(67, 80, 61, .15); border-radius: 999px; background: rgba(255, 253, 248, .96); color: #394538; box-shadow: 0 8px 24px rgba(40, 48, 35, .12); font: 500 .875rem/1.2 system-ui, sans-serif; pointer-events: none; }
      #initial-page-loader[hidden] { display: none; }
      #initial-page-loader .initial-page-loader-spinner { width: 1rem; height: 1rem; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: skinora-loader-spin .7s linear infinite; }
      @media (max-width: 480px) { #initial-page-loader { top: .75rem; font-size: .8rem; } }
    `;
    document.head.append(style);
  }

  indicator = document.createElement('div');
  indicator.id = 'initial-page-loader';
  indicator.setAttribute('role', 'status');
  indicator.setAttribute('aria-live', 'polite');
  indicator.innerHTML = '<span class="initial-page-loader-spinner" aria-hidden="true"></span><span>Loading...</span>';
  indicator.hidden = true;
  (document.body || document.documentElement).append(indicator);
  return indicator;
}

export function beginInitialPageLoading() {
  if (document.readyState === 'complete') return () => {};
  const indicator = ensureIndicator();
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }
  pendingInitialRequests += 1;
  indicator.hidden = false;
  indicator.setAttribute('aria-busy', 'true');
  let finished = false;
  return () => {
    if (finished) return;
    finished = true;
    pendingInitialRequests = Math.max(0, pendingInitialRequests - 1);
    if (pendingInitialRequests) return;
    hideTimer = window.setTimeout(() => {
      if (!pendingInitialRequests) {
        indicator.hidden = true;
        indicator.removeAttribute('aria-busy');
      }
      hideTimer = null;
    }, 180);
  };
}
