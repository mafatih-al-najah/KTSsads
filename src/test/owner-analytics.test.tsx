import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OwnerFooterTrigger, OwnerPortalProvider } from "@/components/OwnerSiteAnalytics";
import {
  getSupabaseClient,
  OWNER_EMAIL,
  recordPageView,
  recordVisitOncePerVisitor,
  SITE_VIEW_COUNTED_KEY,
  VISIT_RECORDED_STORAGE_KEY,
  VISITOR_ID_STORAGE_KEY,
} from "@/lib/supabaseClient";

describe("Discreet circular footer owner portal & split analytics tracking", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("increments page views on every load while counting visits once per persistent visitor_id", async () => {
    const client = getSupabaseClient();
    const rpcSpy = vi.spyOn(client, "rpc").mockResolvedValue({
      data: null,
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });

    expect(await recordPageView()).toBe(true);
    expect(await recordPageView()).toBe(true);
    expect(await recordPageView()).toBe(true);

    expect(await recordVisitOncePerVisitor()).toBe(true);
    expect(await recordVisitOncePerVisitor()).toBe(false);

    const firstVisitorId = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    expect(firstVisitorId).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
    expect(window.localStorage.getItem(VISIT_RECORDED_STORAGE_KEY)).toBe("1");
    expect(window.sessionStorage.getItem(SITE_VIEW_COUNTED_KEY)).toBe("1");

    window.sessionStorage.clear();
    expect(await recordVisitOncePerVisitor()).toBe(false);

    window.localStorage.clear();
    window.sessionStorage.clear();
    expect(await recordVisitOncePerVisitor()).toBe(true);
    const secondVisitorId = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    expect(secondVisitorId).not.toBe(firstVisitorId);

    const pageViewCalls = rpcSpy.mock.calls.filter(([fn]) => fn === "increment_page_view");
    const visitCalls = rpcSpy.mock.calls.filter(([fn]) => fn === "increment_visit");
    expect(pageViewCalls).toHaveLength(3);
    expect(visitCalls).toHaveLength(2);
    expect(visitCalls[0]?.[1]).toEqual({ p_visitor_id: firstVisitorId });
    expect(visitCalls[1]?.[1]).toEqual({ p_visitor_id: secondVisitorId });
  });

  it("tracks navigations while keeping Owner Panel and login modal hidden for regular visitors", async () => {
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
      <OwnerPortalProvider pathname="/">
        <OwnerFooterTrigger />
      </OwnerPortalProvider>,
    );

    await waitFor(() => {
      expect(rpcSpy).toHaveBeenCalledWith("increment_page_view");
      expect(rpcSpy).toHaveBeenCalledWith("increment_visit", {
        p_visitor_id: expect.any(String),
      });
    });

    rerender(
      <OwnerPortalProvider pathname="/notes">
        <OwnerFooterTrigger />
      </OwnerPortalProvider>,
    );

    await waitFor(() => {
      const pageViewCalls = rpcSpy.mock.calls.filter(([fn]) => fn === "increment_page_view");
      const visitCalls = rpcSpy.mock.calls.filter(([fn]) => fn === "increment_visit");
      expect(pageViewCalls).toHaveLength(2);
      expect(visitCalls).toHaveLength(1);
    });

    expect(screen.queryByTestId("owner-panel")).not.toBeInTheDocument();
    expect(screen.queryByTestId("owner-panel-modal")).not.toBeInTheDocument();
    expect(screen.queryByTestId("owner-login-modal")).not.toBeInTheDocument();
    expect(screen.queryByText(/عدد الزيارات/)).not.toBeInTheDocument();
    expect(screen.queryByText(/عدد المشاهدات/)).not.toBeInTheDocument();
    expect(screen.queryByText(/لوحة المالك/)).not.toBeInTheDocument();
    expect(screen.getByTestId("footer-owner-trigger")).toHaveClass("rounded-full");
  });

  it("opens private لوحة المالك from circular trigger when authenticated, shows stats & pending suggestions, and hides on logout", async () => {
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
