import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Megaphone, Send } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, StudioDivider, WinterFrostRim } from "@/components/WinterAtmosphere";
import { announcements, teacherAds } from "@/data/site";
import { Button } from "@/components/ui/button";
import { sanitizeSafeUrl } from "@/lib/security";

export const Route = createFileRoute("/announcements")({
  head: () => meta("الإعلانات"),
  component: Announcements,
});

function Announcements() {
  return (
    <>
      <PageHero title="الإعلانات" subtitle="إعلانات المدرسين وآخر أخبار مفاتيح النجاح" />
      <section className="mx-auto max-w-5xl px-4 py-10">
        <Reveal>
          <h2 className="mb-6 font-display text-2xl font-black">إعلانات المدرسين</h2>
        </Reveal>
        {teacherAds.length === 0 ? (
          <p className="studio-squircle studio-glass border border-dashed border-border/80 py-12 text-center text-muted-foreground">
            لا توجد إعلانات مدرسين منشورة حالياً
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {teacherAds.map((ad, index) => {
              const safeTg = sanitizeSafeUrl(ad.telegram, { allowRelative: false });
              const delayMs = (index % 6) * 60;
              return (
                <Reveal
                  key={ad.title}
                  as="article"
                  delay={delayMs}
                  data-tactile="true"
                  className={`diamond-frame-card card-lift card-glow rise studio-glass ${index % 2 === 0 ? "studio-card-asym-a" : "studio-card-asym-b"} group relative flex flex-col border border-border/80 p-6 shadow-sm`}
                  style={{ animationDelay: `${delayMs}ms` }}
                >
                  <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
                  <span className="text-xs font-bold text-primary">{ad.subject}</span>
                  <h3 className="mt-2.5 break-words font-display text-xl font-extrabold">
                    {ad.title}
                  </h3>
                  <p className="mt-1.5 text-sm font-semibold text-foreground/85">{ad.teacher}</p>
                  <EditorialCardRule className="max-w-xs" delayMs={delayMs + 50} />
                  <p className="mb-5 mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                    {ad.body}
                  </p>
                  {safeTg && (
                    <Button asChild className="mt-auto rounded-2xl">
                      <a
                        href={safeTg}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/btn"
                      >
                        <Send />
                        <span>التسجيل لدى المدرس</span>
                        <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
                      </a>
                    </Button>
                  )}
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      <StudioDivider />

      <section className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        <Reveal>
          <h2 className="font-display text-2xl font-black">أخبار القناة</h2>
        </Reveal>
        {announcements.map((a, index) => {
          const delayMs = (index % 6) * 55;
          return (
            <Reveal
              key={a.title}
              as="article"
              delay={delayMs}
              data-tactile="true"
              className={`diamond-frame-card card-lift card-glow rise studio-glass ${index % 2 === 0 ? "studio-card-asym-a" : "studio-card-asym-b"} group relative flex gap-4 border border-border/80 p-6 shadow-sm`}
              style={{ animationDelay: `${delayMs}ms` }}
            >
              <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
              <SoftDiamondBadge variant="brand" size="lg">
                <Megaphone className="h-5 w-5" />
              </SoftDiamondBadge>
              <div className="min-w-0 flex-1">
                <time className="text-xs font-semibold tabular-nums text-primary">{a.date}</time>
                <h3 className="mt-1 font-display text-lg font-extrabold">{a.title}</h3>
                <EditorialCardRule className="max-w-xs" delayMs={delayMs + 45} />
                <p className="mt-3 leading-relaxed text-muted-foreground">{a.body}</p>
              </div>
            </Reveal>
          );
        })}
      </section>
    </>
  );
}
