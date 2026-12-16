import { useEffect, useRef, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { getTurnstileSiteKey, loadTurnstileScript } from "@/lib/turnstile";

declare global {
  interface Window {
    turnstile?: {
      ready?: (callback: () => void) => void;
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          language?: string;
          theme?: "light" | "dark" | "auto";
          size?: "normal" | "compact" | "flexible";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: (errorCode?: unknown) => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

export interface TurnstileWidgetProps {
  siteKey?: string;
  resetTrigger?: number;
  onTokenChange: (token: string | null) => void;
}

export function TurnstileWidget({
  siteKey,
  resetTrigger = 0,
  onTokenChange,
}: TurnstileWidgetProps) {
  const resolvedSiteKey = (siteKey ?? getTurnstileSiteKey()).trim();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const prevResetRef = useRef(resetTrigger);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [canRetryLoad, setCanRetryLoad] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (!resolvedSiteKey) {
      console.warn(
        "[Turnstile] Missing VITE_TURNSTILE_SITE_KEY environment variable; verification widget cannot render.",
      );
      onTokenChangeRef.current(null);
      return;
    }

    let active = true;
    const containerEl = containerRef.current;

    const mountWidget = () => {
      if (!active || !containerEl || widgetIdRef.current !== null) return;
      const api = window.turnstile;
      if (!api || typeof api.render !== "function") return;

      containerEl.innerHTML = "";
      setStatusMessage(null);
      setCanRetryLoad(false);

      widgetIdRef.current = api.render(containerEl, {
        sitekey: resolvedSiteKey,
        language: "ar",
        theme: "dark",
        size: "flexible",
        callback: (token: string) => {
          if (!active) return;
          const cleaned = token.trim();
          setStatusMessage(null);
          onTokenChangeRef.current(cleaned || null);
        },
        "expired-callback": () => {
          if (!active) return;
          onTokenChangeRef.current(null);
          setStatusMessage("انتهت صلاحية التحقق الأمني، يرجى إعادة التحقق.");
        },
        "error-callback": (errorCode?: unknown) => {
          if (!active) return;
          console.error("[Turnstile] Widget verification error:", errorCode ?? "unknown");
          onTokenChangeRef.current(null);
          setStatusMessage("تعذّر التحقق الأمني، يرجى المحاولة مرة أخرى.");
        },
      });
    };

    void loadTurnstileScript()
      .then(() => {
        mountWidget();
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("[Turnstile] Failed to initialize Turnstile widget:", error);
        onTokenChangeRef.current(null);
        setCanRetryLoad(true);
        setStatusMessage("تعذّر تحميل أداة التحقق الأمني حالياً.");
      });

    return () => {
      active = false;
      if (widgetIdRef.current !== null) {
        try {
          window.turnstile?.remove?.(widgetIdRef.current);
        } catch {
          /* Ignore teardown errors when script or DOM node was removed concurrently. */
        }
        widgetIdRef.current = null;
      }
      if (containerEl) {
        containerEl.innerHTML = "";
      }
    };
  }, [resolvedSiteKey, loadAttempt]);

  useEffect(() => {
    if (resetTrigger === prevResetRef.current) return;
    prevResetRef.current = resetTrigger;
    onTokenChangeRef.current(null);
    if (widgetIdRef.current !== null) {
      window.turnstile?.reset?.(widgetIdRef.current);
    }
  }, [resetTrigger]);

  return (
    <div dir="rtl" data-testid="turnstile-widget-wrapper" className="space-y-2 text-right">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span>التحقق الأمني لمنع الإرسال الآلي</span>
      </div>

      {resolvedSiteKey ? (
        <div
          ref={containerRef}
          data-testid="turnstile-widget-slot"
          className="min-h-[65px] w-full overflow-hidden rounded-xl"
        />
      ) : (
        <p
          role="status"
          data-testid="turnstile-missing-key"
          className="rounded-xl border border-border/80 bg-background/70 px-3.5 py-2.5 text-xs font-medium text-muted-foreground"
        >
          لم يتم ضبط مفتاح التحقق الأمني (VITE_TURNSTILE_SITE_KEY) بعد.
        </p>
      )}

      {statusMessage && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="alert" className="text-xs font-semibold text-destructive">
            {statusMessage}
          </p>
          {canRetryLoad && (
            <button
              type="button"
              onClick={() => {
                setStatusMessage(null);
                setCanRetryLoad(false);
                setLoadAttempt((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>إعادة التحميل</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
