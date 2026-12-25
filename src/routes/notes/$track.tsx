import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { notesTracks } from "@/data/site";
import { BackLink, NotFoundSection } from "@/components/NotesNav";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes/$track")({
  head: ({ params }) => meta(notesTracks.find((t) => t.slug === params.track)?.title ?? "الملازم"),
  component: TrackPage,
});

function TrackPage() {
  const { pathname } = useLocation();
  const { track: trackSlug } = Route.useParams();
  if (pathname.replace(/\/$/, "") !== `/notes/${trackSlug}`) return <Outlet />;
  const track = notesTracks.find((t) => t.slug === trackSlug);
  if (!track) return <NotFoundSection />;
  return (
    <>
      <PageHero title={track.title} subtitle="اختر المادة لعرض الفصول والواجبات" />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink to="/notes" label="العودة إلى الملازم" />
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-3">
          {track.structure.map(({ slug, subject, note }, index) => {
            const delayMs = (index % 6) * 55;
            return (
              <Reveal key={slug} delay={delayMs} className="flex">
                <Link
                  to="/notes/$track/$subject"
                  params={{ track: track.slug, subject: slug }}
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[11rem] w-full flex-col items-start justify-between gap-4 border border-border/80 p-4 shadow-sm sm:min-h-[12rem] sm:p-6"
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
                    <span className="block font-display text-base font-extrabold leading-snug transition-colors group-hover:text-primary sm:text-lg">
                      {subject}
                    </span>
                    {note && (
                      <span className="mt-1 block text-xs text-muted-foreground">({note})</span>
                    )}
                    <EditorialCardRule className="mt-2.5 max-w-[7rem]" delayMs={delayMs + 45} />
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </>
  );
}
