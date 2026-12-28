import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookMarked, CalendarClock, FileCheck2, X } from "lucide-react";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import {
  EditorialCardRule,
  HeadingBlueprintBackdrop,
  WinterFrostRim,
} from "@/components/WinterAtmosphere";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { site } from "@/data/site";
import { playWorkspaceTick } from "@/lib/action-sound";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

type MinisterialView = "menu" | "years";

type MinisterialYearRow = {
  subject: string;
  yearText: string;
  isUpdated?: boolean;
};

export const MINISTERIAL_YEAR_ROWS: readonly MinisterialYearRow[] = [
  { subject: "الاسلامية", yearText: "من سنة تغيير المنهج 2016" },
  { subject: "القواعد", yearText: "من سنة تغيير المنهج 2000" },
  { subject: "الادب", yearText: "من سنة تغيير المنهج 2023" },
  { subject: "الانكليزي", yearText: "تغيير المنهج 2025/26 ...", isUpdated: true },
  { subject: "الاحياء", yearText: "من سنة تغيير المنهج 2013" },
  { subject: "الفيزياء", yearText: "من سنة تغيير المنهج 2013" },
  { subject: "الكيمياء", yearText: "من سنة تغيير المنهج 2013" },
  { subject: "الرياضيات", yearText: "من سنة تغيير المنهج 2011" },
  { subject: "الفرنسي", yearText: "من سنة 2017 (المحاورات من 2019)" },
];

