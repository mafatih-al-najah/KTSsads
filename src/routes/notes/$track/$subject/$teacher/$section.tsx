import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, ClipboardList } from "lucide-react";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { findTeacherWithNotes, notesTracks } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

const kinds: Record<string, string> = { chapters: "الفصول", homework: "الواجبات" };
const frenchCurricula: Record<string, string> = {
  "old-curriculum": "المنهج القديم",
  "new-curriculum": "المنهج الجديد",
};

export const Route = createFileRoute("/notes/$track/$subject/$teacher/$section")({
  head: ({ params }) => {
    const title =
      params.subject === "french"
        ? (frenchCurricula[params.section] ?? "القسم غير موجود")
        : (kinds[params.section] ?? "القسم غير موجود");
    return meta(title);
  },
  component: KindPage,
});

function KindPage() {
  const { pathname } = useLocation();
  const {
    track: trackSlug,
    subject: subjectSlug,
    teacher: teacherSlug,
    section: kind,
  } = Route.useParams();
  if (pathname.replace(/\/$/, "") !== `/notes/${trackSlug}/${subjectSlug}/${teacherSlug}/${kind}`)
    return <Outlet />;
  const track = notesTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  const teacher = track ? findTeacherWithNotes(track, subjectSlug, teacherSlug) : undefined;
  if (!track || !subject || !teacher) return <NotFoundSection />;

  if (subject.slug === "french") {
    const curriculum = subject.sections.find((s) => s.slug === kind);
    if (!curriculum) return <NotFoundSection />;

    if (curriculum.slug === "old-curriculum") {
      const items = (curriculum.children ?? []).filter(
        (child) => child.slug !== "old-ministerial" || teacher.slug === "othman-alnaimi",
      );
      return (
        <>
          <PageHero
            title={`${subject.subject} — ${curriculum.label}`}
            subtitle={`المدرس: ${teacher.name}`}
          />
          <div className="mx-auto max-w-5xl px-4 py-8">
            <BackLink
              to="/notes/$track/$subject/$teacher"
              params={{ track: track.slug, subject: subject.slug, teacher: teacher.slug }}
              label={`العودة إلى ${teacher.name}`}
            />
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-3">
              {items.map((item, index) => (
                <Link
                  key={item.slug}
                  to="/notes/$track/$subject/$teacher/$section/$chapter"
                  params={{
                    track: track.slug,
                    subject: subject.slug,
                    teacher: teacher.slug,
                    section: kind,
                    chapter: item.slug,
                  }}
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[10.5rem] flex-col items-start justify-between gap-4 border border-border/80 p-4 shadow-sm sm:min-h-[11.5rem] sm:p-5"
                  style={{ animationDelay: `${index * 45}ms` }}
                >
                  <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
                  <div className="flex w-full items-center justify-between gap-2">
                    <SoftDiamondBadge variant="secondary" size="lg">
                      <BookOpen className="h-5 w-5" />
                    </SoftDiamondBadge>
                    <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-70 transition-opacity group-hover:text-primary group-hover:opacity-100" />
                  </div>
                  <div className="w-full min-w-0">
                    <span className="block font-display text-sm font-bold leading-relaxed transition-colors group-hover:text-primary sm:text-base">
                      {item.label}
                    </span>
                    <EditorialCardRule className="mt-2 max-w-[7rem]" delayMs={index * 45 + 40} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      );
    }

    const frenchNotes = track.chapters["french"]?.[curriculum.slug] ?? [];
    const teacherNotes = frenchNotes.filter((r) => r.teacher === teacher.name);
    return (
      <>
        <PageHero
          title={`${subject.subject} — ${curriculum.label}`}
          subtitle={`المدرس: ${teacher.name}`}
        />
        <div className="mx-auto max-w-5xl px-4 py-8">
          <BackLink
            to="/notes/$track/$subject/$teacher"
            params={{ track: track.slug, subject: subject.slug, teacher: teacher.slug }}
            label={`العودة إلى ${teacher.name}`}
          />
          <ResourceLibrary
            resources={teacherNotes}
            emptyText="لا توجد ملازم مرفوعة لهذا المنهج حالياً."
          />
        </div>
      </>
    );
  }

  if (!kinds[kind]) return <NotFoundSection />;
  const Icon = kind === "homework" ? ClipboardList : BookOpen;
  return (
    <>
      <PageHero
        title={`${subject.subject} — ${kinds[kind]}`}
        subtitle={`المدرس: ${teacher.name}`}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/$track/$subject/$teacher"
          params={{ track: track.slug, subject: subject.slug, teacher: teacher.slug }}
          label={`العودة إلى ${teacher.name}`}
        />
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-3">
          {subject.sections.map((s, index) => (
            <Link
              key={s.slug}
              to="/notes/$track/$subject/$teacher/$section/$chapter"
              params={{
                track: track.slug,
                subject: subject.slug,
                teacher: teacher.slug,
                section: kind,
                chapter: s.slug,
              }}
              data-tactile="true"
              onClick={smoothScrollToTop}
              className="diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[10.5rem] flex-col items-start justify-between gap-4 border border-border/80 p-4 shadow-sm sm:min-h-[11.5rem] sm:p-5"
              style={{ animationDelay: `${index * 45}ms` }}
            >
              <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
              <div className="flex w-full items-center justify-between gap-2">
                <SoftDiamondBadge variant="secondary" size="lg">
                  <Icon className="h-5 w-5" />
                </SoftDiamondBadge>
                <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-70 transition-opacity group-hover:text-primary group-hover:opacity-100" />
              </div>
              <div className="w-full min-w-0">
                <span className="block font-display text-sm font-bold leading-relaxed transition-colors group-hover:text-primary sm:text-base">
                  {s.label}
                </span>
                <EditorialCardRule className="mt-2 max-w-[7rem]" delayMs={index * 45 + 40} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
