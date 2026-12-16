import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SuggestionsSection } from "@/components/SuggestionsSection";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { createSuggestion, getSupabaseClient } from "@/lib/supabaseClient";

describe("Cloudflare Turnstile anti-spam & Edge Function submission", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    delete window.turnstile;
  });

  afterEach(() => {
    delete window.turnstile;
    vi.unstubAllEnvs();
    cleanup();
  });

  it("rejects empty Turnstile token locally and routes valid submissions strictly to submit-suggestion Edge Function", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          suggestion: {
            id: "edge-sug-1",
            content: "إضافة اختبارات أسبوعية تفاعلية",
            author_name: "علي محمد",
            likes_count: 0,
            dislikes_count: 0,
            is_approved: false,
            created_at: "2026-12-16T08:00:00.000Z",
          },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    const fromSpy = vi.spyOn(getSupabaseClient(), "from");

    await expect(
      createSuggestion({
        content: "اقتراح بدون تحقق",
        authorName: "طالب",
        turnstileToken: "   ",
      }),
    ).rejects.toThrow("يرجى إكمال التحقق الأمني (Turnstile) قبل إرسال الاقتراح.");

    expect(fetchSpy).not.toHaveBeenCalled();

    const created = await createSuggestion({
      content: "  إضافة اختبارات أسبوعية تفاعلية  ",
      authorName: " علي محمد ",
      turnstileToken: "cf-verified-token-abc",
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toContain("/functions/v1/submit-suggestion");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      content: "إضافة اختبارات أسبوعية تفاعلية",
      authorName: "علي محمد",
      turnstileToken: "cf-verified-token-abc",
    });
    expect(fromSpy).not.toHaveBeenCalled();
    expect(created.is_approved).toBe(false);
    expect(created.id).toBe("edge-sug-1");
  });

  it("surfaces Arabic error returned by the Edge Function when Turnstile server verification fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: "فشل التحقق الأمني (Turnstile). يرجى إعادة التحقق والمحاولة.",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      ),
    );

    await expect(
      createSuggestion({
        content: "تجربة اقتراح",
        turnstileToken: "invalid-token",
      }),
    ).rejects.toThrow("فشل التحقق الأمني (Turnstile). يرجى إعادة التحقق والمحاولة.");
  });

  it("resets Turnstile automatically after an Edge Function error and keeps submit disabled until re-verified", async () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "0x4AAAAAAA_error_reset_key");
    let capturedCallback: ((token: string) => void) | undefined;
    const resetSpy = vi.fn();

    window.turnstile = {
      render: vi.fn((_el, opts) => {
        capturedCallback = opts.callback;
        return "widget-err";
      }),
      reset: resetSpy,
      remove: vi.fn(),
    };

    const client = getSupabaseClient();
    vi.spyOn(client, "from").mockReturnValue({
      select: () => ({
        eq: () => ({
          order: () => ({
            order: async () => ({ data: [], error: null }),
          }),
        }),
      }),
    } as never);
    vi.spyOn(client.auth, "getSession").mockResolvedValue({
      data: { session: null },
      error: null,
    } as never);
    vi.spyOn(client.auth, "onAuthStateChange").mockReturnValue({
      data: { subscription: { unsubscribe: () => {} } },
    } as never);
    vi.spyOn(client, "channel").mockReturnValue({
      on: function () {
        return this;
      },
      subscribe: function () {
        return this;
      },
    } as never);
    vi.spyOn(client, "removeChannel").mockResolvedValue("ok" as never);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: "فشل التحقق الأمني (Turnstile). يرجى إعادة التحقق والمحاولة." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<SuggestionsSection />);

    const submitBtn = await screen.findByRole("button", { name: "نشر الاقتراح" });
    expect(submitBtn).toBeDisabled();

    await act(async () => {
      capturedCallback?.("expired-or-rejected-token");
    });

    await waitFor(() => {
      expect(submitBtn).toBeEnabled();
    });

    const textarea = screen.getByPlaceholderText("شاركنا فكرتك أو اقتراحك لتطوير المنصة...");
    fireEvent.change(textarea, { target: { value: "إضافة ملخصات قواعد اللغة العربية" } });
    fireEvent.click(submitBtn);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "فشل التحقق الأمني (Turnstile). يرجى إعادة التحقق والمحاولة.",
    );
    expect(resetSpy).toHaveBeenCalledWith("widget-err");
    expect(submitBtn).toBeDisabled();
  });

  it("shows clear configuration notice and keeps token null when VITE_TURNSTILE_SITE_KEY is unset", () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "");
    const onTokenChange = vi.fn();

    render(<TurnstileWidget onTokenChange={onTokenChange} />);

    expect(screen.getByTestId("turnstile-missing-key")).toBeInTheDocument();
    expect(onTokenChange).toHaveBeenCalledWith(null);
  });
});
