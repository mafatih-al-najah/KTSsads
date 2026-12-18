import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, Compass, GraduationCap } from "lucide-react";
import { ChristmasFrostCap } from "@/components/ChristmasDecor";
import { meta, PageHero } from "@/components/SiteShell";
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
        <Link
          to="/partners/study"
          data-tactile="true"
          onClick={smoothScrollToTop}
          className="card-lift card-glow rise group relative flex flex-col items-center overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-10 text-center shadow-sm backdrop-blur-sm"
        >
          <ChristmasFrostCap corner="left" className="opacity-65" />
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
            <GraduationCap className="h-7 w-7" />
          </span>
          <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
            دراسي
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            قنوات السشنات، الوزاريات، والشركاء التعليميون لدعم دراستك
          </p>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
            تصفّح الشركاء
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
          </span>
        </Link>

        <Link
          to="/partners/strategic"
          data-tactile="true"
          onClick={smoothScrollToTop}
          className="card-lift card-glow rise group relative flex flex-col items-center overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-10 text-center shadow-sm backdrop-blur-sm"
          style={{ animationDelay: "80ms" }}
        >
          <ChristmasFrostCap corner="left" className="opacity-65" />
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
            <Compass className="h-7 w-7" />
          </span>
          <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
            استراتيجي
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            المبادرات والفرق التطوعية الداعمة لأفكار الشباب وفعالياتهم
          </p>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
            عرض الشريك الاستراتيجي
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
          </span>
        </Link>
      </div>
    </>
  );
}
