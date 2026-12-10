import { createFileRoute } from "@tanstack/react-router";
import { meta, PageHero } from "@/components/SiteShell";
import { SuggestionsSection } from "@/components/SuggestionsSection";

export const Route = createFileRoute("/suggestions")({
  head: () => meta("الاقتراحات"),
  component: SuggestionsPage,
});

function SuggestionsPage() {
  return (
    <>
      <PageHero
        title="الاقتراحات"
        subtitle="شاركنا أفكارك ومقترحاتك لتطوير المنصة وصوّت لأهم الأفكار"
      />
      <SuggestionsSection showHeading={false} showThemeTester={false} />
    </>
  );
}
