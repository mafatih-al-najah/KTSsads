import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen } from "lucide-react";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
import {
  indicatedChildrenForSection,
  indicatedDisplaySections,
  indicatedResourcesForKey,
  indicatedTracks,
} from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes/indicated/$track/$subject/$chapter")({
  head: ({ params }) => {
    const subject = indicatedTracks
      .find((t) => t.slug === params.track)
      ?.structure.find((s) => s.slug === params.subject);
    const chapter = subject
      ? indicatedDisplaySections(subject).find((s) => s.slug === params.chapter)
      : undefined;
    return meta(chapter ? `${subject?.subject} — ${chapter.label}` : "الفصل غير موجود");
  },
  component: IndicatedChapterPage,
});

function IndicatedChapterPage() {
  const { pathname } = useLocation();
  const { track: trackSlug, subject: subjectSlug, chapter: chapterSlug } = Route.useParams();
  if (
    pathname.replace(/\/$/, "") !== `/notes/indicated/${trackSlug}/${subjectSlug}/${chapterSlug}`
  ) {
    return <Outlet />;
  }
  const track = indicatedTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  const chapter = subject
    ? indicatedDisplaySections(subject).find((s) => s.slug === chapterSlug)
    : undefined;
  if (!track || !subject || !chapter) return <NotFoundSection />;

  const empty = "لا توجد كتب مؤشرة مرفوعة لهذا الفصل حالياً.";
  const visibleChildren = chapter.children?.length
    ? indicatedChildrenForSection(track, subject.slug, chapter)
    : undefined;

  return (
    <>
      <PageHero title={`${subject.subject} — ${chapter.label}`} subtitle={track.title} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/indicated/$track/$subject"
          params={{ track: track.slug, subject: subject.slug }}
          label={`العودة إلى ${subject.subject}`}
        />
        {chapter.children?.length ? (
          visibleChildren && visibleChildren.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {visibleChildren.map((child, index) => (
                <Link
                  key={child.slug}
                  to="/notes/indicated/$track/$subject/$chapter/$child"
                  params={{
                    track: track.slug,
                    subject: subject.slug,
                    chapter: chapter.slug,
                    child: child.slug,
                  }}
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="card-lift card-glow rise group flex min-h-32 items-center gap-4 rounded-3xl border border-border/80 bg-card/90 p-6 shadow-sm backdrop-blur-sm"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <BookOpen className="h-6 w-6" />
                  </span>
                  <h2 className="flex-1 font-display text-lg font-extrabold transition-colors group-hover:text-primary">
                    {child.label}
                  </h2>
                  <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition duration-200 group-hover:-translate-x-1 group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-3xl border border-dashed bg-card/60 py-12 text-center text-muted-foreground">
              {empty}
            </p>
          )
        ) : (
          <ResourceLibrary
            resources={indicatedResourcesForKey(track, subject.slug, chapter.slug)}
            emptyText={empty}
          />
        )}
      </div>
    </>
  );
}
