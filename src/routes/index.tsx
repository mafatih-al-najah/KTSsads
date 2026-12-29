import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUp,
  BarChart3,
  BookMarked,
  BookOpen,
  FileCheck2,
  GraduationCap,
  Handshake,
  Info,
  Library,
  Lightbulb,
  MessageSquarePlus,
  PenTool,
  Phone,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { EditorialMarquee } from "@/components/EditorialMarquee";
import { useGeometricGate } from "@/components/GeometricGate";
import { Reveal, usePointerTilt, useScrollReveal } from "@/components/MotionEffects";
import { meta, nav } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { WelcomeHero } from "@/components/WelcomeHero";
import { WelcomeOverlay } from "@/components/WelcomeOverlay";
import {
  EditorialCardRule,
  HeadingBlueprintBackdrop,
  HeroConnectorAccents,
  StudioDivider,
  WinterFrostRim,
} from "@/components/WinterAtmosphere";
import { smoothScrollToId, smoothScrollToTop } from "@/lib/smooth-scroll";
import {
  consumePendingWelcomeReopen,
  shouldShowWelcomeOnHomeMount,
  subscribeReopenWelcomeOverlay,
} from "@/lib/welcome-overlay";

export const Route = createFileRoute("/")({
  head: () => meta("الرئيسية"),
  component: Index,
});

const icons: Record<string, LucideIcon> = {
  "/notes": BookOpen,
  "/books": Library,
  "/partners/study/ministerial": BookMarked,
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
  className = "",
}: {
  to: (typeof nav)[number]["to"];
  label: string;
  Icon: LucideIcon;
  index: number;
  className?: string;
}) {
  const delayMs = (index % 3) * 75;
  const {
    ref,
    revealClassName,
    "data-reveal-state": dataRevealState,
    "data-revealed": dataRevealed,
    revealStyle,
  } = useScrollReveal<HTMLAnchorElement>({ delayMs });

  return (
    <Link
      ref={ref}
      to={to}
      data-tactile="true"
      data-reveal-state={dataRevealState}
      data-revealed={dataRevealed}
      onClick={smoothScrollToTop}
      style={{
        animationDelay: `${index * 45}ms`,
        ...revealStyle,
      }}
      className={`diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[11rem] flex-col items-start justify-between gap-5 border border-border/80 p-5 text-right shadow-sm sm:min-h-[12.25rem] sm:p-6 ${className} ${revealClassName}`.trim()}
    >
      <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
      <div className="flex w-full items-center justify-between gap-3">
        <SoftDiamondBadge variant="brand" size="lg">
          <Icon className="h-5 w-5" />
        </SoftDiamondBadge>
        <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-65 group-hover:text-primary group-hover:opacity-100" />
      </div>
      <div className="w-full min-w-0">
        <span className="block font-display text-base font-extrabold leading-snug text-balance text-foreground transition-colors group-hover:text-primary sm:text-lg">
          {label}
        </span>
        <EditorialCardRule className="mt-2.5 max-w-[7.5rem]" delayMs={delayMs + 45} />
      </div>
    </Link>
  );
}

function FeaturedCurriculumCard({
  id,
  silhouette,
  rimAlign,
  delayMs,
  icon,
  title,
  description,
  actions,
}: {
  id: string;
  silhouette: string;
  rimAlign: "right" | "center" | "left";
  delayMs: number;
  icon: ReactNode;
  title: string;
  description: string;
  actions: ReactNode;
}) {
  const reveal = useScrollReveal<HTMLElement>({ delayMs });
  const tilt = usePointerTilt<HTMLElement>(2.5, 5);

  return (
    <article
      id={id}
      ref={(node) => {
        reveal.ref.current = node;
        tilt.ref.current = node;
      }}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      data-reveal-state={reveal["data-reveal-state"]}
      data-revealed={reveal["data-revealed"]}
      style={{
        animationDelay: `${delayMs}ms`,
        ...reveal.revealStyle,
      }}
      className={`diamond-frame-card card-lift card-glow tilt-surface tilt-sheen rise studio-glass ${silhouette} group relative z-10 flex scroll-mt-6 flex-col justify-between border border-border/80 p-7 shadow-sm ${reveal.revealClassName}`.trim()}
    >
      <WinterFrostRim align={rimAlign} />
      <div>
        <div className="flex items-center gap-3.5">
          <SoftDiamondBadge variant="brand" size="lg" className="tilt-parallax-layer">
            {icon}
          </SoftDiamondBadge>
          <h3 className="font-display text-xl font-extrabold">{title}</h3>
        </div>
        <EditorialCardRule delayMs={delayMs + 80} />
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2.5">{actions}</div>
    </article>
  );
}

