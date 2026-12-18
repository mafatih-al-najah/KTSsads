import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUp,
  BarChart3,
  BookMarked,
  BookOpen,
  GraduationCap,
  Handshake,
  Info,
  Library,
  Lightbulb,
  MessageSquarePlus,
  Phone,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Reveal, useScrollReveal } from "@/components/MotionEffects";
import {
  ChristmasFrostCap,
  ChristmasHollyAccent,
  ChristmasStudentHug,
  ChristmasTreeShowcase,
} from "@/components/ChristmasDecor";
import { meta, nav } from "@/components/SiteShell";
import { WelcomeHero } from "@/components/WelcomeHero";
import { smoothScrollToId, smoothScrollToTop } from "@/lib/smooth-scroll";

export const Route = createFileRoute("/")({
  head: () => meta("الرئيسية"),
  component: Index,
});

const icons: Record<string, LucideIcon> = {
  "/notes": BookOpen,
  "/books": Library,
  "/excellence": Trophy,
  "/minimums": BarChart3,
  "/tips": Lightbulb,
  "/partners": Handshake,
  "/about": Info,
  "/suggestions": MessageSquarePlus,
  "/contact": Phone,
};

function SectionCardLink({
  to,
  label,
  Icon,
  index,
}: {
  to: (typeof nav)[number]["to"];
  label: string;
  Icon: LucideIcon;
  index: number;
}) {
  const {
    ref,
    revealClassName,
    "data-revealed": dataRevealed,
  } = useScrollReveal<HTMLAnchorElement>();

  return (
    <Link
      ref={ref}
      to={to}
      data-tactile="true"
      data-revealed={dataRevealed}
      onClick={smoothScrollToTop}
      style={{
        animationDelay: `${index * 45}ms`,
        transitionDelay: `${(index % 3) * 55}ms`,
      }}
      className={`card-lift card-glow rise group relative flex items-center gap-4 overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6 ${revealClassName}`.trim()}
    >
      <ChristmasFrostCap corner="left" className="opacity-65" />
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow transition duration-200 group-hover:-rotate-6 group-hover:scale-105">
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 truncate font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
        {label}
      </span>
      <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground opacity-65 transition duration-200 group-hover:-translate-x-1 group-hover:text-primary group-hover:opacity-100" />
    </Link>
  );
}

