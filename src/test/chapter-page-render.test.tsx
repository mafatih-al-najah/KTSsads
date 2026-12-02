import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, createRootRoute, createRoute, Outlet } from "@tanstack/react-router";
import { render, screen, cleanup } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ChapterPage from "@/routes/notes/$track/$subject/$teacher/$section/$chapter";
import { notesTracks } from "@/data/site";

const rootRoute = createRootRoute({ component: Outlet });
const chapterRoute = createRoute({ getParentRoute: () => rootRoute, path: "/notes/$track/$subject/$teacher/$section/$chapter", component: ChapterPage });
const routeTree = rootRoute.addChildren([chapterRoute]);

function renderAt(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient() },
  });
  return render(<router.RouterProvider router={router} />);
}

describe("chapter page rendering", () => {
  it("renders arabic physics homework for عصام الشمري chapter-1", () => {
    renderAt("/notes/arabic/physics/issam-alshamri/homework/chapter-1");
    expect(screen.getByText("مسائل الفصل الأول")).toBeInTheDocument();
    cleanup();
  });

  it("renders excellence physics chapters for عصام الشمري", () => {
    renderAt("/notes/teachers/physics/issam-alshamri/chapters/chapter-1");
    expect(screen.getByText("كلاميات الفصل الأول")).toBeInTheDocument();
    cleanup();
  });

  it("renders arabic physics chapters for حسين محمد chapter-2", () => {
    renderAt("/notes/arabic/physics/hussein-mohammed/chapters/chapter-2");
    expect(screen.getByText("كلاميات وزارية الفصل الثاني")).toBeInTheDocument();
    cleanup();
  });

  it("shows empty state only for a teacher with no notes (معتز الوادي)", () => {
    renderAt("/notes/arabic/physics/motaz-alwadi/chapters/chapter-1");
    expect(screen.getByText("لا توجد ملازم مرفوعة لهذا الفصل حالياً.")).toBeInTheDocument();
    cleanup();
  });
});
