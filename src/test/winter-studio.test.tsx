import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    Link: ({
      to,
      children,
      className,
      onClick,
    }: {
      to: string;
      children: ReactNode;
      className?: string;
      onClick?: () => void;
    }) => (
      <a href={to} className={className} onClick={onClick}>
        {children}
      </a>
    ),
  };
});

import { EditorialMarquee } from "@/components/EditorialMarquee";
import { WelcomeHero } from "@/components/WelcomeHero";
import {
  EditorialCardRule,
  HeadingBlueprintBackdrop,
  HeroConnectorAccents,
  StudioDivider,
  WinterFrostRim,
  WinterSnowfall,
} from "@/components/WinterAtmosphere";
import { playActionClickSound, readSoundEnabled, saveSoundEnabled } from "@/lib/action-sound";

describe("Winter Editorial Studio & Motion System", () => {
  beforeEach(() => {
    window.localStorage.clear();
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

  it("renders WinterSnowfall with pointer-events-none and aria-hidden and zero Christmas elements", () => {
    const { container } = render(
      <>
        <WinterSnowfall />
        <WelcomeHero />
      </>,
    );

    const snowLayer = screen.getByTestId("winter-snow-layer");
    expect(snowLayer).toHaveAttribute("aria-hidden", "true");
    expect(snowLayer.className).toContain("pointer-events-none");
    expect(container.querySelectorAll(".winter-flake")).toHaveLength(14);

    expect(container.querySelector(".christmas-snow-layer")).toBeNull();
    expect(container.querySelector(".christmas-header-lights")).toBeNull();
    expect(container.querySelector(".christmas-hug-character")).toBeNull();
    expect(container.querySelector(".christmas-tree-wrap")).toBeNull();
  });

  it("renders EditorialMarquee with academic tracks and duplicated seamless track", () => {
    const { container } = render(<EditorialMarquee />);

    const marquee = screen.getByTestId("editorial-marquee");
    expect(marquee).toBeInTheDocument();
    expect(marquee).toHaveTextContent("السادس الإعدادي");
    expect(marquee).toHaveTextContent("مدارس المتميزين");
    expect(marquee).toHaveTextContent("الكتب الرسمية");

    const hiddenDuplicate = container.querySelector('[aria-hidden="true"]');
    expect(hiddenDuplicate).not.toBeNull();
    expect(container.querySelector(".winter-marquee-track")).not.toBeNull();
  });

  it("renders WinterFrostRim, StudioDivider SVG strokes, HeroConnectorAccents, HeadingBlueprintBackdrop, and EditorialCardRule", () => {
    const { container } = render(
      <div className="relative">
        <WinterFrostRim align="center" />
        <StudioDivider />
        <HeroConnectorAccents variant="light" />
        <HeadingBlueprintBackdrop variant="light" />
        <EditorialCardRule delayMs={80} />
      </div>,
    );

    const frostRim = container.querySelector(".card-hover-hairline");
    expect(frostRim?.className).toContain("pointer-events-none");
    const divider = screen.getByTestId("studio-divider");
    expect(divider.querySelectorAll(".svg-stroke-draw").length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll(".hero-stroke-draw").length).toBeGreaterThanOrEqual(3);
    expect(container.querySelector(".editorial-hairline-draw")).not.toBeNull();

    const headingBackdrop = screen.getByTestId("heading-blueprint-backdrop");
    expect(headingBackdrop).toHaveAttribute("aria-hidden", "true");
    expect(headingBackdrop.className).toContain("pointer-events-none");
    expect(headingBackdrop.querySelectorAll(".svg-stroke-draw").length).toBeGreaterThanOrEqual(4);
  });

  it("wires HeroTypographyBlueprint, HeroConnectorAccents, and pointer-tilt showcase frame in WelcomeHero", () => {
    const { container } = render(<WelcomeHero />);

    const heroStrokes = container.querySelectorAll(".hero-stroke-draw");
    expect(heroStrokes.length).toBeGreaterThanOrEqual(6);
    const blueprint = screen.getByTestId("hero-typography-blueprint");
    expect(blueprint).toHaveAttribute("aria-hidden", "true");
    expect(blueprint).toHaveClass("pointer-events-none");
    expect(blueprint.querySelectorAll("circle").length).toBeGreaterThanOrEqual(4);
    expect(container.querySelector(".tilt-surface.tilt-sheen")).not.toBeNull();
    expect(container.querySelector(".tilt-parallax-layer")).not.toBeNull();
    expect(container.querySelector(".editorial-card-rule-wrap")).not.toBeNull();
  });

  it("persists Web Audio sound enabled/muted preference in localStorage", () => {
    expect(readSoundEnabled()).toBe(true);

    saveSoundEnabled(false);
    expect(window.localStorage.getItem("kts_sound_enabled")).toBe("false");
    expect(readSoundEnabled()).toBe(false);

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
    const createBuffer = vi.fn(() => ({
      sampleRate: 44100,
      getChannelData: () => new Float32Array(256),
    }));
    const createBufferSource = vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }));
    const createBiquadFilter = vi.fn(() => ({
      type: "bandpass",
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      Q: { value: 1 },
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
      createBuffer = createBuffer;
      createBufferSource = createBufferSource;
      createBiquadFilter = createBiquadFilter;
    }

    vi.stubGlobal("AudioContext", MockAudioContext);

    // Muted -> no audio nodes created
    playActionClickSound();
    expect(createOscillator).not.toHaveBeenCalled();

    // Enabled -> synthesized oscillators, filter, & gain envelopes play cleanly
    saveSoundEnabled(true);
    playActionClickSound();
    expect(createOscillator).toHaveBeenCalled();
    expect(createGain).toHaveBeenCalled();
    expect(createBiquadFilter).toHaveBeenCalled();
  });
});
