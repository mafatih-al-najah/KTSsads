import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StudyWorkspaceModal } from "@/components/StudyWorkspaceModal";
import { StudyWorkspaceNotes } from "@/components/StudyWorkspaceNotes";
import { StudyWorkspaceWhiteboard } from "@/components/StudyWorkspaceWhiteboard";
import { playWorkspaceTick, saveSoundEnabled } from "@/lib/action-sound";
import {
  countWordsAndChars,
  readStudyNotes,
  readWhiteboardState,
  sortStudyNotes,
} from "@/lib/study-workspace-storage";
import {
  applySmartAutoCorrect,
  DEFAULT_STUDY_SHORTCUTS,
  getWorkspaceFont,
  readWorkspaceTextPrefs,
} from "@/lib/study-workspace-text";

describe("السبورة والملاحظات (Whiteboard & Notes Studio Workspace)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    saveSoundEnabled(true);
    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      roundRect: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      mockCtx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/png;base64,stub",
    );
    if (typeof window.PointerEvent === "undefined") {
      class MockPointerEvent extends MouseEvent {
        pointerId: number;
        pointerType: string;
        width: number;
        height: number;
        pressure: number;
        constructor(type: string, params: PointerEventInit = {}) {
          super(type, params);
          this.pointerId = params.pointerId ?? 0;
          this.pointerType = params.pointerType ?? "mouse";
          this.width = params.width ?? 1;
          this.height = params.height ?? 1;
          this.pressure = params.pressure ?? 0.5;
        }
      }
      window.PointerEvent = MockPointerEvent as unknown as typeof PointerEvent;
    }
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
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("switches whiteboard backgrounds, drawing tools, ink colors, stroke size preview, and persists background in localStorage", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<StudyWorkspaceWhiteboard />);

    const canvas = screen.getByTestId("whiteboard-canvas");
    expect(canvas.className).toContain("touch-none");

    // Switch background presets
    fireEvent.click(screen.getByRole("button", { name: "منقطة" }));
    expect(readWhiteboardState().background).toBe("dots");
    fireEvent.click(screen.getByRole("button", { name: "مسطرة" }));
    expect(readWhiteboardState().background).toBe("lined");

    // Switch tools including Highlighter, Geometric Arrow, Eraser
    const highlighterBtn = screen.getByRole("button", { name: "تظليل" });
    fireEvent.click(highlighterBtn);
    expect(highlighterBtn).toHaveAttribute("aria-pressed", "true");

    const arrowBtn = screen.getByRole("button", { name: "سهم" });
    fireEvent.click(arrowBtn);
    expect(arrowBtn).toHaveAttribute("aria-pressed", "true");

    // Select stroke size slider and verify live circular brush preview updates
    const sizeSlider = screen.getByRole("slider", { name: "حجم القلم" });
    fireEvent.change(sizeSlider, { target: { value: "12" } });
    const previewDot = screen.getByTestId("brush-preview-dot");
    expect(previewDot.style.width).toBe("13.8px");

    // Select winter ink swatch (Icy Cyan)
    const cyanSwatch = screen.getByRole("button", { name: "سماوي جليدي" });
    fireEvent.click(cyanSwatch);
    expect(cyanSwatch).toHaveAttribute("aria-pressed", "true");

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("draws strokes, supports undo/redo and two-step clear, and stores strokes in localStorage", () => {
    render(<StudyWorkspaceWhiteboard />);
    const canvas = screen.getByTestId("whiteboard-canvas");

    fireEvent.pointerDown(canvas, {
      pointerId: 1,
      button: 0,
      pointerType: "mouse",
      clientX: 20,
      clientY: 20,
    });
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: "mouse", clientX: 60, clientY: 50 });
    fireEvent.pointerMove(canvas, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 110,
      clientY: 90,
    });
    fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: "mouse", clientX: 110, clientY: 90 });

    expect(readWhiteboardState().strokes).toHaveLength(1);

    const undoBtn = screen.getByRole("button", { name: "تراجع" });
    const redoBtn = screen.getByRole("button", { name: "إعادة" });
    expect(undoBtn).not.toBeDisabled();
    fireEvent.click(undoBtn);
    expect(readWhiteboardState().strokes).toHaveLength(0);
    expect(redoBtn).not.toBeDisabled();

    fireEvent.click(redoBtn);
    expect(readWhiteboardState().strokes).toHaveLength(1);

    // 2-step Clear confirmation
    fireEvent.click(screen.getByRole("button", { name: "مسح" }));
    const confirmBtn = screen.getByRole("button", { name: "تأكيد المسح؟" });
    fireEvent.click(confirmBtn);
    expect(readWhiteboardState().strokes).toHaveLength(0);
  });

  it("supports creating, pinning, tagging, counting words/chars, saving to localStorage, and deleting multi-note cards", () => {
    render(<StudyWorkspaceNotes />);

    const titleInput = screen.getByLabelText("عنوان الملاحظة");
    const bodyInput = screen.getByLabelText("نص الملاحظة");
    const subjectSelect = screen.getByLabelText("المادة:");

    fireEvent.change(titleInput, { target: { value: "ملخص المتسعات" } });
    fireEvent.change(bodyInput, { target: { value: "السعة الكهربائية تتناسب طردياً مع المساحة" } });
    fireEvent.change(subjectSelect, { target: { value: "physics" } });

    expect(screen.getByText(/8 كلمة/)).toBeInTheDocument();
    expect(screen.getByText("تم الحفظ محلياً")).toBeInTheDocument();

    // Create a second note and pin the first one to top
    fireEvent.click(screen.getByRole("button", { name: "ملاحظة جديدة" }));
    fireEvent.change(screen.getByLabelText("عنوان الملاحظة"), {
      target: { value: "ملاحظة ثانية" },
    });

    const storedAfterTwo = readStudyNotes();
    expect(storedAfterTwo).toHaveLength(2);

    const pinButtons = screen.getAllByRole("button", { name: "تثبيت الملاحظة" });
    const targetPinButton = pinButtons[pinButtons.length - 1];
    expect(targetPinButton).toBeDefined();
    if (targetPinButton) fireEvent.click(targetPinButton);

    const sorted = sortStudyNotes(readStudyNotes());
    expect(sorted[0]?.pinned).toBe(true);
    expect(sorted[0]?.title).toBe("ملخص المتسعات");

    // Delete pinned note
    fireEvent.click(screen.getByRole("button", { name: "حذف ملخص المتسعات" }));
    expect(readStudyNotes()).toHaveLength(1);
  });

  it("switches smoothly between وايت بورد and نوتس tabs inside StudyWorkspaceModal", async () => {
    render(<StudyWorkspaceModal open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("tab", { name: "وايت بورد" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("whiteboard-canvas")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "نوتس" }));
    await waitFor(() => {
      expect(screen.getByLabelText("عنوان الملاحظة")).toBeInTheDocument();
    });
  });

  it("respects header mute preference for workspace Web Audio micro-ticks and counts Arabic words accurately", () => {
    const createOscillator = vi.fn(() => ({
      type: "sine",
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }));
    const createGain = vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }));
    class MockAudioContext {
      state = "running";
      currentTime = 0;
      sampleRate = 44100;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createOscillator = createOscillator;
      createGain = createGain;
    }
    vi.stubGlobal("AudioContext", MockAudioContext);

    saveSoundEnabled(false);
    playWorkspaceTick("tool");
    playWorkspaceTick("pin");
    playWorkspaceTick("export");
    expect(createOscillator).not.toHaveBeenCalled();

    saveSoundEnabled(true);
    playWorkspaceTick("export");
    expect(createOscillator).toHaveBeenCalledTimes(3);

    expect(countWordsAndChars("قوانين الحركة", "القانون الأول لنيوتن")).toEqual({
      words: 5,
      chars: 33,
    });
  });

  it("enforces iPad-friendly Smart Palm Rejection (finger draws when no stylus active, pen ignores simultaneous touch + 250ms cooldown, Stylus-Only toggles ON/OFF cleanly)", () => {
    let now = 10_000;
    const nowSpy = vi.spyOn(Date, "now").mockImplementation(() => now);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<StudyWorkspaceWhiteboard />);
    const canvas = screen.getByTestId("whiteboard-canvas");
    expect(canvas.className).toContain("touch-none");
    expect(canvas.className).toContain("whiteboard-canvas-surface");

    // Typical iPadOS finger contact (width ~48, height ~44 CSS px) MUST draw cleanly when no stylus is active & Stylus-Only is OFF
    fireEvent.pointerDown(canvas, {
      pointerId: 10,
      pointerType: "touch",
      width: 48,
      height: 44,
      clientX: 40,
      clientY: 40,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 10,
      pointerType: "touch",
      width: 48,
      height: 44,
      clientX: 90,
      clientY: 90,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 10,
      pointerType: "touch",
      clientX: 90,
      clientY: 90,
    });
    expect(readWhiteboardState().strokes).toHaveLength(1);

    // Normal finger contact also draws cleanly when Stylus-Only is OFF
    fireEvent.pointerDown(canvas, {
      pointerId: 11,
      pointerType: "touch",
      width: 14,
      height: 14,
      clientX: 25,
      clientY: 25,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 11,
      pointerType: "touch",
      width: 14,
      height: 14,
      clientX: 70,
      clientY: 70,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 11,
      pointerType: "touch",
      clientX: 70,
      clientY: 70,
    });
    expect(readWhiteboardState().strokes).toHaveLength(2);

    // Layer 1: Active pen ignores simultaneous touch AND blocks touch during 250ms post-pen cooldown
    fireEvent.pointerDown(canvas, {
      pointerId: 20,
      pointerType: "pen",
      clientX: 10,
      clientY: 10,
    });
    // Simultaneous palm/finger touch while pen is down must be ignored
    fireEvent.pointerDown(canvas, {
      pointerId: 21,
      pointerType: "touch",
      width: 12,
      height: 12,
      clientX: 120,
      clientY: 120,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 21,
      pointerType: "touch",
      clientX: 120,
      clientY: 120,
    });
    // Finish pen stroke at t = 10_100
    now = 10_100;
    fireEvent.pointerMove(canvas, {
      pointerId: 20,
      pointerType: "pen",
      clientX: 85,
      clientY: 55,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 20,
      pointerType: "pen",
      clientX: 85,
      clientY: 55,
    });
    expect(readWhiteboardState().strokes).toHaveLength(3);

    // Touch within 250ms cool-down window (at t = 10_220) is rejected
    now = 10_220;
    fireEvent.pointerDown(canvas, {
      pointerId: 22,
      pointerType: "touch",
      width: 12,
      height: 12,
      clientX: 15,
      clientY: 15,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 22,
      pointerType: "touch",
      clientX: 15,
      clientY: 15,
    });
    expect(readWhiteboardState().strokes).toHaveLength(3);

    // Touch after cool-down window expires (at t = 10_400) draws normally
    now = 10_400;
    fireEvent.pointerDown(canvas, {
      pointerId: 23,
      pointerType: "touch",
      width: 12,
      height: 12,
      clientX: 30,
      clientY: 30,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 23,
      pointerType: "touch",
      clientX: 30,
      clientY: 30,
    });
    expect(readWhiteboardState().strokes).toHaveLength(4);

    // Layer 2: Stylus-Only toggle button persists in localStorage, blocks touch, allows pen & mouse
    const palmToggle = screen.getByRole("button", { name: "رفض راحة اليد / القلم فقط" });
    expect(palmToggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(palmToggle);
    expect(palmToggle).toHaveAttribute("aria-pressed", "true");
    expect(readWhiteboardState().stylusOnly).toBe(true);

    // Normal finger touch must be blocked when Stylus-Only is ON
    fireEvent.pointerDown(canvas, {
      pointerId: 30,
      pointerType: "touch",
      width: 10,
      height: 10,
      clientX: 50,
      clientY: 50,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 30,
      pointerType: "touch",
      clientX: 50,
      clientY: 50,
    });
    expect(readWhiteboardState().strokes).toHaveLength(4);

    // Pen and Mouse still work cleanly (including Highlighter)
    fireEvent.click(screen.getByRole("button", { name: "تظليل" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 31,
      pointerType: "pen",
      clientX: 60,
      clientY: 60,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 31,
      pointerType: "pen",
      clientX: 95,
      clientY: 95,
    });
    expect(readWhiteboardState().strokes).toHaveLength(5);

    // Toggling Stylus-Only OFF immediately restores finger drawing cleanly
    fireEvent.click(palmToggle);
    expect(palmToggle).toHaveAttribute("aria-pressed", "false");
    expect(readWhiteboardState().stylusOnly).toBe(false);
    fireEvent.pointerDown(canvas, {
      pointerId: 32,
      pointerType: "touch",
      width: 44,
      height: 44,
      clientX: 40,
      clientY: 80,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 32,
      pointerType: "touch",
      clientX: 80,
      clientY: 80,
    });
    expect(readWhiteboardState().strokes).toHaveLength(6);

    // PNG Export still works cleanly
    fireEvent.click(screen.getByRole("button", { name: "تصدير PNG" }));
    expect(clickSpy).toHaveBeenCalledTimes(1);

    nowSpy.mockRestore();
  });

  it("supports opt-in Smart Auto-Correct, editable local dictionary, instant Undo hint, and multi-font selector across Notes & Whiteboard Text Tool", () => {
    // 1. Unit checks for Smart Auto-Correct engine
    expect(applySmartAutoCorrect("ف1", "ف1 ", DEFAULT_STUDY_SHORTCUTS, false).corrected).toBe(
      false,
    );

    const expanded = applySmartAutoCorrect("ف1", "ف1 ", DEFAULT_STUDY_SHORTCUTS, true);
    expect(expanded.corrected).toBe(true);
    expect(expanded.value).toBe("الفصل الأول ");
    expect(expanded.undoValue).toBe("ف1 ");

    const arabicPunct = applySmartAutoCorrect(
      "كيف حالك",
      "كيف حالك?",
      DEFAULT_STUDY_SHORTCUTS,
      true,
    );
    expect(arabicPunct.corrected).toBe(true);
    expect(arabicPunct.value).toBe("كيف حالك؟");

    const deletion = applySmartAutoCorrect(
      "الفصل الأول ",
      "الفصل الأول",
      DEFAULT_STUDY_SHORTCUTS,
      true,
    );
    expect(deletion.corrected).toBe(false);

    // 2. Notes editor attributes, font pairing, opt-in Smart Auto-Correct & Undo hint, and editable dictionary
    render(<StudyWorkspaceNotes />);

    const titleInput = screen.getByLabelText("عنوان الملاحظة");
    const bodyInput = screen.getByLabelText("نص الملاحظة");
    expect(titleInput).toHaveAttribute("dir", "auto");
    expect(bodyInput).toHaveAttribute("dir", "auto");
    expect(bodyInput).toHaveAttribute("spellcheck", "true");
    expect(bodyInput).toHaveAttribute("autocorrect", "on");
    expect(bodyInput).toHaveAttribute("autocapitalize", "sentences");

    // Multi-font selector updates editor font & persists in localStorage
    const fontSelect = screen.getByLabelText("خط الملاحظات");
    fireEvent.change(fontSelect, { target: { value: "jetbrains-formula" } });
    expect(readWorkspaceTextPrefs().fontId).toBe("jetbrains-formula");
    expect((bodyInput as HTMLTextAreaElement).style.fontFamily).toContain("JetBrains Mono");
    expect(getWorkspaceFont("jetbrains-formula").cssFamily).toContain("IBM Plex Sans Arabic");

    // Add custom shortcut in Dictionary & enable Smart Auto-Correct
    fireEvent.click(screen.getByRole("button", { name: "قاموس الاختصارات" }));
    fireEvent.change(screen.getByLabelText("الاختصار"), { target: { value: "ط/" } });
    fireEvent.change(screen.getByLabelText("النص الكامل"), { target: { value: "الطاقة:" } });
    fireEvent.click(screen.getByRole("button", { name: "إضافة اختصار" }));

    const autoCorrectBtn = screen.getByRole("button", { name: "التصحيح الذكي" });
    expect(autoCorrectBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(autoCorrectBtn);
    expect(readWorkspaceTextPrefs().smartAutoCorrect).toBe(true);

    fireEvent.change(bodyInput, { target: { value: "ط/ " } });
    expect((bodyInput as HTMLTextAreaElement).value).toBe("الطاقة: ");

    // Instant Undo hint restores original pre-correction text
    const undoAutoCorrectBtn = screen.getByRole("button", { name: "تراجع عن التصحيح" });
    fireEvent.click(undoAutoCorrectBtn);
    expect((bodyInput as HTMLTextAreaElement).value).toBe("ط/ ");

    cleanup();

    // 3. Whiteboard Canvas Text Tool (dock icon + toolbar + font size/color + Enter/outside commit)
    render(<StudyWorkspaceWhiteboard />);
    fireEvent.click(screen.getByTestId("dock-text-tool"));
    expect(screen.getByTestId("whiteboard-text-toolbar")).toBeInTheDocument();

    const canvas = screen.getByTestId("whiteboard-canvas");
    fireEvent.pointerDown(canvas, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: 120,
      clientY: 100,
    });

    const canvasTextBox = screen.getByTestId("canvas-text-box");
    expect(canvasTextBox).toBeInTheDocument();
    const canvasTextarea = screen.getByLabelText("نص على السبورة");
    expect(canvasTextarea).toHaveAttribute("dir", "auto");
    expect(canvasTextarea).toHaveAttribute("spellcheck", "true");
    expect(canvasTextarea).toHaveAttribute("autocorrect", "on");

    // Pick classic/handwriting font & adjust font size + ink color via floating dock controls
    fireEvent.change(screen.getByLabelText("خط نص السبورة"), {
      target: { value: "amiri-caveat" },
    });
    expect(readWorkspaceTextPrefs().fontId).toBe("amiri-caveat");

    fireEvent.change(screen.getByRole("slider", { name: "حجم القلم" }), {
      target: { value: "28" },
    });
    expect(readWorkspaceTextPrefs().canvasFontSize).toBe(28);
    expect((canvasTextarea as HTMLTextAreaElement).style.fontSize).toBe("28px");

    fireEvent.click(screen.getByRole("button", { name: "زمردي هادئ" }));
    expect(screen.getByTestId("canvas-text-box")).toBeInTheDocument();

    fireEvent.change(canvasTextarea, { target: { value: "ف1 " } });
    expect((canvasTextarea as HTMLTextAreaElement).value).toBe("الفصل الأول ");

    // Commit by pressing Enter
    fireEvent.keyDown(canvasTextarea, { key: "Enter" });
    const savedBoard = readWhiteboardState();
    expect(savedBoard.strokes).toHaveLength(1);
    expect(savedBoard.strokes[0]?.tool).toBe("text");
    expect(savedBoard.strokes[0]?.text).toBe("الفصل الأول");
    expect(savedBoard.strokes[0]?.fontId).toBe("amiri-caveat");
    expect(savedBoard.strokes[0]?.size).toBe(28);
    expect(savedBoard.strokes[0]?.colorId).toBe("emerald");

    // Open a second text box, toggle Smart Auto-Correct OFF to verify native attrs, then commit by clicking outside
    fireEvent.pointerDown(canvas, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: 160,
      clientY: 140,
    });
    const wbAutoCorrectBtn = screen.getByRole("button", { name: "التصحيح الذكي للسبورة" });
    fireEvent.click(wbAutoCorrectBtn);
    expect(readWorkspaceTextPrefs().smartAutoCorrect).toBe(false);
    const secondTextarea = screen.getByLabelText("نص على السبورة");
    expect(secondTextarea).toHaveAttribute("spellcheck", "false");
    expect(secondTextarea).toHaveAttribute("autocorrect", "off");

    fireEvent.change(screen.getByLabelText("خط نص السبورة"), {
      target: { value: "almarai-inter" },
    });
    fireEvent.change(secondTextarea, { target: { value: "Newton Law" } });
    fireEvent.pointerDown(document.body);
    expect(readWhiteboardState().strokes).toHaveLength(2);
    expect(readWhiteboardState().strokes[1]?.fontId).toBe("almarai-inter");

    // Undo / Redo works for canvas text items too
    fireEvent.click(screen.getByRole("button", { name: "تراجع" }));
    expect(readWhiteboardState().strokes).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "إعادة" }));
    expect(readWhiteboardState().strokes).toHaveLength(2);

    // 4. Optional Smart Smoothing / Straighten snaps near-straight freehand stroke cleanly
    fireEvent.click(screen.getByRole("button", { name: "قلم حبر" }));
    const smoothToggle = screen.getByTestId("smart-smoothing-toggle");
    expect(smoothToggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(smoothToggle);
    expect(readWhiteboardState().smartSmoothing).toBe(true);

    fireEvent.pointerDown(canvas, {
      pointerId: 2,
      pointerType: "mouse",
      button: 0,
      clientX: 20,
      clientY: 20,
    });
    fireEvent.pointerMove(canvas, { pointerId: 2, pointerType: "mouse", clientX: 60, clientY: 22 });
    fireEvent.pointerMove(canvas, {
      pointerId: 2,
      pointerType: "mouse",
      clientX: 110,
      clientY: 19,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 2,
      pointerType: "mouse",
      clientX: 170,
      clientY: 21,
    });
    fireEvent.pointerUp(canvas, { pointerId: 2, pointerType: "mouse", clientX: 170, clientY: 21 });

    const smoothedStroke = readWhiteboardState().strokes[2];
    expect(smoothedStroke?.tool).toBe("pen");
    expect(smoothedStroke?.points).toHaveLength(2);
  });

  it("keeps canvas text textarea focused inside StudyWorkspaceModal even when stylusOnly is active or tapping with touch", () => {
    render(<StudyWorkspaceModal open onOpenChange={vi.fn()} />);

    // Enable Stylus-Only mode, then select Text tool from upper ribbon
    fireEvent.click(screen.getByRole("button", { name: "رفض راحة اليد / القلم فقط" }));
    expect(readWhiteboardState().stylusOnly).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "نص" }));

    const canvas = screen.getByTestId("whiteboard-canvas");

    // Huge resting palm touch must still be rejected even in Text mode
    fireEvent.pointerDown(canvas, {
      pointerId: 40,
      pointerType: "touch",
      width: 72,
      height: 68,
      clientX: 100,
      clientY: 100,
    });
    expect(screen.queryByTestId("canvas-text-box")).not.toBeInTheDocument();

    // Normal iPad finger touch tap opens the text box even when Stylus-Only is active
    fireEvent.pointerDown(canvas, {
      pointerId: 41,
      pointerType: "touch",
      width: 44,
      height: 44,
      clientX: 120,
      clientY: 90,
    });
    expect(screen.getByTestId("canvas-text-box")).toBeInTheDocument();
    const textareaAfterTouch = screen.getByLabelText("نص على السبورة");
    expect(document.activeElement).toBe(textareaAfterTouch);

    // Repositioning an empty draft moves it cleanly to the new spot
    const firstTop = screen.getByTestId("canvas-text-box").style.top;
    fireEvent.pointerDown(canvas, {
      pointerId: 42,
      pointerType: "mouse",
      button: 0,
      clientX: 200,
      clientY: 180,
    });
    const mouseDownEvt = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    canvas.dispatchEvent(mouseDownEvt);
    expect(mouseDownEvt.defaultPrevented).toBe(true);
    fireEvent.click(canvas);

    const movedBox = screen.getByTestId("canvas-text-box");
    expect(movedBox.style.top).not.toBe(firstTop);
    const activeTextarea = screen.getByLabelText("نص على السبورة");
    expect(document.activeElement).toBe(activeTextarea);

    // Clicking inside the floating text box card keeps it open and focused
    fireEvent.pointerDown(movedBox);
    fireEvent.click(movedBox);
    expect(document.activeElement).toBe(activeTextarea);

    fireEvent.change(activeTextarea, { target: { value: "فيزياء السادس" } });
    fireEvent.keyDown(activeTextarea, { key: "Enter" });
    expect(readWhiteboardState().strokes).toHaveLength(1);
    expect(readWhiteboardState().strokes[0]?.text).toBe("فيزياء السادس");
  });

  it("supports real zoom controls (50%-300%), accurate touch/pen drawing while zoomed, and real-browser two-finger pinch-zoom+pan", () => {
    let now = 50_000;
    const nowSpy = vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      left: 40,
      top: 60,
      right: 840,
      bottom: 520,
      width: 800,
      height: 460,
      x: 40,
      y: 60,
      toJSON: () => ({}),
    } as DOMRect);

    render(<StudyWorkspaceWhiteboard />);

    const viewport = screen.getByTestId("whiteboard-viewport");
    const canvas = screen.getByTestId("whiteboard-canvas");
    expect(viewport.className).toContain("overflow-hidden");
    expect(viewport.className).toContain("touch-none");
    expect(canvas.className).toContain("touch-none");

    const zoomIn = screen.getByTestId("whiteboard-zoom-in");
    const zoomOut = screen.getByTestId("whiteboard-zoom-out");
    const zoomReset = screen.getByTestId("whiteboard-zoom-reset");
    const zoomFit = screen.getByTestId("whiteboard-zoom-fit");

    expect(zoomReset).toHaveTextContent("100%");
    expect(zoomFit).toHaveTextContent("إعادة العرض");

    // Zoom in to 300% (8 steps of 25%) and verify max clamp
    for (let i = 0; i < 8; i += 1) {
      fireEvent.click(zoomIn);
    }
    expect(zoomReset).toHaveTextContent("300%");
    expect(zoomIn).toBeDisabled();

    // Draw with pen at viewport center (clientX: 440, clientY: 290 since rect.left=40, rect.top=60)
    // While zoomed 300% around viewport center (400, 230), screen delta (+90, +60) => sheet delta (+30, +20)
    fireEvent.pointerDown(canvas, {
      pointerId: 50,
      button: 0,
      pointerType: "pen",
      clientX: 440,
      clientY: 290,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 50,
      pointerType: "pen",
      clientX: 530,
      clientY: 350,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 50,
      pointerType: "pen",
      clientX: 530,
      clientY: 350,
    });

    const penStroke = readWhiteboardState().strokes[0];
    expect(penStroke?.points[0]?.x).toBeCloseTo(400, 1);
    expect(penStroke?.points[0]?.y).toBeCloseTo(230, 1);
    expect(penStroke?.points[1]?.x).toBeCloseTo(430, 1);
    expect(penStroke?.points[1]?.y).toBeCloseTo(250, 1);

    // Advance past the 250ms post-pen cooldown, zoom to 250%, and verify direct single-finger touch drawing accuracy
    now += 350;
    fireEvent.click(zoomOut);
    fireEvent.click(zoomOut);
    expect(zoomReset).toHaveTextContent("250%");

    fireEvent.pointerDown(canvas, {
      pointerId: 51,
      pointerType: "touch",
      width: 44,
      height: 44,
      clientX: 440,
      clientY: 290,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 51,
      pointerType: "touch",
      width: 44,
      height: 44,
      clientX: 540,
      clientY: 340,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 51,
      pointerType: "touch",
      clientX: 540,
      clientY: 340,
    });

    const touchStroke = readWhiteboardState().strokes[1];
    expect(touchStroke?.points[0]?.x).toBeCloseTo(400, 1);
    expect(touchStroke?.points[0]?.y).toBeCloseTo(230, 1);
    expect(touchStroke?.points[1]?.x).toBeCloseTo(440, 1);
    expect(touchStroke?.points[1]?.y).toBeCloseTo(250, 1);

    nowSpy.mockRestore();

    // Zoom out all the way to 50% clamp, then Reset View back to 100%
    for (let i = 0; i < 10; i += 1) {
      if (!(zoomOut as HTMLButtonElement).disabled) fireEvent.click(zoomOut);
    }
    expect(zoomReset).toHaveTextContent("50%");
    expect(zoomOut).toBeDisabled();

    fireEvent.click(zoomFit);
    expect(zoomReset).toHaveTextContent("100%");

    // Simulate real iPhone/Android/iPad releasePointerCapture -> synchronous lostpointercapture
    // when a second finger lands during a 1-finger touch.
    canvas.setPointerCapture = vi.fn();
    canvas.hasPointerCapture = vi.fn().mockReturnValue(true);
    canvas.releasePointerCapture = vi.fn((id: number) => {
      fireEvent.lostPointerCapture(canvas, { pointerId: id, pointerType: "touch" });
    });

    fireEvent.pointerDown(canvas, {
      pointerId: 60,
      pointerType: "touch",
      clientX: 340,
      clientY: 260,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 61,
      pointerType: "touch",
      clientX: 540,
      clientY: 260,
    });
    // Spread fingers from distance 200 -> 320 (1.6x => 160%) AND shift midpoint right (+60px pan)
    fireEvent.pointerMove(canvas, {
      pointerId: 61,
      pointerType: "touch",
      clientX: 660,
      clientY: 260,
    });
    expect(zoomReset).toHaveTextContent("160%");
    fireEvent.pointerUp(canvas, {
      pointerId: 60,
      pointerType: "touch",
      clientX: 340,
      clientY: 260,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 61,
      pointerType: "touch",
      clientX: 660,
      clientY: 260,
    });

    // No accidental ink stroke was saved during the two-finger pinch gesture
    expect(readWhiteboardState().strokes).toHaveLength(2);
    // Midpoint moved from (440, 260) -> (500, 260) so sheet point (400, 200) is now under client (500, 260).
    // Drawing a single-finger touch right at client (500, 260) MUST map back to sheet (400, 200) (zero offset!).
    fireEvent.pointerDown(canvas, {
      pointerId: 62,
      pointerType: "touch",
      clientX: 500,
      clientY: 260,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 62,
      pointerType: "touch",
      clientX: 580,
      clientY: 340,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 62,
      pointerType: "touch",
      clientX: 580,
      clientY: 340,
    });
    const afterPinchStroke = readWhiteboardState().strokes[2];
    expect(afterPinchStroke?.points[0]?.x).toBeCloseTo(400, 1);
    expect(afterPinchStroke?.points[0]?.y).toBeCloseTo(200, 1);
    expect(afterPinchStroke?.points[1]?.x).toBeCloseTo(450, 1);
    expect(afterPinchStroke?.points[1]?.y).toBeCloseTo(250, 1);
  });

  it("supports multi-page sheets (add, switch, isolate strokes, duplicate, delete) and migrates legacy single-page saves", () => {
    // Seed legacy single-page format without `pages` array
    window.localStorage.setItem(
      "kts_whiteboard_v1",
      JSON.stringify({
        background: "dots",
        stylusOnly: false,
        smartSmoothing: false,
        strokes: [
          {
            id: "legacy-s1",
            tool: "pen",
            colorId: "midnight",
            size: 4,
            points: [
              { x: 10, y: 10 },
              { x: 50, y: 50 },
            ],
          },
        ],
      }),
    );

    const migrated = readWhiteboardState();
    expect(migrated.pages).toHaveLength(1);
    expect(migrated.background).toBe("dots");
    expect(migrated.strokes).toHaveLength(1);

    render(<StudyWorkspaceWhiteboard />);

    // Delete button is hidden when only 1 sheet exists
    expect(screen.queryByTestId("whiteboard-delete-page")).not.toBeInTheDocument();
    expect(screen.getByTestId("whiteboard-page-tab-1")).toHaveAttribute("aria-selected", "true");

    // Add Page 2 and verify clean isolated empty sheet
    fireEvent.click(screen.getByTestId("whiteboard-add-page"));
    expect(screen.getByTestId("whiteboard-page-tab-2")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("whiteboard-delete-page")).toBeInTheDocument();
    expect(readWhiteboardState().pages).toHaveLength(2);
    expect(readWhiteboardState().strokes).toHaveLength(0);

    // Draw a stroke on Page 2
    const canvas = screen.getByTestId("whiteboard-canvas");
    fireEvent.pointerDown(canvas, {
      pointerId: 70,
      button: 0,
      pointerType: "mouse",
      clientX: 30,
      clientY: 30,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 70,
      pointerType: "mouse",
      clientX: 80,
      clientY: 80,
    });
    expect(readWhiteboardState().strokes).toHaveLength(1);

    // Switch back to Page 1 -> legacy stroke still intact
    fireEvent.click(screen.getByTestId("whiteboard-page-tab-1"));
    expect(readWhiteboardState().strokes).toHaveLength(1);
    expect(readWhiteboardState().strokes[0]?.id).toBe("legacy-s1");

    // Duplicate Page 1 -> creates Page 2 (total 3 pages) with copied stroke and fresh ID
    fireEvent.click(screen.getByTestId("whiteboard-duplicate-page"));
    const afterDup = readWhiteboardState();
    expect(afterDup.pages).toHaveLength(3);
    expect(afterDup.strokes).toHaveLength(1);
    expect(afterDup.strokes[0]?.id).not.toBe("legacy-s1");

    // Delete duplicated active page -> back to 2 pages cleanly
    fireEvent.click(screen.getByTestId("whiteboard-delete-page"));
    expect(readWhiteboardState().pages).toHaveLength(2);
  });

  it("aligns mouse, touch, and Apple Pencil ink accurately at 100%, 150%, and 200% zoom with border and CSS scale offsets", () => {
    let now = 80_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2.5);

    // Simulate a canvas whose layout box is 800x460 with 5px borders (offset=810x470),
    // rendered inside a CSS scale(0.8) ancestor transform starting at (50, 70).
    // (5 * 0.8 = 4.0 exact integer so jsdom PointerEvent does not truncate clientX/clientY.)
    const transformScale = 0.8;
    const border = 5;
    const clientW = 800;
    const clientH = 460;
    const rectLeft = 50;
    const rectTop = 70;
    const scaledBorder = border * transformScale;
    const scaledContentW = clientW * transformScale;
    const scaledContentH = clientH * transformScale;

    render(<StudyWorkspaceWhiteboard />);
    const canvas = screen.getByTestId("whiteboard-canvas") as HTMLCanvasElement;
    expect(canvas.className).toContain("absolute");
    expect(canvas.className).toContain("inset-0");
    expect(canvas.className).toContain("touch-none");

    Object.defineProperty(canvas, "clientWidth", { value: clientW, configurable: true });
    Object.defineProperty(canvas, "clientHeight", { value: clientH, configurable: true });
    Object.defineProperty(canvas, "offsetWidth", {
      value: clientW + border * 2,
      configurable: true,
    });
    Object.defineProperty(canvas, "offsetHeight", {
      value: clientH + border * 2,
      configurable: true,
    });
    Object.defineProperty(canvas, "clientLeft", { value: border, configurable: true });
    Object.defineProperty(canvas, "clientTop", { value: border, configurable: true });

    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: rectLeft,
      top: rectTop,
      right: rectLeft + (clientW + border * 2) * transformScale,
      bottom: rectTop + (clientH + border * 2) * transformScale,
      width: (clientW + border * 2) * transformScale,
      height: (clientH + border * 2) * transformScale,
      x: rectLeft,
      y: rectTop,
      toJSON: () => ({}),
    } as DOMRect);

    // Re-sync dimensions after mocking canvas box metrics
    fireEvent(window, new Event("resize"));
    if (window.visualViewport) {
      window.visualViewport.dispatchEvent(new Event("resize"));
    }

    const toClient = (contentX: number, contentY: number) => ({
      clientX: rectLeft + scaledBorder + (contentX / clientW) * scaledContentW,
      clientY: rectTop + scaledBorder + (contentY / clientH) * scaledContentH,
    });

    const zoomIn = screen.getByTestId("whiteboard-zoom-in");
    const zoomReset = screen.getByTestId("whiteboard-zoom-reset");
    const cases: Array<{
      pointerType: "mouse" | "touch" | "pen";
      clicks: number;
      expectedZoom: number;
      pointerId: number;
      targetContentX: number;
      targetContentY: number;
    }> = [
      {
        pointerType: "mouse",
        clicks: 0,
        expectedZoom: 1,
        pointerId: 101,
        targetContentX: 200,
        targetContentY: 120,
      },
      {
        pointerType: "touch",
        clicks: 2,
        expectedZoom: 1.5,
        pointerId: 102,
        targetContentX: 460,
        targetContentY: 290,
      },
      {
        pointerType: "pen",
        clicks: 2,
        expectedZoom: 2,
        pointerId: 103,
        targetContentX: 520,
        targetContentY: 310,
      },
    ];

    for (const c of cases) {
      for (let i = 0; i < c.clicks; i += 1) {
        fireEvent.click(zoomIn);
      }
      expect(zoomReset).toHaveTextContent(`${Math.round(c.expectedZoom * 100)}%`);
      now += 400; // clear post-pen cooldown

      const pos = toClient(c.targetContentX, c.targetContentY);
      fireEvent.pointerDown(canvas, {
        pointerId: c.pointerId,
        button: 0,
        pointerType: c.pointerType,
        width: c.pointerType === "touch" ? 28 : 2,
        height: c.pointerType === "touch" ? 28 : 2,
        clientX: pos.clientX,
        clientY: pos.clientY,
      });
      fireEvent.pointerUp(canvas, {
        pointerId: c.pointerId,
        pointerType: c.pointerType,
        clientX: pos.clientX,
        clientY: pos.clientY,
      });
    }

    const strokes = readWhiteboardState().strokes;
    expect(strokes).toHaveLength(3);

    // At 100% zoom: sheet === content
    expect(strokes[0]?.points[0]?.x).toBeCloseTo(200, 1);
    expect(strokes[0]?.points[0]?.y).toBeCloseTo(120, 1);

    // At 150% zoom centered around viewport center (400, 230):
    // sheet = 400 + (content - 400) / 1.5
    expect(strokes[1]?.points[0]?.x).toBeCloseTo(400 + (460 - 400) / 1.5, 1);
    expect(strokes[1]?.points[0]?.y).toBeCloseTo(230 + (290 - 230) / 1.5, 1);

    // At 200% zoom centered around viewport center (400, 230):
    // sheet = 400 + (content - 400) / 2.0
    expect(strokes[2]?.points[0]?.x).toBeCloseTo(400 + (520 - 400) / 2, 1);
    expect(strokes[2]?.points[0]?.y).toBeCloseTo(230 + (310 - 230) / 2, 1);
  });
});
