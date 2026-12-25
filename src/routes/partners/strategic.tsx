import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Compass, Globe, Lightbulb, MessageCircle } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { BackLink } from "@/components/NotesNav";
import { PartnerAccordion } from "@/components/PartnerAccordion";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { partnersData } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";

export const Route = createFileRoute("/partners/strategic")({
  head: () => meta("شركاؤنا — استراتيجي"),
  component: StrategicPartnersPage,
});

const SOON_LETTERS = ["s", "o", "o", "n"] as const;

function StrategicPartnersPage() {
  const safeTelegramUrl = sanitizeSafeUrl(partnersData.crossroads.telegramUrl, {
    allowRelative: false,
  });
  const safeWebsiteUrl = sanitizeSafeUrl(partnersData.crossroads.websiteUrl, {
    allowRelative: false,
  });
  const safeBotUrl = sanitizeSafeUrl(partnersData.crossroads.botUrl, {
    allowRelative: false,
  });

  return (
    <>
      <PageHero
        title="الشريك الاستراتيجي"
        subtitle="مبادرات شبابية وتطوعية فاعلة لدعم الإبداع والأفكار الشبابية"
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink to="/partners" label="العودة إلى شركاؤنا" />

        <div className="grid items-stretch gap-6 md:grid-cols-2">
          <Reveal delay={0} className="flex">
            <article
              aria-label="مفترق الطرق"
              data-testid="crossroads-partner-card"
              className="diamond-frame-card diamond-frame-card-brand grain card-lift rise studio-card-asym-a relative flex h-full w-full flex-col justify-between gap-6 border border-primary/40 bg-brand p-7 text-primary-foreground shadow-glow sm:p-8"
            >
              <WinterFrostRim align="right" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
              >
                <div className="hero-blob scroll-drift-accent -left-10 -top-12 h-48 w-48 bg-accent/45" />
              </div>

              <div className="relative z-10 space-y-5">
                <div className="flex items-start gap-4">
                  <SoftDiamondBadge variant="frost" size="xl">
                    <Compass className="h-6 w-6" />
                  </SoftDiamondBadge>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-bold text-accent">الشريك الاستراتيجي</span>
                    <h2 className="mt-1 font-display text-2xl font-black sm:text-3xl">
                      {partnersData.crossroads.title}
                    </h2>
                    <EditorialCardRule className="max-w-[12rem]" delayMs={80} />
                    <p className="mt-3 text-sm leading-relaxed opacity-90 sm:text-base">
                      {partnersData.crossroads.ideaText}
                    </p>
                  </div>
                </div>

                {safeTelegramUrl && (
                  <a
                    href={safeTelegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-tactile="true"
                    className="btn-lime group relative w-fit whitespace-nowrap text-sm"
                  >
                    زيارة قناة مفترق الطرق
                    <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
                  </a>
                )}
              </div>

              <div className="relative z-10 text-card-foreground">
                <PartnerAccordion title="فكرة المفترق" icon={<Lightbulb className="h-5 w-5" />}>
                  <div className="space-y-5 text-sm leading-8 text-foreground/90 sm:text-base">
                    <p className="text-base font-medium leading-relaxed text-foreground">
                      {partnersData.crossroads.ideaText}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-4">
                      {safeWebsiteUrl && (
                        <a
                          href={safeWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-tactile="true"
                          className="btn-brand group text-sm"
                        >
                          <Globe className="h-4 w-4" />
                          موقع الفريق الرسمي
                        </a>
                      )}
                      {safeBotUrl && (
                        <a
                          href={safeBotUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-tactile="true"
                          className="btn-surface inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-secondary/75 px-5 py-2.5 text-sm font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                        >
                          <MessageCircle className="h-4 w-4 text-primary" />
                          للتواصل وإرسال رسائل
                        </a>
                      )}
                      {safeTelegramUrl && (
                        <a
                          href={safeTelegramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-center gap-1.5 px-2 text-sm font-bold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary/80"
                        >
                          قناة مفترق الطرق على تليكرام
                          <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </PartnerAccordion>
              </div>
            </article>
          </Reveal>

          <Reveal delay={95} className="flex">
            <article
              aria-label="شريك استراتيجي قادم soon"
              data-testid="strategic-soon-card"
              className="diamond-frame-card diamond-frame-card-brand grain rise studio-card-asym-b relative flex h-full w-full flex-col items-center justify-between gap-5 border border-accent/35 bg-brand p-8 text-center text-primary-foreground shadow-glow sm:p-9"
              style={{ animationDelay: "90ms" }}
            >
              <WinterFrostRim align="left" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
              >
                <div className="hero-grid absolute inset-0 opacity-75" />
                <div className="soon-card-aura pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-accent/35 blur-3xl" />
                <div
                  className="soon-card-aura pointer-events-none absolute -bottom-14 -left-12 h-56 w-56 rounded-full bg-primary/45 blur-3xl"
                  style={{ animationDelay: "1.8s" }}
                />
                <div className="orbit-spin pointer-events-none absolute inset-0 m-auto h-52 w-52 rounded-full border border-dashed border-white/15" />
                <div
                  className="orbit-spin pointer-events-none absolute inset-0 m-auto h-36 w-36 rounded-full border border-accent/25"
                  style={{ animationDirection: "reverse" }}
                />
              </div>

              <span className="relative z-10 text-xs font-bold tracking-wide text-accent">
                شراكة استراتيجية قادمة
              </span>

              <div
                dir="ltr"
                aria-label="soon"
                className="relative z-10 flex items-center justify-center gap-2.5 py-4 font-display text-5xl font-black tracking-[0.14em] sm:text-6xl"
              >
                {SOON_LETTERS.map((letter, idx) => (
                  <span
                    key={`${letter}-${idx}`}
                    aria-hidden="true"
                    className="soon-letter"
                    style={{ animationDelay: `${idx * 180}ms, ${idx * 420}ms` }}
                  >
                    {letter}
                  </span>
                ))}
              </div>

              <p className="relative z-10 max-w-xs text-sm leading-relaxed opacity-90">
                نعمل على تجهيز تعاون استراتيجي جديد ومميز قريباً
              </p>
            </article>
          </Reveal>
        </div>
      </div>
    </>
  );
}
