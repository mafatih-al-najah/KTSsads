export const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export function getTurnstileSiteKey(): string {
  const env = import.meta.env as Record<string, unknown> | undefined;
  const raw = env?.["VITE_TURNSTILE_SITE_KEY"];
  return typeof raw === "string" ? raw.trim() : "";
}
