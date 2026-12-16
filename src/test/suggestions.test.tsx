import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OwnerFooterTrigger, OwnerPortalProvider } from "@/components/OwnerSiteAnalytics";
import { SuggestionsSection } from "@/components/SuggestionsSection";
import {
  approveSuggestion,
  computeVoteTransition,
  createSuggestion,
  DEFAULT_AUTHOR_NAME,
  deleteSuggestion,
  fetchPendingSuggestions,
  fetchSiteAnalytics,
  fetchSuggestions,
  getOwnerSession,
  isOwnerUser,
  mapOwnerUsernameToEmail,
  OWNER_EMAIL,
  OWNER_USERNAME,
  sanitizeAuthorName,
  sanitizeSuggestionContent,
  signInAsOwner,
  signOutOwner,
  sortSuggestions,
  submitSuggestionVote,
  subscribeToOwnerAuthChanges,
  subscribeToSuggestions,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  type Suggestion,
} from "@/lib/supabaseClient";

vi.mock("@/lib/supabaseClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabaseClient")>();
  return {
    ...actual,
    fetchSuggestions: vi.fn(),
    fetchPendingSuggestions: vi.fn(),
    fetchSiteAnalytics: vi.fn(),
    createSuggestion: vi.fn(),
    approveSuggestion: vi.fn(),
    deleteSuggestion: vi.fn(),
    submitSuggestionVote: vi.fn(),
    getOwnerSession: vi.fn(),
    signInAsOwner: vi.fn(),
    signOutOwner: vi.fn(),
    subscribeToOwnerAuthChanges: vi.fn(() => () => {}),
    subscribeToSuggestions: vi.fn(() => () => {}),
  };
});

const mockedFetchSuggestions = vi.mocked(fetchSuggestions);
const mockedFetchPending = vi.mocked(fetchPendingSuggestions);
const mockedFetchSiteAnalytics = vi.mocked(fetchSiteAnalytics);
const mockedCreateSuggestion = vi.mocked(createSuggestion);
const mockedApproveSuggestion = vi.mocked(approveSuggestion);
const mockedDeleteSuggestion = vi.mocked(deleteSuggestion);
const mockedSubmitVote = vi.mocked(submitSuggestionVote);
const mockedGetOwnerSession = vi.mocked(getOwnerSession);
const mockedSignInAsOwner = vi.mocked(signInAsOwner);
const mockedSignOutOwner = vi.mocked(signOutOwner);
const mockedSubscribeAuth = vi.mocked(subscribeToOwnerAuthChanges);
const mockedSubscribe = vi.mocked(subscribeToSuggestions);

const sampleSuggestions: Suggestion[] = [
  {
    id: "sug-1",
    content: "إضافة جدول مراجعة أسبوعي تفاعلي لطلبة السادس العلمي",
    author_name: "أحمد علي",
    likes_count: 14,
    dislikes_count: 1,
    is_approved: true,
    created_at: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "sug-2",
    content: "توفير اختبارات إلكترونية سريعة نهاية كل فصل",
    author_name: "مريم حسن",
    likes_count: 9,
    dislikes_count: 2,
    is_approved: true,
    created_at: "2026-12-03T12:00:00.000Z",
  },
  {
    id: "sug-3",
    content: "تنبيهات تلقائية عند رفع ملازم المراجعة المركزة",
    author_name: "زائر",
    likes_count: 9,
    dislikes_count: 0,
    is_approved: true,
    created_at: "2026-12-02T08:00:00.000Z",
  },
  {
    id: "sug-4",
    content: "إضافة ملخصات مركزة لمادة الأدب والنصوص",
    author_name: "علي كاظم",
    likes_count: 3,
    dislikes_count: 1,
    is_approved: true,
    created_at: "2026-12-04T09:00:00.000Z",
  },
];

const pendingSample: Suggestion[] = [
  {
    id: "pend-1",
    content: "تنظيم جلسات مراجعة مسائية لطلبة الفيزياء",
    author_name: "زهراء علاء",
    likes_count: 0,
    dislikes_count: 0,
    is_approved: false,
    created_at: "2026-12-09T09:10:00.000Z",
  },
  {
    id: "pend-2",
    content: "إضافة قسم للأسئلة الإثرائية في الرياضيات",
    author_name: "زائر",
    likes_count: 0,
    dislikes_count: 0,
    is_approved: false,
    created_at: "2026-12-09T09:20:00.000Z",
  },
];

