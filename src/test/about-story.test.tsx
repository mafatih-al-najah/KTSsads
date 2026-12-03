import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ABOUT_STORY_MESSAGES, AboutStorySection } from "@/components/AboutStorySection";

describe("AboutStorySection", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.documentElement.dataset["palette"] = "default";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the exact verbatim Arabic wording across all three messages", () => {
    expect(ABOUT_STORY_MESSAGES).toHaveLength(3);
    expect(ABOUT_STORY_MESSAGES[0]?.paragraphs[0]).toBe(
      "سنة ونصف مرت واحنا شغالين، مو بس نرفع ملفات ونمشي.",
    );
    expect(ABOUT_STORY_MESSAGES[0]?.paragraphs[1]).toBe(
      "خلال هاي الفترة صارت عدنا أكثر من 1,000 ملزمة، وأكثر من 50 ملف لكتاب مؤشر، وفوك الـ 2,000 ملخص ومخطط حتى لا تتيه بالمادة وتختصر على نفسك هواي وقت.",
    );
    expect(ABOUT_STORY_MESSAGES[1]?.paragraphs[0]).toBe(
      "الشي اللي يخليني أوقف عنده هو الدورات المجانية: أكثر من 12 دورة، واستفاد منها أكثر من 10,000 طالب، ووراهن فريق يضم أكثر من 200 مصحح تعبوا وصححوا وتابعوا وياكم خطوة بخطوة.",
    );
    expect(ABOUT_STORY_MESSAGES[1]?.paragraphs[1]).toBe(
      "وبآخر شهرين ونصف بس، صارت أكثر من 3 ملايين زيارة—يعني الناس جانت موجودة وتعتمد على هذا المكان بجد.",
    );
    expect(ABOUT_STORY_MESSAGES[2]?.paragraphs[0]).toBe(
      "أكثر من 28 تعاون ويا مدرسين وقنوات حتى نجمعلكم الأفضل، والأهم من كل الأرقام هو المتابعة والحجي والتوجيه بكل الأوقات؛ نسمع، نساعد، ونحاول نكون سند بفترات الضغط اللي تمرون بيها.",
    );
    expect(ABOUT_STORY_MESSAGES[2]?.paragraphs[1]).toBe(
      "شكراً لكل واحد وثق، وشارك، وكان وياي من البداية لليوم",
    );
  });

  it("plays Phase 1 sequentially, transitions to Phase 2 unified view, renders no audio toggle, and supports replay", async () => {
    const { container } = render(<AboutStorySection holdDurationMs={4500} />);

    // Ensure no mute or sound toggle control exists anywhere
    expect(screen.queryByRole("button", { name: /صوت|كتم|mute|sound/i })).toBeNull();

    // Finish Message 1 typing -> still in Phase 1
    await act(async () => {
      await vi.advanceTimersByTimeAsync(11000);
    });
    expect(screen.queryByRole("button", { name: "إعادة العرض" })).toBeNull();
    expect(container.querySelectorAll(".story-milestone").length).toBeGreaterThanOrEqual(3);

    // Finish Message 1 hold + transition -> enters Message 2
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    // Finish Message 2 typing + hold + transition -> enters Message 3
    await act(async () => {
      await vi.advanceTimersByTimeAsync(22000);
    });
    // Finish Message 3 typing + hold + transition -> enters Phase 2 Unified View
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000);
    });

    expect(screen.getByText(/1,000 ملزمة/)).toBeTruthy();
    expect(screen.getByText(/10,000 طالب/)).toBeTruthy();
    expect(screen.getByText(/3 ملايين زيارة/)).toBeTruthy();
    expect(screen.getByText(/28 تعاون/)).toBeTruthy();

    const replayBtn = screen.getByRole("button", { name: "إعادة العرض" });
    expect(replayBtn).toBeTruthy();
    expect(screen.queryByRole("button", { name: /صوت|كتم|mute|sound/i })).toBeNull();

    fireEvent.click(replayBtn);
    expect(screen.queryByRole("button", { name: "إعادة العرض" })).toBeNull();
  });

  it("adapts to the host site's CSS theme variables without rendering a duplicate floating palette tester", () => {
    const { container } = render(<AboutStorySection />);
    expect(screen.queryByLabelText("تجربة ألوان الثيم")).toBeNull();
    const section = container.querySelector("section");
    expect(section?.style.getPropertyValue("--story-primary")).toContain("var(--primary");
    expect(section?.style.getPropertyValue("--story-accent")).toContain("var(--accent");
  });
});
