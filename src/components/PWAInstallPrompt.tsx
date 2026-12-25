import { useEffect, useState } from "react";
import { Download, Share, Smartphone, WifiOff, X } from "lucide-react";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { registerServiceWorker, useOnlineStatus, usePWAInstall } from "@/lib/pwa";

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    void registerServiceWorker();
  }, []);

  return null;
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-button"
        onClick={() => {
          void install();
        }}
        aria-label="تثبيت تطبيق مفاتيح النجاح"
        title="تثبيت التطبيق على جهازك"
        className={
          compact
            ? "btn-surface ripple-surface flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-card/90 px-2.5 text-xs font-bold text-foreground shadow-sm hover:border-primary sm:h-10 sm:px-3"
            : "btn-surface ripple-surface inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-border/70 bg-card/90 px-3.5 py-2 text-xs font-bold text-foreground shadow-sm hover:border-primary"
        }
      >
        <Download className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className={compact ? "hidden md:inline" : ""}>تثبيت التطبيق</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-ios-install-button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="تثبيت التطبيق على الآيفون والآيباد"
          title="تثبيت التطبيق على الشاشة الرئيسية"
          className={
            compact
              ? "btn-surface ripple-surface flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-card/90 px-2.5 text-xs font-bold text-foreground shadow-sm hover:border-primary sm:h-10 sm:px-3"
              : "btn-surface ripple-surface inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-border/70 bg-card/90 px-3.5 py-2 text-xs font-bold text-foreground shadow-sm hover:border-primary"
          }
        >
          <Smartphone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span className={compact ? "hidden md:inline" : ""}>تثبيت التطبيق</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-guide-title"
            dir="rtl"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-3xl border border-border/80 bg-card p-6 text-card-foreground shadow-glow">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <SoftDiamondBadge variant="primary-soft" size="md">
                    <Smartphone className="h-[18px] w-[18px]" aria-hidden="true" />
                  </SoftDiamondBadge>
                  <h3
                    id="ios-install-guide-title"
                    className="font-display text-base font-extrabold"
                  >
                    تثبيت مفاتيح النجاح على جهازك
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق تعليمات التثبيت"
                  className="soft-diamond-utility h-8 w-8 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                    <span className="soft-diamond-icon -rotate-45">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </span>
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                <li className="flex items-center gap-2.5">
                  <SoftDiamondBadge variant="secondary" size="xs">
                    <span className="text-[11px] font-bold tabular-nums">1</span>
                  </SoftDiamondBadge>
                  <span>
                    اضغط على أيقونة <strong className="text-foreground">المشاركة</strong>{" "}
                    <Share className="inline h-4 w-4 text-primary" aria-hidden="true" /> في شريط
                    متصفح Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <SoftDiamondBadge variant="secondary" size="xs">
                    <span className="text-[11px] font-bold tabular-nums">2</span>
                  </SoftDiamondBadge>
                  <span>
                    مرّر للأسفل واختر{" "}
                    <strong className="text-foreground">إضافة إلى الشاشة الرئيسية</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-brand mt-5 w-full py-2.5 text-sm"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      dir="rtl"
      data-testid="pwa-offline-indicator"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>لا يوجد اتصال بالإنترنت حالياً</span>
    </div>
  );
}
