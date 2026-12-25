import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookMarked, BookOpen, GraduationCap } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/books")({
  head: () => meta("الكتب"),
  component: BooksPage,
});

function BooksPage() {
  const { pathname } = useLocation();
  if (pathname !== "/books") return <Outlet />;
  return (
    <>
      <PageHero title="الكتب" subtitle="اختر المنهج لعرض الكتب المتوفرة" />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-14 sm:grid-cols-2 lg:grid-cols-3">
        <Reveal delay={0} className="flex">
          <Link
            to="/books/arabic"
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="diamond-frame-card card-lift card-glow rise studio-glass studio-card-asym-a group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm"
          >
            <WinterFrostRim align="right" />
            <SoftDiamondBadge variant="brand" size="2xl">
              <BookOpen className="h-6 w-6" />
            </SoftDiamondBadge>
            <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
              كتب المنهج العربي
            </h3>
            <EditorialCardRule className="mx-auto w-24" delayMs={60} />
            <p className="mt-3 text-sm text-muted-foreground">كتب المناهج العربية لجميع المواد</p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              عرض الكتب
              <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
            </span>
          </Link>
        </Reveal>
        <Reveal delay={80} className="flex">
          <Link
            to="/books/excellence"
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm"
            style={{ animationDelay: "80ms" }}
          >
            <WinterFrostRim align="center" />
            <SoftDiamondBadge variant="brand" size="2xl">
              <GraduationCap className="h-6 w-6" />
            </SoftDiamondBadge>
            <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
              كتب منهج المتميزين
            </h3>
            <EditorialCardRule className="mx-auto w-24" delayMs={120} />
            <p className="mt-3 text-sm text-muted-foreground">
              كتب منهج مدارس المتميزين لجميع المواد
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              عرض الكتب
              <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
            </span>
          </Link>
        </Reveal>
        <Reveal delay={160} className="flex sm:col-span-2 lg:col-span-1">
          <Link
            to="/notes/indicated"
            data-tactile="true"
            onClick={smoothScrollToTop}
            className="diamond-frame-card card-lift card-glow rise studio-glass studio-card-asym-b group relative flex w-full flex-col items-center border border-border/80 p-10 text-center shadow-sm"
            style={{ animationDelay: "160ms" }}
          >
            <WinterFrostRim align="left" />
            <SoftDiamondBadge variant="brand" size="2xl">
              <BookMarked className="h-6 w-6" />
            </SoftDiamondBadge>
            <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
              الكتب المؤشرة
            </h3>
            <EditorialCardRule className="mx-auto w-24" delayMs={180} />
            <p className="mt-3 text-sm text-muted-foreground">
              الكتب المؤشرة لطلبة المتميزين والمنهج العربي
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              عرض الكتب
              <ArrowLeft className="arrow-nudge h-3.5 w-3.5" />
            </span>
          </Link>
        </Reveal>
      </div>
    </>
  );
}
