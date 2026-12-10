import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
    onClick,
  }: {
    to: string;
    children: ReactNode;
    className?: string;
    onClick?: () => void;
  }) => (
    <a href={to} className={className} onClick={onClick}>
      {children}
    </a>
  ),
}));

import { WelcomeHero } from "@/components/WelcomeHero";

describe("WelcomeHero", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
  });

  it("renders welcome heading with مفاتيح النجاح and primary CTAs without overview strip or duplicate nav bars", () => {
    render(<WelcomeHero />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("مرحباً بك في");
    expect(heading).toHaveTextContent("مفاتيح النجاح");

    expect(
      screen.getByText(/منصّتك الدراسية الشاملة لطلبة السادس الإعدادي ومدارس المتميزين/),
    ).toBeInTheDocument();

    const cta = screen.getByRole("link", { name: /الانتقال إلى أقسام المناهج/ });
    expect(cta).toHaveAttribute("href", "#curricula");

    const booksLink = screen.getByRole("link", { name: /مكتبة الكتب/ });
    expect(booksLink).toHaveAttribute("href", "/books");

    expect(screen.getByRole("link", { name: /قناة التليجرام/ })).toBeInTheDocument();
    expect(screen.queryByText("8 مواد")).toBeNull();
    expect(screen.queryByText("مساران")).toBeNull();
    expect(screen.queryByText("تصفّح وتحميل مجاني")).toBeNull();
    expect(screen.queryByRole("navigation", { name: "روابط أقسام المناهج السريعة" })).toBeNull();
  });

  it("smoothly scrolls to curricula section when primary hero CTA is clicked", () => {
    const curriculaTarget = document.createElement("section");
    curriculaTarget.id = "curricula";
    const scrollIntoView = vi.fn();
    curriculaTarget.scrollIntoView = scrollIntoView;
    document.body.appendChild(curriculaTarget);

    render(<WelcomeHero />);

    fireEvent.click(screen.getByRole("link", { name: /الانتقال إلى أقسام المناهج/ }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });

    curriculaTarget.remove();
  });
});
