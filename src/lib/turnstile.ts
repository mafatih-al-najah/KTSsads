export const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const TURNSTILE_SCRIPT_ID = "cf-turnstile-api-script";

let activeLoadPromise: Promise<void> | null = null;

export function getTurnstileSiteKey(): string {
  const raw = import.meta.env?.["VITE_TURNSTILE_SITE_KEY"];
  return typeof raw === "string" ? raw.trim() : "";
}

export function resetTurnstileLoaderForTests(): void {
  activeLoadPromise = null;
}

export function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new Error("Turnstile requires a browser environment."));
  }

  if (typeof window.turnstile?.render === "function") {
    return Promise.resolve();
  }

  if (activeLoadPromise) {
    return activeLoadPromise;
  }

  activeLoadPromise = new Promise<void>((resolve, reject) => {
    const settleWhenReady = () => {
      const api = window.turnstile;
      if (api && typeof api.render === "function") {
        resolve();
        return;
      }

      if (api && typeof api.ready === "function") {
        api.ready(() => {
          resolve();
        });
        return;
      }

      // Allow a brief initialization tick if the script loaded before attaching global API.
      const startedAt = Date.now();
      const pollTimer = window.setInterval(() => {
        if (typeof window.turnstile?.render === "function") {
          window.clearInterval(pollTimer);
          resolve();
          return;
        }
        if (Date.now() - startedAt > 2500) {
          window.clearInterval(pollTimer);
          activeLoadPromise = null;
          const err = new Error("Turnstile script loaded but window.turnstile did not initialize.");
          console.error("[Turnstile]", err.message);
          reject(err);
        }
      }, 40);
    };

    const existingScript =
      document.getElementById(TURNSTILE_SCRIPT_ID) ??
      document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]',
      );

    if (existingScript instanceof HTMLScriptElement) {
      if (existingScript.dataset["loaded"] === "true") {
        settleWhenReady();
        return;
      }
      if (existingScript.dataset["failed"] === "true") {
        existingScript.remove();
      } else {
        existingScript.addEventListener("load", settleWhenReady, { once: true });
        existingScript.addEventListener(
          "error",
          () => {
            existingScript.dataset["failed"] = "true";
            activeLoadPromise = null;
            const err = new Error(`Failed to load Turnstile script from ${TURNSTILE_SCRIPT_SRC}`);
            console.error("[Turnstile]", err.message);
            reject(err);
          },
          { once: true },
        );
        return;
      }
    }

    const script = document.createElement("script");
    script.id = TURNSTILE_SCRIPT_ID;
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset["turnstileScript"] = "true";

    script.addEventListener(
      "load",
      () => {
        script.dataset["loaded"] = "true";
        settleWhenReady();
      },
      { once: true },
    );

    script.addEventListener(
      "error",
      () => {
        script.dataset["failed"] = "true";
        activeLoadPromise = null;
        const err = new Error(`Failed to load Turnstile script from ${TURNSTILE_SCRIPT_SRC}`);
        console.error("[Turnstile]", err.message);
        reject(err);
      },
      { once: true },
    );

    document.head.appendChild(script);
  });

  return activeLoadPromise;
}
