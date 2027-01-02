import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
} from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  Eraser,
  GraduationCap,
  ImagePlus,
  Loader2,
  Maximize2,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  SendHorizontal,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PalettePicker, SoundToggle, ThemeToggle } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { StudyScheduleCard, StudyScheduleWizard } from "@/components/StudyScheduleWizard";
import { WinterFrostRim } from "@/components/WinterAtmosphere";
import { playWorkspaceTick } from "@/lib/action-sound";
import { smoothScrollToTop } from "@/lib/smooth-scroll";
import {
  clearAllAssistantSessions,
  compressImageForStudyAssistant,
  createAssistantMessageId,
  createAssistantSessionId,
  deriveSessionTitle,
  parseInlineSegments,
  parseMessageBlocks,
  readAssistantSessions,
  requestStudyAssistantReply,
  sanitizeLatexFormula,
  saveAssistantSessions,
  STUDY_STARTER_CHIPS,
  type AssistantRuntimeMessage,
  type AssistantSession,
  type CompressedStudyImage,
} from "@/lib/study-assistant-client";
import {
  buildScheduleUserSummary,
  parseScheduleFromMessageContent,
  serializeScheduleMessageContent,
  type StudyScheduleInput,
  type StudySchedulePlan,
} from "@/lib/study-schedule";

const IMAGE_NOTE_TEXT = "الصور لا تُحفظ في السجل لتوفير مساحة جهازك";

const STARTER_CHIP_ICONS: Record<string, typeof BookOpen> = {
  schedule: CalendarDays,
};

