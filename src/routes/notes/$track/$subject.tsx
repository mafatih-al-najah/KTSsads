import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, User } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { meta, PageHero } from "@/components/SiteShell";
import { EditorialCardRule, StudioDivider, WinterFrostRim } from "@/components/WinterAtmosphere";
import { notesTracks, teacherNotes, teachersWithNotes } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes/$track/$subject")({
  head: ({ params }) => {
    const subject = notesTracks
      .find((t) => t.slug === params.track)
      ?.structure.find((s) => s.slug === params.subject);
    return meta(subject?.subject ?? "المادة غير موجودة");
  },
  component: SubjectPage,
});

function SubjectPage() {
  const { pathname } = useLocation();
  const { track: trackSlug, subject: subjectSlug } = Route.useParams();
  if (pathname.replace(/\/$/, "") !== `/notes/${trackSlug}/${subjectSlug}`) return <Outlet />;
  const track = notesTracks.find((t) => t.slug === trackSlug);
  const subject = track?.structure.find((s) => s.slug === subjectSlug);
  if (!track || !subject) return <NotFoundSection />;
  const extra =
    track.slug === "teachers"
      ? (teacherNotes.find((n) => n.subject === subject.subject)?.notes ?? [])
      : [];
  const teachers = teachersWithNotes(track, subject.slug);
  return (
    <>
      <PageHero
        title={subject.subject}
        subtitle={subject.note ? `(${subject.note})` : "اختر المدرس لعرض الفصول والواجبات"}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink
          to="/notes/$track"
          params={{ track: track.slug }}
          label={`العودة إلى ${track.title}`}
        />
        {teachers.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {teachers.map((teacher, index) => {
              const silhouette =
                index % 3 === 0
                  ? "studio-card-asym-a"
                  : index % 3 === 1
                    ? "studio-squircle"
                    : "studio-card-asym-b";
              const delayMs = (index % 6) * 65;
              return (
                <Reveal key={teacher.slug} delay={delayMs} className="flex">
                  <Link
                    to="/notes/$track/$subject/$teacher"
                    params={{ track: track.slug, subject: subject.slug, teacher: teacher.slug }}
                    data-tactile="true"
                    onClick={smoothScrollToTop}
                    className={`diamond-frame-card card-lift card-glow rise studio-glass ${silhouette} group relative flex w-full flex-col items-center border border-border/80 p-7 text-center shadow-sm`}
                    style={{ animationDelay: `${delayMs}ms` }}
                  >
                    <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
                    <div className="teacher-avatar mb-4 group/av">
                      {teacher.photo ? (
                        <img
                          src={teacher.photo}
                          alt={teacher.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-2xl object-cover"
                        />
                      ) : (
                        <User className="h-10 w-10 text-muted-foreground transition-transform duration-300 group-hover/av:scale-110" />
                      )}
                    </div>
                    <h3 className="font-display text-lg font-extrabold transition-colors group-hover:text-primary">
                      {teacher.name}
                    </h3>
                    <EditorialCardRule className="mx-auto w-20" delayMs={delayMs + 50} />
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary opacity-75 transition-opacity group-hover:opacity-100">
                      عرض الملازم
                      <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <p className="py-10 text-center text-muted-foreground">
            لا يوجد مدرسين مضافين لهذه المادة حالياً.
          </p>
        )}
      </div>
      {extra.length > 0 && (
        <section className="pt-4">
          <StudioDivider className="mb-4" />
          <h2 className="mx-auto max-w-5xl px-4 pt-4 font-display text-xl font-extrabold">
            ملازم مضافة للمادة
          </h2>
          <ResourceLibrary resources={extra} emptyText="" />
        </section>
      )}
    </>
  );
}
