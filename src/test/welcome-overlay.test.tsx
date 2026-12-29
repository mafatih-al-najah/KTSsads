import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const playWorkspaceTickMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
    onClick,
    "data-testid": testId,
  }: {
    to: string;
    children: ReactNode;
    className?: string;
    onClick?: () => void;
    "data-testid"?: string;
  }) => (
    <a href={to} className={className} onClick={onClick} data-testid={testId}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/action-sound", () => ({
  playWorkspaceTick: (...args: unknown[]) => playWorkspaceTickMock(...args),
}));

import { WelcomeOverlay } from "@/components/WelcomeOverlay";
import {
  consumePendingWelcomeReopen,
  markWelcomeOverlayDismissed,
  requestReopenWelcomeOverlay,
  shouldShowWelcomeOnHomeMount,
  subscribeReopenWelcomeOverlay,
} from "@/lib/welcome-overlay";

describe("WelcomeOverlay (Toy Key Mascot)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    playWorkspaceTickMock.mockReset();
    window.localStorage.clear();
    document.body.style.overflow = "";
    requestReopenWelcomeOverlay();
    consumePendingWelcomeReopen();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = "";
  });

  it("shows on fresh load without localStorage gating and supports in-session dismissal & reopen", () => {
    expect(shouldShowWelcomeOnHomeMount()).toBe(true);

    markWelcomeOverlayDismissed();
    expect(shouldShowWelcomeOnHomeMount()).toBe(false);
    expect(window.localStorage.length).toBe(0);

    const onReopen = vi.fn();
    const unsubscribe = subscribeReopenWelcomeOverlay(onReopen);
    requestReopenWelcomeOverlay();
    expect(onReopen).toHaveBeenCalledTimes(1);
    expect(shouldShowWelcomeOnHomeMount()).toBe(true);
    expect(consumePendingWelcomeReopen()).toBe(true);
    expect(consumePendingWelcomeReopen()).toBe(false);
    unsubscribe();
  });

  it("renders inline at z-[9999] on frame 0 with the Toy Key SVG mascot, RTL UI, and no mount audio", () => {
    render(<WelcomeOverlay open onDismissed={vi.fn()} />);

    const dialog = screen.getByTestId("welcome-overlay");
    expect(dialog).toHaveAttribute("dir", "rtl");
    expect(dialog).toHaveAttribute("role", "dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.className).toContain("fixed");
    expect(dialog.className).toContain("inset-0");
    expect(dialog.className).toContain("z-[9999]");
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(screen.getByRole("img", { name: "تميمة مفتاح النجاح الصغيرة" })).toBeInTheDocument();
    expect(screen.getByText(/أهلاً بك في/)).toBeInTheDocument();
    expect(screen.getByTestId("welcome-overlay-enter")).toHaveTextContent("ادخل إلى الموقع");
    expect(screen.getByTestId("welcome-overlay-skip")).toHaveTextContent("تخطي");
    expect(screen.getByTestId("welcome-overlay-jump-ministerial")).toHaveAttribute(
      "href",
      "/partners/study/ministerial",
    );
    expect(screen.getByTestId("welcome-overlay-jump-ai")).toHaveAttribute("href", "/ai");
    expect(document.body.style.overflow).toBe("hidden");
    expect(playWorkspaceTickMock).not.toHaveBeenCalled();
  });

  it("reacts to mascot click and dismisses cleanly via Enter, Skip, Escape, and backdrop", () => {
    document.body.style.overflow = "auto";
    const onDismissed = vi.fn();
    const view = render(<WelcomeOverlay open onDismissed={onDismissed} />);

    fireEvent.click(screen.getByTestId("welcome-mascot-button"));
    expect(playWorkspaceTickMock).toHaveBeenCalledWith("tool");

    fireEvent.click(screen.getByTestId("welcome-overlay-enter"));
    expect(shouldShowWelcomeOnHomeMount()).toBe(false);
    expect(document.body.style.overflow).toBe("auto");

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onDismissed).toHaveBeenCalledTimes(1);
    view.unmount();

    requestReopenWelcomeOverlay();
    const onDismissedSkip = vi.fn();
    const skipView = render(<WelcomeOverlay open onDismissed={onDismissedSkip} />);
    fireEvent.click(screen.getByTestId("welcome-overlay-skip"));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onDismissedSkip).toHaveBeenCalledTimes(1);
    skipView.unmount();

    requestReopenWelcomeOverlay();
    const onDismissedEsc = vi.fn();
    const escView = render(<WelcomeOverlay open onDismissed={onDismissedEsc} />);
    fireEvent.keyDown(window, { key: "Escape" });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onDismissedEsc).toHaveBeenCalledTimes(1);
    escView.unmount();

    requestReopenWelcomeOverlay();
    const onDismissedBackdrop = vi.fn();
    render(<WelcomeOverlay open onDismissed={onDismissedBackdrop} />);
    fireEvent.click(screen.getByTestId("welcome-overlay"));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onDismissedBackdrop).toHaveBeenCalledTimes(1);
    expect(document.body.style.overflow).toBe("auto");
  });

  it("restores document.body.style.overflow safely on abrupt unmount", () => {
    document.body.style.overflow = "scroll";
    const { unmount } = render(<WelcomeOverlay open onDismissed={vi.fn()} />);
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.body.style.overflow).toBe("scroll");
  });
});
