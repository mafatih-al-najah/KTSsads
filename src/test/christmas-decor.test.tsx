import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHRISTMAS_THEME_ENABLED,
  ChristmasFrostCap,
  ChristmasHeaderLights,
  ChristmasHollyAccent,
  ChristmasSnowfall,
  ChristmasStudentHug,
  ChristmasTree,
  ChristmasTreeShowcase,
} from "@/components/ChristmasDecor";
import * as treeOrnamentsLib from "@/lib/tree-ornaments";

describe("ChristmasDecor", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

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

  it("renders a bare interactive Christmas tree initially and lets a student place one shared ornament", async () => {
    let realtimeHandler: ((ornament: treeOrnamentsLib.TreeOrnament) => void) | undefined;
    const unsubscribeSpy = vi.fn();

    vi.spyOn(treeOrnamentsLib, "fetchTreeOrnaments").mockResolvedValueOnce([]);
    vi.spyOn(treeOrnamentsLib, "subscribeToTreeOrnaments").mockImplementationOnce((handler) => {
      realtimeHandler = handler;
      return unsubscribeSpy;
    });
    const insertSpy = vi.spyOn(treeOrnamentsLib, "insertTreeOrnament").mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      x: 112,
      y: 120,
      type: "bell",
      color: "#E8B948",
      created_at: "2026-12-17T12:00:00.000Z",
    });

    const { container, unmount } = render(
      <div className="christmas-season">
        <ChristmasTree />
      </div>,
    );

    if (CHRISTMAS_THEME_ENABLED) {
      const tree = container.querySelector(".christmas-tree-wrap");
      expect(tree).not.toBeNull();
      expect(tree?.className).not.toContain("pointer-events-none");
      expect(container.querySelectorAll(".christmas-tree-star").length).toBeGreaterThanOrEqual(1);

      // Bare tree starts with zero ornaments
      expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(0);
      expect(screen.getByTestId("christmas-tree-hint")).toHaveTextContent(
        "اضغط على الشجرة لإضافة زينتك 🎄",
      );

      // Click canopy to add ornament
      const canopy = screen.getByTestId("christmas-tree-canopy");
      await act(async () => {
        fireEvent.click(canopy, { clientX: 110, clientY: 130 });
      });

      expect(insertSpy).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(1);
      });
      const placed = container.querySelector('[data-testid="tree-ornament"]');
      expect(placed?.getAttribute("transform")).toBe("translate(112 120)");
      expect(placed?.getAttribute("class")).not.toContain("christmas-ornament-pop");
      expect(placed?.querySelector(".christmas-ornament-pop")).not.toBeNull();

      expect(screen.getByTestId("christmas-tree-feedback")).toHaveTextContent(
        "شكراً! لقد أضفت زينتك للشجرة بنجاح",
      );
      expect(window.localStorage.getItem(treeOrnamentsLib.TREE_DECORATED_STORAGE_KEY)).toBeTruthy();

      // Second click on same device is prevented via localStorage guard
      await act(async () => {
        fireEvent.click(canopy, { clientX: 120, clientY: 145 });
      });
      expect(insertSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("christmas-tree-feedback")).toHaveTextContent(
        "لقد أضفت زينتك للشجرة مسبقاً 🎄",
      );

      // Realtime insert from another student appears immediately
      act(() => {
        realtimeHandler?.({
          id: "22222222-2222-4222-8222-222222222222",
          x: 92,
          y: 165,
          type: "gift",
          color: "#C83E4D",
          created_at: "2026-12-17T12:01:00.000Z",
        });
      });

      expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(2);
    }

    unmount();
    expect(unsubscribeSpy).toHaveBeenCalledTimes(1);
  });

  it("loads previously shared ornaments from Supabase on mount and renders the spacious showcase", async () => {
    vi.spyOn(treeOrnamentsLib, "fetchTreeOrnaments").mockResolvedValueOnce([
      {
        id: "33333333-3333-4333-8333-333333333333",
        x: 100,
        y: 95,
        type: "ball",
        color: "#C83E4D",
        created_at: "2026-12-17T10:00:00.000Z",
      },
      {
        id: "44444444-4444-4444-8444-444444444444",
        x: 125,
        y: 155,
        type: "ribbon",
        color: "#7DD3FC",
        created_at: "2026-12-17T10:05:00.000Z",
      },
    ]);
    vi.spyOn(treeOrnamentsLib, "subscribeToTreeOrnaments").mockReturnValueOnce(() => {});

    const { container } = render(
      <div className="christmas-season">
        <ChristmasTreeShowcase />
      </div>,
    );

    if (CHRISTMAS_THEME_ENABLED) {
      expect(screen.getByText("شجرة مفاتيح النجاح التشاركية")).toBeInTheDocument();
      await waitFor(() => {
        expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(2);
      });
    }
  });
});
