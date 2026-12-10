export interface LockoutState {
  failedAttempts: number;
  lockedUntil: number;
}

const LOCKOUT_STORAGE_KEY = "owner_login_lockout_v1";
const OWNER_LOCKOUT_STORAGE_KEY = "owner_login_lockout_v2";

export const LOCKOUT_THRESHOLDS: readonly { attempts: number; cooldownMs: number }[] = [
  { attempts: 3, cooldownMs: 60_000 },
  { attempts: 5, cooldownMs: 5 * 60_000 },
];

const MAX_TRACKED_ATTEMPTS = 5;

export const GENERIC_OWNER_LOGIN_ERROR = "بيانات الدخول غير صحيحة أو تم تقييد المحاولات مؤقتاً";

export function readLockoutState(storage: Storage | null = safeStorage()): LockoutState {
  if (!storage) return { failedAttempts: 0, lockedUntil: 0 };
  try {
    const raw = storage.getItem(OWNER_LOCKOUT_STORAGE_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: 0 };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { failedAttempts: 0, lockedUntil: 0 };
    const candidate = parsed as Partial<LockoutState>;
    const attempts = Number.isFinite(candidate.failedAttempts)
      ? Math.max(0, Math.trunc(candidate.failedAttempts!))
      : 0;
    const lockedUntil = Number.isFinite(candidate.lockedUntil)
      ? Math.max(0, Math.trunc(candidate.lockedUntil!))
      : 0;
    return { failedAttempts: Math.min(attempts, MAX_TRACKED_ATTEMPTS), lockedUntil };
  } catch {
    return { failedAttempts: 0, lockedUntil: 0 };
  }
}

export function writeLockoutState(
  state: LockoutState,
  storage: Storage | null = safeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(OWNER_LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
}

export function clearLockoutState(storage: Storage | null = safeStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(OWNER_LOCKOUT_STORAGE_KEY);
    storage.removeItem(LOCKOUT_STORAGE_KEY);
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
}

export function lockoutRemainingMs(state: LockoutState, now = Date.now()): number {
  if (state.lockedUntil <= now) return 0;
  return state.lockedUntil - now;
}

export function cooldownForAttempt(failedAttempts: number): number {
  let cooldownMs = 0;
  for (const threshold of LOCKOUT_THRESHOLDS) {
    if (failedAttempts >= threshold.attempts) {
      cooldownMs = threshold.cooldownMs;
    }
  }
  return cooldownMs;
}

export function registerFailedLogin(
  state: LockoutState,
  now = Date.now(),
): { nextState: LockoutState; lockedForMs: number } {
  const failedAttempts = Math.min(MAX_TRACKED_ATTEMPTS, state.failedAttempts + 1);
  const cooldownMs = cooldownForAttempt(failedAttempts);
  const lockedUntil = cooldownMs > 0 ? now + cooldownMs : 0;
  const nextState: LockoutState = { failedAttempts, lockedUntil };
  return { nextState, lockedForMs: lockedUntil > 0 ? cooldownMs : 0 };
}

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function formatLockoutSeconds(ms: number): string {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  if (totalSeconds < 60) return `${totalSeconds} ثانية`;
  const minutes = Math.ceil(totalSeconds / 60);
  return `${minutes} دقيقة`;
}