const LazyStudyWorkspaceModal = lazy(() => import("@/components/StudyWorkspaceModal"));
const LazyMinisterialModal = lazy(() => import("@/components/MinisterialModal"));

function MinisterialEntryCard({ onOpen }: { onOpen: () => void }) {
  const reveal = useScrollReveal<HTMLButtonElement>({ delayMs: 40 });

  return (
    <button
      ref={reveal.ref}
      type="button"
      data-testid="ministerial-entry-card"
      data-tactile="true"
      data-card-trace="true"
      data-reveal-state={reveal["data-reveal-state"]}
      data-revealed={reveal["data-revealed"]}
      onClick={onOpen}
      style={reveal.revealStyle}
      className={`diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[11.5rem] w-full flex-col items-start justify-between gap-4 border border-border/80 p-5 text-right shadow-sm sm:min-h-[12.25rem] sm:p-6 ${reveal.revealClassName}`.trim()}
    >
      <WinterFrostRim align="right" />
      <div className="flex w-full items-center justify-between gap-3">
        <SoftDiamondBadge variant="brand" size="lg">
          <FileCheck2 className="h-5 w-5" aria-hidden="true" />
        </SoftDiamondBadge>
        <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-65 group-hover:text-primary group-hover:opacity-100" />
      </div>
      <div className="w-full min-w-0">
        <h3
          data-card-title
          className="font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg"
        >
          الوزاريات
        </h3>
        <EditorialCardRule className="mt-2.5 max-w-[7.5rem]" delayMs={60} />
        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
          دليل من أي سنة تقرأ الوزاريات والانتقال المباشر لقنوات الوزاريات
        </p>
      </div>
    </button>
  );
}

function StudyWorkspaceEntryCard({ onOpen }: { onOpen: () => void }) {
  const reveal = useScrollReveal<HTMLButtonElement>({ delayMs: 80 });

  return (
    <button
      ref={reveal.ref}
      type="button"
      data-testid="study-workspace-card"
      data-tactile="true"
      data-card-trace="true"
      data-reveal-state={reveal["data-reveal-state"]}
      data-revealed={reveal["data-revealed"]}
      onClick={onOpen}
      style={reveal.revealStyle}
      className={`diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[11.5rem] w-full max-w-sm flex-col items-start justify-between gap-4 border border-border/80 p-5 text-right shadow-sm sm:min-h-[12.25rem] sm:p-6 ${reveal.revealClassName}`.trim()}
    >
      <WinterFrostRim align="center" />
      <div className="flex w-full items-center justify-between gap-3">
        <SoftDiamondBadge variant="brand" size="lg">
          <PenTool className="h-5 w-5" aria-hidden="true" />
        </SoftDiamondBadge>
        <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-65 group-hover:text-primary group-hover:opacity-100" />
      </div>
      <div className="w-full min-w-0">
        <h3
          data-card-title
          className="font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg"
        >
          السبورة والملاحظات
        </h3>
        <EditorialCardRule className="mt-2.5 max-w-[7.5rem]" delayMs={100} />
        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
          رسم هندسي حر وبطاقات ملاحظات محفوظة محلياً
        </p>
      </div>
    </button>
  );
}

