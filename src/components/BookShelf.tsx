import { useMemo, useState, type ReactNode } from "react";
import { BookOpen, Search, X } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { Button } from "@/components/ui/button";
import { DownloadChoices } from "@/components/DownloadChoices";
import type { StudyResource } from "@/lib/download-options";
import { sanitizeTextInput } from "@/lib/security";

// الأيقونة والاسم داخل بطاقة الكتاب — تُستخدم في صفحة كتب المنهج العربي وكتب المتميزين معاً.
export function BookLinkContent({ book }: { book: StudyResource }) {
  return (
    <>
      <SoftDiamondBadge variant="secondary" size="lg">
        <BookOpen className="h-5 w-5" />
      </SoftDiamondBadge>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-base font-extrabold leading-tight transition-colors group-hover:text-primary sm:text-lg">
          {book.label}
        </h3>
        <EditorialCardRule className="mt-2 max-w-[10rem]" />
      </div>
    </>
  );
}

// شكل قائمة الكتب: بحث + بطاقات + زر تحميل. الصفحتان تمرران كتبها ورابطها فقط.
export function BookShelf({
  books,
  renderLink,
}: {
  books: StudyResource[];
  renderLink: (book: StudyResource, index: number) => ReactNode;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => b.label.toLowerCase().includes(q));
  }, [books, query]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="relative mb-8">
        <Search className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary/70" />
        <input
          type="text"
          maxLength={120}
          value={query}
          onChange={(e) => setQuery(sanitizeTextInput(e.target.value, 120, { trim: false }))}
          placeholder="ابحث عن كتاب..."
          aria-label="بحث عن كتاب"
          className="studio-squircle studio-glass w-full border border-border/80 py-3.5 pr-12 pl-12 text-base shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        {query && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setQuery("")}
            aria-label="مسح البحث"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full text-muted-foreground transition hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:gap-5">
          {filtered.map((book) => {
            const index = books.indexOf(book);
            const silhouette = index % 2 === 0 ? "studio-card-asym-a" : "studio-card-asym-b";
            const delayMs = (index % 6) * 55;
            return (
              <Reveal
                key={book.label}
                delay={delayMs}
                data-tactile="true"
                className={`diamond-frame-card card-lift card-glow rise studio-glass ${silhouette} group relative flex items-center justify-between gap-4 border border-border/80 p-5 shadow-sm sm:p-6`}
                style={{ animationDelay: `${delayMs}ms` }}
              >
                <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
                >
                  <div className="absolute -left-8 -top-8 h-28 w-28 rounded-full bg-primary/10 blur-2xl transition-opacity duration-300 group-hover:opacity-90" />
                </div>
                <div className="relative z-10 flex min-w-0 flex-1 items-center gap-4">
                  {renderLink(book, index)}
                </div>
                <DownloadChoices
                  title={book.label}
                  parts={book.parts}
                  className="relative z-10 shrink-0"
                />
              </Reveal>
            );
          })}
        </div>
      ) : (
        <p className="py-16 text-center text-muted-foreground">لا توجد نتائج مطابقة لبحثك</p>
      )}
    </div>
  );
}
