import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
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
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-3">
            {visibleSections.map((section, index) => {
              const delayMs = (index % 6) * 50;
              return (
                <Reveal key={section.slug} delay={delayMs} className="flex">
                  <Link
                    to="/notes/indicated/$track/$subject/$chapter"
                    params={{
                      track: track.slug,
                      subject: subject.slug,
                      chapter: section.slug,
                    }}
                    data-tactile="true"
                    onClick={smoothScrollToTop}
                    className="diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[10.5rem] w-full flex-col items-start justify-between gap-4 border border-border/80 p-4 shadow-sm sm:min-h-[11.5rem] sm:p-5"
                    style={{ animationDelay: `${delayMs}ms` }}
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
                        {section.label}
                      </span>
                      <EditorialCardRule className="mt-2 max-w-[7rem]" delayMs={delayMs + 40} />
                    </div>
                  </Link>
                </Reveal>
              );
            })}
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
