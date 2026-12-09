import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, BookMarked } from "lucide-react";
import { BackLink } from "@/components/NotesNav";
import { meta, PageHero } from "@/components/SiteShell";
import { partnersData } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";

export const Route = createFileRoute("/partners/study/ministerial")({
  head: () => meta("قنوات الوزاريات"),
  component: MinisterialChannelsPage,
});

function MinisterialChannelsPage() {
  return (
    <>
      <PageHero
        title="قنوات الوزاريات"
        subtitle="مكتبة القنوات الرسمية للأسئلة الوزارية حسب كل مادة دراسية"
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <BackLink to="/partners/study" label="العودة إلى القسم الدراسي" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {partnersData.ministerialChannels.map((channel, index) => {
            const safeUrl = sanitizeSafeUrl(channel.url, { allowRelative: false });
            if (!safeUrl) return null;
            return (
              <a
                key={channel.title}
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-tactile="true"
                className="card-lift card-glow rise group flex min-h-32 items-center gap-4 rounded-3xl border border-border/80 bg-card/90 p-5 shadow-sm backdrop-blur-sm sm:p-6"
                style={{ animationDelay: `${index * 45}ms` }}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                  <BookMarked className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-extrabold leading-relaxed transition-colors group-hover:text-primary sm:text-lg">
                    {channel.title}
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors group-hover:text-primary">
                    فتح القناة على تليكرام
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </>
  );
}