function formatSchedulePlainText(plan: StudySchedulePlan): string {
  const header = [
    `جدول الدراسة الأسبوعي (${plan.trackLabel})`,
    `الوقت اليومي: ${plan.dailyWindowLabel} (${plan.dailyHours} ساعة تقريباً)`,
    `الموعد المستهدف: ${plan.targetLabel}`,
    `المواد: ${plan.subjectsSummary}`,
    plan.chaptersNote ? `الفصول: ${plan.chaptersNote}` : "",
    plan.restAndClasses ? `الراحة والدروس: ${plan.restAndClasses}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const blocks = plan.dailyBlocks.map((b) => `- ${b.timeRange}: ${b.label}`).join("\n");
  const weekly = plan.weeklyPlan.map((d) => `- ${d.day}: ${d.focus} (${d.note})`).join("\n");
  return `${header}\n\nالتوزيع اليومي:\n${blocks}\n\nالخطة الأسبوعية:\n${weekly}\n\n${plan.motivation}`;
}

const LATEX_MACRO_RE = /\\[a-zA-Z]+|[{}]|_\{|\^\{/;

const MathFormula = memo(function MathFormula({ tex, display }: { tex: string; display: boolean }) {
  const cleanTex = useMemo(() => sanitizeLatexFormula(tex), [tex]);
  const html = useMemo(() => {
    if (!cleanTex) return "";
    try {
      return katex.renderToString(cleanTex, {
        displayMode: display,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        maxSize: 20,
        maxExpand: 500,
        output: "htmlAndMathml",
      });
    } catch {
      return "";
    }
  }, [cleanTex, display]);

  if (!html) {
    return (
      <span
        dir="ltr"
        className={
          display
            ? "ai-math-display font-mono text-sm"
            : "ai-math-inline font-mono text-[0.9em] tabular-nums"
        }
      >
        {cleanTex}
      </span>
    );
  }

  if (display) {
    return (
      <div
        dir="ltr"
        className="ai-math-display"
        // KaTeX output is generated locally with trust: false (no links, styles, or raw HTML allowed).
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      dir="ltr"
      className="ai-math-inline"
      // KaTeX output is generated locally with trust: false (no links, styles, or raw HTML allowed).
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

function renderInlineFormatted(text: string) {
  const segments = parseInlineSegments(text);
  return segments.map((seg, idx) => {
    if (seg.type === "math") {
      return <MathFormula key={idx} tex={seg.value} display={false} />;
    }
    if (seg.type === "code") {
      return (
        <code
          key={idx}
          dir="ltr"
          className="mx-1 inline-block rounded-md border border-border/80 bg-background/90 px-1.5 py-0.5 font-mono text-[0.85em] font-semibold text-primary tabular-nums [unicode-bidi:isolate]"
        >
          {seg.value}
        </code>
      );
    }
    if (seg.type === "bold") {
      return (
        <strong key={idx} className="font-extrabold text-foreground">
          {renderInlineFormatted(seg.value)}
        </strong>
      );
    }
    if (seg.type === "link") {
      const hasArabicLabel = /[\u0600-\u06FF]/.test(seg.label);
      return (
        <Link
          key={idx}
          to={seg.href as never}
          dir={hasArabicLabel ? "rtl" : "ltr"}
          onClick={smoothScrollToTop}
          className="ai-internal-link"
        >
          <span>{seg.label}</span>
        </Link>
      );
    }
    return <span key={idx}>{seg.value}</span>;
  });
}

const FormattedAssistantBody = memo(function FormattedAssistantBody({
  content,
}: {
  content: string;
}) {
  const blocks = useMemo(() => parseMessageBlocks(content), [content]);
  return (
    <div className="space-y-3 text-sm leading-relaxed sm:text-[15px]">
      {blocks.map((block, bIdx) => {
        if (block.type === "math") {
          return <MathFormula key={bIdx} tex={block.content} display />;
        }

        if (block.type === "code") {
          const isLatexFence =
            (block.lang === "math" || block.lang === "latex" || block.lang === "tex") &&
            LATEX_MACRO_RE.test(block.content);
          if (isLatexFence) {
            return <MathFormula key={bIdx} tex={block.content} display />;
          }
          return (
            <div
              key={bIdx}
              dir="ltr"
              className="overflow-x-auto rounded-2xl border border-border/80 bg-background/90 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-foreground shadow-inner tabular-nums [unicode-bidi:isolate] sm:text-[13px]"
            >
              {block.lang ? (
                <div className="mb-1.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  {block.lang}
                </div>
              ) : null}
              <pre className="whitespace-pre-wrap break-words font-mono">{block.content}</pre>
            </div>
          );
        }

        if (block.type === "hr") {
          return <hr key={bIdx} className="ai-divider" />;
        }

        if (block.type === "heading") {
          const HeadingTag = block.level <= 2 ? "h3" : "h4";
          return (
            <HeadingTag
              key={bIdx}
              dir="auto"
              className={
                block.level <= 2
                  ? "pt-1 font-display text-base font-black text-foreground sm:text-[17px]"
                  : "pt-0.5 font-display text-sm font-extrabold text-primary sm:text-[15px]"
              }
            >
              {renderInlineFormatted(block.content)}
            </HeadingTag>
          );
        }

        if (block.type === "quote") {
          const quoteLines = block.content.split("\n");
          return (
            <blockquote key={bIdx} dir="auto" className="ai-blockquote space-y-1.5 text-sm">
              {quoteLines.map((line, qIdx) => (
                <p key={qIdx} className="whitespace-pre-wrap break-words tabular-nums">
                  {renderInlineFormatted(line)}
                </p>
              ))}
            </blockquote>
          );
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={bIdx}
              className={`space-y-1.5 ps-5 text-foreground/95 ${
                block.ordered ? "list-decimal" : "list-disc marker:text-primary"
              }`}
            >
              {block.items.map((item, itemIdx) => (
                <li
                  key={itemIdx}
                  dir="auto"
                  className="whitespace-pre-wrap break-words leading-relaxed tabular-nums"
                >
                  {renderInlineFormatted(item)}
                </li>
              ))}
            </ListTag>
          );
        }

        const lines = block.content.split("\n");
        return (
          <div key={bIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              if (!line.trim()) return null;
              return (
                <p
                  key={lIdx}
                  dir="auto"
                  className="whitespace-pre-wrap break-words text-foreground/95 tabular-nums"
                >
                  {renderInlineFormatted(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
});

const AssistantMessageItem = memo(function AssistantMessageItem({
  msg,
  isCopied,
  onCopy,
  onExpandImage,
}: {
  msg: AssistantRuntimeMessage;
  isCopied: boolean;
  onCopy: (msg: AssistantRuntimeMessage) => void;
  onExpandImage: (url: string) => void;
}) {
  const isUser = msg.role === "user";
  const schedulePlan = useMemo(
    () => (isUser ? null : parseScheduleFromMessageContent(msg.content)),
    [isUser, msg.content],
  );
  return (
    <article
      data-testid={`assistant-message-${msg.role}`}
      className={`ai-bubble-in flex flex-col ${isUser ? "items-start" : "items-end"}`}
    >
      <div
        className={`studio-squircle max-w-[94%] border px-4 py-3 shadow-sm ${
          schedulePlan ? "w-full sm:max-w-[96%]" : "sm:max-w-[85%]"
        } ${
          isUser
            ? "border-primary/35 bg-primary/10 text-foreground"
            : "border-border/80 bg-card/95 text-card-foreground"
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px] font-bold text-muted-foreground">
          <span>{isUser ? "سؤالك" : "المساعد الدراسي"}</span>
          {!isUser && (
            <button
              type="button"
              onClick={() => onCopy(msg)}
              aria-label="نسخ الإجابة"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-border/75 bg-background/80 px-2 py-0.5 text-[11px] font-bold text-foreground transition hover:border-primary hover:text-primary"
            >
              {isCopied ? (
                <>
                  <Check className="h-3 w-3 text-primary" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>نسخ الإجابة</span>
                </>
              )}
            </button>
          )}
        </div>

        {msg.transientPreviewUrl ? (
          <div className="mb-2.5">
            <button
              type="button"
              data-testid="expand-message-image"
              onClick={() => onExpandImage(msg.transientPreviewUrl ?? "")}
              aria-label="تكبير الصورة المرفقة"
              className="group relative inline-block overflow-hidden rounded-2xl border border-border/80 bg-background/90 shadow-sm"
            >
              <img
                src={msg.transientPreviewUrl}
                alt="صورة السؤال المرفقة"
                className="max-h-52 w-auto max-w-full object-contain"
              />
              <span className="absolute bottom-2 left-2 grid h-7 w-7 place-items-center rounded-xl bg-background/85 text-foreground opacity-85 shadow-sm transition group-hover:opacity-100">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        ) : msg.hadImage ? (
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
            تم إرفاق صورة مع هذا السؤال · {IMAGE_NOTE_TEXT}
          </p>
        ) : null}

        {isUser ? (
          <p
            dir="auto"
            className="whitespace-pre-wrap break-words text-sm font-semibold leading-relaxed text-foreground sm:text-[15px]"
          >
            {msg.content}
          </p>
        ) : schedulePlan ? (
          <StudyScheduleCard plan={schedulePlan} />
        ) : (
          <FormattedAssistantBody content={msg.content} />
        )}
      </div>
    </article>
  );
});

