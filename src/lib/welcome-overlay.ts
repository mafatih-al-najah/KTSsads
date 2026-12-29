const WELCOME_REOPEN_EVENT = "kts:welcome-overlay-reopen";

let dismissedInSession = false;
let pendingReopen = false;

/**
 * Returns true on every fresh load/reload of `/` (zero localStorage block),
 * and false when returning to `/` during the same SPA session after dismissal.
 */
export function shouldShowWelcomeOnHomeMount(): boolean {
  return !dismissedInSession;
}

export function markWelcomeOverlayDismissed(): void {
  dismissedInSession = true;
}

export function requestReopenWelcomeOverlay(): void {
  dismissedInSession = false;
  pendingReopen = true;
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WELCOME_REOPEN_EVENT));
}

export function consumePendingWelcomeReopen(): boolean {
  if (!pendingReopen) return false;
  pendingReopen = false;
  return true;
}

export function subscribeReopenWelcomeOverlay(onReopen: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onReopen();
  window.addEventListener(WELCOME_REOPEN_EVENT, handler);
  return () => {
    window.removeEventListener(WELCOME_REOPEN_EVENT, handler);
  };
}