function Index() {
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      smoothScrollToId(hash);
    }
  }, []);

  return (
    <>
      <WelcomeHero />

      <section
        id="curricula"
        className="relative mx-auto max-w-7xl scroll-mt-6 px-4 py-14 sm:px-6 md:py-20 lg:px-8"
      >
        <Reveal className="relative text-center">
          <p className="text-xs font-semibold text-primary sm:text-sm">المسارات الدراسية</p>
          <h2 className="mt-2 font-display text-2xl font-black text-balance sm:text-3xl md:text-4xl">
            أقسام المناهج <span className="text-gradient">والكتب الدراسية</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            اختر مسارك الدراسي للوصول المباشر إلى الملازم، الكتب الرسمية، والكتب المؤشرة المعتمدة
          </p>
        </Reveal>

        <div className="relative mt-10 grid grid-cols-1 gap-6 md:mt-14 lg:grid-cols-3">
          <div className="relative flex flex-col">
            <ChristmasStudentHug variant="boy" className="hidden md:block" />
            <Reveal
              as="article"
              id="excellence-curriculum"
              className="card-lift card-glow rise relative z-10 flex flex-1 scroll-mt-6 flex-col justify-between rounded-3xl border border-border bg-card p-7 shadow-sm"
            >
              <ChristmasFrostCap corner="right" />
              <div>
                <div className="flex items-center gap-3.5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-xl font-extrabold">منهج المتميزين</h3>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  ملازم الأساتذة المعتمدين باللغة الإنجليزية والفرنسية بالإضافة إلى الكتب الرسمية
                  لمدارس المتميزين.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  to="/notes/$track"
                  params={{ track: "teachers" }}
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-brand whitespace-nowrap !rounded-xl !px-4 !py-2.5 text-sm"
                >
                  <span>ملازم المتميزين</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <Link
                  to="/books/excellence"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface ripple-surface inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-4 py-2 text-sm font-bold text-foreground hover:border-primary hover:text-primary"
                >
                  كتب المتميزين
                </Link>
              </div>
            </Reveal>
          </div>

          <Reveal
            as="article"
            id="arabic-curriculum"
            className="card-lift card-glow rise flex scroll-mt-6 flex-col justify-between rounded-3xl border border-border bg-card p-7 shadow-sm"
            style={{ transitionDelay: "70ms", animationDelay: "70ms" }}
          >
            <ChristmasFrostCap corner="left" />
            <div>
              <div className="flex items-center gap-3.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow">
                  <BookOpen className="h-5 w-5" />
                </span>
                <h3 className="font-display text-xl font-extrabold">المنهج العربي</h3>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                جميع مواد السادس العلمي للمنهج العربي مرتبة حسب المدرس والفصول والوزاريات والواجبات.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                to="/notes/$track"
                params={{ track: "arabic" }}
                data-tactile="true"
                onClick={smoothScrollToTop}
                className="btn-brand whitespace-nowrap !rounded-xl !px-4 !py-2.5 text-sm"
              >
                <span>ملازم المنهج العربي</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link
                to="/books/arabic"
                data-tactile="true"
                onClick={smoothScrollToTop}
                className="btn-surface ripple-surface inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-4 py-2 text-sm font-bold text-foreground hover:border-primary hover:text-primary"
              >
                كتب المنهج العربي
              </Link>
            </div>
          </Reveal>

          <div className="relative flex flex-col">
            <ChristmasStudentHug variant="scholar" className="hidden md:block" />
            <Reveal
              as="article"
              id="books-curriculum"
              className="card-lift card-glow rise relative z-10 flex flex-1 scroll-mt-6 flex-col justify-between rounded-3xl border border-border bg-card p-7 shadow-sm"
              style={{ transitionDelay: "140ms", animationDelay: "140ms" }}
            >
              <ChristmasFrostCap corner="right" />
              <div>
                <div className="flex items-center gap-3.5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow">
                    <BookMarked className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-xl font-extrabold">الكتب الرسمية والملازم</h3>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  استعراض وتحميل مباشر للكتب المنهجية الرسمية والمؤشّرات المعتمدة لكلا المسارين.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  to="/books"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-brand whitespace-nowrap !rounded-xl !px-4 !py-2.5 text-sm"
                >
                  <span>مكتبة الكتب</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <Link
                  to="/notes"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface ripple-surface inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-4 py-2 text-sm font-bold text-foreground hover:border-primary hover:text-primary"
                >
                  كافة الملازم
                </Link>
              </div>
            </Reveal>
          </div>
        </div>

        <div id="all-sections" className="relative mt-20 scroll-mt-6 border-t border-border pt-14">
          <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
                <span>خريطة المنصة</span>
                <ChristmasHollyAccent className="h-4 w-6 opacity-80" />
              </p>
              <h3 className="mt-1 font-display text-2xl font-black sm:text-3xl">
                كل ما تحتاجه <span className="text-gradient">في مكان واحد</span>
              </h3>
            </div>
            <a
              href="#welcome-hero-heading"
              data-tactile="true"
              onClick={(e) => {
                e.preventDefault();
                smoothScrollToTop();
              }}
              className="btn-surface ripple-surface inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-4 py-1.5 text-sm font-semibold text-muted-foreground hover:border-primary hover:text-primary"
            >
              <span>العودة للأعلى</span>
              <ArrowUp className="h-4 w-4" />
            </a>
          </Reveal>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {nav.slice(1).map((n, i) => {
              const Icon = icons[n.to];
              if (!Icon) return null;
              return <SectionCardLink key={n.to} to={n.to} label={n.label} Icon={Icon} index={i} />;
            })}
          </div>
        </div>
      </section>

      <ChristmasTreeShowcase />
    </>
  );
}
