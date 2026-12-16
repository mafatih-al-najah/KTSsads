import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { getTurnstileSiteKey, TURNSTILE_SCRIPT_SRC } from "@/lib/turnstile";

declare global {
  interface Window {
    turnstile?: {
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

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (!resolvedSiteKey) {
      onTokenChangeRef.current(null);
      return;
    }

    let active = true;

    const renderWidget = () => {
      if (!active || !containerRef.current || widgetIdRef.current !== null) return;
      const api = window.turnstile;
      if (!api || typeof api.render !== "function") return;

      const isDark = document.documentElement.classList.contains("dark");
      setStatusMessage(null);

      widgetIdRef.current = api.render(containerRef.current, {
        sitekey: resolvedSiteKey,
        language: "ar",
        theme: isDark ? "dark" : "light",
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
        "error-callback": () => {
          if (!active) return;
          onTokenChangeRef.current(null);
          setStatusMessage("تعذّر التحقق الأمني، يرجى المحاولة مرة أخرى.");
        },
      });
    };

    if (typeof window.turnstile?.render === "function") {
      renderWidget();
    } else {
      let script = document.querySelector<HTMLScriptElement>(
        `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
      );
      if (!script) {
        script = document.createElement("script");
        script.src = TURNSTILE_SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        script.dataset["turnstileScript"] = "true";
        document.head.appendChild(script);
      }

      const handleLoad = () => {
        renderWidget();
      };
      const handleScriptError = () => {
        if (!active) return;
        onTokenChangeRef.current(null);
        setStatusMessage("تعذّر تحميل أداة التحقق الأمني حالياً.");
      };

      script.addEventListener("load", handleLoad);
      script.addEventListener("error", handleScriptError);

      return () => {
        active = false;
        script?.removeEventListener("load", handleLoad);
        script?.removeEventListener("error", handleScriptError);
        if (widgetIdRef.current !== null) {
          window.turnstile?.remove?.(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      active = false;
      if (widgetIdRef.current !== null) {
        window.turnstile?.remove?.(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [resolvedSiteKey]);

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
        <p role="alert" className="text-xs font-semibold text-destructive">
          {statusMessage}
        </p>
      )}
    </div>
  );
}
