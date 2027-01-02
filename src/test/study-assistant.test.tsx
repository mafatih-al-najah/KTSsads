import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockPathname = { current: "/" };

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
    onClick,
    ...rest
  }: {
    to: string;
    children: ReactNode;
    className?: string;
    onClick?: () => void;
    [key: string]: unknown;
  }) => (
    <a href={to} className={className} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: mockPathname.current }),
}));

import { StudyAssistantStudio } from "@/components/StudyAssistantStudio";
import { StudyAssistantWidget } from "@/components/StudyAssistantWidget";
import { saveSoundEnabled } from "@/lib/action-sound";
import {
  buildCompactStudyAssistantSystemPrompt,
  buildLiveSiteKnowledgeIndex,
  buildStudyAssistantSystemPrompt,
  needsFullSiteKnowledge,
} from "@/lib/site-knowledge";
import {
  clearAllAssistantSessions,
  isSafeInternalRoute,
  parseInlineSegments,
  parseMessageBlocks,
  readAssistantSessions,
  saveAssistantHistory,
  STUDY_ASSISTANT_SESSIONS_KEY,
  STUDY_ASSISTANT_STORAGE_KEY,
  STUDY_STARTER_CHIPS,
} from "@/lib/study-assistant-client";
import {
  executeStudyAssistantFailover,
  handleStudyAssistantRequest,
  readProviderEnvConfig,
  trimConversationContext,
  validateAssistantMessages,
} from "@/lib/study-assistant-server";

