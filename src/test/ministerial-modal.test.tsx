import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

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

import { MINISTERIAL_YEAR_ROWS, MinisterialModal } from "@/components/MinisterialModal";

describe("MinisterialModal (الوزاريات)", () => {
  it("renders both options and links الوزاريات cleanly to /partners/study/ministerial", () => {
    const onOpenChange = vi.fn();
    render(<MinisterialModal open onOpenChange={onOpenChange} />);

    expect(screen.getByTestId("ministerial-options")).toBeInTheDocument();
    expect(screen.getByTestId("ministerial-option-years")).toHaveTextContent(
      "من أيّ سنة تقرأ الوزاريات",
    );

    const channelsLink = screen.getByTestId("ministerial-option-channels");
    expect(channelsLink).toHaveAttribute("href", "/partners/study/ministerial");

    fireEvent.click(channelsLink);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("opens native RTL table with all 9 subjects, English updated badge, footer, and two note cards", () => {
    render(<MinisterialModal open onOpenChange={vi.fn()} />);

    fireEvent.click(screen.getByTestId("ministerial-option-years"));

    expect(screen.getByText("من أيّ سنة المفروض تقرأ الوزاريات؟")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "المادة" })).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "السنة وسنة تغيير المنهاج" }),
    ).toBeInTheDocument();

    expect(MINISTERIAL_YEAR_ROWS).toHaveLength(9);
    MINISTERIAL_YEAR_ROWS.forEach((row, index) => {
      const tr = screen.getByTestId(`ministerial-row-${index + 1}`);
      expect(within(tr).getByText(row.subject)).toBeInTheDocument();
      expect(within(tr).getByText(row.yearText)).toBeInTheDocument();
    });

    expect(screen.getByTestId("ministerial-updated-badge")).toHaveTextContent("محدّث");
    expect(screen.getByText("قناة مفاتيح النجاح — @sad6ths")).toBeInTheDocument();
    expect(screen.getByTestId("ministerial-note-1")).toHaveTextContent(
      "➡️👆 من ايَّ سنة تقرا الوزاريات",
    );
    expect(screen.getByTestId("ministerial-note-2")).toHaveTextContent(
      "💡👆 حسب تغيير المنهاج (الإنكليزي يختلف و الفرنسي منهج جديد يختلف)",
    );

    fireEvent.click(screen.getByTestId("ministerial-back-btn"));
    expect(screen.getByTestId("ministerial-options")).toBeInTheDocument();
  });
});
