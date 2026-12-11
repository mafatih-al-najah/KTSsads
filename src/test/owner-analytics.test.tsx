import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteViewTrackerAndOwnerBar } from "@/components/OwnerSiteAnalytics";
import {
  getSupabaseClient,
  OWNER_EMAIL,
  recordSiteViewOncePerSession,
  SITE_VIEW_COUNTED_KEY,
} from "@/lib/supabaseClient";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

describe("Silent visitor tracking and global owner-only views strip", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("silently calls increment_site_views RPC once per browser session", async () => {
    const client = getSupabaseClient();
    const rpcSpy = vi.spyOn(client, "rpc").mockResolvedValue({
      data: null,
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });

    const first = await recordSiteViewOncePerSession();
    const second = await recordSiteViewOncePerSession();

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(window.sessionStorage.getItem(SITE_VIEW_COUNTED_KEY)).toBe("1");
    expect(rpcSpy).toHaveBeenCalledTimes(1);
    expect(rpcSpy).toHaveBeenCalledWith("increment_site_views");
  });

  it("renders nothing in the DOM for non-authenticated visitors while recording session view", async () => {
    const client = getSupabaseClient();
    const rpcSpy = vi.spyOn(client, "rpc").mockResolvedValue({
      data: null,
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });
    vi.spyOn(client.auth, "getSession").mockResolvedValue({
      data: { session: null },
      error: null,
    });
    vi.spyOn(client.auth, "onAuthStateChange").mockReturnValue({
      data: {
        subscription: {
          id: "sub-1",
          callback: vi.fn(),
          unsubscribe: vi.fn(),
        },
      },
    });

    const { container } = render(<SiteViewTrackerAndOwnerBar />);

    await waitFor(() => {
      expect(rpcSpy).toHaveBeenCalledTimes(1);
    });

    expect(container.firstChild).toBeNull();
    expect(screen.queryByTestId("owner-global-views-bar")).not.toBeInTheDocument();
    expect(screen.queryByText(/إحصائيات الزيارات/)).not.toBeInTheDocument();
    expect(screen.queryByText(/دخول المالك/)).not.toBeInTheDocument();
  });

  it("shows owner-only views bar across pages for Domustéon, supports refresh, and hides on logout", async () => {
    const client = getSupabaseClient();
    vi.spyOn(client, "rpc").mockResolvedValue({
      data: null,
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });
    vi.spyOn(client.auth, "getSession").mockResolvedValue({
      data: {
        session: {
          user: { email: OWNER_EMAIL },
        } as never,
      },
      error: null,
    });
    vi.spyOn(client.auth, "onAuthStateChange").mockReturnValue({
      data: {
        subscription: {
          id: "sub-2",
          callback: vi.fn(),
          unsubscribe: vi.fn(),
        },
      },
    });
    const signOutSpy = vi.spyOn(client.auth, "signOut").mockResolvedValue({ error: null });

    const maybeSingleMock = vi
      .fn()
      .mockResolvedValueOnce({ data: { total_views: 540 }, error: null })
      .mockResolvedValueOnce({ data: { total_views: 548 }, error: null });
    const eqMock = vi.fn(() => ({ maybeSingle: maybeSingleMock }));
    const selectMock = vi.fn(() => ({ eq: eqMock }));
    vi.spyOn(client, "from").mockImplementation(() => ({ select: selectMock }) as never);

    render(<SiteViewTrackerAndOwnerBar />);

    const bar = await screen.findByTestId("owner-global-views-bar");
    await waitFor(() => {
      expect(within(bar).getByTestId("owner-global-views-count")).toHaveTextContent("540");
    });

    fireEvent.click(within(bar).getByRole("button", { name: "تحديث إحصائيات الزيارات" }));
    await waitFor(() => {
      expect(within(bar).getByTestId("owner-global-views-count")).toHaveTextContent("548");
    });

    fireEvent.click(within(bar).getByRole("button", { name: "تسجيل الخروج" }));
    await waitFor(() => {
      expect(signOutSpy).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByTestId("owner-global-views-bar")).not.toBeInTheDocument();
    });
  });
});