function StudyAssistantEntryCard() {
  const reveal = useScrollReveal<HTMLAnchorElement>({ delayMs: 130 });

  return (
    <Link
      ref={reveal.ref}
      to="/ai"
      data-testid="study-assistant-card"
      data-tactile="true"
      data-card-trace="true"
      data-reveal-state={reveal["data-reveal-state"]}
      data-revealed={reveal["data-revealed"]}
      onClick={smoothScrollToTop}
      style={reveal.revealStyle}
      className={`diamond-frame-card card-lift card-glow rise studio-glass studio-squircle group relative flex min-h-[11.5rem] w-full flex-col items-start justify-between gap-4 border border-border/80 p-5 text-right shadow-sm sm:min-h-[12.25rem] sm:p-6 ${reveal.revealClassName}`.trim()}
    >
      <WinterFrostRim align="center" />
      <div className="flex w-full items-center justify-between gap-3">
        <SoftDiamondBadge variant="brand" size="lg">
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </SoftDiamondBadge>
        <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0 text-muted-foreground opacity-65 group-hover:text-primary group-hover:opacity-100" />
      </div>
      <div className="w-full min-w-0">
        <h3
          data-card-title
          className="font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg"
        >
          المساعد الدراسي الذكي
        </h3>
        <EditorialCardRule className="mt-2.5 max-w-[7.5rem]" delayMs={140} />
        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
          شرح قوانين ومسائل السادس بالصورة والنص ودليل الملازم والكتب
        </p>
      </div>
    </Link>
  );
}

