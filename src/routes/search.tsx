import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  NotebookPen,
  Search,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useSlidingTabIndicator } from "@/components/MotionEffects";
import { meta } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import {
  getFeaturedSuggestions,
  getSearchIndex,
  quickSearchTopics,
  searchCategoryLabels,
  searchContent,
  type SearchCategory,
  type SearchItem,
  type SearchItemCategory,
} from "@/lib/global-search";
import { historyAvailability, type HistoryBounds } from "@/lib/page-history";
import { sanitizeTextInput } from "@/lib/security";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

const categoryIcons: Record<SearchItemCategory, LucideIcon> = {
  notes: NotebookPen,
  books: BookOpen,
  teachers: User,
  guides: Compass,
};

const categories: SearchCategory[] = ["all", "notes", "books", "teachers", "guides"];

export const Route = createFileRoute("/search")({
  head: () => meta("البحث الشامل"),
  component: FullPageSearch,
});

function hasInternalBackHistory(currentIndex: number): boolean {
  let bounds: HistoryBounds = { first: currentIndex, last: currentIndex };
  try {
    const saved = JSON.parse(sessionStorage.getItem("site-page-history") || "null");
    if (
      saved &&
      Number.isInteger(saved.first) &&
      Number.isInteger(saved.last) &&
      saved.first <= currentIndex &&
      saved.last >= currentIndex
    ) {
      bounds = saved;
    }
  } catch {
    return false;
  }
  return historyAvailability(bounds, currentIndex).back;
}

function FullPageSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SearchCategory>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const categoryTabIndicator = useSlidingTabIndicator<HTMLDivElement>(category);

  const allItems = useMemo(() => getSearchIndex(), []);
  const featured = useMemo(() => getFeaturedSuggestions(allItems), [allItems]);

  const queryMatches = useMemo(() => searchContent(query, "all", allItems), [query, allItems]);

  const counts = useMemo(() => {
    const map: Record<SearchCategory, number> = {
      all: queryMatches.length,
      notes: 0,
      books: 0,
      teachers: 0,
      guides: 0,
    };
    for (const item of queryMatches) {
      map[item.category] += 1;
    }
    return map;
  }, [queryMatches]);

  const results = useMemo(() => {
    if (!query.trim() && category === "all") {
      return featured;
    }
    if (category === "all") {
      return queryMatches.slice(0, 60);
    }
    return queryMatches.filter((item) => item.category === category).slice(0, 60);
  }, [query, category, queryMatches, featured]);

  const clampedActiveIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : -1;

  useEffect(() => {
    const focusInput = () => {
      inputRef.current?.focus();
    };

    const rafId = requestAnimationFrame(focusInput);
    window.addEventListener("kts:focus-search", focusInput);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("kts:focus-search", focusInput);
    };
  }, []);

  useEffect(() => {
    if (clampedActiveIndex < 0 || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-search-index="${clampedActiveIndex}"]`,
    );
    activeEl?.scrollIntoView?.({ block: "nearest" });
  }, [clampedActiveIndex]);

  const handleBack = () => {
    const currentIndex = router.history.location.state.__TSR_index;
    if (hasInternalBackHistory(currentIndex)) {
      router.history.back();
      return;
    }
    smoothScrollToTop();
    void router.navigate({ to: "/" });
  };

  const selectItem = (item: SearchItem) => {
    smoothScrollToTop();
    void router.navigate({
      to: item.to,
      ...(item.hash !== undefined ? { hash: item.hash } : {}),
    });
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (event.key === "Enter" && clampedActiveIndex >= 0) {
      const selected = results[clampedActiveIndex];
      if (selected) {
        event.preventDefault();
        selectItem(selected);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (query) {
        setQuery("");
        setActiveIndex(0);
      } else {
        handleBack();
      }
    }
  };

  const showQuickTopics = !query.trim();

  return (
    <section
      dir="rtl"
      data-testid="full-page-search"
      aria-labelledby="full-page-search-heading"
      className="min-h-[calc(100vh-11rem)] px-4 pb-16 pt-5 sm:px-6 sm:pt-7 lg:px-8"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-5">
          <div className="flex items-start gap-3 sm:items-center sm:gap-4">
            <button
              type="button"
              data-testid="search-back-button"
              onClick={handleBack}
              aria-label="رجوع"
              className="btn-surface ripple-surface inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl border border-border/80 bg-card/90 px-3.5 text-sm font-bold text-foreground shadow-sm hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowRight className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>رجوع</span>
            </button>
            <div>
              <h1
                id="full-page-search-heading"
                className="font-display text-2xl font-black tracking-tight text-foreground sm:text-3xl"
              >
                البحث الشامل
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                ابحث في الملازم، الكتب، المدرسين، الحدود الدنيا، والنصائح الدراسية
              </p>
            </div>
          </div>

          <p className="text-xs font-semibold text-muted-foreground tabular-nums sm:text-sm">
            {results.length > 0 ? `عرض ${results.length} نتيجة` : "0 نتائج"}
          </p>
        </div>

        <div className="studio-shell studio-glass border border-border/80 p-3 shadow-sm sm:p-4">
          <div className="studio-squircle flex items-center gap-3 border border-border/80 bg-background/90 px-4 py-3 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
            <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <input
              ref={inputRef}
              id="full-page-search-input"
              type="search"
              maxLength={120}
              value={query}
              onChange={(event) => {
                setQuery(sanitizeTextInput(event.target.value, 120, { trim: false }));
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="ابحث بالعنوان أو الموضوع (مثال: كلاميات، عقيل الزبيدي، الفيزياء، الإسلامية)..."
              aria-label="ابحث في المحتوى التعليمي"
              aria-autocomplete="list"
              aria-controls="global-search-results"
              aria-activedescendant={
                clampedActiveIndex >= 0 && results[clampedActiveIndex]
                  ? `search-option-${results[clampedActiveIndex].id}`
                  : undefined
              }
              className="h-9 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-lg [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                aria-label="مسح البحث"
                className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-3 overflow-x-auto pb-1">
            <div
              ref={categoryTabIndicator.listRef}
              role="tablist"
              aria-label="تصفية نتائج البحث"
              className="relative inline-flex min-w-full items-center gap-2 pb-1.5"
            >
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategory(cat);
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    }}
                    className={`relative inline-flex shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 sm:text-sm ${
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "border border-border/70 bg-background/70 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    }`}
                  >
                    <span>{searchCategoryLabels[cat]}</span>
                    <span className="tabular-nums opacity-85">{counts[cat]}</span>
                  </button>
                );
              })}
              <span
                aria-hidden="true"
                className="sliding-tab-indicator pointer-events-none absolute bottom-0 left-0 h-[2.5px] rounded-full bg-gradient-to-l from-primary via-accent to-primary transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={categoryTabIndicator.indicatorStyle}
              />
            </div>
          </div>
          <EditorialCardRule className="mt-2" />
        </div>

        {showQuickTopics && (
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold text-muted-foreground sm:text-sm">مواضيع سريعة</h2>
            <div className="flex flex-wrap gap-2">
              {quickSearchTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setQuery(topic);
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  className="btn-surface ripple-surface rounded-xl border border-border/80 bg-card/90 px-3.5 py-2 text-xs font-semibold text-foreground shadow-sm hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          id="global-search-results"
          ref={listRef}
          role="listbox"
          aria-label="نتائج البحث"
          className="space-y-3"
        >
          {showQuickTopics && category === "all" && (
            <h2 className="text-xs font-bold text-muted-foreground sm:text-sm">مقترحات شائعة</h2>
          )}

          {results.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {results.map((item, idx) => {
                const Icon = categoryIcons[item.category];
                const active = idx === clampedActiveIndex;
                return (
                  <button
                    key={item.id}
                    id={`search-option-${item.id}`}
                    data-search-index={idx}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectItem(item)}
                    style={{ animationDelay: `${(idx % 8) * 35}ms` }}
                    className={`rise diamond-frame-card diamond-frame-card-sm card-lift card-glow group studio-squircle relative flex w-full items-center gap-3.5 border px-4 py-4 text-right transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99] ${
                      active
                        ? "border-primary/70 bg-secondary/75 text-foreground shadow-sm"
                        : "studio-glass border-border/80 hover:border-primary/50"
                    }`}
                  >
                    <WinterFrostRim align={idx % 2 === 0 ? "right" : "left"} />
                    <SoftDiamondBadge variant={active ? "brand" : "secondary"} size="md">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </SoftDiamondBadge>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-foreground sm:text-base">
                        {item.title}
                      </span>
                      <span className="mt-1 block truncate text-xs text-muted-foreground sm:text-[13px]">
                        {searchCategoryLabels[item.category]} · {item.subtitle}
                      </span>
                    </span>
                    <ArrowLeft
                      className={`arrow-nudge h-4 w-4 shrink-0 text-muted-foreground ${
                        active
                          ? "translate-x-0 text-primary opacity-100"
                          : "opacity-50 group-hover:opacity-100"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-border/80 bg-card/90 px-6 py-14 text-center">
              <p className="text-base font-bold text-foreground">
                لا توجد نتائج مطابقة لـ «{query.trim()}»
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                جرّب البحث باسم المادة، المدرس، أو عنوان الكتاب
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  inputRef.current?.focus();
                }}
                className="btn-surface ripple-surface mt-5 rounded-xl border border-border/80 bg-background px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                عرض جميع المقترحات
              </button>
            </div>
          )}
        </div>

        <p className="hidden text-center text-xs text-muted-foreground sm:block">
          التنقل بالأسهم ↑ ↓ · فتح النتيجة Enter · مسح أو رجوع Esc
        </p>
      </div>
    </section>
  );
}
