import { lazy, Suspense, useState } from "react";
import { NotebookPen, PenTool, X } from "lucide-react";
import { useSlidingTabIndicator } from "@/components/MotionEffects";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { StudyWorkspaceWhiteboard } from "@/components/StudyWorkspaceWhiteboard";
import { HeadingBlueprintBackdrop } from "@/components/WinterAtmosphere";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { playWorkspaceTick } from "@/lib/action-sound";

const LazyStudyWorkspaceNotes = lazy(() =>
  import("@/components/StudyWorkspaceNotes").then((mod) => ({
    default: mod.StudyWorkspaceNotes,
  })),
);

export type WorkspaceTab = "whiteboard" | "notes";

export function StudyWorkspaceModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("whiteboard");
  const tabIndicator = useSlidingTabIndicator<HTMLDivElement>(activeTab);

  const switchTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    playWorkspaceTick("tool");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        className="studio-shell studio-glass flex h-[min(92vh,49rem)] w-[calc(100vw-1rem)] max-w-6xl flex-col gap-3 overflow-hidden border border-border/80 p-3.5 shadow-glow backdrop-blur-2xl sm:w-[calc(100vw-2.5rem)] sm:p-5 [&>button:last-child]:hidden"
      >
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
          <HeadingBlueprintBackdrop className="-inset-y-2 opacity-40" />

          <div className="relative z-10 flex items-center gap-3">
            <SoftDiamondBadge variant="brand" size="md" className="soft-diamond-trigger">
              <PenTool className="h-[18px] w-[18px]" aria-hidden="true" />
            </SoftDiamondBadge>
            <div>
              <DialogTitle className="font-display text-lg font-black text-foreground sm:text-xl">
                السبورة والملاحظات
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                مساحة رسم وتدوين دراسية محفوظة محلياً على جهازك
              </DialogDescription>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2">
            <div
              ref={tabIndicator.listRef}
              role="tablist"
              aria-label="أقسام مساحة العمل"
              className="relative inline-flex items-center gap-1 rounded-2xl border border-border/80 bg-card/90 p-1 pb-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "whiteboard"}
                onClick={() => switchTab("whiteboard")}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition-colors sm:text-sm ${
                  activeTab === "whiteboard"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                <span>وايت بورد</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "notes"}
                onClick={() => switchTab("notes")}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition-colors sm:text-sm ${
                  activeTab === "notes"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>نوتس</span>
              </button>

              <span
                aria-hidden="true"
                className="sliding-tab-indicator pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-l from-primary via-accent to-primary transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={tabIndicator.indicatorStyle}
              />
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="إغلاق السبورة والملاحظات"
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

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto pt-1">
          {activeTab === "whiteboard" ? (
            <StudyWorkspaceWhiteboard />
          ) : (
            <Suspense
              fallback={
                <div
                  role="status"
                  className="flex h-full min-h-[12rem] items-center justify-center text-sm font-bold text-muted-foreground"
                >
                  جاري تحميل الملاحظات...
                </div>
              }
            >
              <LazyStudyWorkspaceNotes />
            </Suspense>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default StudyWorkspaceModal;
