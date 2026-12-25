import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, BookMarked, Clock, GraduationCap, Sparkles } from "lucide-react";
import { Reveal, usePointerTilt } from "@/components/MotionEffects";
import { BackLink } from "@/components/NotesNav";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { partnersData } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/partners/study")({
  head: () => meta("شركاؤنا — دراسي"),
  component: StudyPartnersPage,
});

function StudyPartnersPage() {
  const { pathname } = useLocation();
  const dhsTilt = usePointerTilt<HTMLAnchorElement>(2.2, 5);

  if (pathname.replace(/\/$/, "") !== "/partners/study") return <Outlet />;

  const dhsSafeUrl = sanitizeSafeUrl(partnersData.dhs.url, { allowRelative: false });
  const portalSafeUrl = sanitizeSafeUrl(partnersData.iraqiStudentPortal.url, {
    allowRelative: false,
  });

  return (
    <>
      <PageHero
        title="الشركاء الدراسيون"
        subtitle="منصات وقنوات تعليمية متخصصة لدعم تنظيم وقتك واستعدادك للامتحانات"
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink to="/partners" label="العودة إلى شركاؤنا" />

        <div className="grid gap-6 sm:grid-cols-3">
          {dhsSafeUrl && (
            <a
              ref={dhsTilt.ref}
              onPointerMove={dhsTilt.onPointerMove}
              onPointerLeave={dhsTilt.onPointerLeave}
              href={dhsSafeUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-tactile="true"
              className="diamond-frame-card diamond-frame-card-brand grain card-lift tilt-surface tilt-sheen studio-shell rise group relative flex flex-col items-start justify-between gap-6 border border-primary/40 bg-brand p-8 text-primary-foreground shadow-glow sm:col-span-3 sm:flex-row sm:items-center sm:p-10"
            >
              <WinterFrostRim align="center" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
              >
                <div className="hero-blob scroll-drift-accent -left-10 -top-12 h-48 w-48 bg-accent/45" />
              </div>
              <div className="relative z-10 flex items-start gap-5 sm:items-center">
                <SoftDiamondBadge variant="frost" size="2xl" className="tilt-parallax-layer">
                  <Sparkles className="h-7 w-7" />
                </SoftDiamondBadge>
                <div>
                  <span className="text-xs font-bold text-accent">الشريك الدراسي الأبرز</span>
                  <h2 className="mt-1 font-display text-2xl font-black sm:text-3xl">
                    {partnersData.dhs.title}
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed opacity-90 sm:text-base">
                    {partnersData.dhs.subtitle}
                  </p>
                </div>
              </div>
              <span className="btn-lime relative shrink-0 whitespace-nowrap text-sm">
                زيارة قناة (DHS)
                <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
              </span>
            </a>
          )}

          <Reveal delay={60} className="flex">
            <Link
              to="/partners/study/sessions"
              data-tactile="true"
              onClick={smoothScrollToTop}
              className="diamond-frame-card card-lift card-glow studio-glass studio-squircle group relative flex min-h-[13.5rem] w-full flex-col items-start justify-between border border-border/80 p-6 shadow-sm sm:p-7"
            >
              <WinterFrostRim align="right" />
              <div className="w-full">
                <SoftDiamondBadge variant="secondary" size="xl">
                  <Clock className="h-6 w-6" />
                </SoftDiamondBadge>
                <h3 className="mt-5 font-display text-xl font-extrabold transition-colors group-hover:text-primary">
                  {partnersData.sessions.title}
                </h3>
                <EditorialCardRule delayMs={80} />
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  مجتمع دراسي منظم بنظام الشفتات اليومية والإحصائيات والتقارير لمتابعة إنجازك.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                استعراض التفاصيل والانضمام
                <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
              </span>
            </Link>
          </Reveal>

          <Reveal delay={140} className="flex">
            <Link
              to="/partners/study/ministerial"
              data-tactile="true"
              onClick={smoothScrollToTop}
              className="diamond-frame-card card-lift card-glow studio-glass studio-squircle group relative flex min-h-[13.5rem] w-full flex-col items-start justify-between border border-border/80 p-6 shadow-sm sm:p-7"
            >
              <WinterFrostRim align="center" />
              <div className="w-full">
                <SoftDiamondBadge variant="secondary" size="xl">
                  <BookMarked className="h-6 w-6" />
                </SoftDiamondBadge>
                <h3 className="mt-5 font-display text-xl font-extrabold transition-colors group-hover:text-primary">
                  قنوات الوزاريات
                </h3>
                <EditorialCardRule delayMs={140} />
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  قنوات متخصصة بالأسئلة والحلول الوزارية لجميع المواد الدراسية.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                عرض قنوات الوزاريات
                <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
              </span>
            </Link>
          </Reveal>

          {portalSafeUrl && (
            <Reveal delay={220} className="flex">
              <a
                href={portalSafeUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-tactile="true"
                className="diamond-frame-card card-lift card-glow studio-glass studio-squircle group relative flex min-h-[13.5rem] w-full flex-col items-start justify-between border border-border/80 p-6 shadow-sm sm:p-7"
              >
                <WinterFrostRim align="left" />
                <div className="w-full">
                  <SoftDiamondBadge variant="secondary" size="xl">
                    <GraduationCap className="h-6 w-6" />
                  </SoftDiamondBadge>
                  <h3 className="mt-5 font-display text-xl font-extrabold leading-relaxed transition-colors group-hover:text-primary">
                    {partnersData.iraqiStudentPortal.title}
                  </h3>
                  <EditorialCardRule delayMs={200} />
                </div>
                <span className="mt-6 inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-primary">
                  زيارة القناة
                  <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
                </span>
              </a>
            </Reveal>
          )}
        </div>
      </div>
    </>
  );
}
