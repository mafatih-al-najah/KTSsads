import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ResourceLibrary } from "@/components/ResourceLibrary";
import { chapterNotes } from "@/data/site";

describe("ResourceLibrary with real data", () => {
  it("renders عصام الشمري chapter-1 excellence notes", () => {
    const notes = (chapterNotes["physics"]?.["chapter-1"] ?? []).filter(
      (r) => r.teacher === "عصام الشمري",
    );
    console.log("count:", notes.length);
    render(<ResourceLibrary resources={notes} emptyText="فارغ" />);
    expect(screen.getAllByText(/كلاميات الفصل الأول/).length).toBeGreaterThan(0);
  });
});