describe("مساعد مفاتيح النجاح الذكي — /ai Frosted Studio & Vision", () => {
  beforeEach(() => {
    mockPathname.current = "/";
    window.localStorage.clear();
    saveSoundEnabled(false);
    vi.restoreAllMocks();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("includes /ai route and image analysis guidance in live site knowledge index", () => {
    const index = buildLiveSiteKnowledgeIndex();
    expect(index).toContain("مفاتيح النجاح");
    expect(index).toContain("/ai");
    expect(index).toContain("كتاب الفيزياء 2026");
    expect(index).toContain("حسين الهاشمي");
    expect(index).toContain("عصام الشمري");
    expect(index).toContain("عقيل الزبيدي");
    expect(index).toContain("/suggestions");

    const systemPrompt = buildStudyAssistantSystemPrompt();
    expect(systemPrompt).toContain("السادس الإعدادي");
    expect(systemPrompt).toContain("عند إرفاق صورة لمسألة");
    expect(systemPrompt).toContain("لا تخترع ملازم أو أساتذة أو روابط غير موجودة");
    expect(systemPrompt).toContain(
      "اعتذر بلطف وأخبره أن هذا المساعد مخصص حصرياً لمنهج السادس الإعدادي في العراق",
    );
  });

  it("validates multimodal vision payloads and routes images to Gemini free primary while keeping text failover across Gemini -> Groq -> OpenRouter", async () => {
    const envCfg = readProviderEnvConfig({
      GEMINI_API_KEY: "gem-test-key",
      GEMINI_MODEL: "gemini-helium",
      GEMINI_FALLBACK_MODEL: "gemini-3.5-flash-lite",
      GROQ_API_KEY: "groq-test-key",
      GROQ_MODEL: "openai/gpt-oss-120b",
      GROQ_FALLBACK_MODEL: "qwen/qwen3-8-27b",
      OPENROUTER_API_KEY: "or-test-key",
      OPENROUTER_MODEL: "openrouter/free",
    });

    // Valid multimodal user payload
    const validVisionPayload = validateAssistantMessages({
      messages: [
        {
          role: "user",
          content: "",
          image: {
            mimeType: "image/jpeg",
            data: "AAAAABBBBBCCCCCDDDDDEEEEEFFFFFGG",
          },
        },
      ],
    });
    expect(validVisionPayload).toHaveLength(1);
    expect(validVisionPayload?.[0]?.image?.mimeType).toBe("image/jpeg");
    expect(validVisionPayload?.[0]?.content).toContain("حلل هذه الصورة");

    // Rejects assistant role attaching image or invalid mime/base64
    expect(
      validateAssistantMessages({
        messages: [
          {
            role: "assistant",
            content: "ok",
            image: { mimeType: "image/jpeg", data: "AAAAABBBBBCCCCCDDDDDEEEEEFFFFFGG" },
          },
        ],
      }),
    ).toBeNull();

    // Vision prompt hits Gemini multimodal primary
    const visionGeminiMock = vi.fn().mockResolvedValue("حل المسألة من الصورة: F = ma");
    const visionRes = await executeStudyAssistantFailover(validVisionPayload!, {
      envConfig: envCfg,
      callGemini: visionGeminiMock,
      callOpenAICompatible: vi.fn(),
    });
    expect(visionRes.ok).toBe(true);
    if (visionRes.ok) {
      expect(visionRes.data.provider).toBe("gemini");
      expect(visionRes.data.reply).toContain("F = ma");
    }

    // Text prompt failover: Gemini -> Groq -> OpenRouter
    const textMsgs = [{ role: "user" as const, content: "ما قانون أوم؟" }];
    const openRouterMock = vi.fn(async (opts: { endpoint: string; model: string }) => {
      if (opts.endpoint.includes("groq.com")) {
        throw { status: 429, message: "rate limit" };
      }
      expect(opts.endpoint).toContain("openrouter.ai");
      expect(opts.model).toBe("openrouter/free");
      return "شرح قانون أوم من OpenRouter";
    });
    const failoverToOR = await executeStudyAssistantFailover(textMsgs, {
      envConfig: envCfg,
      callGemini: vi.fn().mockRejectedValue({ status: 429 }),
      callOpenAICompatible: openRouterMock,
    });
    expect(failoverToOR.ok).toBe(true);
    if (failoverToOR.ok) {
      expect(failoverToOR.data.provider).toBe("openrouter");
    }
  });

  it("validates HTTP constraints on /api/study-assistant endpoint", async () => {
    const getRes = await handleStudyAssistantRequest(
      new Request("http://localhost:3000/api/study-assistant", { method: "GET" }),
    );
    expect(getRes.status).toBe(405);

    const badTypeRes = await handleStudyAssistantRequest(
      new Request("http://localhost:3000/api/study-assistant", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: "hello",
      }),
    );
    expect(badTypeRes.status).toBe(415);

    expect(
      validateAssistantMessages({
        messages: [{ role: "user", content: "Line 1\u0007\nLine 2" }],
      }),
    ).toEqual([{ role: "user", content: "Line 1\nLine 2" }]);
  });

  it("migrates legacy history, stores only lightweight metadata without raw base64 images, and supports /ai Studio UI", async () => {
    const blocks = parseMessageBlocks(
      "النص التمهيدي\n```math\nF = k * (q1 * q2) / r^2\n```\nالوحدة بالنيوتن.",
    );
    expect(blocks).toHaveLength(3);

    // Seed legacy v1 message to verify seamless migration into v2 sessions
    saveAssistantHistory([
      {
        id: "old_1",
        role: "user",
        content: "سؤال سابق محفوظ",
        createdAt: Date.now() - 60_000,
        hadImage: true,
      },
    ]);
    expect(window.localStorage.getItem(STUDY_ASSISTANT_STORAGE_KEY)).toBeTruthy();

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          reply: "قانون كولوم:\n```math\nF = k * |q1 * q2| / r^2\n```\n**الوحدة:** نيوتن (N).",
          provider: "gemini",
          model: "gemini-helium",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<StudyAssistantStudio />);

    // Migrated session appears in sidebar and shows lightweight note (never storing raw base64)
    expect(screen.getAllByText(/سؤال سابق محفوظ/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/الصور لا تُحفظ في السجل لتوفير مساحة جهازك/).length).toBeGreaterThan(
      0,
    );

    // Share /ai link button shows toast confirmation
    fireEvent.click(screen.getByTestId("share-assistant-link"));
    await waitFor(() => {
      expect(screen.getByTestId("share-link-toast")).toHaveTextContent("تم نسخ رابط المساعد");
    });

    // Start a fresh session and submit a curriculum question via the composer
    fireEvent.click(screen.getByTestId("studio-new-chat"));
    const textarea = screen.getByLabelText("اكتب سؤالك الدراسي هنا");
    expect(textarea).toHaveAttribute("dir", "auto");

    // Verify ONLY ONE starter suggestion chip exists: "إنشاء جدول دراسي"
    expect(STUDY_STARTER_CHIPS).toHaveLength(1);
    expect(screen.getByTestId("starter-chip-schedule")).toHaveTextContent("إنشاء جدول دراسي");
    expect(screen.queryByTestId("starter-chip-law")).toBeNull();
    expect(screen.queryByTestId("starter-chip-solve")).toBeNull();
    expect(screen.queryByTestId("starter-chip-quiz")).toBeNull();
    expect(screen.queryByTestId("starter-chip-booklet")).toBeNull();

    fireEvent.change(textarea, { target: { value: "اشرح قانون كولوم مع المثال" } });
    fireEvent.click(screen.getByTestId("send-study-prompt-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("assistant-message-assistant")).toBeInTheDocument();
    });

    expect(screen.getByText(/F = k \* \|q1 \* q2\| \/ r\^2/)).toBeInTheDocument();

    const savedSessions = readAssistantSessions();
    expect(savedSessions.length).toBeGreaterThanOrEqual(2);
    expect(window.localStorage.getItem(STUDY_ASSISTANT_SESSIONS_KEY)).not.toContain("data:image/");

    // Copy reply button
    fireEvent.click(screen.getByRole("button", { name: "نسخ الإجابة" }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(2);
    });

    // Clear all local sessions
    fireEvent.click(screen.getByTestId("studio-clear-all-sessions"));
    expect(readAssistantSessions()).toHaveLength(0);
    clearAllAssistantSessions();
  });

  it("renders floating quick-access squircle link to /ai on normal routes and hides it while on /ai", () => {
    mockPathname.current = "/";
    const { rerender } = render(<StudyAssistantWidget />);
    const floatingLink = screen.getByTestId("study-assistant-floating-btn");
    expect(floatingLink).toHaveAttribute("href", "/ai");
    expect(floatingLink).toHaveAttribute("data-tactile", "true");
    expect(floatingLink).toHaveAttribute("data-card-trace", "true");

    mockPathname.current = "/ai";
    rerender(<StudyAssistantWidget />);
    expect(screen.queryByTestId("study-assistant-floating-btn")).toBeNull();
  });

  it("renders KaTeX math with LTR isolation, normalized blockquotes/dividers, high-contrast internal links, and optimizes prompt/context for speed", async () => {
    // 1. Default fast model & context trimming
    const defaults = readProviderEnvConfig({});
    expect(defaults.geminiModels[0]).toBe("gemini-3.5-flash-lite");

    const manyTurns = Array.from({ length: 12 }, (_, idx) => ({
      role: (idx % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `رسالة ${idx + 1}`,
      ...(idx === 0 ? { image: { mimeType: "image/jpeg" as const, data: "AAAA" } } : {}),
    }));
    const trimmed = trimConversationContext(manyTurns);
    expect(trimmed).toHaveLength(8);
    expect(trimmed.every((m) => !m.image)).toBe(true);

    // 2. Lean prompt for pure science Q&A vs full catalog for site queries
    expect(needsFullSiteKnowledge([{ content: "اشرح قانون فاراداي" }])).toBe(false);
    expect(needsFullSiteKnowledge([{ content: "هل تتوفر ملزمة الفيزياء؟" }])).toBe(true);
    expect(buildCompactStudyAssistantSystemPrompt().length).toBeLessThan(
      buildStudyAssistantSystemPrompt().length / 3,
    );

    // 3. Safe internal link validation & inline parsing
    expect(isSafeInternalRoute("/notes/teachers")).toBe(true);
    expect(isSafeInternalRoute("//evil.com/notes")).toBe(false);
    expect(isSafeInternalRoute("javascript:alert(1)")).toBe(false);

    const inlineSegs = parseInlineSegments(
      "راجع $I_{ind} = \\frac{\\varepsilon_{ind}}{R}$ عبر (/notes/teachers) و[الكتب](/books/arabic)",
    );
    expect(inlineSegs.some((s) => s.type === "math")).toBe(true);
    expect(inlineSegs.some((s) => s.type === "link" && s.href === "/notes/teachers")).toBe(true);
    expect(inlineSegs.some((s) => s.type === "link" && s.href === "/books/arabic")).toBe(true);

    // 4. Block parsing strips orphan ">" markers and normalizes dividers & display math
    const blocks = parseMessageBlocks(
      ">\n> ملاحظة مهمة: زاوية $30^\\circ$\n---\n$$I_{ind} = \\frac{\\varepsilon_{ind}}{R} \\times \\sin 30^\\circ$$",
    );
    expect(blocks.map((b) => b.type)).toEqual(["quote", "hr", "math"]);

    // 5. Renders KaTeX HTML inside LTR containers & clickable link chips in /ai Studio
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          reply:
            "> قانون الحث الكهرومغناطيسي\n---\n$$\\varepsilon_{ind} = N \\times \\frac{\\Delta \\Phi}{\\Delta t}$$\nالتيار المحتث $I_{ind}$ عند زاوية $90^\\circ$ ومتوفر في /notes/teachers.",
          provider: "gemini",
          model: "gemini-3.5-flash-lite",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<StudyAssistantStudio />);
    const promptInput = screen.getByLabelText("اكتب سؤالك الدراسي هنا");
    fireEvent.change(promptInput, { target: { value: "اشرح قانون الحث الكهرومغناطيسي" } });
    fireEvent.click(screen.getByTestId("send-study-prompt-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("assistant-message-assistant")).toBeInTheDocument();
    });

    const msgEl = screen.getByTestId("assistant-message-assistant");
    expect(msgEl.querySelector("blockquote.ai-blockquote")).toBeInTheDocument();
    expect(msgEl.querySelector("hr.ai-divider")).toBeInTheDocument();
    const displayMath = msgEl.querySelector(".ai-math-display");
    expect(displayMath).toHaveAttribute("dir", "ltr");
    expect(displayMath?.querySelector(".katex")).toBeInTheDocument();
    const inlineMath = msgEl.querySelector(".ai-math-inline");
    expect(inlineMath).toHaveAttribute("dir", "ltr");
    expect(inlineMath?.querySelector(".katex")).toBeInTheDocument();
    const linkChip = msgEl.querySelector('a.ai-internal-link[href="/notes/teachers"]');
    expect(linkChip).toBeInTheDocument();
  });

  it("enforces strict Iraqi 6th Preparatory curriculum lock for both tracks and runs the 5-step client-side schedule wizard with PNG download", async () => {
    const compactPrompt = buildCompactStudyAssistantSystemPrompt();
    const fullPrompt = buildStudyAssistantSystemPrompt();
    for (const prompt of [compactPrompt, fullPrompt]) {
      expect(prompt).toContain("السادس العلمي");
      expect(prompt).toContain("المنهج العربي");
      expect(prompt).toContain("المتميزين");
      expect(prompt).toContain("التربية الإسلامية");
      expect(prompt).toContain("اللغة العربية");
      expect(prompt).toContain("اللغة الإنكليزية");
      expect(prompt).toContain("الفيزياء");
      expect(prompt).toContain("الكيمياء");
      expect(prompt).toContain("الأحياء");
      expect(prompt).toContain("الرياضيات");
      expect(prompt).toContain("الفرنسية");
    }

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<StudyAssistantStudio />);
    fireEvent.click(screen.getByTestId("starter-chip-schedule"));
    expect(screen.getByTestId("study-schedule-wizard")).toBeInTheDocument();

    // Step 1: pick Excellence/English track
    expect(screen.getByTestId("schedule-step-1")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("schedule-track-excellence"));
    fireEvent.click(screen.getByTestId("schedule-next-btn"));

    // Step 2: subjects
    expect(screen.getByTestId("schedule-step-2")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("schedule-next-btn"));

    // Step 3: daily window
    expect(screen.getByTestId("schedule-step-3")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("schedule-next-btn"));

    // Step 4: target completion date
    expect(screen.getByTestId("schedule-step-4")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("schedule-next-btn"));

    // Step 5: optional rest days/classes & generate
    expect(screen.getByTestId("schedule-step-5")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("schedule-generate-btn"));

    // Zero network/API calls needed (100% free client-side schedule generation)
    expect(fetchMock).not.toHaveBeenCalled();

    const card = await screen.findByTestId("study-schedule-card");
    expect(card).toBeInTheDocument();
    expect(card).toHaveTextContent("منهج المتميزين");
    expect(screen.getByTestId("download-schedule-png-btn")).toHaveTextContent(
      "تحميل الجدول كصورة (PNG)",
    );

    // Compact chip above composer also remains strictly the single schedule chip
    expect(screen.getByTestId("composer-chip-schedule")).toHaveTextContent("إنشاء جدول دراسي");
  });
});