function StudioHeaderBlueprintAccents() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 180"
      fill="none"
      preserveAspectRatio="none"
      className="heading-blueprint-mask ai-header-drift pointer-events-none absolute inset-0 z-0 h-full w-full select-none opacity-80"
    >
      <path
        d="M40 92 H1160 M280 18 V162 M600 12 V168 M920 18 V162"
        stroke="var(--primary)"
        strokeWidth="0.65"
        strokeOpacity="0.16"
        pathLength={1}
        className="hero-stroke-draw"
      />
      <path
        d="M90 144 Q420 12 760 118 T1120 44"
        stroke="var(--accent)"
        strokeWidth="1.1"
        strokeOpacity="0.45"
        pathLength={1}
        className="hero-stroke-draw"
      />
      <path
        d="M140 34 Q540 164 1060 36"
        stroke="var(--primary)"
        strokeWidth="0.9"
        strokeOpacity="0.28"
        pathLength={1}
        className="hero-stroke-draw hero-stroke-draw-delayed"
      />
      <circle cx="280" cy="92" r="2.4" fill="var(--accent)" fillOpacity="0.7" />
      <circle cx="600" cy="92" r="3" stroke="var(--primary)" strokeOpacity="0.45" />
      <circle cx="920" cy="92" r="2.4" fill="var(--accent)" fillOpacity="0.7" />
    </svg>
  );
}

function formatRelativeArabicTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "الآن";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  const diffDay = Math.floor(diffHr / 24);
  return `منذ ${diffDay} ي`;
}

