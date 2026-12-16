import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, BookMarked, Clock, GraduationCap, Sparkles } from "lucide-react";
import { BackLink } from "@/components/NotesNav";
import { meta, PageHero } from "@/components/SiteShell";
import { partnersData } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/partners/study")({
  head: () => meta("شركاؤنا — دراسي"),
  component: StudyPartnersPage,
});

function StudyPartnersPage() {
  const { pathname } = useLocation();
  if (pathname.replace(/\/$/, "") !== "/partners/study") return <Outlet />;

  const dhsSafeUrl = sanitizeSafeUrl(partnersData.dhs.url, { allowRelative: false });
  const portalSafeUrl = sanitizeSafeUrl(partnersData.iraqiStudentPortal.url, { allowRelative: false });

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
              href={dhsSafeUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-tactile="true"
              className="grain card-lift rise group relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl border border-primary/40 bg-brand p-8 text-primary-foreground shadow-glow sm:col-span-3 sm:flex-row sm:items-center sm:p-10"
            >
              <div
                aria-hidden="true"
                className="hero-blob -left-10 -top-12 h-48 w-48 bg-accent/45"
              />
              <div className="relative flex items-start gap-5 sm:items-center">
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 text-accent shadow-sm backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                  <Sparkles className="h-8 w-8" />
                </span>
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
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </a>
          )}

          <Link
            to="/partners/study/sessions"
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="card-lift card-glow rise group flex flex-col items-start justify-between rounded-3xl border border-border/80 bg-card/90 p-7 shadow-sm backdrop-blur-sm"
            style={{ animationDelay: "70ms" }}
          >
            <div className="w-full">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary text-primary shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                <Clock className="h-7 w-7" />
              </span>
              <h3 className="mt-5 font-display text-xl font-extrabold transition-colors group-hover:text-primary">
                {partnersData.sessions.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                مجتمع دراسي منظم بنظام الشفتات اليومية والإحصائيات والتقارير لمتابعة إنجازك.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              استعراض التفاصيل والانضمام
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
            </span>
          </Link>

          <Link
            to="/partners/study/ministerial"
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="card-lift card-glow rise group flex flex-col items-start justify-between rounded-3xl border border-border/80 bg-card/90 p-7 shadow-sm backdrop-blur-sm"
            style={{ animationDelay: "140ms" }}
          >
            <div className="w-full">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary text-primary shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                <BookMarked className="h-7 w-7" />
              </span>
              <h3 className="mt-5 font-display text-xl font-extrabold transition-colors group-hover:text-primary">
                قنوات الوزاريات
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                قنوات متخصصة بالأسئلة والحلول الوزارية لجميع المواد الدراسية.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              عرض قنوات الوزاريات
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
            </span>
          </Link>
          {portalSafeUrl && (
            <a
              href={portalSafeUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-tactile="true"
              className="card-lift card-glow rise group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border border-border/80 bg-card/90 p-5 shadow-sm backdrop-blur-sm sm:flex sm:flex-col sm:items-start sm:justify-between sm:p-7"
              style={{ animationDelay: "210ms" }}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary shadow-sm sm:h-14 sm:w-14">
                <GraduationCap className="h-6 w-6 sm:h-7 sm:w-7" />
              </span>
              <h3 className="min-w-0 font-display text-lg font-extrabold leading-relaxed transition-colors group-hover:text-primary sm:mt-5 sm:text-xl">
                {partnersData.iraqiStudentPortal.title}
              </h3>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-primary sm:mt-6">
                <span className="hidden sm:inline">زيارة القناة</span>
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </a>
          )}
        </div>
      </div>
    </>
  );
}
