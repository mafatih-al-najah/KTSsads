import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, ClipboardList, User } from "lucide-react";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { findTeacherWithNotes, notesTracks } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes/$track/$subject/$teacher")({
  head: ({ params }) => {
    const track = notesTracks.find((t) => t.slug === params.track);
    const subject = track?.structure.find((s) => s.slug === params.subject);
    const teacher = track ? findTeacherWithNotes(track, params.subject, params.teacher) : undefined;
    return meta(teacher ? `${teacher.name} — ${subject?.subject ?? ""}` : "المدرس غير موجود");
  },
  component: TeacherPage,
});

function TeacherPage() {
  const { pathname } = useLocation();
  const { track: trackSlug, subject: subjectSlug, teacher: teacherSlug } = Route.useParams();
  if (pathname.replace(/\/$/, "") !== `/notes/${trackSlug}/${subjectSlug}/${teacherSlug}`)
    return <Outlet />;
  const track = notesTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  const teacher = track ? findTeacherWithNotes(track, subjectSlug, teacherSlug) : undefined;
  if (!track || !subject || !teacher) return <NotFoundSection />;
  const cards =
    subject.slug === "french"
      ? [
          { slug: "old-curriculum", label: "المنهج القديم", Icon: BookOpen },
          { slug: "new-curriculum", label: "المنهج الجديد", Icon: BookOpen },
        ]
      : [
          { slug: "chapters", label: "الفصول", Icon: BookOpen },
          { slug: "homework", label: "الواجبات", Icon: ClipboardList },
        ];
  return (
    <>
      <PageHero title={teacher.name} subtitle={subject.subject} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/$track/$subject"
          params={{ track: track.slug, subject: subject.slug }}
          label={`العودة إلى ${subject.subject}`}
        />
        <div className="mb-8 flex flex-col items-center">
          <div className="teacher-avatar group">
            {teacher.photo ? (
              <img
                src={teacher.photo}
                alt={teacher.name}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-2xl object-cover"
              />
            ) : (
              <User className="h-12 w-12 text-muted-foreground transition-transform duration-300 group-hover:scale-110" />
            )}
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {cards.map(({ slug, label, Icon }, index) => (
            <Link
              key={slug}
              to="/notes/$track/$subject/$teacher/$section"
              params={{
                track: track.slug,
                subject: subject.slug,
                teacher: teacher.slug,
                section: slug,
              }}
              data-tactile="true"
              onClick={smoothScrollToTop}
              className="diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[12.5rem] flex-col items-start justify-between gap-5 border border-border/80 p-6 shadow-sm sm:min-h-[13.5rem] sm:p-7"
              style={{ animationDelay: `${index * 90}ms` }}
            >
              <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
              <div className="flex w-full items-center justify-between gap-3">
                <SoftDiamondBadge variant="brand" size="xl">
                  <Icon className="h-6 w-6" />
                </SoftDiamondBadge>
                <ArrowLeft className="arrow-nudge h-5 w-5 shrink-0 text-muted-foreground opacity-70 transition-opacity group-hover:text-primary group-hover:opacity-100" />
              </div>
              <div className="w-full">
                <span className="block font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
                  {label}
                </span>
                <EditorialCardRule className="mt-2.5 max-w-[9rem]" delayMs={index * 90 + 50} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