export function StudyAssistantStudio() {
  const [sessions, setSessions] = useState<AssistantSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [inputValue, setInputValue] = useState("");
  const [pendingImage, setPendingImage] = useState<CompressedStudyImage | null>(null);
  const [compressingImage, setCompressingImage] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [scheduleWizardOpen, setScheduleWizardOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const dragDepthRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  // Hydrate multi-session text history strictly on client mount
  useEffect(() => {
    const loaded = readAssistantSessions();
    setSessions(loaded);
    setActiveSessionId(loaded[0]?.id ?? null);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveAssistantSessions(sessions);
  }, [sessions, hydrated]);

  const activeSession = useMemo(
    () => sessions.find((ses) => ses.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );
  const activeMessages = activeSession?.messages ?? [];

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeMessages.length, loading, activeSessionId, scheduleWizardOpen]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeSessionId]);

  useEffect(() => {
    if (!lightboxImageUrl && !mobileSidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (lightboxImageUrl) setLightboxImageUrl(null);
        else if (mobileSidebarOpen) setMobileSidebarOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lightboxImageUrl, mobileSidebarOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToastMessage = useCallback((text: string) => {
    setShareToast(text);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setShareToast(null);
    }, 2400);
  }, []);

  const handleShareAssistantLink = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/ai`;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const helper = document.createElement("textarea");
        helper.value = shareUrl;
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        helper.remove();
      }
      playWorkspaceTick("pin");
      showToastMessage("تم نسخ رابط المساعد");
    } catch {
      showToastMessage("يمكنك نسخ الرابط من شريط العنوان أعلى المتصفح");
    }
  };

  const attachCompressedImage = useCallback(async (file: File | Blob) => {
    setErrorMessage(null);
    setCompressingImage(true);
    try {
      const compressed = await compressImageForStudyAssistant(file);
      setPendingImage(compressed);
      playWorkspaceTick("tool");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "تعذر تجهيز الصورة. تأكد من اختيار صورة صالحة.";
      setErrorMessage(msg);
    } finally {
      setCompressingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }, []);

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item && item.kind === "file" && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          void attachCompressedImage(file);
          return;
        }
      }
    }
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.types?.includes("Files")) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setDraggingOver(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.types?.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.types?.includes("Files")) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setDraggingOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setDraggingOver(false);
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;
    const imageFile = Array.from(files).find((f) => f.type.startsWith("image/"));
    if (imageFile) {
      void attachCompressedImage(imageFile);
    } else {
      setErrorMessage("يرجى إفلات ملف صورة بصيغة PNG أو JPG أو WebP.");
    }
  };

  const handleStartNewChat = () => {
    abortRef.current?.abort();
    setLoading(false);
    setScheduleWizardOpen(false);
    setErrorMessage(null);
    setPendingImage(null);
    setInputValue("");
    setActiveSessionId(null);
    setMobileSidebarOpen(false);
    playWorkspaceTick("tool");
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleSelectSession = (sessionId: string) => {
    if (loading) {
      abortRef.current?.abort();
      setLoading(false);
    }
    setScheduleWizardOpen(false);
    setErrorMessage(null);
    setActiveSessionId(sessionId);
    setMobileSidebarOpen(false);
    playWorkspaceTick("tool");
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      abortRef.current?.abort();
      setLoading(false);
      setScheduleWizardOpen(false);
      setErrorMessage(null);
      setActiveSessionId(null);
    }
    playWorkspaceTick("tool");
  };

  const handleClearAllSessions = () => {
    abortRef.current?.abort();
    setLoading(false);
    setScheduleWizardOpen(false);
    setErrorMessage(null);
    setPendingImage(null);
    setSessions([]);
    setActiveSessionId(null);
    clearAllAssistantSessions();
    setMobileSidebarOpen(false);
    playWorkspaceTick("tool");
  };

  const handleOpenScheduleWizard = useCallback(() => {
    setErrorMessage(null);
    setScheduleWizardOpen(true);
    playWorkspaceTick("tool");
  }, []);

  const handleScheduleGenerated = useCallback(
    (input: StudyScheduleInput, plan: StudySchedulePlan) => {
      const now = Date.now();
      const targetSessionId = activeSession?.id ?? createAssistantSessionId();
      const userMsg: AssistantRuntimeMessage = {
        id: createAssistantMessageId(),
        role: "user",
        content: buildScheduleUserSummary(input),
        createdAt: now,
      };
      const assistantMsg: AssistantRuntimeMessage = {
        id: createAssistantMessageId(),
        role: "assistant",
        content: serializeScheduleMessageContent(plan),
        createdAt: now + 1,
      };
      const added = [userMsg, assistantMsg];

      setSessions((prev) => {
        const existing = prev.find((s) => s.id === targetSessionId);
        if (existing) {
          const updatedMessages = [...existing.messages, ...added];
          return prev
            .map((s) =>
              s.id === targetSessionId
                ? {
                    ...s,
                    updatedAt: now + 1,
                    title: s.title === "محادثة دراسية جديدة" ? "جدول دراسي مخصّص" : s.title,
                    messages: updatedMessages,
                  }
                : s,
            )
            .sort((a, b) => b.updatedAt - a.updatedAt);
        }
        const created: AssistantSession = {
          id: targetSessionId,
          title: "جدول دراسي مخصّص",
          createdAt: now,
          updatedAt: now + 1,
          messages: added,
        };
        return [created, ...prev];
      });
      setActiveSessionId(targetSessionId);
      setScheduleWizardOpen(false);
      setErrorMessage(null);
      playWorkspaceTick("pin");
    },
    [activeSession?.id],
  );

  const sendPrompt = async (rawPrompt: string, explicitImage?: CompressedStudyImage | null) => {
    const trimmed = rawPrompt.trim();
    const attached = explicitImage !== undefined ? explicitImage : pendingImage;
    if ((!trimmed && !attached) || loading || compressingImage) return;
    setScheduleWizardOpen(false);

    setErrorMessage(null);
    const now = Date.now();
    const targetSessionId = activeSession?.id ?? createAssistantSessionId();

    const userMsg: AssistantRuntimeMessage = {
      id: createAssistantMessageId(),
      role: "user",
      content: trimmed || "حلّل هذه الصورة واشرح المسألة أو السؤال الموضح فيها خطوة بخطوة.",
      createdAt: now,
      ...(attached
        ? {
            hadImage: true,
            transientPreviewUrl: attached.previewUrl,
            transientImage: {
              mimeType: attached.mimeType,
              data: attached.data,
            },
          }
        : {}),
    };

    const nextMessages = [...activeMessages, userMsg];
    setSessions((prev) => {
      const existing = prev.find((s) => s.id === targetSessionId);
      if (existing) {
        return prev
          .map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  updatedAt: now,
                  title:
                    s.title === "محادثة دراسية جديدة" ? deriveSessionTitle(nextMessages) : s.title,
                  messages: nextMessages,
                }
              : s,
          )
          .sort((a, b) => b.updatedAt - a.updatedAt);
      }
      const created: AssistantSession = {
        id: targetSessionId,
        title: deriveSessionTitle(nextMessages),
        createdAt: now,
        updatedAt: now,
        messages: nextMessages,
      };
      return [created, ...prev];
    });
    setActiveSessionId(targetSessionId);
    setInputValue("");
    setPendingImage(null);
    setLoading(true);
    playWorkspaceTick("tool");

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const result = await requestStudyAssistantReply(
      nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
        ...(m.role === "user" && m.transientImage ? { image: m.transientImage } : {}),
      })),
      controller.signal,
    );

    setLoading(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    const replyNow = Date.now();
    const assistantMsg: AssistantRuntimeMessage = {
      id: createAssistantMessageId(),
      role: "assistant",
      content: result.reply,
      createdAt: replyNow,
      ...(result.provider ? { provider: result.provider } : {}),
      ...(result.model ? { model: result.model } : {}),
    };

    setSessions((prev) =>
      prev
        .map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                updatedAt: replyNow,
                messages: [...s.messages, assistantMsg],
              }
            : s,
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
    );
    playWorkspaceTick("pin");
  };

  const handleRetryLast = () => {
    if (!activeSession || activeMessages.length === 0 || loading) return;
    const lastUser = [...activeMessages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;

    const targetSessionId = activeSession.id;
    setErrorMessage(null);
    setLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    void requestStudyAssistantReply(
      activeMessages.map((m) => ({
        role: m.role,
        content: m.content,
        ...(m.role === "user" && m.transientImage ? { image: m.transientImage } : {}),
      })),
      controller.signal,
    ).then((result) => {
      setLoading(false);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      const replyNow = Date.now();
      const assistantMsg: AssistantRuntimeMessage = {
        id: createAssistantMessageId(),
        role: "assistant",
        content: result.reply,
        createdAt: replyNow,
        ...(result.provider ? { provider: result.provider } : {}),
        ...(result.model ? { model: result.model } : {}),
      };
      setSessions((prev) =>
        prev
          .map((s) =>
            s.id === targetSessionId
              ? { ...s, updatedAt: replyNow, messages: [...s.messages, assistantMsg] }
              : s,
          )
          .sort((a, b) => b.updatedAt - a.updatedAt),
      );
      playWorkspaceTick("pin");
    });
  };

  const handleCopyReply = useCallback(async (msg: AssistantRuntimeMessage) => {
    try {
      const parsedPlan = parseScheduleFromMessageContent(msg.content);
      const copyText = parsedPlan ? formatSchedulePlainText(parsedPlan) : msg.content;
      await navigator.clipboard.writeText(copyText);
      setCopiedId(msg.id);
      playWorkspaceTick("tool");
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 1800);
    } catch {
      /* Clipboard may be restricted in headless contexts. */
    }
  }, []);

  const handleExpandImage = useCallback((url: string) => {
    setLightboxImageUrl(url || null);
  }, []);

  const renderSessionsSidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-xs font-extrabold text-muted-foreground">
          المحادثات المحلية
        </span>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="إغلاق سجل المحادثات"
            className="soft-diamond-utility h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
              <span className="soft-diamond-icon -rotate-45">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </span>
          </button>
        ) : null}
      </div>

      <button
        type="button"
        data-testid={isMobile ? "studio-new-chat-mobile" : "studio-new-chat"}
        data-tactile="true"
        onClick={handleStartNewChat}
        className="btn-brand flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap !rounded-2xl !px-3.5 text-xs font-extrabold shadow-glow"
      >
        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>محادثة جديدة</span>
      </button>

      <div className="flex-1 space-y-1.5 overflow-y-auto pe-0.5">
        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/80 bg-background/45 px-3 py-6 text-center text-xs leading-relaxed text-muted-foreground">
            ستظهر محادثاتك الدراسية هنا تلقائياً عند البدء.
          </div>
        ) : (
          sessions.map((ses, idx) => {
            const isActive = ses.id === activeSession?.id;
            return (
              <div
                key={ses.id}
                style={{ "--ai-delay": `${Math.min(idx, 6) * 35}ms` } as CSSProperties}
                className={`ai-stagger-in group relative flex items-start gap-2 rounded-2xl border px-3 py-2.5 transition-colors ${
                  isActive
                    ? "border-primary/65 bg-primary/10 text-foreground shadow-sm"
                    : "border-border/70 bg-background/55 text-muted-foreground hover:border-primary/45 hover:bg-card/85 hover:text-foreground"
                }`}
              >
                <button
                  type="button"
                  data-testid={`session-item-${ses.id}`}
                  onClick={() => handleSelectSession(ses.id)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-right"
                >
                  <MessageSquare
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      isActive ? "text-primary" : "text-muted-foreground/80"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-foreground">
                      {ses.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-muted-foreground tabular-nums">
                      {ses.messages.length} رسالة · {formatRelativeArabicTime(ses.updatedAt)}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  data-testid={`delete-session-${ses.id}`}
                  onClick={() => handleDeleteSession(ses.id)}
                  aria-label={`حذف محادثة ${ses.title}`}
                  title="حذف المحادثة"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-xl text-muted-foreground/75 transition hover:bg-destructive/15 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="space-y-2 border-t border-border/75 pt-2.5">
        {sessions.length > 0 && (
          <button
            type="button"
            data-testid="studio-clear-all-sessions"
            onClick={handleClearAllSessions}
            className="btn-surface inline-flex h-8 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-border/75 bg-background/75 px-3 text-[11px] font-bold text-muted-foreground transition hover:border-destructive/60 hover:text-destructive"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>مسح كل المحادثات</span>
          </button>
        )}
        <p className="text-[11px] leading-relaxed text-muted-foreground">{IMAGE_NOTE_TEXT}</p>
      </div>
    </div>
  );

  return (
    <section
      dir="rtl"
      data-testid="study-assistant-studio"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex min-h-[100dvh] flex-1 flex-col bg-background text-foreground"
    >
      {/* Share Toast Confirmation */}
      {shareToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="share-link-toast"
          className="ai-toast-in studio-glass studio-squircle fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center gap-2 border border-primary/50 px-4 py-2 text-xs font-extrabold text-foreground shadow-glow backdrop-blur-xl"
        >
          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="whitespace-nowrap">{shareToast}</span>
        </div>
      )}

      {/* Drag & Drop Vision Overlay */}
      {draggingOver && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/75 p-4 backdrop-blur-md"
        >
          <div className="studio-glass studio-squircle flex max-w-md flex-col items-center gap-3 border-2 border-dashed border-primary px-8 py-10 text-center shadow-glow">
            <SoftDiamondBadge variant="brand" size="xl">
              <ImagePlus className="h-6 w-6" />
            </SoftDiamondBadge>
            <p className="font-display text-lg font-black text-foreground">
              أفلت صورة المسألة أو السؤال هنا
            </p>
            <p className="text-xs text-muted-foreground">
              سيتم ضغط الصورة تلقائياً وإرسالها لتحليلها خطوة بخطوة
            </p>
          </div>
        </div>
      )}

      {/* Studio Top Header */}
      <header className="relative z-30 border-b border-border/80 bg-card/85 backdrop-blur-xl">
        <StudioHeaderBlueprintAccents />
        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-testid="toggle-sessions-sidebar"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 1024) {
                  setMobileSidebarOpen((v) => !v);
                } else {
                  setDesktopSidebarOpen((v) => !v);
                }
              }}
              aria-label="تبديل لوحة المحادثات المحلية"
              aria-expanded={desktopSidebarOpen}
              className="soft-diamond-utility h-9 w-9 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10 sm:w-10"
            >
              <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                <span className="soft-diamond-icon -rotate-45">
                  {desktopSidebarOpen ? (
                    <PanelRightClose className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </span>
            </button>

            <SoftDiamondBadge variant="brand" size="md" className="soft-diamond-trigger">
              <GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />
            </SoftDiamondBadge>

            <div className="min-w-0">
              <h1 className="truncate font-display text-sm font-black tracking-tight text-foreground sm:text-lg">
                مساعد مفاتيح النجاح الذكي
              </h1>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                مرشدك الدراسي للسادس الإعدادي · المنهج العربي والمتميزين
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-testid="share-assistant-link"
              data-tactile="true"
              onClick={() => void handleShareAssistantLink()}
              aria-label="مشاركة رابط المساعد"
              title="نسخ رابط المساعد المباشر (/ai)"
              className="btn-surface inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-card/90 px-3 text-xs font-bold text-foreground shadow-sm transition hover:border-primary hover:text-primary sm:h-10 sm:px-3.5"
            >
              <Share2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span className="hidden sm:inline">مشاركة رابط المساعد</span>
              <span className="sm:hidden">مشاركة</span>
            </button>

            <SoundToggle />
            <PalettePicker />
            <ThemeToggle />

            <Link
              to="/"
              data-testid="back-to-site-link"
              data-gate-direction="exit"
              data-gate-title="مفاتيح النجاح"
              data-tactile="true"
              onClick={smoothScrollToTop}
              className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap !rounded-full !px-3.5 !py-0 text-xs font-extrabold shadow-glow sm:h-10 sm:!px-4"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>العودة للموقع</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Frosted Studio Split Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 gap-4 px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
        {/* Desktop Collapsible Local Sessions Panel */}
        {desktopSidebarOpen && (
          <aside
            data-testid="desktop-sessions-sidebar"
            aria-label="سجل المحادثات المحلية"
            style={{ "--ai-delay": "40ms" } as CSSProperties}
            className="ai-stagger-in studio-glass studio-squircle relative hidden h-[calc(100dvh-7.5rem)] w-72 shrink-0 flex-col border border-border/80 p-4 shadow-sm lg:sticky lg:top-20 lg:flex"
          >
            <WinterFrostRim align="right" />
            {renderSessionsSidebarContent(false)}
          </aside>
        )}

        {/* Mobile Sessions Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
            <button
              type="button"
              aria-label="إغلاق الخلفية"
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-background/70 backdrop-blur-sm"
            />
            <aside
              data-testid="mobile-sessions-sidebar"
              className="menu-pop studio-glass studio-squircle relative z-10 m-3 flex h-[calc(100dvh-1.5rem)] w-[min(20rem,calc(100vw-2.5rem))] flex-col border border-border/80 p-4 shadow-glow"
            >
              <WinterFrostRim align="right" />
              {renderSessionsSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Active Chat Workspace Stage */}
        <div className="studio-shell studio-glass relative flex min-h-[calc(100dvh-7.5rem)] min-w-0 flex-1 flex-col overflow-hidden border border-border/80 shadow-glow">
          <WinterFrostRim align="center" />

          {/* Messages Stream */}
          <div
            data-testid="assistant-messages-list"
            className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6"
          >
            {activeMessages.length === 0 ? (
              scheduleWizardOpen ? (
                <div className="mx-auto max-w-3xl py-2 sm:py-4">
                  <StudyScheduleWizard
                    onCancel={() => setScheduleWizardOpen(false)}
                    onGenerate={handleScheduleGenerated}
                  />
                </div>
              ) : (
                <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-4 text-center sm:py-10">
                  <div style={{ "--ai-delay": "30ms" } as CSSProperties} className="ai-stagger-in">
                    <SoftDiamondBadge
                      variant="primary-soft"
                      size="2xl"
                      className="soft-diamond-trigger"
                    >
                      <Sparkles className="h-6 w-6" aria-hidden="true" />
                    </SoftDiamondBadge>
                  </div>

                  <h2
                    style={{ "--ai-delay": "90ms" } as CSSProperties}
                    className="ai-stagger-in mt-4 max-w-xl font-display text-xl font-black text-balance text-foreground sm:text-2xl"
                  >
                    مرحباً بك في مساعد مفاتيح النجاح الذكي
                  </h2>

                  <p
                    style={{ "--ai-delay": "150ms" } as CSSProperties}
                    className="ai-stagger-in mt-2.5 max-w-lg text-xs leading-relaxed text-muted-foreground sm:text-sm"
                  >
                    مساعد مخصّص حصرياً لمنهج السادس العلمي العراقي (المنهج العربي ومنهج المتميزين /
                    الإنكليزي). اسأل عن أي مادة وزارية أو ابدأ بإنشاء جدولك الدراسي المخصّص مجاناً.
                  </p>

                  <div
                    style={{ "--ai-delay": "210ms" } as CSSProperties}
                    className="ai-stagger-in mt-6 mx-auto w-full max-w-sm"
                  >
                    {STUDY_STARTER_CHIPS.map((chip, idx) => {
                      const ChipIcon = STARTER_CHIP_ICONS[chip.id] ?? CalendarDays;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          data-testid={`starter-chip-${chip.id}`}
                          data-tactile="true"
                          data-card-trace="true"
                          onClick={handleOpenScheduleWizard}
                          style={{ "--ai-delay": `${230 + idx * 45}ms` } as CSSProperties}
                          className="ai-stagger-in diamond-frame-card diamond-frame-card-sm card-lift card-glow studio-squircle group flex w-full items-center justify-between gap-3 border border-primary/40 bg-card/95 px-4 py-3.5 text-right shadow-sm transition hover:border-primary"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <SoftDiamondBadge variant="brand" size="md">
                              <ChipIcon className="h-4 w-4" aria-hidden="true" />
                            </SoftDiamondBadge>
                            <span className="min-w-0">
                              <span
                                data-card-title
                                className="block truncate font-display text-sm font-extrabold text-foreground group-hover:text-primary"
                              >
                                {chip.label}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] font-medium text-muted-foreground">
                                {chip.subtitle}
                              </span>
                            </span>
                          </span>
                          <ArrowLeft
                            className="arrow-nudge h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            ) : (
              <div className="mx-auto max-w-3xl space-y-4">
                {activeMessages.map((msg) => (
                  <AssistantMessageItem
                    key={msg.id}
                    msg={msg}
                    isCopied={copiedId === msg.id}
                    onCopy={handleCopyReply}
                    onExpandImage={handleExpandImage}
                  />
                ))}

                {scheduleWizardOpen && (
                  <StudyScheduleWizard
                    onCancel={() => setScheduleWizardOpen(false)}
                    onGenerate={handleScheduleGenerated}
                  />
                )}

                {loading && (
                  <div className="ai-bubble-in flex justify-end">
                    <div className="ai-thinking-shimmer studio-squircle inline-flex items-center gap-2.5 border border-border/80 bg-card/95 px-4 py-3 text-xs font-bold text-primary shadow-sm">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>جاري إعداد الشرح الدراسي...</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                data-testid="assistant-error-banner"
                className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-bold text-foreground"
              >
                <span className="leading-relaxed">{errorMessage}</span>
                <div className="flex items-center gap-2">
                  {activeMessages.some((m) => m.role === "user") && (
                    <button
                      type="button"
                      onClick={handleRetryLast}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-bold text-primary shadow-sm hover:border-primary"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>إعادة المحاولة</span>
                    </button>
                  )}
                  <Link
                    to="/suggestions"
                    onClick={smoothScrollToTop}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground shadow-sm hover:border-primary"
                  >
                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                    <span>لوحة المقترحات</span>
                  </Link>
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Studio Composer */}
          <div className="relative z-10 border-t border-border/75 bg-card/80 px-4 py-3.5 sm:px-6">
            {activeMessages.length > 0 && (
              <div className="mx-auto mb-2.5 flex max-w-3xl items-center gap-1.5 overflow-x-auto pb-1">
                {STUDY_STARTER_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    data-testid={`composer-chip-${chip.id}`}
                    disabled={loading}
                    onClick={handleOpenScheduleWizard}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-primary/35 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary transition hover:border-primary hover:bg-primary/15 disabled:opacity-45"
                  >
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Pending Compressed Image Attachment */}
            {pendingImage && (
              <div
                data-testid="pending-image-attachment"
                className="mx-auto mb-2.5 flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-background/90 px-3 py-2 shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setLightboxImageUrl(pendingImage.previewUrl)}
                    aria-label="معاينة الصورة المرفقة"
                    className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border/80 bg-white"
                  >
                    <img
                      src={pendingImage.previewUrl}
                      alt="معاينة المسألة المرفقة"
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-foreground">
                      صورة مرفقة للتحليل والشرح
                    </p>
                    <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
                      {pendingImage.width} × {pendingImage.height} بكسل · {pendingImage.sizeKb} ك.ب
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="remove-pending-image"
                  onClick={() => setPendingImage(null)}
                  aria-label="إزالة الصورة المرفقة"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendPrompt(inputValue);
              }}
              className="mx-auto flex max-w-3xl items-end gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                data-testid="study-image-file-input"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void attachCompressedImage(file);
                }}
              />

              <button
                type="button"
                data-testid="attach-study-image-btn"
                data-tactile="true"
                disabled={loading || compressingImage}
                onClick={() => fileInputRef.current?.click()}
                aria-label="إرفاق صورة سؤال أو مسألة"
                title="رفع أو لصق أو إفلات صورة مسألة (PNG / JPG / WebP)"
                className="soft-diamond-utility h-12 w-12 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45"
              >
                <span className="soft-diamond soft-diamond-glass rotate-45 h-[74%] w-[74%]">
                  <span className="soft-diamond-icon -rotate-45">
                    {compressingImage ? (
                      <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </span>
                </span>
              </button>

              <textarea
                ref={inputRef}
                rows={2}
                dir="auto"
                maxLength={2000}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendPrompt(inputValue);
                  }
                }}
                aria-label="اكتب سؤالك الدراسي هنا"
                placeholder="اكتب مسألة، قانون، أو الصق/أفلت صورة سؤال..."
                className="max-h-36 min-h-[3rem] flex-1 resize-none rounded-2xl border border-border/85 bg-background/90 px-3.5 py-2.5 text-sm font-medium text-foreground placeholder:text-xs placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
              />

              <button
                type="submit"
                data-testid="send-study-prompt-btn"
                disabled={loading || compressingImage || (!inputValue.trim() && !pendingImage)}
                aria-label="إرسال السؤال"
                className="btn-brand flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap !rounded-2xl !px-4 text-xs font-extrabold shadow-glow disabled:opacity-45 sm:text-sm"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <SendHorizontal className="h-4 w-4" aria-hidden="true" />
                )}
                <span>إرسال</span>
              </button>
            </form>

            <p className="mx-auto mt-2 max-w-3xl text-[11px] font-medium text-muted-foreground">
              {IMAGE_NOTE_TEXT} · مخصص لمنهج السادس الإعدادي ومنصة مفاتيح النجاح
            </p>
          </div>
        </div>
      </div>

      {/* Expanded Image Lightbox Modal */}
      {lightboxImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="معاينة الصورة المرفقة"
          data-testid="image-preview-lightbox"
          onClick={() => setLightboxImageUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ai-bubble-in studio-glass studio-squircle relative max-h-[90vh] max-w-4xl overflow-hidden border border-border/80 p-3 shadow-glow"
          >
            <button
              type="button"
              onClick={() => setLightboxImageUrl(null)}
              aria-label="إغلاق معاينة الصورة"
              className="soft-diamond-utility absolute left-4 top-4 z-10 h-9 w-9 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                <span className="soft-diamond-icon -rotate-45">
                  <X className="h-4 w-4" aria-hidden="true" />
                </span>
              </span>
            </button>
            <img
              src={lightboxImageUrl}
              alt="عرض مكبر لصورة المسألة"
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}

export default StudyAssistantStudio;
