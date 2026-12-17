import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OfflineIndicator, PWAInstallButton } from "@/components/PWAInstallPrompt";
import { Route as RootRoute } from "@/routes/__root";

const rootDir = resolve(__dirname, "../..");

describe("PWA Readiness & Compliance", () => {
  const originalUserAgent = window.navigator.userAgent;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    cleanup();
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value: originalUserAgent,
    });
    window.matchMedia = originalMatchMedia;
  });

  it("provides a valid Arabic RTL manifest.json with real PNG icons", () => {
    const manifestPath = resolve(rootDir, "public/manifest.json");
    expect(existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, "utf-8")) as {
      id: string;
      name: string;
      short_name: string;
      description: string;
      start_url: string;
      scope: string;
      display: string;
      orientation: string;
      dir: string;
      lang: string;
      background_color: string;
      theme_color: string;
      icons: { src: string; sizes: string; type: string; purpose?: string }[];
    };

    expect(manifest.id).toBe("/");
    expect(manifest.name).toBe("مفاتيح النجاح");
    expect(manifest.short_name).toBe("مفاتيح النجاح");
    expect(manifest.description).toBe("منصة تعليمية شاملة للطلاب");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.orientation).toBe("portrait");
    expect(manifest.dir).toBe("rtl");
    expect(manifest.lang).toBe("ar");
    expect(manifest.background_color).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(manifest.theme_color).toMatch(/^#[0-9a-fA-F]{6}$/);

    expect(manifest.icons.some((icon) => icon.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((icon) => icon.sizes === "512x512")).toBe(true);
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);

    for (const icon of manifest.icons) {
      expect(icon.type).toBe("image/png");
      const fileOnDisk = resolve(rootDir, "public", icon.src.replace(/^\//, ""));
      expect(existsSync(fileOnDisk)).toBe(true);
    }

    expect(existsSync(resolve(rootDir, "public/icons/apple-touch-icon.png"))).toBe(true);
  });

  it("provides valid Android TWA Digital Asset Links and vercel.json JSON header", () => {
    const assetLinksPath = resolve(rootDir, "public/.well-known/assetlinks.json");
    expect(existsSync(assetLinksPath)).toBe(true);

    const assetLinks = JSON.parse(readFileSync(assetLinksPath, "utf-8")) as {
      relation: string[];
      target: {
        namespace: string;
        package_name: string;
        sha256_cert_fingerprints: string[];
      };
    }[];

    expect(Array.isArray(assetLinks)).toBe(true);
    expect(assetLinks).toHaveLength(1);
    expect(assetLinks[0]).toEqual({
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "app.vercel.kts_sads.twa",
        sha256_cert_fingerprints: [
          "E9:07:3C:F6:91:90:FF:40:D6:2C:6E:D5:05:9C:31:D9:36:85:FE:9E:24:90:9B:0E:59:81:F5:56:4B:07:6E:47",
        ],
      },
    });

    const vercelConfig = JSON.parse(readFileSync(resolve(rootDir, "vercel.json"), "utf-8")) as {
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    const assetLinksRule = vercelConfig.headers.find(
      (rule) => rule.source === "/.well-known/assetlinks.json",
    );
    expect(assetLinksRule?.headers).toContainEqual({
      key: "Content-Type",
      value: "application/json",
    });
  });

  it("provides a network-first Service Worker that bypasses Supabase, Edge Functions, and Turnstile", () => {
    const swPath = resolve(rootDir, "public/sw.js");
    expect(existsSync(swPath)).toBe(true);

    const swSource = readFileSync(swPath, "utf-8");
    expect(swSource).toContain("self.skipWaiting()");
    expect(swSource).toContain("self.clients.claim()");
    expect(swSource).toContain("supabase");
    expect(swSource).toContain("submit-suggestion");
    expect(swSource).toContain("challenges.cloudflare.com");
    expect(swSource).toContain('request.mode !== "navigate"');
  });

  it("exposes manifest, theme-color, and Apple iOS PWA head tags on the root route", () => {
    const headResult = RootRoute.options.head?.({} as never) as {
      meta?: Record<string, string>[];
      links?: Record<string, string>[];
    };

    const metaList = headResult?.meta ?? [];
    const linksList = headResult?.links ?? [];

    expect(metaList).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "theme-color", content: "#033030" }),
        expect.objectContaining({ name: "apple-mobile-web-app-capable", content: "yes" }),
        expect.objectContaining({
          name: "apple-mobile-web-app-status-bar-style",
          content: "black-translucent",
        }),
        expect.objectContaining({ name: "apple-mobile-web-app-title", content: "مفاتيح النجاح" }),
      ]),
    );

    expect(linksList).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rel: "manifest", href: "/manifest.json" }),
        expect.objectContaining({
          rel: "apple-touch-icon",
          href: "/icons/apple-touch-icon.png",
        }),
      ]),
    );
  });

  it("triggers native install on beforeinstallprompt and hides when running standalone", async () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    render(<PWAInstallButton />);
    expect(screen.queryByTestId("pwa-install-button")).not.toBeInTheDocument();

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const installEvent = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
    };
    installEvent.prompt = promptMock;
    installEvent.userChoice = Promise.resolve({ outcome: "accepted", platform: "web" });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const btn = await screen.findByTestId("pwa-install-button");
    fireEvent.click(btn);

    await waitFor(() => {
      expect(promptMock).toHaveBeenCalledOnce();
      expect(screen.queryByTestId("pwa-install-button")).not.toBeInTheDocument();
    });
  });

  it("renders iOS install instructions when running in Safari and shows offline indicator when offline", async () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
    });

    render(
      <>
        <PWAInstallButton />
        <OfflineIndicator />
      </>,
    );

    const iosBtn = await screen.findByTestId("pwa-ios-install-button");
    fireEvent.click(iosBtn);
    expect(await screen.findByText("تثبيت مفاتيح النجاح على جهازك")).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(await screen.findByTestId("pwa-offline-indicator")).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.queryByTestId("pwa-offline-indicator")).not.toBeInTheDocument();
  });
});
