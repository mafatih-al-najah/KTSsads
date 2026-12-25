import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, UserCheck, Send } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { correctors, tg } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";

export const Route = createFileRoute("/correctors")({
  head: () => meta("المصححون"),
  component: () => (
    <>
      <PageHero
        title="التواصل مع مصحح خاص"
        subtitle="اختر المصحح المناسب لمادتك وراسله مباشرة على التليكرام"
      />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        {correctors.map((c, index) => {
          const safeHref = sanitizeSafeUrl(tg(c.username), { allowRelative: false });
          const silhouette =
            index % 3 === 0
              ? "studio-card-asym-a"
              : index % 3 === 1
                ? "studio-squircle"
                : "studio-card-asym-b";
          const delayMs = (index % 8) * 55;
          return (
            <Reveal
              key={c.username}
              delay={delayMs}
              data-tactile="true"
              className={`diamond-frame-card card-lift card-glow rise studio-glass ${silhouette} group relative flex flex-col items-center border border-border/80 p-6 text-center shadow-sm`}
              style={{ animationDelay: `${delayMs}ms` }}
            >
              <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
              <SoftDiamondBadge variant="brand" size="2xl" className="mx-auto">
                <UserCheck className="h-6 w-6" />
              </SoftDiamondBadge>
              <h3 className="mt-4 font-display text-lg font-extrabold">{c.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{c.subject}</p>
              <EditorialCardRule className="mx-auto w-20" delayMs={delayMs + 45} />
              {safeHref && (
                <>
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block text-sm font-semibold text-primary hover:underline"
                    dir="ltr"
                  >
                    @{c.username}
                  </a>
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-tactile="true"
                    className="btn-brand group/btn mt-5 w-full text-sm"
                  >
                    <Send className="h-4 w-4" />
                    <span>راسل المصحح</span>
                    <ArrowUpRight className="arrow-nudge-diag h-3.5 w-3.5" />
                  </a>
                </>
              )}
            </Reveal>
          );
        })}
      </div>
    </>
  ),
});
