import { useState } from "react";
import { BookOpen } from "lucide-react";
import { useScrollReveal, useSlidingTabIndicator } from "@/components/MotionEffects";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { Button } from "@/components/ui/button";
import { DownloadChoices } from "@/components/DownloadChoices";
import { PdfViewer } from "@/components/PdfViewer";
import type { StudyResource } from "@/lib/download-options";

function ResourceItem({ resource, index }: { resource: StudyResource; index: number }) {
  const [preview, setPreview] = useState(false);
  const [part, setPart] = useState(0);
  const delayMs = (index % 5) * 65;
  const reveal = useScrollReveal<HTMLElement>({ delayMs });
  const partTabIndicator = useSlidingTabIndicator<HTMLDivElement>(`${preview}-${part}`);

  return (
    <article
      ref={reveal.ref}
      data-card-trace="true"
      data-reveal-state={reveal["data-reveal-state"]}
      data-revealed={reveal["data-revealed"]}
      className={`rise diamond-frame-card group studio-glass studio-squircle relative border border-border/80 p-5 shadow-sm transition hover:border-primary/45 sm:p-6 ${reveal.revealClassName}`.trim()}
      style={{ animationDelay: `${delayMs}ms`, ...reveal.revealStyle }}
    >
      <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-extrabold leading-snug">{resource.label}</h2>
          {(resource.teacher || resource.year) && (
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
              {resource.teacher && (
                <span className="font-semibold text-foreground/85">{resource.teacher}</span>
              )}
              {resource.teacher && resource.year && <span aria-hidden="true">·</span>}
              {resource.year && <span className="tabular-nums">{resource.year}</span>}
            </p>
          )}
          <EditorialCardRule className="max-w-xs" delayMs={delayMs + 50} />
        </div>
        <div className="flex flex-wrap gap-2.5">
          {resource.parts.some((item) => item.url.trim()) && (
            <Button
              variant="outline"
              onClick={() => setPreview(!preview)}
              aria-expanded={preview}
              className="rounded-xl"
            >
              <BookOpen />
              {preview ? "إخفاء الكتاب" : "تصفح"}
            </Button>
          )}
          <DownloadChoices title={resource.label} parts={resource.parts} />
        </div>
      </div>
      {preview && (
        <div className="announce-in mt-6 border-t pt-6">
          {resource.parts.length > 1 && (
            <div
              ref={partTabIndicator.listRef}
              className="relative mb-4 flex flex-wrap gap-2 pb-1.5"
              role="tablist"
              aria-label="أجزاء الكتاب"
            >
              {resource.parts.map((item, i) => (
                <Button
                  key={item.label}
                  role="tab"
                  aria-selected={part === i}
                  variant={part === i ? "default" : "outline"}
                  onClick={() => setPart(i)}
                >
                  {item.label}
                </Button>
              ))}
              <span
                aria-hidden="true"
                className="sliding-tab-indicator pointer-events-none absolute bottom-0 left-0 h-[2.5px] rounded-full bg-gradient-to-l from-primary via-accent to-primary transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={partTabIndicator.indicatorStyle}
              />
            </div>
          )}
          <PdfViewer
            title={`${resource.label} — ${resource.parts[part]?.label ?? ""}`}
            url={resource.parts[part]?.url ?? ""}
            telegramUrl={resource.parts[part]?.telegramUrl ?? ""}
          />
        </div>
      )}
    </article>
  );
}

export function ResourceLibrary({
  resources,
  emptyText,
}: {
  resources: StudyResource[];
  emptyText: string;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {resources.length ? (
        <div className="space-y-4">
          {resources.map((resource, index) => (
            <ResourceItem
              key={`${resource.label}-${resource.teacher ?? ""}-${index}`}
              resource={resource}
              index={index}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-3xl border border-dashed bg-card/60 py-12 text-center text-muted-foreground">
          {emptyText}
        </p>
      )}
    </div>
  );
}
