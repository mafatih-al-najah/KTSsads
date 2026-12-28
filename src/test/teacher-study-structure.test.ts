import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  arabicCurriculumChapterNotes,
  chapterNotes,
  findTeacherWithNotes,
  homeworkNotes,
  indicatedResourcesForKey,
  indicatedSectionsForSubject,
  indicatedSubjectsForTrack,
  indicatedTracks,
  notesTracks,
  subjectTeachers,
  teachersWithNotes,
  teacherStudyStructure,
} from "@/data/site";
import { driveViewUrl, pdfLinks } from "@/lib/pdf-links";

describe("teacher study structure", () => {
  const sectionsFor = (slug: string) =>
    teacherStudyStructure.find((item) => item.slug === slug)?.sections ?? [];

  it("offers excellence and Arabic-curriculum tracks with all eight subjects", () => {
    expect(notesTracks.map((t) => t.title)).toEqual(["ملازم المتميزين", "ملازم المنهج العربي"]);
    for (const t of notesTracks) expect(t.structure).toHaveLength(8);
  });

  it("offers indicated books tracks with identical subjects and sections without additions or deletions", () => {
    expect(indicatedTracks.map((t) => t.title)).toEqual([
      "الكتب المؤشرة — المتميزين",
      "الكتب المؤشرة — المنهج العربي",
    ]);
    expect(indicatedTracks.map((t) => t.slug)).toEqual(notesTracks.map((t) => t.slug));
    for (let i = 0; i < notesTracks.length; i += 1) {
      expect(indicatedTracks[i]?.structure).toEqual(notesTracks[i]?.structure);
    }
  });

  it("Arabic curriculum French is for outstanding students and includes old and new curricula", () => {
    const french = notesTracks[1]?.structure.find((s) => s.slug === "french");
    expect(french?.note).toBe("لطلاب المتفوقين فقط");
    expect(french?.sections.map((s) => s.slug)).toEqual(["old-curriculum", "new-curriculum"]);
  });

  it("lists the three French teachers and Othman-only old-curriculum ministerial booklet in both tracks", () => {
    expect(subjectTeachers["french"]?.map((t) => t.name)).toEqual([
      "محمد علي الكناني",
      "رنا زهير",
      "عثمان النعيمي",
    ]);
    for (const notesBySubject of [chapterNotes, arabicCurriculumChapterNotes]) {
      const basic = notesBySubject["french"]?.["old-curriculum/basic-booklet"] ?? [];
      const ministerial = notesBySubject["french"]?.["old-curriculum/old-ministerial"] ?? [];
      expect(basic.map((r) => r.teacher)).toEqual([
        "محمد علي الكناني",
        "رنا زهير",
        "عثمان النعيمي",
      ]);
      expect(ministerial.map((r) => r.teacher)).toEqual(["عثمان النعيمي"]);
    }
  });

  it("has physics notes and homework for chapters 1-3 by عصام الشمري 2027", () => {
    expect(chapterNotes["physics"]?.["chapter-1"]?.[0]?.label).toBe("كلاميات الفصل الأول");
    expect(homeworkNotes["physics"]?.["chapter-2"]?.[0]?.parts[0]?.telegramUrl).toBe(
      "https://telegram.me/mafatee7_test_bot?start=6631657380",
    );
    expect(homeworkNotes["physics"]?.["chapter-3"]?.[0]?.teacher).toBe("عصام الشمري");
    expect(chapterNotes["arabic"]?.["part-one/grammar"]).toHaveLength(5);
  });

  it("includes the requested chapter and unit counts", () => {
    expect(sectionsFor("math")).toHaveLength(6);
    expect(sectionsFor("math").map((item) => item.label)).toEqual([
      "الفصل الأول | CHAPTER 1",
      "الفصل الثاني | CHAPTER 2",
      "الفصل الثالث | CHAPTER 3",
      "الفصل الرابع | CHAPTER 4",
      "الفصل الخامس | CHAPTER 5",
      "الفصل السادس | CHAPTER 6",
    ]);
    for (const track of notesTracks) {
      const mathSections = track.structure.find((s) => s.slug === "math")?.sections ?? [];
      expect(mathSections.map((s) => s.slug)).toContain("chapter-6");
    }
    expect(sectionsFor("english")).toHaveLength(8);
    expect(sectionsFor("english")[0]?.label).toBe("يونت 1 | UNIT 1");
    expect(sectionsFor("english")[7]?.label).toBe("يونت 8 | UNIT 8");
    expect(sectionsFor("chemistry")).toHaveLength(8);
    expect(sectionsFor("physics")).toHaveLength(9);
    expect(sectionsFor("biology")).toHaveLength(5);
    expect(sectionsFor("islamic")).toHaveLength(5);
    expect(sectionsFor("french").map((item) => item.label)).toEqual([
      "المنهج القديم",
      "المنهج الجديد",
    ]);
    expect(sectionsFor("french")[0]?.children?.map((c) => c.label)).toEqual([
      "الملزمة الأساسية",
      "وزاريات المنهج القديم",
    ]);
  });

  it("lists grammar and literature under both Arabic book parts", () => {
    const arabicParts = sectionsFor("arabic");
    expect(arabicParts).toHaveLength(2);
    expect(arabicParts.map((part) => part.children?.map((item) => item.label))).toEqual([
      ["القواعد", "الأدب"],
      ["القواعد", "الأدب"],
    ]);
  });

  it("hides teachers without notes while preserving their original data", () => {
    const excellence = notesTracks.find((track) => track.slug === "teachers");
    if (!excellence) throw new Error("Missing excellence track");

    expect(
      teachersWithNotes(excellence, "physics").some((teacher) => teacher.slug === "motaz-alwadi"),
    ).toBe(false);
    expect(
      teachersWithNotes(excellence, "physics").some((teacher) => teacher.slug === "issam-alshamri"),
    ).toBe(true);
    expect(findTeacherWithNotes(excellence, "physics", "motaz-alwadi")).toBeUndefined();
    expect(subjectTeachers["physics"]?.some((teacher) => teacher.slug === "motaz-alwadi")).toBe(
      true,
    );
  });

  it("applies teacher visibility separately to each notes track", () => {
    const excellence = notesTracks.find((track) => track.slug === "teachers");
    const arabic = notesTracks.find((track) => track.slug === "arabic");
    if (!excellence || !arabic) throw new Error("Missing notes track");

    expect(findTeacherWithNotes(excellence, "math", "hayder-walid")?.name).toBe("حيدر وليد");
    expect(findTeacherWithNotes(arabic, "math", "hayder-walid")?.name).toBe("حيدر وليد");
    expect(findTeacherWithNotes(arabic, "math", "hayder-abdulaimma")).toBeUndefined();
    expect(findTeacherWithNotes(arabic, "math", "yousif-aljafari")).toBeUndefined();
    expect(chapterNotes["math"]?.["chapter-4"]?.some((r) => r.teacher === "حيدر وليد")).toBe(true);
    expect(chapterNotes["math"]?.["chapter-4"]?.some((r) => r.teacher === "قصي العميري")).toBe(
      true,
    );
    expect(chapterNotes["math"]?.["chapter-5"]?.map((r) => r.label)).toEqual([
      "ملزمة الفصل الخامس (متميزين)",
      "الملزمة الأساسية — الفصل الخامس (متميزين)",
      "ثنائية الوزاريات — الفصل الخامس (متميزين)",
      "ثنائية الإثرائيات — الفصل الخامس (متميزين)",
    ]);
    expect(chapterNotes["math"]?.["chapter-6"]?.map((r) => r.label)).toEqual([
      "ملزمة الفصل السادس — الهندسة الفضائية (متميزين)",
    ]);
    expect(chapterNotes["math"]?.["chapter-6"]?.some((r) => r.teacher === "حيدر وليد")).toBe(true);
    expect(
      arabicCurriculumChapterNotes["math"]?.["chapter-4"]?.some((r) => r.teacher === "حيدر وليد"),
    ).toBe(true);
    expect(
      arabicCurriculumChapterNotes["math"]?.["chapter-5"]?.some((r) => r.teacher === "حيدر وليد"),
    ).toBe(true);
    expect(findTeacherWithNotes(excellence, "physics", "dalir-alkhalidi")?.name).toBe(
      "دلير الخالدي",
    );
    expect(findTeacherWithNotes(arabic, "physics", "dalir-alkhalidi")?.name).toBe("دلير الخالدي");
    for (let ch = 1; ch <= 9; ch += 1) {
      expect(
        chapterNotes["physics"]?.[`chapter-${ch}`]?.filter((r) => r.teacher === "دلير الخالدي"),
      ).toHaveLength(2);
    }
    expect(
      arabicCurriculumChapterNotes["physics"]?.["chapter-3"]?.some(
        (r) => r.teacher === "محمد زياد",
      ),
    ).toBe(true);
    expect(findTeacherWithNotes(excellence, "english", "sajjad-alobaidi")?.name).toBe(
      "سجاد العبيدي",
    );
    expect(findTeacherWithNotes(arabic, "english", "sajjad-alobaidi")?.name).toBe("سجاد العبيدي");
    for (const notesBySubject of [chapterNotes, arabicCurriculumChapterNotes]) {
      for (let unit = 1; unit <= 8; unit += 1) {
        expect(
          notesBySubject["english"]?.[`unit-${unit}`]?.some(
            (r) => r.teacher === "سجاد العبيدي" && r.label === `Unit ${unit}`,
          ),
        ).toBe(true);
      }
    }
    expect(findTeacherWithNotes(excellence, "chemistry", "ahmed-alnadawi")?.name).toBe(
      "احمد النداوي",
    );
    expect(findTeacherWithNotes(arabic, "chemistry", "ahmed-alnadawi")?.name).toBe("احمد النداوي");
  });

  it("includes all 8 chemistry chapters for احمد النداوي in both tracks with two parts for Arabic chapter 7", () => {
    for (let chapter = 1; chapter <= 8; chapter += 1) {
      const key = `chapter-${chapter}`;
      expect(chapterNotes["chemistry"]?.[key]?.some((r) => r.teacher === "احمد النداوي")).toBe(
        true,
      );
      expect(
        arabicCurriculumChapterNotes["chemistry"]?.[key]?.some((r) => r.teacher === "احمد النداوي"),
      ).toBe(true);
    }
    const arabicCh7 = arabicCurriculumChapterNotes["chemistry"]?.["chapter-7"]?.find(
      (r) => r.teacher === "احمد النداوي",
    );
    expect(arabicCh7?.parts.map((p) => p.label)).toEqual(["الجزء الأول", "الجزء الثاني"]);

    for (let chapter = 1; chapter <= 8; chapter += 1) {
      const key = `chapter-${chapter}`;
      expect(chapterNotes["chemistry"]?.[key]?.some((r) => r.teacher === "حسين الهاشمي")).toBe(
        true,
      );
      if (chapter >= 4) {
        expect(
          homeworkNotes["chemistry"]?.[key]?.some((r) => r.teacher === "حسين الهاشمي") ?? false,
        ).toBe(false);
      }
    }
  });

  it("maps every uploaded note to an existing subject teacher and valid Drive or local PDF link", () => {
    for (const track of notesTracks) {
      for (const collection of [track.chapters, track.homework]) {
        for (const [subjectSlug, sections] of Object.entries(collection)) {
          const teacherNames = new Set((subjectTeachers[subjectSlug] ?? []).map((t) => t.name));
          for (const resources of Object.values(sections ?? {})) {
            for (const resource of resources ?? []) {
              if (resource.teacher) {
                expect(teacherNames.has(resource.teacher)).toBe(true);
              }
              for (const part of resource.parts) {
                if (!part.url.trim()) continue;
                const links = pdfLinks(part.url);
                expect(links.preview).not.toBe("");
                expect(links.download).not.toBe("");
                if (links.isDrive) {
                  expect(driveViewUrl(part.url)).toMatch(
                    /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/,
                  );
                } else if (part.url.startsWith("/")) {
                  const filePath = resolve(process.cwd(), "public", part.url.replace(/^\/+/, ""));
                  expect(existsSync(filePath)).toBe(true);
                }
              }
            }
          }
        }
      }
    }
  });

  it("hides empty subjects, chapters, and Arabic parts in indicated books while keeping valid Drive links", () => {
    const excellenceIndicated = indicatedTracks.find((t) => t.slug === "teachers");
    const arabicIndicated = indicatedTracks.find((t) => t.slug === "arabic");
    if (!excellenceIndicated || !arabicIndicated) throw new Error("Missing indicated track");

    expect(indicatedSubjectsForTrack(excellenceIndicated).map((s) => s.slug)).toEqual([
      "arabic",
      "physics",
      "biology",
      "islamic",
    ]);
    expect(indicatedSubjectsForTrack(arabicIndicated).map((s) => s.slug)).toEqual([
      "arabic",
      "physics",
      "biology",
      "islamic",
    ]);

    const excBio = excellenceIndicated.structure.find((s) => s.slug === "biology");
    const excPhys = excellenceIndicated.structure.find((s) => s.slug === "physics");
    const excIslamic = excellenceIndicated.structure.find((s) => s.slug === "islamic");
    const arbBio = arabicIndicated.structure.find((s) => s.slug === "biology");
    const arbPhys = arabicIndicated.structure.find((s) => s.slug === "physics");
    const arbIslamic = arabicIndicated.structure.find((s) => s.slug === "islamic");
    const arbArabic = arabicIndicated.structure.find((s) => s.slug === "arabic");
    if (!excBio || !excPhys || !excIslamic || !arbBio || !arbPhys || !arbIslamic || !arbArabic) {
      throw new Error("Missing indicated subject");
    }

    expect(indicatedSectionsForSubject(excellenceIndicated, excBio).map((s) => s.slug)).toEqual([
      "chapter-1",
      "chapter-2",
    ]);
    expect(indicatedSectionsForSubject(excellenceIndicated, excPhys)).toHaveLength(9);
    expect(indicatedSectionsForSubject(excellenceIndicated, excIslamic)).toHaveLength(5);
    expect(indicatedSectionsForSubject(arabicIndicated, arbBio).map((s) => s.slug)).toEqual([
      "chapter-1",
      "chapter-2",
      "chapter-3",
    ]);
    expect(indicatedSectionsForSubject(arabicIndicated, arbPhys)).toHaveLength(9);
    expect(indicatedSectionsForSubject(arabicIndicated, arbIslamic)).toHaveLength(5);

    for (const [track, label] of [
      [excellenceIndicated, "excellence"],
      [arabicIndicated, "arabic"],
    ] as const) {
      const arabicSubject = track.structure.find((s) => s.slug === "arabic");
      if (!arabicSubject) throw new Error(`Missing arabic subject in ${label}`);
      const visibleArabicSections = indicatedSectionsForSubject(track, arabicSubject);
      expect(visibleArabicSections.map((s) => s.slug)).toEqual(["literature"]);
      const literatureSection = visibleArabicSections[0];
      if (!literatureSection) throw new Error(`Missing literature section in ${label}`);
      expect(literatureSection.children).toBeUndefined();
      expect(indicatedResourcesForKey(track, "arabic", literatureSection.slug)).toHaveLength(1);
    }

    let totalBooks = 0;
    for (const track of indicatedTracks) {
      for (const sections of Object.values(track.chapters)) {
        for (const resources of Object.values(sections ?? {})) {
          for (const resource of resources ?? []) {
            totalBooks += 1;
            for (const part of resource.parts) {
              const links = pdfLinks(part.url);
              expect(links.isDrive).toBe(true);
              expect(driveViewUrl(part.url)).toMatch(
                /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/,
              );
            }
          }
        }
      }
    }
    expect(totalBooks).toBe(35); // Shared Arabic (2) + shared Islamic (10) + 23 Science books
  });
});
