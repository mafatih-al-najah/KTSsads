import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applySiteFont,
  DEFAULT_SITE_FONT,
  PREFERRED_FONT_STORAGE_KEY,
  readPreferredFont,
  savePreferredFont,
} from "@/lib/font-preference";
import { routeTree } from "@/routeTree.gen";
import { Route as RootRoute } from "@/routes/__root";

describe("Student Font Switcher (AA-TYPO <-> Classic)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset["font"];
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("defaults to aa-typo and persists classic/aa-typo choices in localStorage", () => {
    expect(readPreferredFont()).toBe(DEFAULT_SITE_FONT);
    expect(readPreferredFont()).toBe("aa-typo");

    savePreferredFont("classic");
    expect(window.localStorage.getItem(PREFERRED_FONT_STORAGE_KEY)).toBe("classic");
    expect(document.documentElement.dataset["font"]).toBe("classic");
    expect(readPreferredFont()).toBe("classic");

    window.localStorage.setItem(PREFERRED_FONT_STORAGE_KEY, "invalid-font-name");
    expect(readPreferredFont()).toBe("aa-typo");

    applySiteFont("aa-typo");
    expect(document.documentElement.dataset["font"]).toBe("aa-typo");
  });

  it("renders navbar font switcher, toggles between AA-TYPO and classic, and restores saved preference on reload", async () => {
    const rootOptions = RootRoute.options as {
      shellComponent?: ((props: { children: ReactNode }) => ReactNode) | undefined;
    };
    const prevShell = rootOptions.shellComponent;
    rootOptions.shellComponent = ({ children }: { children: ReactNode }) => <>{children}</>;

    try {
      const renderHome = async () => {
        const router = createRouter({
          routeTree,
          history: createMemoryHistory({ initialEntries: ["/"] }),
          context: { queryClient: new QueryClient() },
        });
        await router.load();
        return render(
          <QueryClientProvider client={new QueryClient()}>
            <RouterProvider router={router} />
          </QueryClientProvider>,
        );
      };

      const firstMount = await renderHome();
      const toggle = await screen.findByTestId("font-switcher-toggle");

      expect(toggle).toHaveTextContent("الخط: AA-TYPO");
      expect(toggle).toHaveAttribute("aria-pressed", "false");
      expect(document.documentElement.dataset["font"]).toBe("aa-typo");

      fireEvent.click(toggle);

      await waitFor(() => {
        expect(toggle).toHaveTextContent("الخط: الأصلي");
        expect(toggle).toHaveAttribute("aria-pressed", "true");
        expect(document.documentElement.dataset["font"]).toBe("classic");
        expect(window.localStorage.getItem(PREFERRED_FONT_STORAGE_KEY)).toBe("classic");
      });

      // Unmount and simulate full page reload with kts_preferred_font="classic" still in localStorage
      firstMount.unmount();
      delete document.documentElement.dataset["font"];

      const secondMount = await renderHome();
      const reloadedToggle = await screen.findByTestId("font-switcher-toggle");

      await waitFor(() => {
        expect(reloadedToggle).toHaveTextContent("الخط: الأصلي");
        expect(reloadedToggle).toHaveAttribute("aria-pressed", "true");
        expect(document.documentElement.dataset["font"]).toBe("classic");
      });

      // Toggle back to AA-TYPO and check mobile menu sync as well
      fireEvent.click(reloadedToggle);
      await waitFor(() => {
        expect(reloadedToggle).toHaveTextContent("الخط: AA-TYPO");
        expect(document.documentElement.dataset["font"]).toBe("aa-typo");
        expect(window.localStorage.getItem(PREFERRED_FONT_STORAGE_KEY)).toBe("aa-typo");
      });

      fireEvent.click(screen.getByRole("button", { name: "القائمة" }));
      expect(screen.getByRole("group", { name: "اختيار خط الموقع" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "الأصلي" }));

      await waitFor(() => {
        expect(reloadedToggle).toHaveTextContent("الخط: الأصلي");
        expect(document.documentElement.dataset["font"]).toBe("classic");
      });

      const soundToggle = screen.getByTestId("sound-toggle");
      expect(soundToggle.textContent?.trim()).toBe("");
      expect(soundToggle).toHaveAttribute("aria-pressed", "false");
      expect(soundToggle).toHaveAttribute("aria-label", "كتم صوت التفاعل");
      expect(soundToggle.querySelector("svg")).not.toBeNull();

      fireEvent.click(soundToggle);
      expect(soundToggle).toHaveAttribute("aria-pressed", "true");
      expect(soundToggle).toHaveAttribute("aria-label", "تفعيل صوت التفاعل");
      expect(window.localStorage.getItem("kts_sound_enabled")).toBe("false");

      fireEvent.click(soundToggle);
      expect(soundToggle).toHaveAttribute("aria-pressed", "false");
      expect(window.localStorage.getItem("kts_sound_enabled")).toBe("true");

      secondMount.unmount();
    } finally {
      rootOptions.shellComponent = prevShell;
    }
  });
});
