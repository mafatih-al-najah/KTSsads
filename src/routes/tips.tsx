import { createFileRoute } from "@tanstack/react-router";
import { Lightbulb } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { tips } from "@/data/site";

export const Route = createFileRoute("/tips")({
  head: () => meta("نصائح الطلاب"),
  component: TipsPage,
});

function TipsPage() {
  return (
    <>
      <PageHero title="نصائح الطلاب" subtitle="خطوات بسيطة تصنع فرقاً كبيراً" />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-14 sm:grid-cols-2 lg:grid-cols-3">
        {tips.map((t, index) => {
          const silhouette =
            index % 3 === 0
              ? "studio-card-asym-a"
              : index % 3 === 1
                ? "studio-squircle"
                : "studio-card-asym-b";
          const delayMs = (index % 6) * 65;
          return (
            <Reveal
              key={t.title}
              delay={delayMs}
              data-tactile="true"
              className={`diamond-frame-card card-lift card-glow rise studio-glass ${silhouette} group relative border border-border/80 p-6 shadow-sm`}
              style={{ animationDelay: `${delayMs}ms` }}
            >
              <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
              <div className="flex items-center justify-between gap-3">
                <SoftDiamondBadge variant="secondary" size="md">
                  <Lightbulb className="h-[18px] w-[18px]" />
                </SoftDiamondBadge>
                <span className="font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-extrabold transition-colors group-hover:text-primary">
                {t.title}
              </h3>
              <EditorialCardRule delayMs={delayMs + 50} />
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
            </Reveal>
          );
        })}
      </div>
    </>
  );
}
