import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SuggestionsSection } from "@/components/SuggestionsSection";
import {
  computeVoteTransition,
  createSuggestion,
  DEFAULT_AUTHOR_NAME,
  fetchSuggestions,
  sanitizeAuthorName,
  sanitizeSuggestionContent,
  sortSuggestions,
  submitSuggestionVote,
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
    createSuggestion: vi.fn(),
    submitSuggestionVote: vi.fn(),
    subscribeToSuggestions: vi.fn(() => () => {}),
  };
});

const mockedFetchSuggestions = vi.mocked(fetchSuggestions);
const mockedCreateSuggestion = vi.mocked(createSuggestion);
const mockedSubmitVote = vi.mocked(submitSuggestionVote);
const mockedSubscribe = vi.mocked(subscribeToSuggestions);

const sampleSuggestions: Suggestion[] = [
  {
    id: "sug-1",
    content: "إضافة جدول مراجعة أسبوعي تفاعلي لطلبة السادس العلمي",
    author_name: "أحمد علي",
    likes_count: 14,
    dislikes_count: 1,
    created_at: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "sug-2",
    content: "توفير اختبارات إلكترونية سريعة نهاية كل فصل",
    author_name: "مريم حسن",
    likes_count: 9,
    dislikes_count: 2,
    created_at: "2026-12-03T12:00:00.000Z",
  },
  {
    id: "sug-3",
    content: "تنبيهات تلقائية عند رفع ملازم المراجعة المركزة",
    author_name: "زائر",
    likes_count: 9,
    dislikes_count: 0,
    created_at: "2026-12-02T08:00:00.000Z",
  },
  {
    id: "sug-4",
    content: "إضافة ملخصات مركزة لمادة الأدب والنصوص",
    author_name: "علي كاظم",
    likes_count: 3,
    dislikes_count: 1,
    created_at: "2026-12-04T09:00:00.000Z",
  },
];

describe("Supabase configuration & suggestion utilities", () => {
  it("uses the exact configured Supabase URL and publishable key", () => {
    expect(SUPABASE_URL).toBe("https://goccwwzasuimuekszxjc.supabase.co");
    expect(SUPABASE_PUBLISHABLE_KEY).toBe("sb_publishable_mOPR3DlEsbyHVRqAUtMVig_4yvUmQHq");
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

describe("SuggestionsSection UI & interactions", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    mockedFetchSuggestions.mockResolvedValue(sortSuggestions(sampleSuggestions));
    mockedSubscribe.mockReturnValue(() => {});
  });

  afterEach(() => {
    cleanup();
  });

  it("renders suggestions ordered by likes with #1, #2, #3 rank badges", async () => {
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
  });

  it("rejects empty/whitespace input and submits valid suggestion with 10s cooldown", async () => {
    const newSuggestion: Suggestion = {
      id: "sug-new",
      content: "إضافة ملخصات مصورة للكيمياء العضوية",
      author_name: "زائر",
      likes_count: 0,
      dislikes_count: 0,
      created_at: "2026-12-09T12:00:00.000Z",
    };
    mockedCreateSuggestion.mockResolvedValueOnce(newSuggestion);

    render(<SuggestionsSection />);

    await waitFor(() => {
      expect(mockedFetchSuggestions).toHaveBeenCalled();
    });

    const textarea = screen.getByPlaceholderText("شاركنا فكرتك أو اقتراحك لتطوير المنصة...");
    const submitBtn = screen.getByRole("button", { name: "نشر الاقتراح" });

    // Empty / whitespace rejection
    fireEvent.change(textarea, { target: { value: "    " } });
    fireEvent.click(submitBtn);

    expect(mockedCreateSuggestion).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("يرجى كتابة اقتراح واضح قبل النشر.");

    // Valid submission
    fireEvent.change(textarea, { target: { value: "إضافة ملخصات مصورة للكيمياء العضوية" } });
    expect(screen.getByText("35 / 400")).toBeInTheDocument();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockedCreateSuggestion).toHaveBeenCalledWith({
        content: "إضافة ملخصات مصورة للكيمياء العضوية",
        authorName: "",
      });
    });

    await waitFor(() => {
      expect(screen.getByText("إضافة ملخصات مصورة للكيمياء العضوية")).toBeInTheDocument();
    });
    expect(screen.getByRole("status")).toHaveTextContent("تم نشر اقتراحك بنجاح");

    // 10s cooldown active on submit button
    expect(screen.getByRole("button", { name: /انتظر \d+ ث/ })).toBeDisabled();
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

    // Switch from Like to Dislike -> decrements likes and increments dislikes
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

    // Simulate page reload and verify persisted vote from localStorage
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
