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

  it("renders a bare static Christmas tree, allows up to 3 placements per device, and syncs realtime insert/delete", async () => {
    let handlers:
      | {
          onInsert: (ornament: treeOrnamentsLib.TreeOrnament) => void;
          onDelete?: (ornamentId: string) => void;
        }
      | undefined;
    const unsubscribeSpy = vi.fn();

    vi.spyOn(treeOrnamentsLib, "fetchTreeOrnaments").mockResolvedValueOnce([]);
    vi.spyOn(treeOrnamentsLib, "subscribeToTreeOrnaments").mockImplementationOnce((arg) => {
      handlers = typeof arg === "function" ? { onInsert: arg } : arg;
      return unsubscribeSpy;
    });
    const insertSpy = vi
      .spyOn(treeOrnamentsLib, "insertTreeOrnament")
      .mockResolvedValueOnce({
        id: "11111111-1111-4111-8111-111111111111",
        tree_index: 0,
        tree_id: "tree-1",
        x: 112,
        y: 120,
        type: "bell",
        color: "#E8B948",
        student_name: "أحمد",
        created_at: "2026-12-17T12:00:00.000Z",
      })
      .mockResolvedValueOnce({
        id: "11111111-1111-4111-8111-111111111112",
        tree_index: 0,
        tree_id: "tree-1",
        x: 104,
        y: 145,
        type: "bell",
        color: "#E8B948",
        student_name: "أحمد",
        created_at: "2026-12-17T12:00:05.000Z",
      })
      .mockResolvedValueOnce({
        id: "11111111-1111-4111-8111-111111111113",
        tree_index: 0,
        tree_id: "tree-1",
        x: 122,
        y: 170,
        type: "bell",
        color: "#E8B948",
        student_name: "أحمد",
        created_at: "2026-12-17T12:00:10.000Z",
      });

    const { container, unmount } = render(
      <div className="christmas-season">
        <ChristmasTree selectedType="bell" selectedColor="#E8B948" studentName="أحمد" />
      </div>,
    );

    if (CHRISTMAS_THEME_ENABLED) {
      const tree = container.querySelector(".christmas-tree-wrap");
      expect(tree).not.toBeNull();
      expect(tree?.className).not.toContain("pointer-events-none");

      // Bare tree starts with zero ornaments and static SVG
      expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(0);
      expect(screen.getByTestId("christmas-tree-hint")).toHaveTextContent(
        "اضغط على الشجرة لإضافة زينتك 🎄",
      );

      const canopy = screen.getByTestId("christmas-tree-canopy-tree-1");
      await act(async () => {
        fireEvent.click(canopy, { clientX: 110, clientY: 130 });
      });

      await waitFor(() => {
        expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(1);
      });
      const placed = container.querySelector('[data-testid="tree-ornament"]');
      expect(placed?.getAttribute("transform")).toBe("translate(112 120)");
      expect(placed?.getAttribute("data-own-ornament")).toBe("true");
      expect(placed?.querySelector(".christmas-ornament-pop")).toBeNull();
      expect(screen.getByTestId("christmas-tree-feedback")).toHaveTextContent(
        "شكراً! لقد أضفت زينتك للشجرة بنجاح",
      );

      await act(async () => {
        fireEvent.click(canopy, { clientX: 105, clientY: 145 });
      });
      await waitFor(() => {
        expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(2);
      });

      await act(async () => {
        fireEvent.click(canopy, { clientX: 120, clientY: 165 });
      });
      await waitFor(() => {
        expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(3);
      });

      // 4th click on same device is blocked cleanly
      await act(async () => {
        fireEvent.click(canopy, { clientX: 115, clientY: 185 });
      });
      expect(insertSpy).toHaveBeenCalledTimes(3);
      expect(screen.getByTestId("christmas-tree-feedback")).toHaveTextContent(
        "لقد أضفت الحد الأقصى (3 زينات) لهذا الجهاز",
      );

      // Realtime insert & delete from another student sync immediately
      act(() => {
        handlers?.onInsert({
          id: "22222222-2222-4222-8222-222222222222",
          tree_index: 0,
          tree_id: "tree-1",
          x: 92,
          y: 165,
          type: "gift",
          color: "#C83E4D",
          student_name: "سارة",
          created_at: "2026-12-17T12:01:00.000Z",
        });
      });
      expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(4);

      act(() => {
        handlers?.onDelete?.("22222222-2222-4222-8222-222222222222");
      });
      expect(container.querySelectorAll('[data-testid="tree-ornament"]')).toHaveLength(3);
    }

    unmount();
    expect(unsubscribeSpy).toHaveBeenCalledTimes(1);
  });

  it("renders static 4-tree forest, optional name input, undo button, and ownership-gated ornament tooltips", async () => {
    vi.spyOn(treeOrnamentsLib, "fetchTreeOrnaments").mockResolvedValueOnce([
      {
        id: "33333333-3333-4333-8333-333333333333",
        tree_index: 0,
        tree_id: "tree-1",
        x: 100,
        y: 95,
        type: "ball",
        color: "#C83E4D",
        student_name: "زهراء",
        created_at: "2026-12-17T10:00:00.000Z",
      },
      {
        id: "44444444-4444-4444-8444-444444444444",
        tree_index: 1,
        tree_id: "tree-2",
        x: 125,
        y: 155,
        type: "ribbon",
        color: "#7DD3FC",
        student_name: treeOrnamentsLib.DEFAULT_STUDENT_NAME,
        created_at: "2026-12-17T10:05:00.000Z",
      },
    ]);
    vi.spyOn(treeOrnamentsLib, "subscribeToTreeOrnaments").mockReturnValueOnce(() => {});
    const insertSpy = vi.spyOn(treeOrnamentsLib, "insertTreeOrnament").mockResolvedValueOnce({
      id: "55555555-5555-4555-8555-555555555555",
      tree_index: 2,
      tree_id: "tree-3",
      x: 112,
      y: 140,
      type: "snowflake",
      color: "#7DD3FC",
      student_name: "علي",
      created_at: "2026-12-17T12:00:00.000Z",
    });
    const deleteSpy = vi
      .spyOn(treeOrnamentsLib, "deleteOwnTreeOrnament")
      .mockResolvedValueOnce(true);

    const { container } = render(
      <div className="christmas-season">
        <ChristmasTreeShowcase />
      </div>,
    );

    if (CHRISTMAS_THEME_ENABLED) {
      expect(screen.getByText("لمسة شتوية تشاركية في ختام منصتنا")).toBeInTheDocument();
      expect(screen.getByText("غابة أشجار مفاتيح النجاح التشاركية")).toBeInTheDocument();

      // Undo disabled initially when user has placed 0 ornaments
      const undoBtn = screen.getByTestId("undo-last-ornament-btn");
      expect(undoBtn).toBeDisabled();

      // 4 distinct trees rendered with 40 capacity each
      for (const id of treeOrnamentsLib.TREE_IDS) {
        expect(screen.getByTestId(`christmas-tree-${id}`)).toBeInTheDocument();
      }
      await waitFor(() => {
        expect(screen.getByTestId("tree-count-tree-1")).toHaveTextContent("1/40");
        expect(screen.getByTestId("tree-count-tree-2")).toHaveTextContent("1/40");
        expect(screen.getByTestId("tree-count-tree-3")).toHaveTextContent("0/40");
        expect(screen.getByTestId("tree-count-tree-4")).toHaveTextContent("0/40");
        expect(screen.getByTestId("total-ornaments-count")).toHaveTextContent(
          "إجمالي الزينة: 2 / 160",
        );
      });

      // All 8 ornament shapes & 5 colors exist
      for (const type of treeOrnamentsLib.TREE_ORNAMENT_TYPES) {
        expect(screen.getByTestId(`ornament-choice-${type}`)).toBeInTheDocument();
      }
      for (const color of treeOrnamentsLib.TREE_ORNAMENT_COLORS) {
        expect(screen.getByTestId(`ornament-color-${color}`)).toBeInTheDocument();
      }

      // Clicking another student's ornament shows their name WITHOUT delete button
      const otherOrnament = container.querySelector(
        '[data-ornament-id="33333333-3333-4333-8333-333333333333"]',
      );
      expect(otherOrnament).not.toBeNull();
      fireEvent.click(otherOrnament!);
      expect(screen.getByTestId("ornament-tooltip")).toHaveTextContent("زهراء");
      expect(screen.queryByTestId("delete-own-ornament-btn")).not.toBeInTheDocument();

      // Enter optional name, select Snowflake + Light Blue, place on Tree 3
      fireEvent.change(screen.getByPlaceholderText("اسمك (اختياري)"), {
        target: { value: "علي" },
      });
      fireEvent.click(screen.getByTestId("ornament-choice-snowflake"));
      fireEvent.click(screen.getByTestId("ornament-color-#7DD3FC"));

      await act(async () => {
        fireEvent.click(screen.getByTestId("christmas-tree-canopy-tree-3"), {
          clientX: 112,
          clientY: 140,
        });
      });

      expect(insertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          treeId: "tree-3",
          type: "snowflake",
          color: "#7DD3FC",
          studentName: "علي",
        }),
      );

      await waitFor(() => {
        expect(screen.getByTestId("tree-count-tree-3")).toHaveTextContent("1/40");
        expect(screen.getByTestId("student-remaining-ornaments")).toHaveTextContent(
          "رصيدك المتبقي: 2 من 3 زينات",
        );
        expect(screen.getByTestId("total-ornaments-count")).toHaveTextContent(
          "إجمالي الزينة: 3 / 160",
        );
      });

      expect(undoBtn).not.toBeDisabled();
      expect(
        JSON.parse(window.localStorage.getItem(treeOrnamentsLib.TREE_MY_ORNAMENT_IDS_KEY) ?? "[]"),
      ).toEqual(["55555555-5555-4555-8555-555555555555"]);

      // Clicking own ornament shows name + "حذف زينتي" button
      const ownOrnament = container.querySelector(
        '[data-ornament-id="55555555-5555-4555-8555-555555555555"]',
      );
      expect(ownOrnament).not.toBeNull();
      fireEvent.click(ownOrnament!);
      expect(screen.getByTestId("ornament-tooltip")).toHaveTextContent("علي");
      expect(screen.getByTestId("delete-own-ornament-btn")).toBeInTheDocument();

      // Clicking Undo removes the ornament, deletes via RPC, updates localStorage & refunds quota
      await act(async () => {
        fireEvent.click(undoBtn);
      });

      expect(deleteSpy).toHaveBeenCalledWith("55555555-5555-4555-8555-555555555555");
      await waitFor(() => {
        expect(screen.getByTestId("tree-count-tree-3")).toHaveTextContent("0/40");
        expect(screen.getByTestId("student-remaining-ornaments")).toHaveTextContent(
          "رصيدك المتبقي: 3 من 3 زينات",
        );
        expect(screen.getByTestId("total-ornaments-count")).toHaveTextContent(
          "إجمالي الزينة: 2 / 160",
        );
      });
      expect(undoBtn).toBeDisabled();
    }
  });

  it("blocks adding an ornament when a tree reaches 40 ornaments and shows the exact polite toast", async () => {
    const fullOrnaments: treeOrnamentsLib.TreeOrnament[] = Array.from({ length: 40 }, (_, idx) => ({
      id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(idx).padStart(12, "0")}`,
      tree_index: 3,
      tree_id: "tree-4",
      x: 110,
      y: 120,
      type: "star",
      color: "#E8B948",
      student_name: treeOrnamentsLib.DEFAULT_STUDENT_NAME,
      created_at: "2026-12-17T10:00:00.000Z",
    }));

    vi.spyOn(treeOrnamentsLib, "fetchTreeOrnaments").mockResolvedValueOnce(fullOrnaments);
    vi.spyOn(treeOrnamentsLib, "subscribeToTreeOrnaments").mockReturnValueOnce(() => {});
    const insertSpy = vi.spyOn(treeOrnamentsLib, "insertTreeOrnament");

    render(
      <div className="christmas-season">
        <ChristmasTreeShowcase />
      </div>,
    );

    if (CHRISTMAS_THEME_ENABLED) {
      await waitFor(() => {
        expect(screen.getByTestId("tree-count-tree-4")).toHaveTextContent("40/40");
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId("christmas-tree-canopy-tree-4"), {
          clientX: 110,
          clientY: 120,
        });
      });

      expect(insertSpy).not.toHaveBeenCalled();
      expect(screen.getByTestId("christmas-tree-feedback")).toHaveTextContent(
        "هذه الشجرة ممتلئة (40/40)، اختر شجرة أخرى!",
      );
    }
  });
});
