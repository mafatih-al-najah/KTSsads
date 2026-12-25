interface EditorialMarqueeProps {
  className?: string;
}

const STUDIO_PHRASES = [
  "السادس الإعدادي",
  "مدارس المتميزين",
  "الملازم المعتمدة",
  "الكتب الرسمية",
  "الكتب المؤشرة",
  "الوزاريات والواجبات",
  "الحدود الدنيا 2026",
  "امتيازات المتميزين",
] as const;

function MarqueeSequence({ ariaHidden = false }: { ariaHidden?: boolean }) {
  return (
    <div
      aria-hidden={ariaHidden || undefined}
      className="flex shrink-0 items-center gap-6 px-4 sm:gap-9 sm:px-6"
    >
      {STUDIO_PHRASES.map((phrase, idx) => (
        <span
          key={`${phrase}-${idx}`}
          style={{ animationDelay: `${idx * 45}ms` }}
          className="rise group/item inline-flex shrink-0 items-center gap-6 sm:gap-9"
        >
          <span className="whitespace-nowrap font-display text-xs font-extrabold tracking-tight text-foreground/90 transition-colors duration-200 group-hover/item:text-primary sm:text-sm">
            {phrase}
          </span>
          <span
            aria-hidden="true"
            className="marquee-diamond h-2 w-2 shrink-0 rotate-45 rounded-[2px] border border-primary/55 bg-accent/70 transition-transform duration-300 group-hover/item:rotate-[135deg] group-hover/item:scale-110"
          />
        </span>
      ))}
    </div>
  );
}

export function EditorialMarquee({ className = "" }: EditorialMarqueeProps) {
  return (
    <section
      aria-label="شريط مسارات المنصة الدراسية"
      data-testid="editorial-marquee"
      className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`.trim()}
    >
      <div
        dir="ltr"
        className="winter-marquee-viewport studio-glass studio-card-wave relative border border-border/80 py-3.5 shadow-sm"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"
        />
        <div className="winter-marquee-track">
          <MarqueeSequence />
          <MarqueeSequence ariaHidden />
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-accent/60 to-transparent"
        />
      </div>
    </section>
  );
}
