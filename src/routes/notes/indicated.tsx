import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, NotebookPen } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, StudioDivider, WinterFrostRim } from "@/components/WinterAtmosphere";
import { indicatedBooks, indicatedSubjectsForTrack, indicatedTracks } from "@/data/site";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes/indicated")({
  head: () => meta("الكتب المؤشرة"),
  component: IndicatedBooksPage,
});

function IndicatedBooksPage() {
  const { pathname } = useLocation();
  if (pathname.replace(/\/$/, "") !== "/notes/indicated") return <Outlet />;

  const visibleTracks = indicatedTracks.filter(
    (track) => indicatedSubjectsForTrack(track).length > 0,
  );

  return (
    <>
      <PageHero title="الكتب المؤشرة" subtitle="اختر القسم لعرض المحتوى" />
      <div className="mx-auto max-w-5xl px-4 py-14">
        {visibleTracks.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {visibleTracks.map((track, index) => {
              const isExcellence = track.slug === "teachers";
              const Icon = isExcellence ? NotebookPen : BookOpen;
              const delayMs = index * 85;
              return (
                <Reveal key={track.slug} delay={delayMs} className="flex">
                  <Link
                    to="/notes/indicated/$track"
                    params={{ track: track.slug }}
                    data-tactile="true"
                    onClick={smoothScrollToTop}
                    className={`diamond-frame-card card-lift card-glow rise studio-glass ${index % 2 === 0 ? "studio-card-asym-a" : "studio-card-asym-b"} group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm`}
                    style={{ animationDelay: `${delayMs}ms` }}
                  >
                    <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
                    <SoftDiamondBadge variant="brand" size="2xl">
                      <Icon className="h-6 w-6" />
                    </SoftDiamondBadge>
                    <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
                      {track.title}
                    </h3>
                    <EditorialCardRule className="mx-auto w-24" delayMs={delayMs + 55} />
                    <p className="mt-3 text-sm text-muted-foreground">
                      {isExcellence
                        ? "الكتب المؤشرة لطلاب مدارس المتميزين"
                        : "الكتب المؤشرة لطلاب المنهج العربي"}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                      تصفّح المواد
                      <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <p className="py-10 text-center text-muted-foreground">لا توجد كتب مؤشرة مضافة حالياً.</p>
        )}
      </div>
      {indicatedBooks.length > 0 && (
        <>
          <StudioDivider className="mb-2" />
          <ResourceLibrary resources={indicatedBooks} emptyText="" />
        </>
      )}
    </>
  );
}
