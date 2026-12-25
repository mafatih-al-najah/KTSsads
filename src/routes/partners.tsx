import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, Compass, GraduationCap } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/partners")({
  head: () => meta("شركاؤنا"),
  component: PartnersPage,
});

function PartnersPage() {
  const { pathname } = useLocation();
  if (pathname.replace(/\/$/, "") !== "/partners") return <Outlet />;

  return (
    <>
      <PageHero
        title="شركاؤنا"
        subtitle="شراكات دراسية واستراتيجية متكاملة لخدمة الطلبة ودعم رحلتهم"
      />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-14 sm:grid-cols-2">
        <Reveal delay={0} className="flex">
          <Link
            to="/partners/study"
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="diamond-frame-card card-lift card-glow rise studio-glass studio-card-asym-a group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm"
          >
            <WinterFrostRim align="right" />
            <SoftDiamondBadge variant="brand" size="2xl">
              <GraduationCap className="h-6 w-6" />
            </SoftDiamondBadge>
            <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
              دراسي
            </h3>
            <EditorialCardRule className="mx-auto w-24" delayMs={60} />
            <p className="mt-3 text-sm text-muted-foreground">
              قنوات السشنات، الوزاريات، والشركاء التعليميون لدعم دراستك
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              تصفّح الشركاء
              <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
            </span>
          </Link>
        </Reveal>

        <Reveal delay={85} className="flex">
          <Link
            to="/partners/strategic"
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="diamond-frame-card card-lift card-glow rise studio-glass studio-card-asym-b group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm"
            style={{ animationDelay: "80ms" }}
          >
            <WinterFrostRim align="left" />
            <SoftDiamondBadge variant="brand" size="2xl">
              <Compass className="h-6 w-6" />
            </SoftDiamondBadge>
            <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
              استراتيجي
            </h3>
            <EditorialCardRule className="mx-auto w-24" delayMs={130} />
            <p className="mt-3 text-sm text-muted-foreground">
              المبادرات والفرق التطوعية الداعمة لأفكار الشباب وفعالياتهم
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              عرض الشريك الاستراتيجي
              <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
            </span>
          </Link>
        </Reveal>
      </div>
    </>
  );
}
