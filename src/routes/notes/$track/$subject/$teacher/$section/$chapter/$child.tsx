import { createFileRoute } from "@tanstack/react-router";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
import { findTeacherWithNotes, notesTracks } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";

export const Route = createFileRoute("/notes/$track/$subject/$teacher/$section/$chapter/$child")({
  head: ({ params }) => {
    const subject = notesTracks
      .find((t) => t.slug === params.track)
      ?.structure.find((s) => s.slug === params.subject);
    const chapter = subject?.sections.find((s) => s.slug === params.chapter);
    const child = chapter?.children?.find((c) => c.slug === params.child);
    return meta(
      child
        ? `${subject?.subject ?? ""} — ${chapter?.label ?? ""} — ${child.label}`
        : "القسم غير موجود",
    );
  },
  component: ChapterChildPage,
});

function ChapterChildPage() {
  const {
    track: trackSlug,
    subject: subjectSlug,
    teacher: teacherSlug,
    section: kind,
    chapter: chapterSlug,
    child: childSlug,
  } = Route.useParams();
  const track = notesTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  const teacher = track ? findTeacherWithNotes(track, subjectSlug, teacherSlug) : undefined;
  const chapter = subject?.sections.find((s) => s.slug === chapterSlug);
  const child = chapter?.children?.find((c) => c.slug === childSlug);
  if (
    !track ||
    !subject ||
    !teacher ||
    !chapter ||
    !child ||
    (kind !== "chapters" && kind !== "homework")
  ) {
    return <NotFoundSection />;
  }

  const isHomework = kind === "homework";
  const allNotes = isHomework ? track.homework : track.chapters;
  const resources = (allNotes[subject.slug]?.[`${chapter.slug}/${child.slug}`] ?? []).filter(
    (r) => r.teacher === teacher.name,
  );
  const empty = isHomework
    ? "لا توجد واجبات مرفوعة لهذا القسم حالياً."
    : "لا توجد ملازم مرفوعة لهذا القسم حالياً.";

  return (
    <>
      <PageHero
        title={`${subject.subject} — ${child.label}`}
        subtitle={`${chapter.label} · ${teacher.name}`}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/$track/$subject/$teacher/$section/$chapter"
          params={{
            track: track.slug,
            subject: subject.slug,
            teacher: teacher.slug,
            section: kind,
            chapter: chapter.slug,
          }}
          label={`العودة إلى ${chapter.label}`}
        />
        <ResourceLibrary resources={resources} emptyText={empty} />
      </div>
    </>
  );
}
