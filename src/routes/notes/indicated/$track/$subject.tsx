import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen } from "lucide-react";
import { meta, PageHero } from "@/components/SiteShell";
import { indicatedSectionsForSubject, indicatedTracks } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes/indicated/$track/$subject")({
  head: ({ params }) => {
    const subject = indicatedTracks
      .find((t) => t.slug === params.track)
      ?.structure.find((s) => s.slug === params.subject);
    return meta(subject?.subject ?? "المادة غير موجودة");
  },
  component: IndicatedSubjectPage,
});

function IndicatedSubjectPage() {
  const { pathname } = useLocation();
  const { track: trackSlug, subject: subjectSlug } = Route.useParams();
  if (pathname.replace(/\/$/, "") !== `/notes/indicated/${trackSlug}/${subjectSlug}`) {
    return <Outlet />;
  }
  const track = indicatedTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  if (!track || !subject) return <NotFoundSection />;

  const visibleSections = indicatedSectionsForSubject(track, subject);

  return (
    <>
      <PageHero
        title={subject.subject}
        subtitle={
          subject.note
            ? `(${subject.note})`
            : subject.slug === "arabic"
              ? "اختر القسم لعرض الكتب المؤشرة"
              : "اختر الفصل لعرض الكتب المؤشرة"
        }
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/indicated/$track"
          params={{ track: track.slug }}
          label={`العودة إلى ${track.title}`}
        />
        {visibleSections.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSections.map((section, index) => (
              <Link
                key={section.slug}
                to="/notes/indicated/$track/$subject/$chapter"
                params={{
                  track: track.slug,
                  subject: subject.slug,
                  chapter: section.slug,
                }}
                data-tactile="true"
                onClick={smoothScrollToTop}
                className="card-lift card-glow rise group flex min-h-32 items-center gap-4 rounded-3xl border border-border/80 bg-card/90 p-5 shadow-sm backdrop-blur-sm"
                style={{ animationDelay: `${index * 45}ms` }}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                  <BookOpen className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 font-display font-bold leading-relaxed transition-colors group-hover:text-primary">
                  {section.label}
                </span>
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition duration-200 group-hover:-translate-x-1 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-muted-foreground">
            لا توجد كتب مؤشرة مضافة لهذه المادة حالياً.
          </p>
        )}
      </div>
    </>
  );
}
