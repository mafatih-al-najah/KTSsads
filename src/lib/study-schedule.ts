export type StudyTrackId = "arabic" | "excellence";

export interface StudyScheduleInput {
  track: StudyTrackId;
  selectedSubjects: string[];
  chaptersNote: string;
  startTime: string;
  endTime: string;
  targetDate: string;
  targetLabel?: string;
  restAndClasses: string;
}

export interface StudyDailyBlock {
  timeRange: string;
  label: string;
  kind: "study" | "break" | "review";
}

export interface StudyDayPlan {
  day: string;
  focus: string;
  note: string;
  isRest?: boolean;
}

export interface StudySchedulePlan {
  id: string;
  track: StudyTrackId;
  trackLabel: string;
  subjectsSummary: string;
  chaptersNote: string;
  dailyWindowLabel: string;
  dailyHours: number;
  targetLabel: string;
  daysRemaining: number | null;
  restAndClasses: string;
  dailyBlocks: StudyDailyBlock[];
  weeklyPlan: StudyDayPlan[];
  motivation: string;
  createdAt: number;
}

export interface StudySubjectOption {
  id: string;
  arabicLabel: string;
  excellenceLabel: string;
}

export const SCHEDULE_SUBJECT_OPTIONS: readonly StudySubjectOption[] = [
  { id: "islamic", arabicLabel: "التربية الإسلامية", excellenceLabel: "التربية الإسلامية" },
  {
    id: "arabic",
    arabicLabel: "اللغة العربية (القواعد والأدب)",
    excellenceLabel: "اللغة العربية (القواعد والأدب)",
  },
  { id: "english", arabicLabel: "اللغة الإنكليزية", excellenceLabel: "English" },
  { id: "physics", arabicLabel: "الفيزياء", excellenceLabel: "Physics (الفيزياء)" },
  { id: "chemistry", arabicLabel: "الكيمياء", excellenceLabel: "Chemistry (الكيمياء)" },
  { id: "biology", arabicLabel: "الأحياء", excellenceLabel: "Biology (الأحياء)" },
  { id: "math", arabicLabel: "الرياضيات", excellenceLabel: "Mathematics (الرياضيات)" },
  { id: "french", arabicLabel: "اللغة الفرنسية", excellenceLabel: "French (الفرنسي)" },
];

export const SCHEDULE_FENCE_TAG = "kts-schedule";

const ARABIC_DAYS = [
  "السبت",
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
] as const;

const MOTIVATIONAL_LINES = [
  "الاستمرار اليومي الهادئ يصنع المعدل العالي — خطوة ثابتة كل يوم تقرّبك من حلمك.",
  "لا تؤجّل فصل اليوم لغد؛ كل ساعة تركيز الآن توفر عليك يومين قبل الامتحان الوزاري.",
  "نجاح السادس العلمي يبدأ بجدول واقعي تلتزم به فعلياً لا بجدول مثالي يصعب تطبيقه.",
] as const;

function parseTimeToMinutes(raw: string, fallback: number): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!match) return fallback;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallback;
  }
  return h * 60 + m;
}

