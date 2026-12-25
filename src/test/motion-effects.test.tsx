import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionEffects, Reveal } from "@/components/MotionEffects";

describe("MotionEffects", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.documentElement.classList.remove("kts-motion-ready");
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
    vi.useRealTimers();
  });

  it("applies tactile press state and spawns tap ripple on button pointerdown", () => {
    render(
      <div>
        <MotionEffects />
        <button type="button" style={{ overflow: "hidden" }}>
          زر تفاعلي
        </button>
      </div>,
    );

    const btn = screen.getByRole("button", { name: "زر تفاعلي" });
    vi.spyOn(btn, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 120,
      height: 44,
      right: 120,
      bottom: 44,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerDown(btn, { clientX: 60, clientY: 22, button: 0, pointerType: "touch" });

    expect(btn.dataset["tapping"]).toBe("true");
    expect(btn.querySelector(".tap-ripple")).not.toBeNull();
    expect(document.documentElement.classList.contains("kts-motion-ready")).toBe(true);
  });

  it("skips ripple, tapping state, and kts-motion-ready when prefers-reduced-motion is enabled", () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });

    render(
      <div>
        <MotionEffects />
        <button type="button" style={{ overflow: "hidden" }}>
          زر هادئ
        </button>
      </div>,
    );

    const btn = screen.getByRole("button", { name: "زر هادئ" });
    fireEvent.pointerDown(btn, { clientX: 20, clientY: 20, button: 0, pointerType: "mouse" });

    expect(btn.dataset["tapping"]).toBeUndefined();
    expect(btn.querySelector(".tap-ripple")).toBeNull();
    expect(document.documentElement.classList.contains("kts-motion-ready")).toBe(false);
  });

  it("reveals below-the-fold Reveal blocks via fallback timer even if IntersectionObserver never fires", () => {
    vi.useFakeTimers();

    class SilentObserver {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal("IntersectionObserver", SilentObserver);

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 2400,
      width: 300,
      height: 180,
      right: 300,
      bottom: 2580,
      x: 0,
      y: 2400,
      toJSON: () => ({}),
    });

    render(
      <Reveal data-testid="below-fold-card" delay={80}>
        بطاقة سفلية
      </Reveal>,
    );

    const card = screen.getByTestId("below-fold-card");
    expect(card).toHaveAttribute("data-reveal-state", "ready");
    expect(card).not.toHaveAttribute("data-revealed", "true");

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(card).toHaveAttribute("data-reveal-state", "revealed");
    expect(card).toHaveAttribute("data-revealed", "true");
  });

  it("spawns SVG perimeter line-draw trace on card pointerdown and cleans it up cleanly", () => {
    vi.useFakeTimers();

    render(
      <div>
        <MotionEffects />
        <a href="/notes" data-tactile="true" className="card-lift" style={{ borderRadius: "26px" }}>
          بطاقة تفاعلية
        </a>
      </div>,
    );

    const card = screen.getByRole("link", { name: "بطاقة تفاعلية" });
    vi.spyOn(card, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 240,
      height: 190,
      right: 240,
      bottom: 190,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerDown(card, { clientX: 120, clientY: 95, button: 0, pointerType: "mouse" });

    const traceSvg = card.querySelector("svg.card-click-trace");
    expect(traceSvg).not.toBeNull();
    expect(traceSvg?.getAttribute("viewBox")).toBe("0 0 240 190");
    expect(traceSvg?.querySelector(".card-click-trace-rect")).not.toBeNull();
    expect(traceSvg?.querySelectorAll(".card-click-trace-tick")).toHaveLength(2);
    expect(traceSvg?.querySelectorAll(".card-click-trace-corner")).toHaveLength(2);

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(card.querySelector("svg.card-click-trace")).toBeNull();
  });

  it("triggers Recoil-to-Reveal title choreography and nearby geometric line pulse on card pointerdown, then cleans up", () => {
    vi.useFakeTimers();

    render(
      <section>
        <MotionEffects />
        <div className="geo-blueprint-field" data-testid="nearby-geo-lines" />
        <a href="/notes" data-tactile="true" className="card-lift" style={{ borderRadius: "26px" }}>
          <h3 data-testid="card-heading" className="font-display">
            الملازم الدراسية
          </h3>
        </a>
      </section>,
    );

    const card = screen.getByRole("link", { name: "الملازم الدراسية" });
    const heading = screen.getByTestId("card-heading");
    const geoLines = screen.getByTestId("nearby-geo-lines");

    vi.spyOn(card, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 240,
      height: 190,
      right: 240,
      bottom: 190,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerDown(card, { clientX: 120, clientY: 95, button: 0, pointerType: "mouse" });

    expect(card.dataset["recoilCard"]).toBe("active");
    expect(heading.dataset["recoilTitle"]).toBe("active");
    expect(geoLines.dataset["geoPulse"]).toBe("active");
    expect(card.querySelector("svg.card-click-trace")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(450);
    });

    expect(card.dataset["recoilCard"]).toBeUndefined();
    expect(heading.dataset["recoilTitle"]).toBeUndefined();
    expect(geoLines.dataset["geoPulse"]).toBeUndefined();
    expect(card.querySelector("svg.card-click-trace")).toBeNull();
  });

  it("skips Recoil-to-Reveal motion and Web Audio cues cleanly under prefers-reduced-motion", async () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });

    const createOscillator = vi.fn();
    class MockAudioContext {
      state = "running";
      currentTime = 0;
      sampleRate = 44100;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createOscillator = createOscillator;
    }
    vi.stubGlobal("AudioContext", MockAudioContext);

    const { playRecoilRevealSound } = await import("@/lib/action-sound");
    playRecoilRevealSound();
    expect(createOscillator).not.toHaveBeenCalled();

    render(
      <section>
        <MotionEffects />
        <div className="geo-blueprint-field" data-testid="geo-quiet" />
        <a href="/books" data-tactile="true" className="card-lift">
          <h3 data-testid="quiet-heading">الكتب الرسمية</h3>
        </a>
      </section>,
    );

    const card = screen.getByRole("link", { name: "الكتب الرسمية" });
    fireEvent.pointerDown(card, { clientX: 50, clientY: 50, button: 0, pointerType: "mouse" });

    expect(card.dataset["recoilCard"]).toBeUndefined();
    expect(screen.getByTestId("quiet-heading").dataset["recoilTitle"]).toBeUndefined();
    expect(screen.getByTestId("geo-quiet").dataset["geoPulse"]).toBeUndefined();
    expect(card.querySelector("svg.card-click-trace")).toBeNull();
  });
});
