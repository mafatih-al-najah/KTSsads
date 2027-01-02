import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Download,
  GraduationCap,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { playWorkspaceTick } from "@/lib/action-sound";
import {
  buildStudySchedulePlan,
  downloadStudySchedulePng,
  SCHEDULE_SUBJECT_OPTIONS,
  type StudyScheduleInput,
  type StudySchedulePlan,
  type StudyTrackId,
} from "@/lib/study-schedule";

const TOTAL_STEPS = 5;

const TIME_PRESETS = [
  { label: "8:00 ص – 8:00 م", start: "08:00", end: "20:00" },
  { label: "6:00 ص – 6:00 م", start: "06:00", end: "18:00" },
  { label: "2:00 م – 10:00 م", start: "14:00", end: "22:00" },
] as const;

const REST_PRESETS = ["الجمعة راحة", "دوام صباحي حتى 1 ظهراً", "دروس خصوصية مساءً"] as const;

export function StudyScheduleWizard({
  onCancel,
  onGenerate,
}: {
  onCancel: () => void;
  onGenerate: (input: StudyScheduleInput, plan: StudySchedulePlan) => void;
}) {
  const [step, setStep] = useState(1);
  const [track, setTrack] = useState<StudyTrackId>("arabic");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([
    "math",
    "physics",
    "chemistry",
    "biology",
    "arabic",
    "english",
    "islamic",
  ]);
  const [chaptersNote, setChaptersNote] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("20:00");
  const [targetDate, setTargetDate] = useState("");
  const [targetLabel, setTargetLabel] = useState("");
  const [restAndClasses, setRestAndClasses] = useState("الجمعة راحة");

  const toggleSubject = (id: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = () => {
    const input: StudyScheduleInput = {
      track,
      selectedSubjects,
      chaptersNote,
      startTime,
      endTime,
      targetDate,
      targetLabel,
      restAndClasses,
    };
    const plan = buildStudySchedulePlan(input);
    playWorkspaceTick("export");
    onGenerate(input, plan);
  };

  return (
    <div
      dir="rtl"
      data-testid="study-schedule-wizard"
      className="ai-bubble-in diamond-frame-card diamond-frame-card-sm mx-auto w-full max-w-2xl border border-primary/40 bg-card/95 p-4 text-right shadow-glow sm:p-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border/70 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-base font-black text-foreground">إنشاء جدول دراسي</h3>
            <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
              الخطوة {step} من {TOTAL_STEPS}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="إلغاء إنشاء الجدول"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Step progress bar */}
      <div aria-hidden="true" className="mt-3 flex gap-1.5">
        {Array.from({ length: TOTAL_STEPS }, (_, idx) => (
          <span
            key={idx}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              idx + 1 <= step ? "bg-primary" : "bg-border/70"
            }`}
          />
        ))}
      </div>

      {/* Step Body */}
      <div className="mt-4 min-h-[9.5rem]">
        {step === 1 && (
          <div className="space-y-3" data-testid="schedule-step-1">
            <p className="font-display text-sm font-extrabold text-foreground">
              1) اختر المسار الدراسي
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                data-testid="schedule-track-arabic"
                aria-pressed={track === "arabic"}
                onClick={() => setTrack("arabic")}
                className={`flex min-h-16 flex-col items-start justify-center rounded-2xl border p-4 text-right transition ${
                  track === "arabic"
                    ? "border-primary bg-primary/12 text-foreground shadow-sm"
                    : "border-border/80 bg-background/80 text-muted-foreground hover:border-primary/50"
                }`}
              >
                <span className="font-display text-sm font-black text-foreground">
                  المنهج العربي
                </span>
                <span className="mt-0.5 text-xs text-muted-foreground">
                  السادس العلمي — المدارس الاعتيادية
                </span>
              </button>

              <button
                type="button"
                data-testid="schedule-track-excellence"
                aria-pressed={track === "excellence"}
                onClick={() => setTrack("excellence")}
                className={`flex min-h-16 flex-col items-start justify-center rounded-2xl border p-4 text-right transition ${
                  track === "excellence"
                    ? "border-primary bg-primary/12 text-foreground shadow-sm"
                    : "border-border/80 bg-background/80 text-muted-foreground hover:border-primary/50"
                }`}
              >
                <span className="font-display text-sm font-black text-foreground">
                  منهج المتميزين (إنكليزي)
                </span>
                <span className="mt-0.5 text-xs text-muted-foreground">
                  مدارس المتميزين والمتفوقين
                </span>
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3" data-testid="schedule-step-2">
            <p className="font-display text-sm font-extrabold text-foreground">
              2) المواد والفصول المطلوبة
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SCHEDULE_SUBJECT_OPTIONS.map((subj) => {
                const active = selectedSubjects.includes(subj.id);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSubject(subj.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border/80 bg-background/85 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    }`}
                  >
                    {track === "excellence" ? subj.excellenceLabel : subj.arabicLabel}
                  </button>
                );
              })}
            </div>
            <textarea
              rows={2}
              value={chaptersNote}
              onChange={(e) => setChaptersNote(e.target.value)}
              placeholder="مثال: الفيزياء الفصل 1-3، الرياضيات الفصل 1-2، الكيمياء الفصل 1-4..."
              aria-label="الفصول المطلوبة"
              className="w-full resize-none rounded-2xl border border-border/80 bg-background/90 px-3.5 py-2.5 text-xs font-medium text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none sm:text-sm"
            />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3" data-testid="schedule-step-3">
            <p className="font-display text-sm font-extrabold text-foreground">
              3) وقت بداية ونهاية الدراسة اليومي
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-bold text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  وقت البداية
                </span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-background/90 px-3 py-2 text-sm font-bold text-foreground tabular-nums focus:border-primary focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  وقت النهاية
                </span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-background/90 px-3 py-2 text-sm font-bold text-foreground tabular-nums focus:border-primary focus:outline-none"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TIME_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setStartTime(preset.start);
                    setEndTime(preset.end);
                  }}
                  className="rounded-xl border border-border/80 bg-background/85 px-2.5 py-1 text-[11px] font-bold text-muted-foreground transition hover:border-primary hover:text-primary"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3" data-testid="schedule-step-4">
            <p className="font-display text-sm font-extrabold text-foreground">
              4) الموعد المستهدف لإنهاء المنهج
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-bold text-muted-foreground">
                <span>اختيار تاريخ (اختياري)</span>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-background/90 px-3 py-2 text-sm font-bold text-foreground tabular-nums focus:border-primary focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-muted-foreground">
                <span>أو اكتب الموعد باختصار</span>
                <input
                  type="text"
                  value={targetLabel}
                  onChange={(e) => setTargetLabel(e.target.value)}
                  placeholder="مثلاً: قبل 1/2 أو نهاية الشهر"
                  className="w-full rounded-xl border border-border/80 bg-background/90 px-3 py-2 text-sm font-medium text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3" data-testid="schedule-step-5">
            <p className="font-display text-sm font-extrabold text-foreground">
              5) أيام الراحة أو أوقات الدروس الخصوصية / الدوام (اختياري)
            </p>
            <textarea
              rows={2}
              value={restAndClasses}
              onChange={(e) => setRestAndClasses(e.target.value)}
              placeholder="مثال: الجمعة راحة، دروس الفيزياء الثلاثاء والخميس الساعة 5 مساءً..."
              aria-label="أيام الراحة والدروس الخصوصية"
              className="w-full resize-none rounded-2xl border border-border/80 bg-background/90 px-3.5 py-2.5 text-xs font-medium text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none sm:text-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {REST_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setRestAndClasses((prev) =>
                      prev.includes(preset)
                        ? prev
                        : prev.trim()
                          ? `${prev.trim()}، ${preset}`
                          : preset,
                    )
                  }
                  className="rounded-xl border border-border/80 bg-background/85 px-2.5 py-1 text-[11px] font-bold text-muted-foreground transition hover:border-primary hover:text-primary"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
        <button
          type="button"
          onClick={() => (step === 1 ? onCancel() : setStep((s) => s - 1))}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border/80 bg-background/90 px-4 text-xs font-bold text-foreground transition hover:border-primary hover:text-primary"
        >
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{step === 1 ? "إلغاء" : "السابق"}</span>
        </button>

        {step < TOTAL_STEPS ? (
          <button
            type="button"
            data-testid="schedule-next-btn"
            disabled={step === 2 && selectedSubjects.length === 0}
            onClick={() => {
              playWorkspaceTick("tool");
              setStep((s) => s + 1);
            }}
            className="btn-brand inline-flex h-10 items-center gap-1.5 !rounded-xl !px-5 text-xs font-extrabold disabled:opacity-45"
          >
            <span>التالي</span>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            data-testid="schedule-generate-btn"
            onClick={handleSubmit}
            className="btn-brand inline-flex h-10 items-center gap-1.5 !rounded-xl !px-5 text-xs font-extrabold shadow-glow"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>إنشاء الجدول</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function StudyScheduleCard({ plan }: { plan: StudySchedulePlan }) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadStudySchedulePng(plan);
      playWorkspaceTick("export");
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2400);
    } catch {
      /* Ignore restricted download contexts */
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      dir="rtl"
      data-testid="study-schedule-card"
      className="space-y-3.5 rounded-2xl border border-primary/35 bg-card p-3.5 shadow-sm sm:p-5"
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-primary px-4 py-3.5 text-primary-foreground">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold opacity-90">
            <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{plan.trackLabel}</span>
          </div>
          <h4 className="mt-1 font-display text-base font-black sm:text-lg">
            جدول الدراسة الأسبوعي المخصّص
          </h4>
          <p className="mt-1 text-xs font-semibold opacity-90 tabular-nums">
            {plan.dailyWindowLabel} ({plan.dailyHours} ساعة تقريباً) · {plan.targetLabel}
            {plan.daysRemaining !== null ? ` (متبقي ${plan.daysRemaining} يوم)` : ""}
          </p>
        </div>

        <button
          type="button"
          data-testid="download-schedule-png-btn"
          disabled={downloading}
          onClick={() => void handleDownload()}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-background px-3.5 text-xs font-extrabold text-foreground shadow-sm transition hover:bg-background/90 disabled:opacity-60"
        >
          {downloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : downloaded ? (
            <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          )}
          <span>{downloaded ? "تم تحميل الصورة" : "تحميل الجدول كصورة (PNG)"}</span>
        </button>
      </div>

      {/* Subjects & Chapters Summary */}
      <div className="text-xs leading-relaxed text-muted-foreground">
        <strong className="font-extrabold text-foreground">المواد:</strong> {plan.subjectsSummary}
        {plan.chaptersNote ? (
          <>
            <span className="mx-1.5 text-border">·</span>
            <strong className="font-extrabold text-foreground">الفصول:</strong> {plan.chaptersNote}
          </>
        ) : null}
        {plan.restAndClasses ? (
          <>
            <span className="mx-1.5 text-border">·</span>
            <strong className="font-extrabold text-foreground">الراحة والدروس:</strong>{" "}
            {plan.restAndClasses}
          </>
        ) : null}
      </div>

      {/* Daily Time Blocks */}
      <div className="overflow-hidden rounded-xl border border-border/80">
        <div className="border-b border-border/70 bg-primary/10 px-3 py-2 font-display text-xs font-black text-foreground">
          التوزيع اليومي للجلسات
        </div>
        <div className="divide-y divide-border/60">
          {plan.dailyBlocks.map((blk, idx) => (
            <div
              key={`${blk.timeRange}-${idx}`}
              className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs ${
                blk.kind === "break"
                  ? "bg-muted/35 text-muted-foreground"
                  : blk.kind === "review"
                    ? "bg-primary/5 text-foreground"
                    : "text-foreground"
              }`}
            >
              <span className="font-bold text-primary tabular-nums">{blk.timeRange}</span>
              <span className="font-semibold">{blk.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Plan Table */}
      <div className="overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full border-collapse text-right text-xs">
          <thead>
            <tr className="border-b border-border/75 bg-primary/10 text-foreground">
              <th scope="col" className="whitespace-nowrap px-3 py-2 font-display font-black">
                اليوم
              </th>
              <th scope="col" className="px-3 py-2 font-display font-black">
                المواد والتركيز اليومي
              </th>
              <th scope="col" className="px-3 py-2 font-display font-black">
                ملاحظة
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {plan.weeklyPlan.map((row, idx) => (
              <tr
                key={row.day}
                className={
                  row.isRest
                    ? "bg-accent/15 text-foreground"
                    : idx % 2 === 1
                      ? "bg-muted/30"
                      : "bg-transparent"
                }
              >
                <td className="whitespace-nowrap px-3 py-2.5 font-display font-extrabold text-foreground">
                  {row.day}
                </td>
                <td className="px-3 py-2.5 font-bold text-foreground/95">{row.focus}</td>
                <td className="px-3 py-2.5 font-medium text-muted-foreground">{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Motivational Footer */}
      <div className="rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-center text-xs font-bold leading-relaxed text-foreground">
        {plan.motivation}
      </div>
    </div>
  );
}