function formatMinutes12hArabic(total: number): string {
  const normalized = ((Math.round(total) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h24 >= 12 ? "م" : "ص";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function detectRestDay(restText: string): string | null {
  const normalized = restText.trim();
  if (!normalized) return null;
  for (const day of ARABIC_DAYS) {
    const bare = day.replace(/^ال/, "");
    if (normalized.includes(bare)) {
      return day;
    }
  }
  return null;
}

function computeDaysRemaining(targetDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate.trim())) return null;
  const target = new Date(`${targetDate.trim()}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  const days = Math.ceil(diffMs / 86_400_000);
  return days >= 0 ? days : null;
}

export function getSubjectDisplayLabel(id: string, track: StudyTrackId): string {
  const found = SCHEDULE_SUBJECT_OPTIONS.find((item) => item.id === id);
  if (!found) return id;
  return track === "excellence" ? found.excellenceLabel : found.arabicLabel;
}

export function buildStudySchedulePlan(input: StudyScheduleInput): StudySchedulePlan {
  const track: StudyTrackId = input.track === "excellence" ? "excellence" : "arabic";
  const trackLabel =
    track === "excellence" ? "منهج المتميزين / الإنكليزي" : "المنهج العربي (السادس العلمي)";

  const chosenIds =
    input.selectedSubjects.length > 0
      ? input.selectedSubjects
      : ["math", "physics", "chemistry", "biology", "arabic", "english", "islamic"];

  const subjectNames = chosenIds.map((id) => getSubjectDisplayLabel(id, track));
  const chaptersNote = input.chaptersNote.trim();

  const startMin = parseTimeToMinutes(input.startTime, 8 * 60);
  let endMin = parseTimeToMinutes(input.endTime, 20 * 60);
  if (endMin <= startMin + 90) {
    endMin = Math.min(23 * 60 + 30, startMin + 6 * 60);
  }
  const spanMin = endMin - startMin;
  const dailyHours = Math.max(1.5, Math.round((spanMin / 60) * 10) / 10);

  // Build balanced daily study blocks between startTime and endTime
  const dailyBlocks: StudyDailyBlock[] = [];
  if (spanMin >= 360) {
    const b1End = startMin + Math.round(spanMin * 0.22);
    const r1End = b1End + 20;
    const b2End = startMin + Math.round(spanMin * 0.48);
    const lunchEnd = b2End + Math.min(75, Math.round(spanMin * 0.1));
    const b3End = startMin + Math.round(spanMin * 0.78);
    const r2End = b3End + 20;
    const revStart = Math.max(r2End, endMin - Math.min(90, Math.round(spanMin * 0.16)));

    dailyBlocks.push(
      {
        timeRange: `${formatMinutes12hArabic(startMin)} – ${formatMinutes12hArabic(b1End)}`,
        label: "جلسة الفهم العميق (المادة العلمية الأساسية + قوانين)",
        kind: "study",
      },
      {
        timeRange: `${formatMinutes12hArabic(b1End)} – ${formatMinutes12hArabic(r1End)}`,
        label: "استراحة قصيرة وتجديد التركيز",
        kind: "break",
      },
      {
        timeRange: `${formatMinutes12hArabic(r1End)} – ${formatMinutes12hArabic(b2End)}`,
        label: "جلسة المسائل والتطبيقات الوزارية",
        kind: "study",
      },
      {
        timeRange: `${formatMinutes12hArabic(b2End)} – ${formatMinutes12hArabic(lunchEnd)}`,
        label: "استراحة غداء / صلاة / قيلولة خفيفة",
        kind: "break",
      },
      {
        timeRange: `${formatMinutes12hArabic(lunchEnd)} – ${formatMinutes12hArabic(b3End)}`,
        label: "مادة حفظية أو لغوية (تثبيت التعاريف والشرح)",
        kind: "study",
      },
      {
        timeRange: `${formatMinutes12hArabic(b3End)} – ${formatMinutes12hArabic(r2End)}`,
        label: "استراحة خفيفة وحركة بسيطة",
        kind: "break",
      },
      {
        timeRange: `${formatMinutes12hArabic(revStart)} – ${formatMinutes12hArabic(endMin)}`,
        label: "مراجعة سريعة + تلخيص أخطاء اليوم وتحضير للغد",
        kind: "review",
      },
    );
  } else {
    const mid = startMin + Math.round(spanMin * 0.42);
    const brkEnd = mid + 15;
    const revStart = Math.max(brkEnd + 30, endMin - 45);
    dailyBlocks.push(
      {
        timeRange: `${formatMinutes12hArabic(startMin)} – ${formatMinutes12hArabic(mid)}`,
        label: "جلسة المادة الأساسية (شرح + حل مسائل)",
        kind: "study",
      },
      {
        timeRange: `${formatMinutes12hArabic(mid)} – ${formatMinutes12hArabic(brkEnd)}`,
        label: "استراحة قصيرة",
        kind: "break",
      },
      {
        timeRange: `${formatMinutes12hArabic(brkEnd)} – ${formatMinutes12hArabic(revStart)}`,
        label: "جلسة المادة الثانية + تمارين وزارية",
        kind: "study",
      },
      {
        timeRange: `${formatMinutes12hArabic(revStart)} – ${formatMinutes12hArabic(endMin)}`,
        label: "مراجعة ختامية سريعة وتثبيت النقاط المهمة",
        kind: "review",
      },
    );
  }

  const restAndClasses = input.restAndClasses.trim();
  const explicitRestDay = detectRestDay(restAndClasses) ?? "الجمعة";
  const hasExplicitRestMention = /راحة|استراح|عطلة|فراغ|إجازة|اجازة/.test(restAndClasses);

  // Rotate subjects fairly across study days
  let cursor = 0;
  const pickNext = (): string => {
    const s = subjectNames[cursor % subjectNames.length] ?? subjectNames[0] ?? "الرياضيات";
    cursor += 1;
    return s;
  };

  const weeklyPlan: StudyDayPlan[] = ARABIC_DAYS.map((day) => {
    const isRest = day === explicitRestDay && (hasExplicitRestMention || day === "الجمعة");
    if (isRest) {
      return {
        day,
        focus: "مراجعة خفيفة لأخطاء الأسبوع وتعويض أي نقص",
        note: hasExplicitRestMention
          ? "يوم راحة جزئية مع تجديد النشاط"
          : "استراحة + اختبار ذاتي قصير",
        isRest: true,
      };
    }

    const first = pickNext();
    const second = subjectNames.length > 1 ? pickNext() : "";
    const third = subjectNames.length >= 4 && dailyHours >= 8 ? pickNext() : "";

    const focusParts = [first, second, third].filter(Boolean);
    const note =
      restAndClasses.length > 0 && /درس|خصوص|دوام|مدرسة|معهد/.test(restAndClasses)
        ? "نظّم وقت الدروس والدوام ضمن الاستراحة الوسطى"
        : "حل سؤالين وزاريين بعد إنهاء كل فقرة";

    return {
      day,
      focus: focusParts.join(" + "),
      note,
    };
  });

  const targetDateRaw = input.targetDate.trim();
  const targetLabel =
    input.targetLabel?.trim() ||
    (targetDateRaw ? `حتى ${targetDateRaw}` : "خطة مرنة لإتمام الفصول");
  const daysRemaining = computeDaysRemaining(targetDateRaw);
  const motivationIndex =
    (subjectNames.length + Math.round(dailyHours)) % MOTIVATIONAL_LINES.length;

  return {
    id: `sch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    track,
    trackLabel,
    subjectsSummary: subjectNames.join("، "),
    chaptersNote,
    dailyWindowLabel: `${formatMinutes12hArabic(startMin)} – ${formatMinutes12hArabic(endMin)}`,
    dailyHours,
    targetLabel,
    daysRemaining,
    restAndClasses,
    dailyBlocks,
    weeklyPlan,
    motivation: MOTIVATIONAL_LINES[motivationIndex] ?? MOTIVATIONAL_LINES[0],
    createdAt: Date.now(),
  };
}

export function serializeScheduleMessageContent(plan: StudySchedulePlan): string {
  return `\`\`\`${SCHEDULE_FENCE_TAG}\n${JSON.stringify(plan)}\n\`\`\``;
}

export function parseScheduleFromMessageContent(content: string): StudySchedulePlan | null {
  const trimmed = content.trim();
  const match = new RegExp(`^\`\`\`${SCHEDULE_FENCE_TAG}\\n([\\s\\S]+?)\\n\`\`\`$`).exec(trimmed);
  if (!match?.[1]) return null;
  try {
    const parsed = JSON.parse(match[1]) as Partial<StudySchedulePlan>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.trackLabel !== "string" ||
      !Array.isArray(parsed.dailyBlocks) ||
      !Array.isArray(parsed.weeklyPlan)
    ) {
      return null;
    }
    return parsed as StudySchedulePlan;
  } catch {
    return null;
  }
}

