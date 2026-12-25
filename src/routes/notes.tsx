import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, NotebookPen } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes")({
  head: () => meta("الملازم"),
  component: NotesPage,
});

function NotesPage() {
  const { pathname } = useLocation();
  if (pathname !== "/notes") return <Outlet />;
  return (
    <>
      <PageHero title="الملازم" subtitle="اختر القسم لعرض المحتوى" />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-14 sm:grid-cols-2">
        <Reveal delay={0} className="flex">
          <Link
            to="/notes/$track"
            params={{ track: "teachers" }}
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="diamond-frame-card card-lift card-glow rise studio-glass studio-card-asym-a group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm"
          >
            <WinterFrostRim align="right" />
            <SoftDiamondBadge variant="brand" size="2xl">
              <NotebookPen className="h-6 w-6" />
            </SoftDiamondBadge>
            <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
              ملازم المتميزين
            </h3>
            <EditorialCardRule className="mx-auto w-28" delayMs={70} />
            <p className="mt-3 text-sm text-muted-foreground">ملازم وواجبات طلاب مدارس المتميزين</p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              تصفّح المواد
              <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
            </span>
          </Link>
        </Reveal>
        <Reveal delay={95} className="flex">
          <Link
            to="/notes/$track"
            params={{ track: "arabic" }}
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="diamond-frame-card card-lift card-glow rise studio-glass studio-card-asym-b group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm"
            style={{ animationDelay: "95ms" }}
          >
            <WinterFrostRim align="left" />
            <SoftDiamondBadge variant="brand" size="2xl">
              <BookOpen className="h-6 w-6" />
            </SoftDiamondBadge>
            <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
              ملازم المنهج العربي
            </h3>
            <EditorialCardRule className="mx-auto w-28" delayMs={140} />
            <p className="mt-3 text-sm text-muted-foreground">ملازم وواجبات طلاب المنهج العربي</p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              تصفّح المواد
              <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
            </span>
          </Link>
        </Reveal>
      </div>
    </>
  );
}
