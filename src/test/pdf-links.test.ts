import { describe, expect, it } from "vitest";
import { driveViewerFallbackUrl, pdfLinks } from "@/lib/pdf-links";
import { arabicBooks } from "@/data/site";

describe("Book PDF links", () => {
  it("uses Drive preview inside the site and a download URL for the same book", () => {
    expect(pdfLinks("https://drive.google.com/file/d/book_123/view?usp=sharing")).toEqual({
      preview: "https://drive.google.com/file/d/book_123/preview",
      download: "https://drive.google.com/uc?export=download&id=book_123",
      isDrive: true,
    });
    expect(
      driveViewerFallbackUrl("https://drive.google.com/file/d/book_123/view?usp=sharing"),
    ).toBe(
      "https://docs.google.com/gview?embedded=true&url=https%3A%2F%2Fdrive.google.com%2Fuc%3Fexport%3Ddownload%26id%3Dbook_123",
    );
    expect(driveViewerFallbackUrl("/files/book.pdf")).toBe("");
  });
  it("supports Drive open links regardless of query parameter order", () => {
    expect(pdfLinks("https://drive.google.com/open?usp=sharing&id=book_456").download).toBe(
      "https://drive.google.com/uc?export=download&id=book_456",
    );
  });
  it("keeps local PDFs available", () => {
    expect(pdfLinks(" /files/book.pdf ").preview).toBe("/files/book.pdf");
  });
  it("provides separate files for the two Arabic book parts", () => {
    const book = arabicBooks.find((item) => item.label === "كتاب اللغة العربية 2026");
    expect(book?.parts).toHaveLength(2);
    expect(book?.parts[0]?.url).toContain("1gnacaVOCO7CqgJH74j7monJij_LFewmD");
    expect(book?.parts[1]?.url).toContain("1TztHvEUgty3NS5yJ-SiGLQffsxyQCS2r");
  });
  it("blocks dangerous schemes in PDF URLs", () => {
    expect(pdfLinks("javascript:alert(1)")).toEqual({ preview: "", download: "", isDrive: false });
    expect(pdfLinks("data:text/html,<script>1</script>")).toEqual({
      preview: "",
      download: "",
      isDrive: false,
    });
  });
});
