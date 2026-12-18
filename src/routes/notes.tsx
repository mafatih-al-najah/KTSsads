import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, NotebookPen } from "lucide-react";
import { ChristmasFrostCap } from "@/components/ChristmasDecor";
import { meta, PageHero } from "@/components/SiteShell";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/notes")({
  head: () => meta("الملازم"),
  component: NotesPage,
});

function NotesPage() {
  const { pathname } = useLocation();
  if (pathname !== "/notes") return <Outlet />;
  return (
    <>
      <PageHero title="الملازم" subtitle="اختر القسم لعرض المحتوى" />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-14 sm:grid-cols-2">
        <Link
          to="/notes/$track"
          params={{ track: "teachers" }}
          data-tactile="true"
          onClick={smoothScrollToTop}
          className="card-lift card-glow rise group relative flex flex-col items-center overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-10 text-center shadow-sm backdrop-blur-sm"
        >
          <ChristmasFrostCap corner="left" className="opacity-70" />
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
            <NotebookPen className="h-7 w-7" />
          </span>
          <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
            ملازم المتميزين
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">ملازم وواجبات طلاب مدارس المتميزين</p>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
            تصفّح المواد
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
          </span>
        </Link>
        <Link
          to="/notes/$track"
          params={{ track: "arabic" }}
          data-tactile="true"
          onClick={smoothScrollToTop}
          className="card-lift card-glow rise group relative flex flex-col items-center overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-10 text-center shadow-sm backdrop-blur-sm"
          style={{ animationDelay: "80ms" }}
        >
          <ChristmasFrostCap corner="left" className="opacity-70" />
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
            <BookOpen className="h-7 w-7" />
          </span>
          <h3 className="mt-5 font-display text-2xl font-extrabold transition-colors group-hover:text-primary">
            ملازم المنهج العربي
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">ملازم وواجبات طلاب المنهج العربي</p>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
            تصفّح المواد
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
          </span>
        </Link>
      </div>
    </>
  );
}
