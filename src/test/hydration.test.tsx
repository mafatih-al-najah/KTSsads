import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../styles.css?url", () => ({ default: "/styles.css" }));

import { routeTree } from "@/routeTree.gen";
import { Route as RootRoute } from "@/routes/__root";

async function hydrateRoute(path: string) {
  const recoverableErrors: string[] = [];
  const consoleErrors: string[] = [];
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    const msg = args.map((a) => String(a)).join(" ");
    if (msg.includes("not configured to support act")) return;
    consoleErrors.push(msg);
  };

  const rootOptions = RootRoute.options as {
    shellComponent?: ((props: { children: ReactNode }) => ReactNode) | undefined;
  };
  const prevShell = rootOptions.shellComponent;
  rootOptions.shellComponent = ({ children }: { children: ReactNode }) => <>{children}</>;

  try {
    const serverRouter = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [path] }),
      context: { queryClient: new QueryClient() },
    });
    await serverRouter.load();
    const ssrHtml = renderToString(<RouterProvider router={serverRouter} />);

    const container = document.createElement("div");
    container.innerHTML = ssrHtml;
    document.body.appendChild(container);

    const clientRouter = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [path] }),
      context: { queryClient: new QueryClient() },
    });
    await clientRouter.load();

    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, <RouterProvider router={clientRouter} />, {
        onRecoverableError(err) {
          recoverableErrors.push(err instanceof Error ? err.message : String(err));
        },
      });
    });

    await act(async () => {
      root?.unmount();
    });
    container.remove();
  } finally {
    rootOptions.shellComponent = prevShell;
    console.error = origError;
  }

  return { recoverableErrors, consoleErrors };
}

describe("SSR hydration", () => {
  it("hydrates primary routes without attribute or DOM mismatches", async () => {
    window.localStorage.setItem("theme", "dark");
    window.localStorage.setItem("palette", "ocean");
    window.localStorage.setItem("kts_preferred_font", "classic");
    window.sessionStorage.setItem("site-page-history", JSON.stringify({ first: 0, last: 2 }));

    const routes = [
      "/",
      "/notes",
      "/notes/teachers",
      "/notes/teachers/arabic/aqil-alzubaidi",
      "/notes/arabic",
      "/notes/indicated",
      "/books",
      "/books/arabic",
      "/books/excellence",
      "/excellence",
      "/minimums",
      "/tips",
      "/partners",
      "/partners/study",
      "/partners/strategic",
      "/about",
      "/ai",
      "/search",
      "/suggestions",
      "/contact",
      "/announcements",
    ];

    for (const route of routes) {
      const result = await hydrateRoute(route);
      expect(result, `Expected zero hydration errors for ${route}`).toEqual({
        recoverableErrors: [],
        consoleErrors: [],
      });
    }
  });
});