export function buildScheduleUserSummary(input: StudyScheduleInput): string {
  const trackText = input.track === "excellence" ? "متميزين / إنكليزي" : "المنهج العربي";
  const subjects = input.selectedSubjects
    .map((id) => getSubjectDisplayLabel(id, input.track))
    .join("، ");
  const parts = [
    `طلب إنشاء جدول دراسي:`,
    `- المسار: ${trackText}`,
    `- المواد: ${subjects || "جميع مواد السادس العلمي"}`,
    input.chaptersNote.trim() ? `- الفصول المطلوبة: ${input.chaptersNote.trim()}` : "",
    `- الوقت اليومي: ${input.startTime} إلى ${input.endTime}`,
    `- الموعد المستهدف: ${input.targetLabel?.trim() || input.targetDate || "غير محدد"}`,
    input.restAndClasses.trim() ? `- الراحة والدروس: ${input.restAndClasses.trim()}` : "",
  ].filter(Boolean);
  return parts.join("\n");
}

function readThemeColor(varName: string, fallback: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") return fallback;
  const val = window.getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return val || fallback;
}

function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length >= maxLines - 1) {
        current = word;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    const last = clipped[maxLines - 1] ?? "";
    clipped[maxLines - 1] = `${last.slice(0, Math.max(0, last.length - 1))}…`;
    return clipped;
  }
  return lines;
}

function drawChamferedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

/**
 * Pure client-side Canvas PNG generator inheriting active site CSS theme tokens.
 * Zero paid APIs, zero external image requests, crisp RTL Arabic typography.
 */
export async function renderStudySchedulePngDataUrl(plan: StudySchedulePlan): Promise<string> {
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 400)),
      ]);
    } catch {
      /* Proceed cleanly with system Arabic fallback font */
    }
  }

  const isDark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");

  const bg = readThemeColor("--background", isDark ? "#081224" : "#F3F8FE");
  const card = readThemeColor("--card", isDark ? "#101E36" : "#FFFFFF");
  const fg = readThemeColor("--foreground", isDark ? "#EFF6FF" : "#0B1B36");
  const muted = readThemeColor("--muted-foreground", isDark ? "#94A3B8" : "#475569");
  const primary = readThemeColor("--primary", isDark ? "#7FE8FF" : "#1E56B6");
  const primaryFg = readThemeColor("--primary-foreground", isDark ? "#081224" : "#FFFFFF");
  const accent = readThemeColor("--accent", "#7FE8FF");
  const border = readThemeColor("--border", isDark ? "#233654" : "#CBD5E1");

  const fontDisplay = `"Cairo", "Almarai", "IBM Plex Sans Arabic", system-ui, sans-serif`;
  const fontBody = `"IBM Plex Sans Arabic", "Almarai", "Tajawal", system-ui, sans-serif`;

  const W = 1200;
  const padX = 56;
  const innerW = W - padX * 2;
  const dailyRowH = 44;
  const weeklyRowH = 68;

  const dailySectionH = 56 + plan.dailyBlocks.length * dailyRowH;
  const weeklySectionH = 98 + plan.weeklyPlan.length * weeklyRowH;
  const headerH = 228;
  const footerH = 148;
  const H = 48 + headerH + 28 + dailySectionH + 28 + weeklySectionH + 28 + footerH + 40;

  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // Canvas background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative radial glows (theme-derived)
  const topGlow = ctx.createRadialGradient(W * 0.85, 110, 10, W * 0.85, 110, 520);
  topGlow.addColorStop(0, isDark ? "rgba(127, 232, 255, 0.16)" : "rgba(30, 86, 182, 0.12)");
  topGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  const botGlow = ctx.createRadialGradient(W * 0.15, H - 140, 10, W * 0.15, H - 140, 480);
  botGlow.addColorStop(0, isDark ? "rgba(127, 232, 255, 0.12)" : "rgba(127, 232, 255, 0.22)");
  botGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = botGlow;
  ctx.fillRect(0, 0, W, H);

  // Outer chamfered architectural frame
  drawChamferedRect(ctx, 24, 24, W - 48, H - 48, 28);
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header Banner Card
  let y = 48;
  drawChamferedRect(ctx, padX, y, innerW, headerH, 24);
  ctx.fillStyle = primary;
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 40, y + 18);
  ctx.lineTo(padX + innerW - 40, y + 18);
  ctx.stroke();
  ctx.restore();

  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  ctx.fillStyle = primaryFg;
  ctx.globalAlpha = 0.88;
  ctx.font = `700 18px ${fontBody}`;
  ctx.fillText(`منصة مفاتيح النجاح  ·  ${plan.trackLabel}`, W - padX - 40, y + 52);
  ctx.globalAlpha = 1;

  ctx.font = `900 40px ${fontDisplay}`;
  ctx.fillText("جدول الدراسة الأسبوعي المخصّص", W - padX - 40, y + 104);

  const metaLine = [
    `الوقت اليومي: ${plan.dailyWindowLabel} (${plan.dailyHours} ساعة تقريباً)`,
    `الهدف: ${plan.targetLabel}${plan.daysRemaining !== null ? ` (متبقي ${plan.daysRemaining} يوم)` : ""}`,
  ].join("   ·   ");
  ctx.font = `700 19px ${fontBody}`;
  ctx.globalAlpha = 0.94;
  ctx.fillText(metaLine, W - padX - 40, y + 156);
  ctx.globalAlpha = 0.84;
  ctx.font = `600 16px ${fontBody}`;
  const subLines = wrapArabicText(
    ctx,
    `المواد: ${plan.subjectsSummary}${plan.chaptersNote ? `  |  الفصول: ${plan.chaptersNote}` : ""}`,
    innerW - 80,
    1,
  );
  ctx.fillText(subLines[0] ?? "", W - padX - 40, y + 194);
  ctx.globalAlpha = 1;

  // Daily Time Blocks Section
  y += headerH + 28;
  drawChamferedRect(ctx, padX, y, innerW, dailySectionH, 20);
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.font = `800 22px ${fontDisplay}`;
  ctx.fillText("التوزيع اليومي للجلسات", W - padX - 28, y + 30);

  let rowY = y + 52;
  plan.dailyBlocks.forEach((blk, idx) => {
    if (idx > 0) {
      ctx.strokeStyle = border;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX + 24, rowY);
      ctx.lineTo(W - padX - 24, rowY);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (blk.kind === "break") {
      ctx.fillStyle = isDark ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.12)";
      ctx.fillRect(padX + 12, rowY + 2, innerW - 24, dailyRowH - 4);
    } else if (blk.kind === "review") {
      ctx.fillStyle = isDark ? "rgba(127,232,255,0.08)" : "rgba(30,86,182,0.06)";
      ctx.fillRect(padX + 12, rowY + 2, innerW - 24, dailyRowH - 4);
    }

    ctx.fillStyle = blk.kind === "break" ? muted : primary;
    ctx.font = `700 17px ${fontBody}`;
    ctx.textAlign = "right";
    ctx.fillText(blk.timeRange, W - padX - 30, rowY + dailyRowH / 2);

    ctx.fillStyle = blk.kind === "break" ? muted : fg;
    ctx.font = `600 18px ${fontBody}`;
    ctx.fillText(blk.label, W - padX - 255, rowY + dailyRowH / 2);

    rowY += dailyRowH;
  });

  // Weekly Plan Table
  y += dailySectionH + 28;
  drawChamferedRect(ctx, padX, y, innerW, weeklySectionH, 20);
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.font = `800 22px ${fontDisplay}`;
  ctx.textAlign = "right";
  ctx.fillText("خطة الأسبوع المقترحة", W - padX - 28, y + 32);

  // Table header row
  const thY = y + 54;
  ctx.fillStyle = isDark ? "rgba(127,232,255,0.14)" : "rgba(30,86,182,0.10)";
  ctx.fillRect(padX + 2, thY, innerW - 4, 42);
  ctx.fillStyle = fg;
  ctx.font = `800 17px ${fontDisplay}`;
  ctx.fillText("اليوم", W - padX - 28, thY + 21);
  ctx.fillText("المواد والتركيز اليومي", W - padX - 180, thY + 21);
  ctx.fillText("ملاحظة", W - padX - 730, thY + 21);

  let wy = thY + 44;
  plan.weeklyPlan.forEach((day, idx) => {
    if (idx % 2 === 1) {
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.025)";
      ctx.fillRect(padX + 2, wy, innerW - 4, weeklyRowH);
    }
    if (day.isRest) {
      ctx.fillStyle = isDark ? "rgba(127,232,255,0.08)" : "rgba(127,232,255,0.18)";
      ctx.fillRect(padX + 2, wy, innerW - 4, weeklyRowH);
    }

    ctx.strokeStyle = border;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX + 2, wy);
    ctx.lineTo(W - padX - 2, wy);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = day.isRest ? primary : fg;
    ctx.font = `800 19px ${fontDisplay}`;
    ctx.fillText(day.day, W - padX - 28, wy + weeklyRowH / 2);

    ctx.fillStyle = fg;
    ctx.font = `700 17px ${fontBody}`;
    const focusLines = wrapArabicText(ctx, day.focus, 520, 2);
    if (focusLines.length === 1) {
      ctx.fillText(focusLines[0] ?? "", W - padX - 180, wy + weeklyRowH / 2);
    } else {
      ctx.fillText(focusLines[0] ?? "", W - padX - 180, wy + weeklyRowH / 2 - 12);
      ctx.fillText(focusLines[1] ?? "", W - padX - 180, wy + weeklyRowH / 2 + 12);
    }

    ctx.fillStyle = muted;
    ctx.font = `600 15px ${fontBody}`;
    const noteLines = wrapArabicText(ctx, day.note, 340, 2);
    if (noteLines.length === 1) {
      ctx.fillText(noteLines[0] ?? "", W - padX - 730, wy + weeklyRowH / 2);
    } else {
      ctx.fillText(noteLines[0] ?? "", W - padX - 730, wy + weeklyRowH / 2 - 11);
      ctx.fillText(noteLines[1] ?? "", W - padX - 730, wy + weeklyRowH / 2 + 11);
    }

    wy += weeklyRowH;
  });

  // Footer Motivation Strip
  y += weeklySectionH + 28;
  drawChamferedRect(ctx, padX, y, innerW, footerH, 20);
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  ctx.fillStyle = fg;
  ctx.font = `800 22px ${fontDisplay}`;
  const motLines = wrapArabicText(ctx, plan.motivation, innerW - 96, 2);
  if (motLines.length === 1) {
    ctx.fillText(motLines[0] ?? "", W / 2, y + 54);
  } else {
    ctx.fillText(motLines[0] ?? "", W / 2, y + 42);
    ctx.fillText(motLines[1] ?? "", W / 2, y + 72);
  }

  ctx.fillStyle = muted;
  ctx.font = `700 16px ${fontBody}`;
  ctx.fillText(
    "قناة مفاتيح النجاح — @sad6ths  ·  بالتوفيق في امتحانات السادس العلمي",
    W / 2,
    y + 114,
  );

  return canvas.toDataURL("image/png");
}

export async function downloadStudySchedulePng(plan: StudySchedulePlan): Promise<void> {
  const dataUrl = await renderStudySchedulePngDataUrl(plan);
  const link = document.createElement("a");
  link.download = `mafateeh-study-schedule-${plan.track}-${new Date().toISOString().slice(0, 10)}.png`;
  link.href = dataUrl;
  link.click();
}
