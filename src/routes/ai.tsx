import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/SiteShell";
import { StudyAssistantStudio } from "@/components/StudyAssistantStudio";

export const Route = createFileRoute("/ai")({
  head: () => meta("المساعد الدراسي الذكي"),
  component: AiAssistantPage,
});

function AiAssistantPage() {
  return <StudyAssistantStudio />;
}