export function MinisterialModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const [view, setView] = useState<MinisterialView>("menu");

  useEffect(() => {
    if (!open) {
      setView("menu");
    }
  }, [open]);

  const openYears = () => {
    setView("years");
    playWorkspaceTick("tool");
  };

  const backToMenu = () => {
    setView("menu");
    playWorkspaceTick("tool");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        className="studio-shell studio-glass flex max-h-[min(90vh,48rem)] w-[calc(100vw-1rem)] max-w-3xl flex-col gap-4 overflow-hidden border border-border/80 p-4 shadow-glow backdrop-blur-2xl sm:w-[calc(100vw-2.5rem)] sm:p-6 [&>button:last-child]:hidden"
      >
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3.5">
          <HeadingBlueprintBackdrop className="-inset-y-2 opacity-40" />

          <div className="relative z-10 flex items-center gap-3">
            <SoftDiamondBadge variant="brand" size="md" className="soft-diamond-trigger">
              {view === "years" ? (
                <CalendarClock className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <FileCheck2 className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </SoftDiamondBadge>
            <div className="min-w-0">
              <DialogTitle className="font-display text-lg font-black text-foreground sm:text-xl">
                {view === "years" ? "من أيّ سنة المفروض تقرأ الوزاريات؟" : "الوزاريات"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {view === "years"
                  ? "دليل سنوات البداية المعتمدة لكل مادة حسب تغيير المنهاج"
                  : "اختر دليلاً سريعاً لمعرفة سنوات الوزاريات أو تصفح القنوات مباشرة"}
              </DialogDescription>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2">
            {view === "years" && (
              <button
                type="button"
                data-testid="ministerial-back-btn"
                onClick={backToMenu}
                className="btn-surface ripple-surface inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-card/90 px-3 text-xs font-bold text-foreground transition hover:border-primary hover:text-primary motion-reduce:transition-none"
              >
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>رجوع</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="إغلاق نافذة الوزاريات"
              className="soft-diamond-utility h-9 w-9 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                <span className="soft-diamond-icon -rotate-45">
                  <X className="h-4 w-4" aria-hidden="true" />
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto px-0.5 pb-1">
          {view === "menu" ? (
            <div
              data-testid="ministerial-options"
              className="rise grid grid-cols-1 gap-4 py-1 sm:grid-cols-2 motion-reduce:animate-none"
            >
              <button
                type="button"
                data-testid="ministerial-option-years"
                data-tactile="true"
                onClick={openYears}
                className="diamond-frame-card card-lift card-glow studio-glass studio-squircle group relative flex min-h-[11.5rem] w-full flex-col items-start justify-between gap-4 border border-border/80 p-5 text-right shadow-sm transition motion-reduce:transition-none sm:min-h-[12.5rem] sm:p-6"
              >
                <WinterFrostRim align="right" />
                <div className="flex w-full items-center justify-between gap-3">
                  <SoftDiamondBadge variant="brand" size="lg">
                    <CalendarClock className="h-5 w-5" aria-hidden="true" />
                  </SoftDiamondBadge>
                  <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-65 group-hover:text-primary group-hover:opacity-100 motion-reduce:transition-none" />
                </div>
                <div className="w-full min-w-0">
                  <span className="block font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
                    من أيّ سنة تقرأ الوزاريات
                  </span>
                  <EditorialCardRule className="mt-2.5 max-w-[7.5rem]" delayMs={40} />
                  <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                    جدول مرتب لكل مادة مع سنة تغيير المنهاج والملاحظات المهمة
                  </p>
                </div>
              </button>

              <Link
                to="/partners/study/ministerial"
                data-testid="ministerial-option-channels"
                data-tactile="true"
                onClick={() => {
                  playWorkspaceTick("tool");
                  onOpenChange(false);
                  smoothScrollToTop();
                }}
                className="diamond-frame-card card-lift card-glow studio-glass studio-squircle group relative flex min-h-[11.5rem] w-full flex-col items-start justify-between gap-4 border border-border/80 p-5 text-right shadow-sm transition motion-reduce:transition-none sm:min-h-[12.5rem] sm:p-6"
              >
                <WinterFrostRim align="left" />
                <div className="flex w-full items-center justify-between gap-3">
                  <SoftDiamondBadge variant="secondary" size="lg">
                    <BookMarked className="h-5 w-5" aria-hidden="true" />
                  </SoftDiamondBadge>
                  <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-65 group-hover:text-primary group-hover:opacity-100 motion-reduce:transition-none" />
                </div>
                <div className="w-full min-w-0">
                  <span className="block font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
                    الوزاريات
                  </span>
                  <EditorialCardRule className="mt-2.5 max-w-[7.5rem]" delayMs={80} />
                  <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                    الانتقال المباشر إلى قنوات الوزاريات الرسمية لجميع المواد
                  </p>
                </div>
              </Link>
            </div>
          ) : (
            <div
              data-testid="ministerial-years-view"
              className="rise space-y-4 motion-reduce:animate-none"
            >
              <div className="studio-squircle overflow-hidden border border-border/80 bg-card/85 shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-right text-sm">
                    <thead>
                      <tr className="border-b border-border/80 bg-primary/10 text-foreground">
                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 font-display text-xs font-black sm:px-5 sm:text-sm"
                        >
                          المادة
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3 font-display text-xs font-black sm:px-5 sm:text-sm"
                        >
                          السنة وسنة تغيير المنهاج
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {MINISTERIAL_YEAR_ROWS.map((row, index) => (
                        <tr
                          key={row.subject}
                          data-testid={`ministerial-row-${index + 1}`}
                          style={{ animationDelay: `${index * 40}ms` }}
                          className={`rise transition-colors hover:bg-primary/5 motion-reduce:animate-none motion-reduce:transition-none ${
                            index % 2 === 1 ? "bg-muted/30" : "bg-transparent"
                          }`}
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-display text-xs font-extrabold text-foreground sm:px-5 sm:text-sm">
                            {row.subject}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold leading-relaxed text-muted-foreground sm:px-5 sm:text-sm">
                            <span className="inline-flex flex-wrap items-center gap-2">
                              <span className="text-foreground/90">{row.yearText}</span>
                              {row.isUpdated && (
                                <span
                                  data-testid="ministerial-updated-badge"
                                  className="inline-flex items-center rounded-md border border-primary/30 bg-primary/12 px-2 py-0.5 text-[10px] font-extrabold text-primary sm:text-[11px]"
                                >
                                  محدّث
                                </span>
                              )}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-4 py-2.5 text-[11px] font-bold text-muted-foreground sm:px-5 sm:text-xs">
                  <span>قناة مفاتيح النجاح — @sad6ths</span>
                  <a
                    href={site.telegramChannel}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary transition-colors hover:underline"
                  >
                    فتح القناة
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div
                  data-testid="ministerial-note-1"
                  className="rise studio-glass rounded-2xl border border-border/80 bg-card/75 px-4 py-3.5 text-sm font-bold leading-relaxed text-foreground shadow-sm motion-reduce:animate-none"
                  style={{ animationDelay: "360ms" }}
                >
                  ➡️👆 من ايَّ سنة تقرا الوزاريات
                </div>
                <div
                  data-testid="ministerial-note-2"
                  className="rise studio-glass rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3.5 text-sm font-bold leading-relaxed text-foreground shadow-sm motion-reduce:animate-none"
                  style={{ animationDelay: "420ms" }}
                >
                  💡👆 حسب تغيير المنهاج (الإنكليزي يختلف و الفرنسي منهج جديد يختلف)
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default MinisterialModal;
