import { createFileRoute } from "@tanstack/react-router";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
import { indicatedDisplaySections, indicatedResourcesForKey, indicatedTracks } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";

export const Route = createFileRoute("/notes/indicated/$track/$subject/$chapter/$child")({
  head: ({ params }) => {
    const subject = indicatedTracks
      .find((t) => t.slug === params.track)
      ?.structure.find((s) => s.slug === params.subject);
    const chapter = subject
      ? indicatedDisplaySections(subject).find((s) => s.slug === params.chapter)
      : undefined;
    const child = chapter?.children?.find((c) => c.slug === params.child);
    return meta(
      child
        ? `${subject?.subject ?? ""} — ${chapter?.label ?? ""} — ${child.label}`
        : "القسم غير موجود",
    );
  },
  component: IndicatedChapterChildPage,
});

function IndicatedChapterChildPage() {
  const {
    track: trackSlug,
    subject: subjectSlug,
    chapter: chapterSlug,
    child: childSlug,
  } = Route.useParams();
  const track = indicatedTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  const chapter = subject
    ? indicatedDisplaySections(subject).find((s) => s.slug === chapterSlug)
    : undefined;
  const child = chapter?.children?.find((c) => c.slug === childSlug);
  if (!track || !subject || !chapter || !child) return <NotFoundSection />;

  const resources = indicatedResourcesForKey(track, subject.slug, `${chapter.slug}/${child.slug}`);

  return (
    <>
      <PageHero
        title={`${subject.subject} — ${child.label}`}
        subtitle={`${track.title} · ${chapter.label}`}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/indicated/$track/$subject/$chapter"
          params={{
            track: track.slug,
            subject: subject.slug,
            chapter: chapter.slug,
          }}
          label={`العودة إلى ${chapter.label}`}
        />
        <ResourceLibrary
          resources={resources}
          emptyText="لا توجد كتب مؤشرة مرفوعة لهذا القسم حالياً."
        />
      </div>
    </>
  );
}
