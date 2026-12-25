import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, FolderSearch, MessageCircle, Send, Crown } from "lucide-react";
import { AboutStorySection } from "@/components/AboutStorySection";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import {
  EditorialCardRule,
  HeadingBlueprintBackdrop,
  StudioDivider,
  WinterFrostRim,
} from "@/components/WinterAtmosphere";
import { tg } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";

export const Route = createFileRoute("/about")({
  head: () => meta("من نحن"),
  component: AboutPage,
});

function AboutPage() {
  const ownerUrl = sanitizeSafeUrl(tg("O770ooo"), { allowRelative: false });
  const groupUrl = sanitizeSafeUrl(tg("sad6thss"), { allowRelative: false });

  return (
    <>
      <PageHero title="من نحن" />

      <AboutStorySection />

      <StudioDivider className="my-2" />

      <section className="relative overflow-hidden pb-14 pt-6 md:pb-16">
        <div
          aria-hidden="true"
          className="hero-blob scroll-drift-accent -right-24 -top-10 h-72 w-72 bg-primary/25"
        />
        <div
          aria-hidden="true"
          className="hero-blob scroll-drift-accent float-reverse -bottom-24 left-0 h-64 w-64 bg-accent/35"
        />

        <div className="relative mx-auto max-w-5xl px-4">
          <Reveal className="studio-shell studio-glass group relative border border-border/80 p-8 text-center shadow-glow md:p-12">
            <WinterFrostRim align="center" />
            <SoftDiamondBadge variant="brand" size="2xl" className="float-slow mx-auto">
              <FolderSearch className="h-6 w-6" />
            </SoftDiamondBadge>
            <div className="relative mt-6">
              <HeadingBlueprintBackdrop />
              <div className="relative z-10">
                <h2 className="font-display text-3xl font-black md:text-4xl">
                  <span className="text-gradient">فكرة القناة باختصار</span>
                </h2>

                <EditorialCardRule className="mx-auto max-w-xs" delayMs={100} />
              </div>
            </div>

            <p className="relative z-10 mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              قناتنا تجمع ملفات كل مادة في مكان واحد. نجمَع المحتوى من كل القنوات ومن كل المصادر، حتى
              لا يحتاج الطالب أن يدخل كل قناة بنفسه — كل شيء أمامه في مكان واحد.
            </p>

            <div className="relative z-10 mt-10 grid gap-4 sm:grid-cols-2">
              {ownerUrl && (
                <a
                  href={ownerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-tactile="true"
                  className="diamond-frame-card diamond-frame-card-soft card-lift card-glow studio-squircle group/card relative flex min-h-[10rem] flex-col items-start justify-between gap-4 border border-border/80 bg-background/85 p-5 text-right sm:p-6"
                >
                  <div className="flex w-full items-center justify-between gap-3">
                    <SoftDiamondBadge variant="brand" size="lg">
                      <Crown className="h-5 w-5" />
                    </SoftDiamondBadge>
                    <ArrowUpRight className="arrow-nudge-diag h-4 w-4 shrink-0 text-primary/70" />
                  </div>
                  <div className="w-full min-w-0">
                    <span className="block text-sm font-semibold text-muted-foreground">
                      المالك
                    </span>
                    <span
                      className="mt-1 inline-flex items-center gap-1.5 font-display text-lg font-bold"
                      dir="ltr"
                    >
                      <Send className="h-4 w-4 text-primary" />
                      @O770ooo
                    </span>
                  </div>
                </a>
              )}

              {groupUrl && (
                <a
                  href={groupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-tactile="true"
                  className="diamond-frame-card diamond-frame-card-soft card-lift card-glow studio-squircle group/card relative flex min-h-[10rem] flex-col items-start justify-between gap-4 border border-border/80 bg-background/85 p-5 text-right sm:p-6"
                >
                  <div className="flex w-full items-center justify-between gap-3">
                    <SoftDiamondBadge variant="secondary" size="lg">
                      <MessageCircle className="h-5 w-5" />
                    </SoftDiamondBadge>
                    <ArrowUpRight className="arrow-nudge-diag h-4 w-4 shrink-0 text-primary/70" />
                  </div>
                  <div className="w-full min-w-0">
                    <span className="block text-sm font-semibold text-muted-foreground">
                      كروب القناة للمناقشة وأسئلتكم
                    </span>
                    <span
                      className="mt-1 inline-flex items-center gap-1.5 font-display text-lg font-bold"
                      dir="ltr"
                    >
                      <Send className="h-4 w-4 text-primary" />
                      @sad6thss
                    </span>
                  </div>
                </a>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
