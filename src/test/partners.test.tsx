import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockPathname = "/partners";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: { component: ComponentType; head?: () => unknown }) => ({
    options,
  }),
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
  Outlet: () => <div data-testid="partners-outlet" />,
  useLocation: () => ({ pathname: mockPathname }),
}));

import { nav } from "@/components/SiteShell";
import { partnersData } from "@/data/site";
import { searchContent } from "@/lib/global-search";
import { Route as PartnersRoute } from "@/routes/partners";
import { Route as StrategicRoute } from "@/routes/partners/strategic";
import { Route as StudyRoute } from "@/routes/partners/study";
import { Route as MinisterialRoute } from "@/routes/partners/study/ministerial";
import { Route as SessionsRoute } from "@/routes/partners/study/sessions";

function getComponent(route: { options: { component?: ComponentType } }): ComponentType {
  if (!route.options.component) {
    throw new Error("Expected route component to be defined");
  }
  return route.options.component;
}

describe("Partners section (شركاؤنا)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPathname = "/partners";
  });

  it("includes شركاؤنا in site navigation and global search index", () => {
    expect(nav.some((item) => item.to === "/partners" && item.label === "شركاؤنا")).toBe(true);
    const booksIndex = nav.findIndex((item) => item.to === "/books");
    const ministerialIndex = nav.findIndex(
      (item) => item.to === "/partners/study/ministerial" && item.label === "قنوات الوزاريات",
    );
    expect(booksIndex).toBeGreaterThan(-1);
    expect(ministerialIndex).toBe(booksIndex + 1);
    expect(searchContent("شركاؤنا", "guides").some((item) => item.to === "/partners")).toBe(true);
    expect(searchContent("السشنات").some((item) => item.to === "/partners/study/sessions")).toBe(
      true,
    );
    expect(searchContent("مفترق الطرق").some((item) => item.to === "/partners/strategic")).toBe(
      true,
    );
  });

  it("renders دراسي and استراتيجي sections on /partners", () => {
    mockPathname = "/partners";
    const PartnersPage = getComponent(PartnersRoute);
    const { container } = render(<PartnersPage />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("شركاؤنا");
    expect(screen.getByRole("link", { name: /دراسي/ })).toHaveAttribute("href", "/partners/study");
    expect(screen.getByRole("link", { name: /استراتيجي/ })).toHaveAttribute(
      "href",
      "/partners/strategic",
    );
    expect(container.textContent).not.toMatch(/https?:\/\//);
  });

  it("renders قناة (DHS) prominently first on /partners/study followed by قناة السشنات and قنوات الوزاريات", () => {
    mockPathname = "/partners/study";
    const StudyPartnersPage = getComponent(StudyRoute);
    const { container } = render(<StudyPartnersPage />);

    const links = screen.getAllByRole("link");
    const dhsLink = screen.getByRole("link", { name: /قناة \(DHS\)/ });
    const sessionsLink = screen.getByRole("link", { name: /قناة السشنات/ });
    const ministerialLink = screen.getByRole("link", { name: /قنوات الوزاريات/ });

    expect(dhsLink).toHaveAttribute("href", "https://t.me/a6th_dhs");
    expect(dhsLink.className).toContain("bg-brand");
    expect(sessionsLink).toHaveAttribute("href", "/partners/study/sessions");
    expect(ministerialLink).toHaveAttribute("href", "/partners/study/ministerial");

    expect(links.indexOf(dhsLink)).toBeLessThan(links.indexOf(sessionsLink));
    expect(links.indexOf(sessionsLink)).toBeLessThan(links.indexOf(ministerialLink));
    expect(container.textContent).not.toMatch(/https?:\/\//);
  });

  it("renders expandable accordions, animated emojis, and embedded links with zero visible raw URLs on /partners/study/sessions", () => {
    mockPathname = "/partners/study/sessions";
    const SessionsPartnerPage = getComponent(SessionsRoute);
    const { container } = render(<SessionsPartnerPage />);

    expect(screen.getByText(/ليست فقط قناة بل مجتمع دراسي كامل/)).toBeInTheDocument();

    const ideaBtn = screen.getByRole("button", { name: /فكرة القناة/ });
    const linkBtn = screen.getByRole("button", { name: /رابط القناة/ });
    const scheduleBtn = screen.getByRole("button", { name: /تقسيم السشنات \(الوقت\)/ });

    expect(ideaBtn).toHaveAttribute("aria-expanded", "false");
    expect(linkBtn).toHaveAttribute("aria-expanded", "false");
    expect(scheduleBtn).toHaveAttribute("aria-expanded", "false");

    // Expand فكرة القناة
    fireEvent.click(ideaBtn);
    expect(ideaBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "قناة Study With Us" })).toHaveAttribute(
      "href",
      "https://t.me/ii999uu",
    );
    expect(screen.getByRole("link", { name: /موقع منصة السشنات الرسمي/ })).toHaveAttribute(
      "href",
      "https://edu.zkkm.org/",
    );
    expect(container.querySelectorAll(".partner-emoji-float").length).toBeGreaterThan(5);
    expect(container.textContent).not.toMatch(/https?:\/\//);

    // Click again to collapse
    fireEvent.click(ideaBtn);
    expect(ideaBtn).toHaveAttribute("aria-expanded", "false");

    // Expand رابط القناة
    fireEvent.click(linkBtn);
    expect(linkBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: /الدخول إلى موقع السشنات/ })).toHaveAttribute(
      "href",
      "https://edu.zkkm.org/",
    );
    expect(screen.getByRole("link", { name: /فتح قناة السشنات على تليكرام/ })).toHaveAttribute(
      "href",
      "https://t.me/ii999uu",
    );
    expect(container.textContent).not.toMatch(/https?:\/\//);

    // Expand تقسيم السشنات (الوقت)
    fireEvent.click(scheduleBtn);
    expect(scheduleBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("5:00 AM – 1:00 PM")).toBeInTheDocument();
    expect(screen.getByText("1:00 PM – 9:00 PM")).toBeInTheDocument();
    expect(screen.getByText("9:00 PM – 5:00 AM")).toBeInTheDocument();
    expect(screen.getByText(/وقت الدراسة \(90 دقيقة\)/)).toBeInTheDocument();
    expect(screen.getByText(/وقت الاستراحة \(15 دقيقة\)/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/https?:\/\//);
  });

  it("renders all 9 ministerial channels with embedded links and zero raw URLs on /partners/study/ministerial", () => {
    mockPathname = "/partners/study/ministerial";
    const MinisterialChannelsPage = getComponent(MinisterialRoute);
    const { container } = render(<MinisterialChannelsPage />);

    expect(partnersData.ministerialChannels).toHaveLength(9);
    for (const channel of partnersData.ministerialChannels) {
      const link = screen.getByRole("link", { name: new RegExp(channel.title) });
      expect(link).toHaveAttribute("href", channel.url);
    }
    expect(container.textContent).not.toMatch(/https?:\/\//);
  });

  it("renders prominent مفترق الطرق card with فكرة المفترق accordion inside it alongside soon card on /partners/strategic with zero raw URLs", () => {
    mockPathname = "/partners/strategic";
    const StrategicPartnersPage = getComponent(StrategicRoute);
    const { container } = render(<StrategicPartnersPage />);

    const crossroadsCard = screen.getByTestId("crossroads-partner-card");
    expect(crossroadsCard.className).toContain("bg-brand");

    const visitLink = screen.getByRole("link", { name: /زيارة قناة مفترق الطرق/ });
    expect(visitLink).toHaveAttribute("href", "https://t.me/Crossroadsy");
    expect(crossroadsCard).toContainElement(visitLink);

    const ideaBtn = screen.getByRole("button", { name: /فكرة المفترق/ });
    expect(crossroadsCard).toContainElement(ideaBtn);
    expect(ideaBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(ideaBtn);
    expect(ideaBtn).toHaveAttribute("aria-expanded", "true");

    const websiteLink = screen.getByRole("link", { name: /موقع الفريق الرسمي/ });
    expect(websiteLink).toHaveAttribute("href", "https://crosroads.netlify.app/");
    expect(crossroadsCard).toContainElement(websiteLink);

    const botLink = screen.getByRole("link", { name: /للتواصل وإرسال رسائل/ });
    expect(botLink).toHaveAttribute("href", "https://t.me/cross_roads_team_bot");
    expect(crossroadsCard).toContainElement(botLink);

    const channelLink = screen.getByRole("link", { name: /قناة مفترق الطرق على تليكرام/ });
    expect(channelLink).toHaveAttribute("href", "https://t.me/Crossroadsy");
    expect(crossroadsCard).toContainElement(channelLink);

    const soonCard = screen.getByTestId("strategic-soon-card");
    expect(soonCard).toBeInTheDocument();
    const soonLetters = Array.from(soonCard.querySelectorAll<HTMLElement>(".soon-letter"));
    expect(soonLetters.map((el) => el.textContent)).toEqual(["s", "o", "o", "n"]);
    expect(soonLetters.map((el) => el.style.animationDelay)).toEqual([
      "0ms, 0ms",
      "180ms, 420ms",
      "360ms, 840ms",
      "540ms, 1260ms",
    ]);

    expect(container.textContent).not.toMatch(/https?:\/\//);
    expect(container.textContent).not.toContain("@cross_roads_team_bot");
  });
});