function Index() {
  const { triggerGate } = useGeometricGate();
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceMounted, setWorkspaceMounted] = useState(false);
  const [ministerialOpen, setMinisterialOpen] = useState(false);
  const [ministerialMounted, setMinisterialMounted] = useState(false);
  const [showWelcome, setShowWelcome] = useState(() => shouldShowWelcomeOnHomeMount());

  const openWorkspace = () => {
    triggerGate({
      title: "السبورة والملاحظات",
      direction: "enter",
      scrollTop: false,
      onSwap: () => {
        setWorkspaceMounted(true);
        setWorkspaceOpen(true);
      },
    });
  };

  const openMinisterial = () => {
    setMinisterialMounted(true);
    setMinisterialOpen(true);
  };

  useEffect(() => {
    if (consumePendingWelcomeReopen()) {
      setShowWelcome(true);
    }
    return subscribeReopenWelcomeOverlay(() => {
      consumePendingWelcomeReopen();
      setShowWelcome(true);
    });
  }, []);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      smoothScrollToId(hash);
    }
  }, []);

  return (
    <>
      <WelcomeOverlay open={showWelcome} onDismissed={() => setShowWelcome(false)} />

      <WelcomeHero />

      <EditorialMarquee className="mt-6 sm:mt-8" />

      <section
        id="curricula"
        className="relative mx-auto max-w-7xl scroll-mt-6 px-4 py-12 sm:px-6 md:py-18 lg:px-8"
      >
        <div
          aria-hidden="true"
          className="winter-morph-orb scroll-drift-accent -right-14 top-6 h-48 w-48 bg-primary/10 blur-[80px]"
        />
        <HeroConnectorAccents variant="light" />

        <Reveal className="relative z-10 mx-auto max-w-2xl text-center">
          <HeadingBlueprintBackdrop />
          <div className="relative z-10">
            <p className="text-xs font-semibold text-primary sm:text-sm">المسارات الدراسية</p>
            <h2 className="mt-2 font-display text-2xl font-black text-balance sm:text-3xl md:text-4xl">
              أقسام المناهج <span className="text-gradient">والكتب الدراسية</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              اختر مسارك الدراسي للوصول المباشر إلى الملازم، الكتب الرسمية، والكتب المؤشرة المعتمدة
            </p>
          </div>
        </Reveal>

        <div className="relative z-10 mt-10 grid grid-cols-1 gap-6 md:mt-14 lg:grid-cols-3">
          <FeaturedCurriculumCard
            id="excellence-curriculum"
            silhouette="studio-card-asym-a"
            rimAlign="right"
            delayMs={0}
            icon={<GraduationCap className="h-5 w-5" />}
            title="منهج المتميزين"
            description="ملازم الأساتذة المعتمدين باللغة الإنجليزية والفرنسية بالإضافة إلى الكتب الرسمية لمدارس المتميزين."
            actions={
              <>
                <Link
                  to="/notes/$track"
                  params={{ track: "teachers" }}
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-brand group whitespace-nowrap !rounded-2xl !px-4 !py-2.5 text-sm"
                >
                  <span>ملازم المتميزين</span>
                  <ArrowLeft className="arrow-nudge h-4 w-4" />
                </Link>
                <Link
                  to="/books/excellence"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface ripple-surface inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-2xl border border-border bg-background/90 px-4 py-2 text-sm font-bold text-foreground hover:border-primary hover:text-primary"
                >
                  كتب المتميزين
                </Link>
              </>
            }
          />

          <FeaturedCurriculumCard
            id="arabic-curriculum"
            silhouette="studio-squircle"
            rimAlign="center"
            delayMs={95}
            icon={<BookOpen className="h-5 w-5" />}
            title="المنهج العربي"
            description="جميع مواد السادس العلمي للمنهج العربي مرتبة حسب المدرس والفصول والوزاريات والواجبات."
            actions={
              <>
                <Link
                  to="/notes/$track"
                  params={{ track: "arabic" }}
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-brand group whitespace-nowrap !rounded-2xl !px-4 !py-2.5 text-sm"
                >
                  <span>ملازم المنهج العربي</span>
                  <ArrowLeft className="arrow-nudge h-4 w-4" />
                </Link>
                <Link
                  to="/books/arabic"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface ripple-surface inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-2xl border border-border bg-background/90 px-4 py-2 text-sm font-bold text-foreground hover:border-primary hover:text-primary"
                >
                  كتب المنهج العربي
                </Link>
              </>
            }
          />

          <FeaturedCurriculumCard
            id="books-curriculum"
            silhouette="studio-card-asym-b"
            rimAlign="left"
            delayMs={190}
            icon={<BookMarked className="h-5 w-5" />}
            title="الكتب الرسمية والملازم"
            description="استعراض وتحميل مباشر للكتب المنهجية الرسمية والمؤشّرات المعتمدة لكلا المسارين."
            actions={
              <>
                <Link
                  to="/books"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-brand group whitespace-nowrap !rounded-2xl !px-4 !py-2.5 text-sm"
                >
                  <span>مكتبة الكتب</span>
                  <ArrowLeft className="arrow-nudge h-4 w-4" />
                </Link>
                <Link
                  to="/notes"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface ripple-surface inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-2xl border border-border bg-background/90 px-4 py-2 text-sm font-bold text-foreground hover:border-primary hover:text-primary"
                >
                  كافة الملازم
                </Link>
              </>
            }
          />
        </div>
      </section>

      <StudioDivider />

      <section
        id="all-sections"
        className="relative mx-auto max-w-7xl scroll-mt-6 px-4 py-12 sm:px-6 md:py-16 lg:px-8"
      >
        <Reveal className="relative mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="relative">
            <HeadingBlueprintBackdrop className="-inset-x-4 -inset-y-3" />
            <div className="relative z-10">
              <p className="text-xs font-semibold text-primary sm:text-sm">خريطة المنصة</p>
              <h3 className="mt-1 font-display text-2xl font-black sm:text-3xl">
                كل ما تحتاجه <span className="text-gradient">في مكان واحد</span>
              </h3>
            </div>
          </div>
          <a
            href="#welcome-hero-heading"
            data-tactile="true"
            onClick={(e) => {
              e.preventDefault();
              smoothScrollToTop();
            }}
            className="btn-surface ripple-surface relative z-10 inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card/90 px-4 py-1.5 text-sm font-semibold text-muted-foreground hover:border-primary hover:text-primary"
          >
            <span>العودة للأعلى</span>
            <ArrowUp className="h-4 w-4" />
          </a>
        </Reveal>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3">
          {nav.slice(1).map((n, i, list) => {
            const Icon = icons[n.to];
            if (!Icon) return null;
            return (
              <SectionCardLink
                key={n.to}
                to={n.to}
                label={n.label}
                Icon={Icon}
                index={i}
                className={list.length % 3 === 1 && i === list.length - 1 ? "lg:col-start-2" : ""}
              />
            );
          })}
        </div>

        <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
          <MinisterialEntryCard onOpen={openMinisterial} />
          <StudyWorkspaceEntryCard onOpen={openWorkspace} />
          <StudyAssistantEntryCard />
        </div>
      </section>

      {ministerialMounted && (
        <Suspense fallback={null}>
          <LazyMinisterialModal open={ministerialOpen} onOpenChange={setMinisterialOpen} />
        </Suspense>
      )}

      {workspaceMounted && (
        <Suspense fallback={null}>
          <LazyStudyWorkspaceModal open={workspaceOpen} onOpenChange={setWorkspaceOpen} />
        </Suspense>
      )}
    </>
  );
}
