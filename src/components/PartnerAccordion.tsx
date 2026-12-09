import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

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
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/90 shadow-sm backdrop-blur-sm transition-colors duration-200 hover:border-primary/45">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        data-tactile="true"
        className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-right transition-colors duration-150 hover:bg-secondary/45 sm:px-6"
      >
        <span className="flex min-w-0 items-center gap-3">
          {icon && (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
              {icon}
            </span>
          )}
          <span className="font-display text-base font-extrabold text-foreground sm:text-lg">
            {title}
          </span>
        </span>
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary/75 text-primary transition-transform duration-200 ${
            open ? "rotate-180 bg-primary text-primary-foreground" : ""
          }`}
        >
          <ChevronDown className="h-5 w-5" />
        </span>
      </button>

      {open && (
        <div className="announce-in border-t border-border/70 px-5 py-5 sm:px-6 sm:py-6">
          {children}
        </div>
      )}
    </div>
  );
}
