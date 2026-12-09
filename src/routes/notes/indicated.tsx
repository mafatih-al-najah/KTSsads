import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, NotebookPen } from "lucide-react";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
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
              return (
                <Link
                  key={track.slug}
                  to="/notes/indicated/$track"
                  params={{ track: track.slug }}
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="card-lift card-glow rise group flex flex-col items-center rounded-3xl border border-border/80 bg-card/90 p-10 text-center shadow-sm backdrop-blur-sm"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <span
                    className={`grid h-16 w-16 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-110 ${
                      isExcellence ? "group-hover:-rotate-3" : "group-hover:rotate-3"
                    }`}
                  >
                    <Icon className="h-7 w-7" />
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
                    {track.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {isExcellence
                      ? "الكتب المؤشرة لطلاب مدارس المتميزين"
                      : "الكتب المؤشرة لطلاب المنهج العربي"}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                    تصفّح المواد
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="py-10 text-center text-muted-foreground">لا توجد كتب مؤشرة مضافة حالياً.</p>
        )}
      </div>
      {indicatedBooks.length > 0 && <ResourceLibrary resources={indicatedBooks} emptyText="" />}
    </>
  );
}
