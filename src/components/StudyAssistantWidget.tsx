import { Link, useLocation } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export function StudyAssistantWidget() {
  const { pathname } = useLocation();

  if (pathname === "/ai" || pathname.startsWith("/ai/")) {
    return null;
  }

  return (
    <Link
      to="/ai"
      data-testid="study-assistant-floating-btn"
      data-tactile="true"
      data-card-trace="true"
      onClick={smoothScrollToTop}
      aria-label="المساعد الدراسي الذكي"
      title="المساعد الدراسي الذكي"
      className="diamond-frame-card diamond-frame-card-sm card-lift card-glow studio-glass studio-squircle group fixed bottom-4 right-4 z-40 inline-flex h-11 items-center gap-2 border border-primary/40 px-3 text-xs font-extrabold text-foreground shadow-glow backdrop-blur-xl transition hover:border-primary hover:text-primary sm:h-12 sm:px-3.5 sm:text-sm"
    >
      <SoftDiamondBadge variant="brand" size="sm">
        <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
      </SoftDiamondBadge>
      <span data-card-title className="hidden whitespace-nowrap sm:inline">
        المساعد الدراسي الذكي
      </span>
    </Link>
  );
}