describe("Supabase configuration & suggestion utilities", () => {
  it("uses the exact configured Supabase URL, publishable key, and owner username mapping", () => {
    expect(SUPABASE_URL).toBe("https://goccwwzasuimuekszxjc.supabase.co");
    expect(SUPABASE_PUBLISHABLE_KEY).toBe("sb_publishable_mOPR3DlEsbyHVRqAUtMVig_4yvUmQHq");
    expect(OWNER_EMAIL).toBe("Sx97623@gmail.com");
    expect(mapOwnerUsernameToEmail(OWNER_USERNAME)).toBe("Sx97623@gmail.com");
    expect(mapOwnerUsernameToEmail("Domusteon")).toBe("Sx97623@gmail.com");
    expect(mapOwnerUsernameToEmail("visitor_user")).toBeNull();
    expect(isOwnerUser({ email: "sx97623@gmail.com" })).toBe(true);
    expect(isOwnerUser({ email: "Sx97623@gmail.com" })).toBe(true);
    expect(isOwnerUser({ email: "other@example.com" })).toBe(false);
  });

  it("sanitizes suggestion content and author name safely", () => {
    expect(sanitizeSuggestionContent("   \x00اقتراح\x07 جديد   ")).toBe("اقتراح جديد");
    expect(sanitizeSuggestionContent("أ".repeat(500))).toHaveLength(400);
    expect(sanitizeAuthorName("   ")).toBe(DEFAULT_AUTHOR_NAME);
    expect(sanitizeAuthorName("  سارة  محمود ")).toBe("سارة محمود");
  });

  it("sorts suggestions by likes_count descending then created_at descending", () => {
    const sorted = sortSuggestions([
      sampleSuggestions[3]!,
      sampleSuggestions[2]!,
      sampleSuggestions[1]!,
      sampleSuggestions[0]!,
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["sug-1", "sug-2", "sug-3", "sug-4"]);
  });

  it("computes accurate like/dislike transitions including switching votes", () => {
    expect(
      computeVoteTransition({
        previousVote: null,
        clickedVote: "like",
        likesCount: 5,
        dislikesCount: 2,
      }),
    ).toEqual({
      nextVote: "like",
      likesCount: 6,
      dislikesCount: 2,
      likeDelta: 1,
      dislikeDelta: 0,
    });

    expect(
      computeVoteTransition({
        previousVote: "like",
        clickedVote: "dislike",
        likesCount: 6,
        dislikesCount: 2,
      }),
    ).toEqual({
      nextVote: "dislike",
      likesCount: 5,
      dislikesCount: 3,
      likeDelta: -1,
      dislikeDelta: 1,
    });

    expect(
      computeVoteTransition({
        previousVote: "like",
        clickedVote: "like",
        likesCount: 0,
        dislikesCount: 0,
      }),
    ).toEqual({
      nextVote: null,
      likesCount: 0,
      dislikesCount: 0,
      likeDelta: -1,
      dislikeDelta: 0,
    });
  });
});

describe("SuggestionsSection UI, pending moderation & owner login", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    mockedFetchSuggestions.mockResolvedValue(sortSuggestions(sampleSuggestions));
    mockedFetchPending.mockResolvedValue([]);
    mockedFetchSiteAnalytics.mockResolvedValue({ visitsCount: 642, viewsCount: 1284 });
    mockedGetOwnerSession.mockResolvedValue(null);
    mockedSubscribeAuth.mockReturnValue(() => {});
    mockedSubscribe.mockReturnValue(() => {});
  });

  afterEach(() => {
    cleanup();
  });

  it("renders approved suggestions ordered by likes with #1, #2, #3 rank badges and hides pending panel for visitors", async () => {
    render(<SuggestionsSection />);

    await waitFor(() => {
      expect(
        screen.getByText("إضافة جدول مراجعة أسبوعي تفاعلي لطلبة السادس العلمي"),
      ).toBeInTheDocument();
    });

    const listItems = screen.getAllByRole("listitem");
    expect(listItems).toHaveLength(4);
    expect(listItems[0]).toHaveAttribute("data-rank", "1");
    expect(listItems[1]).toHaveAttribute("data-rank", "2");
    expect(listItems[2]).toHaveAttribute("data-rank", "3");
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
    expect(screen.getByText("#3")).toBeInTheDocument();
    expect(screen.queryByText("#4")).not.toBeInTheDocument();
    expect(screen.queryByTestId("pending-moderation-panel")).not.toBeInTheDocument();
    expect(screen.queryByTestId("owner-views-widget")).not.toBeInTheDocument();
    expect(screen.queryByText("إحصائيات الزيارات")).not.toBeInTheDocument();
  });

  it("requires Turnstile verification before enabling submit, submits visitor suggestion with token, and auto-resets Turnstile", async () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "0x4AAAAAAA_test_site_key");
    let capturedCallback: ((token: string) => void) | undefined;
    const resetSpy = vi.fn();
    const removeSpy = vi.fn();

    window.turnstile = {
      render: vi.fn((_el, opts) => {
        capturedCallback = opts.callback;
        return "widget-1";
      }),
      reset: resetSpy,
      remove: removeSpy,
    };

    try {
      const newSuggestion: Suggestion = {
        id: "sug-new",
        content: "إضافة ملخصات مصورة للكيمياء العضوية",
        author_name: "زائر",
        likes_count: 0,
        dislikes_count: 0,
        is_approved: false,
        created_at: "2026-12-09T12:00:00.000Z",
      };
      mockedCreateSuggestion.mockResolvedValueOnce(newSuggestion);

      render(<SuggestionsSection />);

      await waitFor(() => {
        expect(mockedFetchSuggestions).toHaveBeenCalled();
      });

      const textarea = screen.getByPlaceholderText("شاركنا فكرتك أو اقتراحك لتطوير المنصة...");
      const submitBtn = screen.getByRole("button", { name: "نشر الاقتراح" });

      // Disabled until Turnstile produces a token
      expect(submitBtn).toBeDisabled();
      expect(screen.getByTestId("turnstile-widget-wrapper")).toBeInTheDocument();

      // Complete Turnstile challenge -> enables submit
      await waitFor(() => {
        expect(capturedCallback).toBeTypeOf("function");
      });

      await act(async () => {
        capturedCallback?.("cf-turnstile-valid-token");
      });

      await waitFor(() => {
        expect(submitBtn).toBeEnabled();
      });

      // Empty / whitespace rejection
      fireEvent.change(textarea, { target: { value: "    " } });
      fireEvent.click(submitBtn);

      expect(mockedCreateSuggestion).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent("يرجى كتابة اقتراح واضح قبل النشر.");

      // Valid submission -> saved via Edge Function with turnstileToken & auto-resets Turnstile
      fireEvent.change(textarea, { target: { value: "إضافة ملخصات مصورة للكيمياء العضوية" } });
      expect(screen.getByText("35 / 400")).toBeInTheDocument();
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(mockedCreateSuggestion).toHaveBeenCalledWith({
          content: "إضافة ملخصات مصورة للكيمياء العضوية",
          authorName: "",
          turnstileToken: "cf-turnstile-valid-token",
        });
      });

      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent(
          "شكراً لاقتراحك! سيظهر للجميع فور مراجعته والموافقة عليه من قبل المالك.",
        );
      });
      expect(resetSpy).toHaveBeenCalledWith("widget-1");
      expect(screen.queryByText("إضافة ملخصات مصورة للكيمياء العضوية")).not.toBeInTheDocument();

      // 10s cooldown active on submit button
      expect(screen.getByRole("button", { name: /انتظر \d+ ث/ })).toBeDisabled();
    } finally {
      delete window.turnstile;
      vi.unstubAllEnvs();
    }
  });

  it("handles like, like-to-dislike switch updating both counts, and persists votes across reloads", async () => {
    mockedSubmitVote
      .mockResolvedValueOnce({
        ...sampleSuggestions[1]!,
        likes_count: 10,
        dislikes_count: 2,
      })
      .mockResolvedValueOnce({
        ...sampleSuggestions[1]!,
        likes_count: 9,
        dislikes_count: 3,
      });

    const { unmount } = render(<SuggestionsSection />);

    await waitFor(() => {
      expect(screen.getByText("توفير اختبارات إلكترونية سريعة نهاية كل فصل")).toBeInTheDocument();
    });

    const listItems = screen.getAllByRole("listitem");
    const secondCard = listItems[1]!;

    const likeBtn = secondCard.querySelector('button[aria-label^="أعجبني"]') as HTMLButtonElement;
    const dislikeBtn = secondCard.querySelector(
      'button[aria-label^="لم يعجبني"]',
    ) as HTMLButtonElement;

    fireEvent.click(likeBtn);

    await waitFor(() => {
      expect(mockedSubmitVote).toHaveBeenCalledWith({
        id: "sug-2",
        likeDelta: 1,
        dislikeDelta: 0,
        fallbackLikes: 9,
        fallbackDislikes: 2,
      });
    });
    expect(likeBtn).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(dislikeBtn);

    await waitFor(() => {
      expect(mockedSubmitVote).toHaveBeenCalledWith({
        id: "sug-2",
        likeDelta: -1,
        dislikeDelta: 1,
        fallbackLikes: 10,
        fallbackDislikes: 2,
      });
    });
    expect(dislikeBtn).toHaveAttribute("aria-pressed", "true");
    expect(likeBtn).toHaveAttribute("aria-pressed", "false");

    unmount();
    render(<SuggestionsSection />);

    await waitFor(() => {
      expect(screen.getByText("توفير اختبارات إلكترونية سريعة نهاية كل فصل")).toBeInTheDocument();
    });

    const reloadedSecondCard = screen.getAllByRole("listitem")[1]!;
    const reloadedDislikeBtn = reloadedSecondCard.querySelector(
      'button[aria-label^="لم يعجبني"]',
    ) as HTMLButtonElement;
    expect(reloadedDislikeBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("opens Owner Login modal via discreet circular footer button, reveals لوحة المالك with analytics & moderation, and hides on logout", async () => {
    const authCallbacks = new Set<(owner: { email: string } | null) => void>();
    mockedSubscribeAuth.mockImplementation((cb) => {
      authCallbacks.add(cb);
      return () => {
        authCallbacks.delete(cb);
      };
    });
    mockedFetchPending.mockResolvedValue([...pendingSample]);
    mockedSignInAsOwner.mockImplementationOnce(async () => {
      const ownerObj = { email: OWNER_EMAIL };
      authCallbacks.forEach((cb) => cb(ownerObj));
      return ownerObj;
    });
    mockedApproveSuggestion.mockImplementationOnce(async () => {
      const approvedItem = { ...pendingSample[0]!, is_approved: true };
      mockedFetchSuggestions.mockResolvedValue(
        sortSuggestions([approvedItem, ...sampleSuggestions]),
      );
      return approvedItem;
    });
    mockedDeleteSuggestion.mockResolvedValue(undefined);
    mockedSignOutOwner.mockImplementationOnce(async () => {
      authCallbacks.forEach((cb) => cb(null));
    });

    render(
      <OwnerPortalProvider pathname="/suggestions">
        <SuggestionsSection />
        <footer>
          <OwnerFooterTrigger />
        </footer>
      </OwnerPortalProvider>,
    );

    await waitFor(() => {
      expect(mockedFetchSuggestions).toHaveBeenCalled();
    });

    // Discreet circular footer trigger exists without any prominent rectangular button or visible panel
    expect(screen.queryByTestId("owner-panel")).not.toBeInTheDocument();
    const triggerBtn = screen.getByTestId("footer-owner-trigger");
    expect(triggerBtn).toHaveClass("rounded-full");
    expect(triggerBtn).toHaveAttribute("aria-label", "دخول المالك");
    expect(triggerBtn.textContent?.trim()).toBe("");
    fireEvent.click(triggerBtn);

    const loginModal = await screen.findByTestId("owner-login-modal");
    expect(
      within(loginModal).getByText(
        "هذه البوابة مخصصة لمالك المنصة فقط — لا يُسمح للزوار بتسجيل الدخول.",
      ),
    ).toBeInTheDocument();

    fireEvent.change(within(loginModal).getByLabelText("اسم المستخدم"), {
      target: { value: "Domustéon" },
    });
    fireEvent.change(within(loginModal).getByLabelText("كلمة المرور"), {
      target: { value: "secret-pass" },
    });
    fireEvent.click(within(loginModal).getByRole("button", { name: "تسجيل دخول المالك" }));

    await waitFor(() => {
      expect(mockedSignInAsOwner).toHaveBeenCalledWith({
        username: "Domustéon",
        password: "secret-pass",
      });
    });

    // Auto-opens private Owner Panel modal right upon login without injecting inline panel inside SuggestionsSection
    const ownerModal = await screen.findByTestId("owner-panel-modal");
    const suggestionsEl = document.getElementById("suggestions");
    expect(suggestionsEl).not.toBeNull();
    expect(within(suggestionsEl!).queryByTestId("owner-panel")).not.toBeInTheDocument();
    expect(ownerModal).toHaveTextContent("لوحة المالك");
    expect(ownerModal).toHaveTextContent("إحصائيات الموقع");
    expect(ownerModal).toHaveTextContent("عدد الزيارات");
    expect(ownerModal).toHaveTextContent("عدد المشاهدات");

    const pendingPanel = within(ownerModal).getByTestId("pending-moderation-panel");
    expect(pendingPanel).toHaveTextContent("اقتراحات بانتظار الموافقة");
    expect(
      await within(pendingPanel).findByText("تنظيم جلسات مراجعة مسائية لطلبة الفيزياء"),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(within(ownerModal).getByTestId("owner-visits-count")).toHaveTextContent("642");
      expect(within(ownerModal).getByTestId("owner-views-count")).toHaveTextContent("1,284");
    });

    mockedFetchSiteAnalytics.mockResolvedValueOnce({ visitsCount: 650, viewsCount: 1299 });
    fireEvent.click(within(ownerModal).getByRole("button", { name: "تحديث إحصائيات الموقع" }));
    await waitFor(() => {
      expect(within(ownerModal).getByTestId("owner-visits-count")).toHaveTextContent("650");
      expect(within(ownerModal).getByTestId("owner-views-count")).toHaveTextContent("1,299");
    });

    // Approve & Publish first pending suggestion -> moves onto public approved board
    const approveButtons = within(pendingPanel).getAllByRole("button", {
      name: "موافقة / نشر",
    });
    fireEvent.click(approveButtons[0]!);

    await waitFor(() => {
      expect(mockedApproveSuggestion).toHaveBeenCalledWith("pend-1");
    });
    const publicList = screen.getByTestId("approved-suggestions-list");
    await waitFor(() => {
      expect(
        within(publicList).getByText("تنظيم جلسات مراجعة مسائية لطلبة الفيزياء"),
      ).toBeInTheDocument();
    });

    // Reject & Delete remaining pending suggestion
    const rejectBtn = within(pendingPanel).getByRole("button", { name: "حذف / رفض" });
    fireEvent.click(rejectBtn);

    await waitFor(() => {
      expect(mockedDeleteSuggestion).toHaveBeenCalledWith("pend-2");
    });

    // Delete an already-published suggestion using subtle delete button
    const publishedDeleteBtn = within(publicList).getByRole("button", {
      name: /حذف الاقتراح: إضافة ملخصات مركزة/,
    });
    fireEvent.click(publishedDeleteBtn);

    await waitFor(() => {
      expect(mockedDeleteSuggestion).toHaveBeenCalledWith("sug-4");
    });

    // Logout inside Owner Panel signs out and immediately hides all Owner Panels
    const logoutBtn = within(ownerModal).getByRole("button", { name: "تسجيل الخروج" });
    fireEvent.click(logoutBtn);

    await waitFor(() => {
      expect(mockedSignOutOwner).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.queryByTestId("owner-panel-modal")).not.toBeInTheDocument();
      expect(screen.queryByTestId("owner-panel")).not.toBeInTheDocument();
      expect(screen.queryByTestId("pending-moderation-panel")).not.toBeInTheDocument();
      expect(screen.queryByTestId("owner-views-widget")).not.toBeInTheDocument();
    });
  });

  it("opens the floating theme color tester and adapts section CSS variables", async () => {
    render(<SuggestionsSection showThemeTester />);

    await waitFor(() => {
      expect(mockedFetchSuggestions).toHaveBeenCalled();
    });

    const openTesterBtn = screen.getByRole("button", { name: "فتح اختبار ألوان الثيم" });
    fireEvent.click(openTesterBtn);

    const roseSwatch = screen.getByRole("button", { name: "لون ياقوتي" });
    fireEvent.click(roseSwatch);

    const section = document.getElementById("suggestions");
    expect(section?.style.getPropertyValue("--sug-primary")).toBe("#be123c");
    expect(section?.style.getPropertyValue("--sug-accent")).toBe("#fb7185");

    const resetBtn = screen.getByRole("button", { name: "استعادة ثيم الموقع" });
    fireEvent.click(resetBtn);
    expect(section?.style.getPropertyValue("--sug-primary")).toContain("var(--primary-color");
  });
});
