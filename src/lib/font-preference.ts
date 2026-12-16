export const PREFERRED_FONT_STORAGE_KEY = "kts_preferred_font";
export const SITE_FONT_CHANGE_EVENT = "kts:font-changed";

export type SiteFont = "aa-typo" | "classic";

export const DEFAULT_SITE_FONT: SiteFont = "aa-typo";

export function isValidSiteFont(value: unknown): value is SiteFont {
  return value === "aa-typo" || value === "classic";
}

export function readPreferredFont(): SiteFont {
  if (typeof window === "undefined") {
    return DEFAULT_SITE_FONT;
  }

  try {
    const stored = window.localStorage.getItem(PREFERRED_FONT_STORAGE_KEY)?.trim();
    return stored === "classic" ? "classic" : DEFAULT_SITE_FONT;
  } catch {
    return DEFAULT_SITE_FONT;
  }
}

export function applySiteFont(font: SiteFont): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.dataset["font"] = font;
}

export function savePreferredFont(font: SiteFont): void {
  applySiteFont(font);
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(PREFERRED_FONT_STORAGE_KEY, font);
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }

  window.dispatchEvent(new CustomEvent<SiteFont>(SITE_FONT_CHANGE_EVENT, { detail: font }));
}

export function subscribeToFontChanges(onFontChange: (font: SiteFont) => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleCustom = (event: Event) => {
    const detail = (event as CustomEvent<SiteFont | undefined>).detail;
    if (isValidSiteFont(detail)) {
      onFontChange(detail);
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === PREFERRED_FONT_STORAGE_KEY) {
      onFontChange(event.newValue === "classic" ? "classic" : DEFAULT_SITE_FONT);
    }
  };

  window.addEventListener(SITE_FONT_CHANGE_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(SITE_FONT_CHANGE_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}
