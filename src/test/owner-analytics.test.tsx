import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OwnerFooterTrigger, OwnerPortalProvider } from "@/components/OwnerSiteAnalytics";
import {
  fetchSiteAnalytics,
  getSupabaseClient,
  OWNER_EMAIL,
  trackPageViewOnly,
  trackSiteVisitOnLoad,
  UNIQUE_VISITOR_ID_KEY,
} from "@/lib/supabaseClient";

describe("Decoupled visits/views analytics & circular footer owner portal", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("checks kts_unique_visitor_id before DB call so visits increment once per visitor while views increment every load", async () => {
    const client = getSupabaseClient();
    const rpcSpy = vi.spyOn(client, "rpc").mockResolvedValue({
      data: null,
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });

    // First visit (no kts_unique_visitor_id in localStorage)
    const firstLoad = await trackSiteVisitOnLoad();
    expect(firstLoad).toEqual({ viewsTracked: true, isNewVisitor: true });
    const firstVisitorId = window.localStorage.getItem(UNIQUE_VISITOR_ID_KEY);
    expect(firstVisitorId).toMatch(/^[A-Za-z0-9_-]{8,128}$/);

    // Subsequent loads/refreshes from the same browser must NOT increment visits_count
    const secondLoad = await trackSiteVisitOnLoad();
    const thirdLoad = await trackSiteVisitOnLoad();
    expect(secondLoad).toEqual({ viewsTracked: true, isNewVisitor: false });
    expect(thirdLoad).toEqual({ viewsTracked: true, isNewVisitor: false });
    expect(window.localStorage.getItem(UNIQUE_VISITOR_ID_KEY)).toBe(firstVisitorId);

    // Client-side navigation increments only views_count
    expect(await trackPageViewOnly()).toBe(true);

    // Clear localStorage to simulate a distinct new visitor
    window.localStorage.clear();
    const newVisitorLoad = await trackSiteVisitOnLoad();
    expect(newVisitorLoad).toEqual({ viewsTracked: true, isNewVisitor: true });
    const secondVisitorId = window.localStorage.getItem(UNIQUE_VISITOR_ID_KEY);
    expect(secondVisitorId).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
    expect(secondVisitorId).not.toBe(firstVisitorId);

    const trackCalls = rpcSpy.mock.calls.filter(([fn]) => fn === "track_site_visit");
    expect(trackCalls).toHaveLength(5);
    expect(trackCalls[0]?.[1]).toEqual({ is_new_visitor: true });
    expect(trackCalls[1]?.[1]).toEqual({ is_new_visitor: false });
    expect(trackCalls[2]?.[1]).toEqual({ is_new_visitor: false });
    expect(trackCalls[3]?.[1]).toEqual({ is_new_visitor: false });
    expect(trackCalls[4]?.[1]).toEqual({ is_new_visitor: true });
  });

  it("prevents StrictMode double-mount execution via useRef guard and tracks route changes cleanly", async () => {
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

    const { rerender } = render(
      <StrictMode>
        <OwnerPortalProvider pathname="/">
          <OwnerFooterTrigger />
        </OwnerPortalProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      const trackCalls = rpcSpy.mock.calls.filter(([fn]) => fn === "track_site_visit");
      expect(trackCalls).toHaveLength(1);
    });
    expect(rpcSpy.mock.calls[0]?.[1]).toEqual({ is_new_visitor: true });

    rerender(
      <StrictMode>
        <OwnerPortalProvider pathname="/notes">
          <OwnerFooterTrigger />
        </OwnerPortalProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      const trackCalls = rpcSpy.mock.calls.filter(([fn]) => fn === "track_site_visit");
      expect(trackCalls).toHaveLength(2);
    });
    expect(rpcSpy.mock.calls[1]?.[1]).toEqual({ is_new_visitor: false });

    expect(screen.queryByTestId("owner-panel")).not.toBeInTheDocument();
    expect(screen.queryByTestId("owner-panel-modal")).not.toBeInTheDocument();
    expect(screen.queryByTestId("owner-login-modal")).not.toBeInTheDocument();
    expect(screen.queryByText(/عدد الزيارات/)).not.toBeInTheDocument();
    expect(screen.queryByText(/عدد المشاهدات/)).not.toBeInTheDocument();
    expect(screen.queryByText(/لوحة المالك/)).not.toBeInTheDocument();
    expect(screen.getByTestId("footer-owner-trigger")).toHaveClass("rounded-full");
  });

  it("blocks unauthenticated analytics reads and never copies views_count into visits_count", async () => {
    const client = getSupabaseClient();
    vi.spyOn(client.auth, "getSession").mockResolvedValue({
      data: { session: null },
      error: null,
    });

    await expect(fetchSiteAnalytics()).rejects.toThrow("غير مصرح بعرض إحصائيات الزيارات.");

    vi.spyOn(client.auth, "getSession").mockResolvedValue({
      data: {
        session: {
          user: { email: OWNER_EMAIL },
        } as never,
      },
      error: null,
    });
    vi.spyOn(client, "from").mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: vi.fn().mockResolvedValue({
            data: null,
            error: { code: "42703", message: "column site_analytics.views_count does not exist" },
          }),
        }),
      }),
    } as never);

    await expect(fetchSiteAnalytics()).rejects.toThrow(
      "لم يتم تفعيل عمودَي عدد الزيارات والمشاهدات في قاعدة البيانات بعد",
    );
  });

  it("opens private لوحة المالك from circular trigger when authenticated, shows separate counts & pending suggestions, and hides on logout", async () => {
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

    const analyticsMaybeSingle = vi
      .fn()
      .mockResolvedValueOnce({ data: { visits_count: 312, views_count: 540 }, error: null })
      .mockResolvedValueOnce({ data: { visits_count: 315, views_count: 548 }, error: null });
    const pendingOrder = vi.fn().mockResolvedValue({
      data: [
        {
          id: "pend-99",
          content: "اقتراح بانتظار مراجعة المالك",
          author_name: "طالب",
          likes_count: 0,
          dislikes_count: 0,
          is_approved: false,
          created_at: "2026-12-11T08:00:00.000Z",
        },
      ],
      error: null,
    });

    vi.spyOn(client, "from").mockImplementation((table: string) => {
      if (table === "site_analytics") {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: analyticsMaybeSingle }),
          }),
        } as never;
      }
      return {
        select: () => ({
          eq: () => ({ order: pendingOrder }),
        }),
      } as never;
    });

    render(
      <OwnerPortalProvider pathname="/">
        <OwnerFooterTrigger />
      </OwnerPortalProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("footer-owner-trigger")).toHaveAttribute(
        "aria-label",
        "فتح لوحة المالك",
      );
    });

    fireEvent.click(screen.getByTestId("footer-owner-trigger"));

    const modal = await screen.findByTestId("owner-panel-modal");
    expect(modal).toHaveTextContent("لوحة المالك");
    expect(modal).toHaveTextContent("إحصائيات الموقع");
    expect(modal).toHaveTextContent("عدد الزيارات");
    expect(modal).toHaveTextContent("عدد المشاهدات");
    expect(modal).toHaveTextContent("الاقتراحات بانتظار الموافقة");

    await waitFor(() => {
      expect(within(modal).getByTestId("owner-visits-count")).toHaveTextContent("312");
      expect(within(modal).getByTestId("owner-views-count")).toHaveTextContent("540");
      expect(within(modal).getByText("اقتراح بانتظار مراجعة المالك")).toBeInTheDocument();
    });

    fireEvent.click(within(modal).getByRole("button", { name: "تحديث إحصائيات الموقع" }));
    await waitFor(() => {
      expect(within(modal).getByTestId("owner-visits-count")).toHaveTextContent("315");
      expect(within(modal).getByTestId("owner-views-count")).toHaveTextContent("548");
    });

    fireEvent.click(within(modal).getByRole("button", { name: "تسجيل الخروج" }));
    await waitFor(() => {
      expect(signOutSpy).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByTestId("owner-panel-modal")).not.toBeInTheDocument();
    });
  });
});
