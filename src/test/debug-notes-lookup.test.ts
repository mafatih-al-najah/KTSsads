import { describe, expect, it } from "vitest";
import { notesTracks, subjectTeachers } from "@/data/site";

// Mirrors ChapterPage's lookup to confirm data resolves for teacher pages.
describe("debug notes lookup", () => {
  it("resolves arabic physics notes per teacher", () => {
    const track = notesTracks.find((t) => t.slug === "arabic")!;
    const subject = track.structure.find((s) => s.slug === "physics")!;
    for (const teacher of subjectTeachers.physics) {
      const chapters = (track.chapters.physics ?? {});
      const homework = (track.homework.physics ?? {});
      const countChapters = Object.values(chapters).filter((rs) =>
        (rs ?? []).some((r) => r.teacher === teacher.name),
      ).length;
      const countHomework = Object.values(homework).filter((rs) =>
        (rs ?? []).some((r) => r.teacher === teacher.name),
      ).length;
      console.log(teacher.name, "chapters:", countChapters, "homework:", countHomework);
    }
    expect(subject.sections.length).toBe(9);
  });

  it("resolves excellence physics notes for عصام الشمري", () => {
    const track = notesTracks.find((t) => t.slug === "teachers")!;
    const chapters = (track.chapters.physics ?? {});
    const sums = Object.entries(chapters).map(([k, rs]) => [
      k,
      (rs ?? []).filter((r) => r.teacher === "عصام الشمري").length,
    ]);
    console.log("excellence physics chapters", sums);
    expect(sums.length).toBeGreaterThan(0);
  });
});
