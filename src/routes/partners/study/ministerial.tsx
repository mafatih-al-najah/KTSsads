import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, BookMarked } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { BackLink } from "@/components/NotesNav";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { partnersData } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";

export const Route = createFileRoute("/partners/study/ministerial")({
  head: () => meta("قنوات الوزاريات"),
  component: MinisterialChannelsPage,
});

function MinisterialChannelsPage() {
  return (
    <>
      <PageHero
        title="قنوات الوزاريات"
        subtitle="مكتبة القنوات الرسمية للأسئلة الوزارية حسب كل مادة دراسية"
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink to="/partners/study" label="العودة إلى القسم الدراسي" />

        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-3">
          {partnersData.ministerialChannels.map((channel, index) => {
            const safeUrl = sanitizeSafeUrl(channel.url, { allowRelative: false });
            if (!safeUrl) return null;
            const delayMs = (index % 6) * 55;
            return (
              <Reveal key={channel.title} delay={delayMs} className="flex">
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-tactile="true"
                  className="diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[11.5rem] w-full flex-col items-start justify-between gap-4 border border-border/80 p-4 shadow-sm sm:min-h-[12.5rem] sm:p-6"
                  style={{ animationDelay: `${delayMs}ms` }}
                >
                  <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
                  <div className="flex w-full items-center justify-between gap-2">
                    <SoftDiamondBadge variant="secondary" size="lg">
                      <BookMarked className="h-5 w-5" />
                    </SoftDiamondBadge>
                    <ArrowUpRight className="arrow-nudge-diag h-4 w-4 shrink-0 text-muted-foreground opacity-75 transition-opacity group-hover:text-primary group-hover:opacity-100" />
                  </div>
                  <div className="w-full min-w-0">
                    <span className="block font-display text-sm font-extrabold leading-relaxed transition-colors group-hover:text-primary sm:text-lg">
                      {channel.title}
                    </span>
                    <EditorialCardRule className="mt-2 max-w-[7rem]" delayMs={delayMs + 40} />
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors group-hover:text-primary sm:text-xs">
                      فتح القناة على تليكرام
                    </span>
                  </div>
                </a>
              </Reveal>
            );
          })}
        </div>
      </div>
    </>
  );
}
