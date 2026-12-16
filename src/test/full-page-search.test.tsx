import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { Route as RootRoute } from "@/routes/__root";

function withTestShell<T>(run: () => Promise<T>): Promise<T> {
  const rootOptions = RootRoute.options as {
    shellComponent?: ((props: { children: ReactNode }) => ReactNode) | undefined;
  };
  const prevShell = rootOptions.shellComponent;
  rootOptions.shellComponent = ({ children }: { children: ReactNode }) => <>{children}</>;
  return run().finally(() => {
    rootOptions.shellComponent = prevShell;
  });
}

async function mountApp(initialEntries: string[]) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries }),
    context: { queryClient: new QueryClient() },
  });
  await router.load();

  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { router, ...view };
}

describe("Full-page Search (/search)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("navigates to /search on trigger click without opening a modal and auto-focuses the input", async () => {
    await withTestShell(async () => {
      const { router, unmount } = await mountApp(["/"]);

      const trigger = await screen.findByTestId("global-search-trigger");
      fireEvent.click(trigger);

      await waitFor(() => {
        expect(router.state.location.pathname).toBe("/search");
        expect(screen.getByTestId("full-page-search")).toBeInTheDocument();
      });

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      const input = screen.getByLabelText("ابحث في المحتوى التعليمي");
      await waitFor(() => {
        expect(document.activeElement).toBe(input);
      });

      unmount();
    });
  });

  it("navigates to /search via Ctrl+K and / shortcuts", async () => {
    await withTestShell(async () => {
      const { router, unmount } = await mountApp(["/about"]);

      fireEvent.keyDown(window, { key: "k", ctrlKey: true });
      await waitFor(() => {
        expect(router.state.location.pathname).toBe("/search");
      });

      fireEvent.click(screen.getByTestId("search-back-button"));
      await waitFor(() => {
        expect(router.state.location.pathname).toBe("/about");
      });

      fireEvent.keyDown(window, { key: "/" });
      await waitFor(() => {
        expect(router.state.location.pathname).toBe("/search");
      });

      unmount();
    });
  });

  it("filters results by query and category tabs and navigates when selecting an item", async () => {
    await withTestShell(async () => {
      const { router, unmount } = await mountApp(["/search"]);

      const input = await screen.findByLabelText("ابحث في المحتوى التعليمي");
      fireEvent.change(input, { target: { value: "الفيزياء" } });

      await waitFor(() => {
        expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
      });

      const teachersTab = screen.getByRole("tab", { name: /المدرسون/ });
      fireEvent.click(teachersTab);

      await waitFor(() => {
        expect(teachersTab).toHaveAttribute("aria-selected", "true");
        const options = screen.getAllByRole("option");
        expect(options.length).toBeGreaterThan(0);
        for (const opt of options) {
          expect(opt.textContent).toContain("المدرسون");
        }
      });

      const firstOption = screen.getAllByRole("option")[0];
      expect(firstOption).toBeDefined();
      fireEvent.click(firstOption!);

      await waitFor(() => {
        expect(router.state.location.pathname).not.toBe("/search");
      });

      unmount();
    });
  });

  it("preserves spaces while typing multi-word search queries", async () => {
    await withTestShell(async () => {
      const { unmount } = await mountApp(["/search"]);

      const input = (await screen.findByLabelText("ابحث في المحتوى التعليمي")) as HTMLInputElement;
      fireEvent.change(input, { target: { value: "حسين " } });
      expect(input.value).toBe("حسين ");

      fireEvent.change(input, { target: { value: "حسين الهاشمي" } });
      expect(input.value).toBe("حسين الهاشمي");

      await waitFor(() => {
        expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
      });

      unmount();
    });
  });

  it("supports quick topic buttons, empty-state reset, and safe fallback back to / on direct entry", async () => {
    await withTestShell(async () => {
      const { router, unmount } = await mountApp(["/search"]);

      const quickPhysics = await screen.findByRole("button", { name: "الفيزياء" });
      fireEvent.click(quickPhysics);

      const input = screen.getByLabelText("ابحث في المحتوى التعليمي") as HTMLInputElement;
      expect(input.value).toBe("الفيزياء");

      fireEvent.change(input, { target: { value: "كلمة_غير_موجودة_12345" } });
      expect(await screen.findByText(/لا توجد نتائج مطابقة/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "عرض جميع المقترحات" }));
      expect(input.value).toBe("");

      // Direct initial visit to /search has no prior internal history, so Back navigates safely to /.
      fireEvent.click(screen.getByTestId("search-back-button"));
      await waitFor(() => {
        expect(router.state.location.pathname).toBe("/");
      });

      unmount();
    });
  });
});
