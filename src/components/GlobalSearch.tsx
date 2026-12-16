import { useCallback, useEffect } from "react";
import { useLocation, useRouter } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export function GlobalSearch() {
  const router = useRouter();
  const { pathname } = useLocation();

  const openSearchPage = useCallback(() => {
    smoothScrollToTop();
    if (pathname === "/search") {
      window.dispatchEvent(new CustomEvent("kts:focus-search"));
      return;
    }
    void router.navigate({ to: "/search" });
  }, [pathname, router]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearchPage();
        return;
      }

      if (
        event.key === "/" &&
        pathname !== "/search" &&
        !(event.target instanceof HTMLInputElement) &&
        !(event.target instanceof HTMLTextAreaElement) &&
        !(event.target as HTMLElement | null)?.isContentEditable
      ) {
        event.preventDefault();
        openSearchPage();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openSearchPage, pathname]);

  return (
    <button
      type="button"
      data-testid="global-search-trigger"
      onClick={openSearchPage}
      aria-label="بحث في المحتوى التعليمي"
      title="بحث في المحتوى التعليمي (Ctrl+K)"
      className="btn-surface ripple-surface flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border/80 bg-card/90 px-3 text-sm font-semibold text-muted-foreground shadow-sm hover:border-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10 sm:px-3.5"
    >
      <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span className="hidden whitespace-nowrap sm:inline">بحث</span>
      <kbd
        dir="ltr"
        className="hidden rounded bg-muted px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground 2xl:inline-block"
      >
        Ctrl K
      </kbd>
    </button>
  );
}
