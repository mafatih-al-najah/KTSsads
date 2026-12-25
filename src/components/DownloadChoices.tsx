import { useState } from "react";
import { Download } from "lucide-react";
import { useSlidingTabIndicator } from "@/components/MotionEffects";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { downloadOptions, type ResourcePart } from "@/lib/download-options";
import { pdfLinks } from "@/lib/pdf-links";

function ProviderIcon({ provider }: { provider: "telegram" | "drive" }) {
  return provider === "telegram" ? (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.9 6.2-1.6 8.1c-.1.6-.5.7-1 .4l-2.5-1.9-1.2 1.2c-.1.1-.3.3-.6.3l.2-2.6 4.7-4.2c.2-.2 0-.3-.3-.1l-5.8 3.7-2.5-.8c-.6-.2-.6-.6.1-.8l9.7-3.8c.5-.2.9.1.8.5Z" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="m9 3-7 12 3.5 6h14l3.5-6-7-12H9Z M9 3l7 12H2 M16 3 5.5 21 M9 15h14" />
    </svg>
  );
}

export function DownloadChoices({
  title,
  parts,
  className,
}: {
  title: string;
  parts: ResourcePart[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selectedPart, setSelectedPart] = useState(0);
  const partTabIndicator = useSlidingTabIndicator<HTMLDivElement>(`${open}-${selectedPart}`);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className={className}>
          <Download />
          تحميل
        </Button>
      </DialogTrigger>
      <DialogContent
        dir="rtl"
        className="studio-squircle w-[calc(100%-2rem)] max-w-md border border-border/80 bg-card/95 p-6 shadow-glow backdrop-blur-xl"
      >
        <DialogTitle className="pl-6 pr-5 text-right font-display text-xl font-extrabold">
          تحميل {title}
        </DialogTitle>
        <DialogDescription className="text-right text-sm text-muted-foreground">
          {parts[selectedPart]?.label ?? title}
        </DialogDescription>
        {parts.length > 1 && (
          <div
            ref={partTabIndicator.listRef}
            role="tablist"
            aria-label="أجزاء التحميل"
            className="relative flex flex-wrap gap-2 pb-1.5"
          >
            {parts.map((part, i) => (
              <Button
                key={part.label}
                role="tab"
                aria-selected={selectedPart === i}
                variant={selectedPart === i ? "default" : "outline"}
                onClick={() => setSelectedPart(i)}
              >
                {part.label}
              </Button>
            ))}
            <span
              aria-hidden="true"
              className="sliding-tab-indicator pointer-events-none absolute bottom-0 left-0 h-[2.5px] rounded-full bg-gradient-to-l from-primary via-accent to-primary transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={partTabIndicator.indicatorStyle}
            />
          </div>
        )}
        <div className="grid gap-3">
          {downloadOptions(parts[selectedPart]).map(({ provider, href }) => {
            const partUrl = parts[selectedPart]?.url ?? "";
            const isDriveFile = partUrl.trim() ? pdfLinks(partUrl).isDrive : true;
            const label =
              provider === "telegram"
                ? "تحميل عبر تليكرام"
                : isDriveFile || !href
                  ? "تحميل عبر Google Drive"
                  : "تحميل مباشر (PDF)";
            return href ? (
              <Button
                key={provider}
                asChild
                variant="outline"
                className="h-14 justify-start gap-3 rounded-2xl border-border/80 bg-background/85 text-sm font-bold hover:border-primary"
              >
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <ProviderIcon provider={provider} />
                  {label}
                </a>
              </Button>
            ) : (
              <Button
                key={provider}
                disabled
                variant="outline"
                className="h-14 justify-start gap-3 rounded-2xl"
              >
                <ProviderIcon provider={provider} />
                <span className="text-right">
                  {label}
                  <span className="block text-xs font-normal text-muted-foreground">
                    غير متوفر حالياً
                  </span>
                </span>
              </Button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
