import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { SoftDiamondBadge } from "@/components/SoftDiamond";

export function PartnerAccordion({
  title,
  icon,
  defaultOpen = false,
  children,
}: {
  title: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="studio-card-asym-a studio-glass overflow-hidden border border-border/80 shadow-sm transition-colors duration-200 hover:border-primary/45">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        data-tactile="true"
        className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-right transition-colors duration-150 hover:bg-secondary/45 sm:px-6"
      >
        <span className="flex min-w-0 items-center gap-3">
          {icon && (
            <SoftDiamondBadge variant="secondary" size="md">
              {icon}
            </SoftDiamondBadge>
          )}
          <span className="font-display text-base font-extrabold text-foreground sm:text-lg">
            {title}
          </span>
        </span>
        <SoftDiamondBadge
          variant={open ? "brand" : "secondary"}
          size="sm"
          iconClassName={`transition-transform duration-200 ${open ? "rotate-[135deg]" : ""}`}
        >
          <ChevronDown className="h-4 w-4" />
        </SoftDiamondBadge>
      </button>

      {open && (
        <div className="announce-in border-t border-border/70 px-5 py-5 sm:px-6 sm:py-6">
          {children}
        </div>
      )}
    </div>
  );
}
