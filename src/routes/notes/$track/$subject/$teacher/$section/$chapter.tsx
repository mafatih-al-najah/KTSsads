import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, ClipboardList } from "lucide-react";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
import { findTeacherWithNotes, notesTracks } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes/$track/$subject/$teacher/$section/$chapter")({
  head: ({ params }) => {
    const subject = notesTracks
      .find((t) => t.slug === params.track)
      ?.structure.find((s) => s.slug === params.subject);
    if (params.subject === "french") {
      const curriculum = subject?.sections.find((s) => s.slug === params.section);
      const item = curriculum?.children?.find((c) => c.slug === params.chapter);
      return meta(item?.label ?? "القسم غير موجود");
    }
    return meta(
      subject?.sections.find((s) => s.slug === params.chapter)?.label ?? "الفصل غير موجود",
    );
  },
  component: ChapterPage,
});

function ChapterPage() {
  const { pathname } = useLocation();
  const {
    track: trackSlug,
    subject: subjectSlug,
    teacher: teacherSlug,
    section: kind,
    chapter: chapterSlug,
  } = Route.useParams();
  if (
    pathname.replace(/\/$/, "") !==
    `/notes/${trackSlug}/${subjectSlug}/${teacherSlug}/${kind}/${chapterSlug}`
  ) {
    return <Outlet />;
  }
  const track = notesTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  const teacher = track ? findTeacherWithNotes(track, subjectSlug, teacherSlug) : undefined;
  if (!track || !subject || !teacher) return <NotFoundSection />;

  if (subject.slug === "french") {
    const curriculum = subject.sections.find((s) => s.slug === kind);
    const item = curriculum?.children?.find((c) => c.slug === chapterSlug);
    const allowedMinisterial =
      chapterSlug !== "old-ministerial" || teacher.slug === "othman-alnaimi";
    if (!curriculum || !item || !allowedMinisterial) return <NotFoundSection />;

    const key = `${curriculum.slug}/${item.slug}`;
    const resources = (track.chapters["french"]?.[key] ?? []).filter(
      (r) => r.teacher === teacher.name,
    );
    return (
      <>
        <PageHero
          title={`${subject.subject} — ${item.label}`}
          subtitle={`${curriculum.label} — ${teacher.name}`}
        />
        <div className="mx-auto max-w-5xl px-4 py-8">
          <BackLink
            to="/notes/$track/$subject/$teacher/$section"
            params={{
              track: track.slug,
              subject: subject.slug,
              teacher: teacher.slug,
              section: curriculum.slug,
            }}
            label={`العودة إلى ${curriculum.label}`}
          />
          <ResourceLibrary resources={resources} emptyText="لا توجد ملازم مرفوعة حالياً." />
        </div>
      </>
    );
  }

  const chapter = subject.sections.find((s) => s.slug === chapterSlug);
  if (!chapter || (kind !== "chapters" && kind !== "homework")) return <NotFoundSection />;
  const isHomework = kind === "homework";
  const Icon = isHomework ? ClipboardList : BookOpen;
  const allNotes = isHomework ? track.homework : track.chapters;
  const notesForSubject = allNotes[subject.slug] ?? {};
  const teacherName = teacher.name;
  const notesForTeacher = Object.fromEntries(
    Object.entries(notesForSubject).map(([key, resources]) => [
      key,
      (resources ?? []).filter((r) => r.teacher === teacherName),
    ]),
  );
  const empty = isHomework
    ? "لا توجد واجبات مرفوعة لهذا الفصل حالياً."
    : "لا توجد ملازم مرفوعة لهذا الفصل حالياً.";
  return (
    <>
      <PageHero
        title={`${subject.subject} — ${chapter.label}`}
        subtitle={isHomework ? "الواجبات" : "الفصول"}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/$track/$subject/$teacher/$section"
          params={{
            track: track.slug,
            subject: subject.slug,
            teacher: teacher.slug,
            section: kind,
          }}
          label={`العودة إلى ${isHomework ? "الواجبات" : "الفصول"}`}
        />
        {chapter.children ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {chapter.children.map((child, index) => (
              <Link
                key={child.slug}
                to="/notes/$track/$subject/$teacher/$section/$chapter/$child"
                params={{
                  track: track.slug,
                  subject: subject.slug,
                  teacher: teacher.slug,
                  section: kind,
                  chapter: chapter.slug,
                  child: child.slug,
                }}
                data-tactile="true"
                onClick={smoothScrollToTop}
                className="card-lift card-glow rise group flex min-h-32 items-center gap-4 rounded-3xl border border-border/80 bg-card/90 p-6 shadow-sm backdrop-blur-sm"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                  <Icon className="h-6 w-6" />
                </span>
                <h2 className="flex-1 font-display text-lg font-extrabold transition-colors group-hover:text-primary">
                  {child.label}
                </h2>
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition duration-200 group-hover:-translate-x-1 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        ) : (
          <ResourceLibrary resources={notesForTeacher[chapter.slug] ?? []} emptyText={empty} />
        )}
      </div>
    </>
  );
}
