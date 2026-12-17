import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  CHRISTMAS_THEME_ENABLED,
  ChristmasFrostCap,
  ChristmasHeaderLights,
  ChristmasHollyAccent,
  ChristmasSnowfall,
  ChristmasStudentHug,
} from "@/components/ChristmasDecor";

describe("ChristmasDecor", () => {
  it("renders non-interactive decorative snow and header lights hidden from assistive tech", () => {
    const { container } = render(
      <div className="christmas-season">
        <ChristmasSnowfall />
        <ChristmasHeaderLights />
        <ChristmasFrostCap corner="right" />
        <ChristmasHollyAccent />
      </div>,
    );

    if (CHRISTMAS_THEME_ENABLED) {
      const snowLayer = container.querySelector(".christmas-snow-layer");
      expect(snowLayer).not.toBeNull();
      expect(snowLayer).toHaveAttribute("aria-hidden", "true");
      expect(snowLayer?.className).toContain("pointer-events-none");
      expect(container.querySelectorAll(".christmas-snowflake")).toHaveLength(20);

      const headerLights = container.querySelector(".christmas-header-lights");
      expect(headerLights).not.toBeNull();
      expect(headerLights).toHaveAttribute("aria-hidden", "true");
      expect(headerLights?.className).toContain("pointer-events-none");
      expect(container.querySelectorAll(".christmas-fairy-bulb").length).toBeGreaterThanOrEqual(8);
    }
  });

  it("renders all three hugging student character variants without blocking pointer events", () => {
    const { container } = render(
      <div>
        <ChristmasStudentHug variant="girl" />
        <ChristmasStudentHug variant="boy" />
        <ChristmasStudentHug variant="scholar" />
      </div>,
    );

    if (CHRISTMAS_THEME_ENABLED) {
      const characters = container.querySelectorAll(".christmas-hug-character");
      expect(characters).toHaveLength(3);
      for (const character of characters) {
        expect(character).toHaveAttribute("aria-hidden", "true");
        expect(character.className).toContain("pointer-events-none");
        expect(character.querySelectorAll("svg")).toHaveLength(2);
      }
    }
  });
});
