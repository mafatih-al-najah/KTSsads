import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AboutStorySection } from "@/components/AboutStorySection";
import {
  STORY_CLIPS,
  storyAudioPlayer,
  UNIFIED_STORY_MESSAGES,
  type StoryParagraph,
} from "@/lib/story-narration";

function reconstructParagraphText(paragraph: StoryParagraph): string {
  return paragraph.words
    .map((w, idx) => (w.noSpaceAfter || idx === paragraph.words.length - 1 ? w.text : `${w.text} `))
    .join("");
}

describe("AboutStorySection (word-level synchronized voiceover)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    storyAudioPlayer.reset();
    document.documentElement.dataset["palette"] = "default";
    document.documentElement.style.removeProperty("--primary-color");
  });

  afterEach(() => {
    storyAudioPlayer.reset();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("maps exact verbatim text, word timestamps, and audio URLs for the 3 attached MP3 files", () => {
    expect(STORY_CLIPS).toHaveLength(3);
    expect(STORY_CLIPS.map((c) => c.audioUrl)).toEqual([
      "/assets/aistudio/______1_b65223f3.mp3",
      "/assets/aistudio/______2_470659bd.mp3",
      "/assets/aistudio/______3_bd8fa3b5.mp3",
    ]);

    const reconstructed = STORY_CLIPS.map((clip) => [
      reconstructParagraphText(clip.paragraphs[0]),
      reconstructParagraphText(clip.paragraphs[1]),
    ]);

    expect(reconstructed).toEqual(UNIFIED_STORY_MESSAGES.map((m) => [...m.paragraphs]));

    for (const clip of STORY_CLIPS) {
      expect(clip.envelope50ms.length).toBeGreaterThan(100);
      let prevStart = 0;
      for (const para of clip.paragraphs) {
        for (const word of para.words) {
          expect(word.startTime).toBeGreaterThanOrEqual(prevStart);
          expect(word.endTime).toBeGreaterThan(word.startTime);
          expect(word.endTime).toBeLessThanOrEqual(clip.durationSec);
          prevStart = word.startTime;
        }
      }
    }
  });

  it("reveals words at exact audio.currentTime timestamps, pauses 1.5s between clips, and shows unified finale", async () => {
    const playedSrcs: string[] = [];
    const mockCtrl = {
      currentTime: 0,
      duration: 19.128,
      ended: false,
      triggerTimeUpdate: (_t: number) => {},
      triggerEnded: () => {},
    };

    class MockAudio {
      src = "";
      preload = "auto";
      paused = false;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      ontimeupdate: (() => void) | null = null;

      get currentTime() {
        return mockCtrl.currentTime;
      }
      set currentTime(v: number) {
        mockCtrl.currentTime = v;
      }
      get duration() {
        return mockCtrl.duration;
      }
      get ended() {
        return mockCtrl.ended;
      }

      constructor() {
        mockCtrl.triggerTimeUpdate = (t: number) => {
          mockCtrl.currentTime = t;
          this.ontimeupdate?.();
        };
        mockCtrl.triggerEnded = () => {
          mockCtrl.ended = true;
          this.onended?.();
        };
      }

      load = vi.fn();
      pause = vi.fn();
      play = vi.fn(() => {
        if (this.src && !this.src.startsWith("data:")) {
          playedSrcs.push(this.src);
          mockCtrl.ended = false;
          this.paused = false;
          if (this.src.includes("______1_")) mockCtrl.duration = 19.128;
          if (this.src.includes("______2_")) mockCtrl.duration = 27.144;
          if (this.src.includes("______3_")) mockCtrl.duration = 22.464;
        }
        return Promise.resolve();
      });
    }

    vi.stubGlobal("Audio", MockAudio);

    render(<AboutStorySection clipPauseMs={1500} />);

    expect(screen.queryByRole("img", { name: /شخصية/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "استمع لقصتنا" }));

    await act(async () => {
      await Promise.resolve();
    });

    expect(playedSrcs).toEqual(["/assets/aistudio/______1_b65223f3.mp3"]);

    // Before first word (t = 0.1s), word "سنة" (startTime 0.36) stays hidden
    expect(screen.getByText("سنة").getAttribute("aria-hidden")).toBe("true");

    // Jump currentTime to 0.5s: "سنة" unlocks and illuminates, while "ملزمة،" (8.08s) stays locked
    await act(async () => {
      mockCtrl.triggerTimeUpdate(0.5);
    });
    expect(screen.getByText("سنة").getAttribute("aria-hidden")).toBe("false");
    expect(screen.getByText("سنة").className).toContain("story-word-active");
    expect(screen.getByText("ملزمة،").getAttribute("aria-hidden")).toBe("true");

    // Jump currentTime to 8.2s: milestone "1,000" and "ملزمة،" unlock and glow
    await act(async () => {
      mockCtrl.triggerTimeUpdate(8.2);
    });
    expect(screen.getByText("ملزمة،").getAttribute("aria-hidden")).toBe("false");
    expect(screen.getByText("ملزمة،").className).toContain("story-milestone");

    // End Clip 1 -> pause 1.5s -> Clip 2 starts
    await act(async () => {
      mockCtrl.triggerEnded();
    });
    expect(playedSrcs).toHaveLength(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1550);
      await Promise.resolve();
    });
    expect(playedSrcs).toEqual([
      "/assets/aistudio/______1_b65223f3.mp3",
      "/assets/aistudio/______2_470659bd.mp3",
    ]);

    // End Clip 2 -> pause 1.5s -> Clip 3 starts
    await act(async () => {
      mockCtrl.triggerEnded();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1550);
      await Promise.resolve();
    });
    expect(playedSrcs).toEqual([
      "/assets/aistudio/______1_b65223f3.mp3",
      "/assets/aistudio/______2_470659bd.mp3",
      "/assets/aistudio/______3_bd8fa3b5.mp3",
    ]);

    // End Clip 3 -> Unified Finale view renders all 3 messages + replay button
    await act(async () => {
      mockCtrl.triggerEnded();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(850);
    });

    expect(screen.getByText(/1,000 ملزمة/)).toBeTruthy();
    expect(screen.getByText(/50 ملف لكتاب مؤشر/)).toBeTruthy();
    expect(screen.getByText(/2,000 ملخص ومخطط/)).toBeTruthy();
    expect(screen.getByText(/12 دورة/)).toBeTruthy();
    expect(screen.getByText(/10,000 طالب/)).toBeTruthy();
    expect(screen.getByText(/200 مصحح/)).toBeTruthy();
    expect(screen.getByText(/3 ملايين زيارة/)).toBeTruthy();
    expect(screen.getByText(/28 تعاون/)).toBeTruthy();

    const replayBtn = screen.getByRole("button", { name: "إعادة التشغيل" });
    expect(replayBtn).toBeTruthy();
    fireEvent.click(replayBtn);
    expect(screen.queryByRole("button", { name: "إعادة التشغيل" })).toBeNull();
    expect(screen.getByRole("progressbar", { name: "تقدم عرض القصة" })).toBeTruthy();
  });

  it("omits the floating theme tester in About Us, uses O770ooo for admin contact, and removes donation nav", async () => {
    const { site, tg } = await import("@/data/site");
    const { nav } = await import("@/components/SiteShell");

    render(<AboutStorySection />);
    expect(screen.queryByLabelText("تجربة ألوان الثيم")).toBeNull();

    expect(site.contactUsername).toBe("O770ooo");
    expect(tg(site.contactUsername)).toBe("https://t.me/O770ooo");
    expect(
      nav.some((item) => item.to === ("/donate" as string) || item.label.includes("تبرع")),
    ).toBe(false);
  });
});
