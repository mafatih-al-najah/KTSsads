import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Clock, ExternalLink, Lightbulb, Link2 } from "lucide-react";
import { BackLink } from "@/components/NotesNav";
import { PartnerAccordion } from "@/components/PartnerAccordion";
import { meta, PageHero } from "@/components/SiteShell";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { partnersData } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";

export const Route = createFileRoute("/partners/study/sessions")({
  head: () => meta("قناة السشنات"),
  component: SessionsPartnerPage,
});

function AnimatedEmoji({ symbol, delay = 0 }: { symbol: string; delay?: number }) {
  return (
    <span
      aria-hidden="true"
      className="partner-emoji-float inline-block select-none"
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {symbol}
    </span>
  );
}

function SessionsPartnerPage() {
  const safeTelegramUrl = sanitizeSafeUrl(partnersData.sessions.telegramUrl, {
    allowRelative: false,
  });
  const safeWebsiteUrl = sanitizeSafeUrl(partnersData.sessions.websiteUrl, {
    allowRelative: false,
  });

  return (
    <>
      <PageHero
        title={partnersData.sessions.title}
        subtitle="مجتمع دراسي منتظم بنظام الشفتات لرفع التزامك وإنتاجيتك اليومية"
      />

      <div className="mx-auto max-w-4xl px-4 py-8">
        <BackLink to="/partners/study" label="العودة إلى القسم الدراسي" />

        <div className="studio-shell studio-glass group relative mb-8 overflow-hidden border border-border/80 p-6 shadow-sm sm:p-8">
          <WinterFrostRim align="center" />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
                {partnersData.sessions.title}
              </h2>
              <EditorialCardRule className="max-w-xs" />
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                {partnersData.sessions.summary}
              </p>
            </div>
            {safeTelegramUrl && (
              <a
                href={safeTelegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-tactile="true"
                className="btn-brand group/cta shrink-0 whitespace-nowrap text-sm"
              >
                انضم إلى قناة السشنات
                <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <PartnerAccordion title="فكرة القناة" icon={<Lightbulb className="h-5 w-5" />}>
            <div className="space-y-5 text-sm leading-8 text-foreground/90 sm:text-base">
              <p className="font-display text-lg font-extrabold text-foreground">
                <AnimatedEmoji symbol="📚" />{" "}
                {safeTelegramUrl ? (
                  <a
                    href={safeTelegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary/80"
                  >
                    قناة Study With Us
                  </a>
                ) : (
                  "قناة Study With Us"
                )}
              </p>

              <div className="space-y-1 font-semibold">
                <p>
                  قناة سشنات عادية؟ لا طبعًا … <AnimatedEmoji symbol="✨" delay={150} />
                </p>
                <p>
                  موقع سشنات عادي؟ لا وألف لا <AnimatedEmoji symbol="🙅‍♂️" delay={300} />
                </p>
              </div>

              <p className="text-muted-foreground">
                صار عدنا موقع يساعدكم بتسجيل الحضور بسرعة وسهولة، ومتابعة تقدمكم أول بأول، مع عرض
                جميع السشنات والإحصائيات المهمة حتى تراقبون مستواكم وتعرفون مدى تطوركم.
              </p>

              <p className="font-bold text-foreground">
                هنا نظام متكامل يساعدك تلتزم وتستمر يوم بعد يوم{" "}
                <AnimatedEmoji symbol="🔥" delay={200} />
              </p>

              <div className="space-y-2 border-y border-border/60 py-4">
                <p className="font-bold text-foreground">
                  <AnimatedEmoji symbol="⏰" delay={100} /> 3 شفتات يوميًا
                </p>
                <ul className="space-y-1.5 pr-2 text-muted-foreground">
                  <li>
                    <AnimatedEmoji symbol="☀️" delay={120} /> صباحي يبدأ بالخمسة
                  </li>
                  <li>
                    <AnimatedEmoji symbol="🌙" delay={240} /> مسائي يبدأ بالوحدة
                  </li>
                  <li>
                    <AnimatedEmoji symbol="🌙" delay={360} /> ليلي يبدأ بالتسعة
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <p className="font-bold text-foreground">
                  <AnimatedEmoji symbol="🔖" delay={180} /> كل شفت مدته 8 ساعات، يتضمن:
                </p>
                <ul className="space-y-1 pr-2 text-muted-foreground">
                  <li>
                    <AnimatedEmoji symbol="🔹" delay={100} /> جلسات دراسة مركزة
                  </li>
                  <li>
                    <AnimatedEmoji symbol="🔹" delay={260} /> استراحات منظمة ومحسوبة
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <p className="font-bold text-foreground">
                  <AnimatedEmoji symbol="📊" delay={140} /> متابعة فعلية لحضورك — بنهاية كل شفت
                  تستلم تقريرك الكامل:
                </p>
                <ul className="space-y-1 pr-2 text-muted-foreground">
                  <li>
                    <AnimatedEmoji symbol="✅" delay={80} /> عدد ساعات الدراسة
                  </li>
                  <li>
                    <AnimatedEmoji symbol="✅" delay={180} /> عدد السشنات المنجزة
                  </li>
                  <li>
                    <AnimatedEmoji symbol="✅" delay={280} /> وقت الاستراحة
                  </li>
                </ul>
              </div>

              <div className="space-y-1 font-semibold text-foreground/90">
                <p>
                  <AnimatedEmoji symbol="📅" delay={100} /> تقارير أسبوعية وشهرية
                </p>
                <p className="text-muted-foreground">
                  <AnimatedEmoji symbol="📈" delay={220} /> حتى تتابع تقدمك أول بأول
                </p>
              </div>

              <p className="font-bold text-primary">
                <AnimatedEmoji symbol="✨" delay={150} /> عبالكم خلصنا؟ أكيد لا!
              </p>

              <p className="text-muted-foreground">
                <AnimatedEmoji symbol="📊" delay={120} /> عدنا قسم خاص بالإحصائيات يحتوي على إجمالي
                وقت المذاكرة من أول يوم تنضم فيه، ويستمر بتسجيل ساعاتك تلقائيًا حتى تتابع تقدمك
                الحقيقي.
              </p>

              <p className="text-muted-foreground">
                <AnimatedEmoji symbol="🔥" delay={240} /> كذلك راح تلقى الـ Streak، ومتوسط الدراسة،
                وأفضل يوم دراسي إلك، بالإضافة إلى مجموعة كبيرة من الإحصائيات الأخرى المصممة حتى
                تحفزك، وتخليك أكثر التزامًا واستمرارية بتحقيق أهدافك الدراسية.
              </p>

              <p className="font-semibold text-foreground">
                <AnimatedEmoji symbol="🏆" delay={160} /> تكريم وتحفيز للطلاب الملتزمين — لأن
                الاستمرارية تستحق التقدير
              </p>

              <p className="text-muted-foreground">
                <AnimatedEmoji symbol="🎯" delay={200} /> هنا ما تدرس وحدك… تدرس ضمن مجتمع من الطلاب
                والطالبات عندهم نفس الهدف والطموح، ويشجعون بعضهم للوصول لأفضل النتائج.
              </p>

              <p className="font-semibold text-foreground">
                <AnimatedEmoji symbol="🤝" delay={140} /> تعالوا ويانا، وخلي نمشي بهالطريق إيد بإيد
                نحو التفوق والنجاح <AnimatedEmoji symbol="❤️" delay={300} />
              </p>

              <div className="flex flex-wrap items-center gap-4 border-t border-border/60 pt-4">
                {safeTelegramUrl && (
                  <a
                    href={safeTelegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary/80"
                  >
                    <AnimatedEmoji symbol="🔗" />
                    <span>قناة السشنات على تليكرام</span>
                  </a>
                )}
                {safeWebsiteUrl && (
                  <a
                    href={safeWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary/80"
                  >
                    <AnimatedEmoji symbol="🔗" delay={200} />
                    <span>موقع منصة السشنات الرسمي</span>
                  </a>
                )}
              </div>
            </div>
          </PartnerAccordion>

          <PartnerAccordion title="رابط القناة" icon={<Link2 className="h-5 w-5" />}>
            <div className="flex flex-wrap items-center gap-3">
              {safeWebsiteUrl && (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-tactile="true"
                  className="btn-brand text-sm"
                >
                  الدخول إلى موقع السشنات
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              {safeTelegramUrl && (
                <a
                  href={safeTelegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-tactile="true"
                  className="btn-surface group inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-secondary/70 px-5 py-2.5 text-sm font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  فتح قناة السشنات على تليكرام
                  <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
                </a>
              )}
            </div>
          </PartnerAccordion>

          <PartnerAccordion title="تقسيم السشنات (الوقت)" icon={<Clock className="h-5 w-5" />}>
            <div className="space-y-4 text-sm leading-relaxed sm:text-base">
              <p className="font-bold text-foreground">
                اقروا ويانا داخل{" "}
                {safeTelegramUrl ? (
                  <a
                    href={safeTelegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline decoration-primary/40 underline-offset-4"
                  >
                    قناة السشنات
                  </a>
                ) : (
                  "قناة السشنات"
                )}{" "}
                بنظام الشفتات
              </p>

              <div className="space-y-2.5 divide-y divide-border/60">
                {partnersData.sessions.shifts.map((shift, idx) => (
                  <div
                    key={shift.label}
                    className="flex flex-wrap items-center justify-between gap-2 pt-2.5 first:pt-0"
                  >
                    <span className="font-bold text-foreground">
                      <AnimatedEmoji symbol={shift.emoji} delay={idx * 140} /> {shift.label}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-sm font-semibold tabular-nums text-primary"
                    >
                      {shift.time}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-t border-border/60 pt-4 text-muted-foreground">
                <p>
                  <AnimatedEmoji symbol="📖" delay={100} /> = وقت الدراسة (90 دقيقة)
                </p>
                <p>
                  <AnimatedEmoji symbol="☕️" delay={240} /> = وقت الاستراحة (15 دقيقة)
                </p>
                <p className="pt-2 font-semibold text-foreground">
                  وكل شفت ينزل تقرير وكل أسبوع تقرير وكل شهر تقرير
                </p>
              </div>
            </div>
          </PartnerAccordion>
        </div>
      </div>
    </>
  );
}
