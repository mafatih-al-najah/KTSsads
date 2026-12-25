import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpLeft, BookOpen, Library, Send } from "lucide-react";
import heroStudyImg from "@/assets/images/hero_study_sanctuary_1795247764417.jpg";
import { usePointerTilt } from "@/components/MotionEffects";
import {
  EditorialCardRule,
  HeroConnectorAccents,
  HeroTypographyBlueprint,
  WinterFrostRim,
} from "@/components/WinterAtmosphere";
import { site } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";
import { createAnchorClickHandler, smoothScrollToTop } from "@/lib/smooth-scroll";

export function WelcomeHero() {
  const [imgFailed, setImgFailed] = useState(false);
  const safeTelegramChannel = sanitizeSafeUrl(site.telegramChannel, { allowRelative: false });
  const showcaseTilt = usePointerTilt<HTMLDivElement>(3.4, 8);

  return (
    <section
      className="relative px-4 pt-6 sm:px-6 sm:pt-12 lg:px-8"
      aria-labelledby="welcome-hero-heading"
    >
      <div className="relative mx-auto max-w-7xl">
        {/* Ambient morphing winter light accents (decorative only) */}
        <div
          aria-hidden="true"
          className="winter-morph-orb scroll-drift-accent -right-12 -top-10 h-56 w-56 bg-primary/14 blur-[80px]"
        />
        <div
          aria-hidden="true"
          className="winter-morph-orb scroll-drift-accent -bottom-10 -left-10 h-52 w-52 bg-accent/18 blur-[80px]"
        />

        <div className="studio-shell studio-glass winter-frost-rim relative z-10 overflow-hidden border border-border/80 shadow-glow">
          <HeroConnectorAccents variant="light" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(48rem_28rem_at_94%_8%,color-mix(in_oklab,var(--violet)_10%,transparent),transparent_65%),radial-gradient(38rem_24rem_at_8%_94%,color-mix(in_oklab,var(--lime)_11%,transparent),transparent_65%)]"
          />

          <div className="relative z-10 grid items-stretch lg:grid-cols-12">
            <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:col-span-7 lg:p-14 xl:p-16">
              <div className="relative">
                <HeroTypographyBlueprint />
                <div className="relative z-10">
                  <p className="rise text-xs font-semibold text-muted-foreground sm:text-sm">
                    بوابة الطالب التعليمية
                    <span aria-hidden="true" className="mx-2 text-border">
                      ·
                    </span>
                    السادس الإعدادي
                    <span aria-hidden="true" className="mx-2 text-border">
                      ·
                    </span>
                    المتميزون والمنهج العربي
                  </p>

                  <h1
                    id="welcome-hero-heading"
                    className="rise mt-5 font-display text-[clamp(2.2rem,4.3vw,3.7rem)] font-black leading-[1.18] text-balance text-foreground"
                    style={{ animationDelay: "60ms" }}
                  >
                    مرحباً بك في <span className="welcome-name">{site.name}</span>
                  </h1>

                  <EditorialCardRule className="max-w-xs" delayMs={140} />

                  <p
                    className="rise mt-5 max-w-xl text-base leading-[1.8] text-muted-foreground sm:text-lg"
                    style={{ animationDelay: "120ms" }}
                  >
                    منصّتك الدراسية الشاملة لطلبة السادس الإعدادي ومدارس المتميزين — تجمع الكتب
                    الرسمية، ملازم المدرسين، الفصول والواجبات، وأدلة القبول في مكان واحد منظّم وسهل
                    الوصول.
                  </p>
                </div>

                <div
                  className="rise mt-8 flex flex-wrap items-center gap-3.5 sm:gap-4"
                  style={{ animationDelay: "180ms" }}
                >
                  <a
                    href="#curricula"
                    data-tactile="true"
                    onClick={createAnchorClickHandler("curricula")}
                    className="btn-brand group whitespace-nowrap shrink-0 px-7 py-3.5 text-base shadow-glow"
                  >
                    <span>الانتقال إلى أقسام المناهج</span>
                    <ArrowDown className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
                  </a>

                  <Link
                    to="/books"
                    data-tactile="true"
                    onClick={smoothScrollToTop}
                    className="btn-surface ripple-surface group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-border bg-background/90 px-6 py-3 text-sm font-bold text-foreground shadow-sm hover:border-primary hover:text-primary"
                  >
                    <Library className="h-4 w-4 text-primary" />
                    <span>مكتبة الكتب</span>
                    <ArrowUpLeft className="arrow-nudge-diag h-3.5 w-3.5 text-primary/70" />
                  </Link>

                  {safeTelegramChannel && (
                    <a
                      href={safeTelegramChannel}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-tactile="true"
                      className="btn-surface ripple-surface inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-muted-foreground underline-offset-4 hover:bg-secondary/60 hover:text-primary hover:underline"
                    >
                      <Send className="h-4 w-4" />
                      <span>قناة التليجرام</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="relative p-4 pt-0 sm:p-6 sm:pt-0 lg:col-span-5 lg:p-6">
              <div
                ref={showcaseTilt.ref}
                onPointerMove={showcaseTilt.onPointerMove}
                onPointerLeave={showcaseTilt.onPointerLeave}
                className="tilt-surface tilt-sheen group studio-card-asym-a relative h-full min-h-[19rem] overflow-hidden border border-border/70 bg-brand shadow-sm sm:min-h-[24rem] lg:min-h-full"
              >
                <WinterFrostRim align="left" />
                <div
                  aria-hidden="true"
                  className="orbit-spin pointer-events-none absolute -right-24 -top-24 z-10 h-60 w-60 rounded-full border border-white/15"
                />
                {!imgFailed ? (
                  <img
                    src={heroStudyImg}
                    alt="بيئة دراسية منظمة لموقع مفاتيح النجاح"
                    decoding="async"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="hero-grid absolute inset-0 flex h-full w-full flex-col items-center justify-center p-8 text-center text-primary-foreground">
                    <BookOpen className="h-14 w-14 opacity-80" />
                    <p className="mt-3 font-display text-xl font-bold">{site.name}</p>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                />

                <div className="tilt-parallax-layer float-slow studio-card-asym-b absolute inset-x-4 bottom-4 z-20 flex items-center gap-3.5 border border-white/25 bg-black/55 p-3.5 text-white backdrop-blur-md sm:inset-x-5 sm:bottom-5 sm:p-4">
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full border border-white/50 bg-white/95 p-0.5 shadow-sm">
                    <img
                      src={site.logoUrl || "/favicon.png"}
                      alt={`شعار ${site.name}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-full object-cover"
                      onError={(e) => {
                        const el = e.currentTarget;
                        if (el.dataset["fallback"] === "done") return;
                        el.dataset["fallback"] = "done";
                        el.src = "/favicon.png";
                      }}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-extrabold">{site.name}</p>
                    <p className="line-clamp-2 text-xs leading-relaxed text-white/85 sm:text-sm">
                      {site.tagline}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
