import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Library,
  Mail,
  Menu,
  Moon,
  Palette,
  Send,
  Sparkles,
  Sun,
  Type,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { site, tg } from "@/data/site";
import { PageNavigation } from "@/components/PageNavigation";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { GlobalSearch } from "@/components/GlobalSearch";
import { MotionEffects, useSlidingTabIndicator } from "@/components/MotionEffects";
import { OwnerFooterTrigger, OwnerPortalProvider } from "@/components/OwnerSiteAnalytics";
import { PWAInstallButton } from "@/components/PWAInstallPrompt";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { StudyAssistantWidget } from "@/components/StudyAssistantWidget";
import {
  HeadingBlueprintBackdrop,
  HeroConnectorAccents,
  WinterFrostRim,
  WinterSnowfall,
} from "@/components/WinterAtmosphere";
import { Button } from "@/components/ui/button";
import {
  playSoundToggleCue,
  playWorkspaceTick,
  readSoundEnabled,
  saveSoundEnabled,
  subscribeToSoundChanges,
} from "@/lib/action-sound";
import {
  applySiteFont,
  DEFAULT_SITE_FONT,
  readPreferredFont,
  savePreferredFont,
  subscribeToFontChanges,
  type SiteFont,
} from "@/lib/font-preference";
import { sanitizeSafeUrl } from "@/lib/security";
import { smoothScrollToTop } from "@/lib/smooth-scroll";
import { requestReopenWelcomeOverlay } from "@/lib/welcome-overlay";

export const nav = [
  { to: "/", label: "الرئيسية" },
  { to: "/notes", label: "الملازم" },
  { to: "/books", label: "الكتب" },
  { to: "/partners/study/ministerial", label: "قنوات الوزاريات" },
  { to: "/excellence", label: "امتيازات المتميزين 2026" },
  { to: "/minimums", label: "الحدود الدنيا 2026" },
  { to: "/tips", label: "نصائح الطلاب" },
  { to: "/partners", label: "شركاؤنا" },
  { to: "/about", label: "من نحن" },
  { to: "/suggestions", label: "الاقتراحات" },
  { to: "/contact", label: "تواصل معنا" },
] as const;

type CurriculaMenuItem =
  | {
      to: "/notes" | "/books" | "/notes/indicated";
      params?: undefined;
      label: string;
      description: string;
      Icon: typeof BookOpen;
    }
  | {
      to: "/notes/$track";
      params: { track: string };
      label: string;
      description: string;
      Icon: typeof BookOpen;
    };

const curriculaMenuItems: CurriculaMenuItem[] = [
  {
    to: "/notes",
    label: "كافة الملازم",
    description: "ملازم الأساتذة مرتبة حسب المسار والمادة",
    Icon: BookOpen,
  },
  {
    to: "/books",
    label: "مكتبة الكتب الرسمية",
    description: "الكتب المنهجية والكتب المؤشرة المعتمدة",
    Icon: Library,
  },
  {
    to: "/notes/$track",
    params: { track: "teachers" },
    label: "مسار المتميزين",
    description: "ملازم وكتب مدارس المتميزين",
    Icon: Sparkles,
  },
  {
    to: "/notes/$track",
    params: { track: "arabic" },
    label: "المسار العربي",
    description: "ملازم السادس العلمي للمنهج العربي",
    Icon: BookOpen,
  },
  {
    to: "/notes/indicated",
    label: "الكتب المؤشرة",
    description: "الكتب المؤشرة المعتمدة للمراجعات",
    Icon: Library,
  },
];

const moreMenuItems = [
  {
    to: "/minimums",
    label: "الحدود الدنيا",
    description: "معدلات القبول المركزي دفعة 2026",
  },
  {
    to: "/tips",
    label: "نصائح الطلاب",
    description: "إرشادات عملية لتنظيم الدراسة والمراجعة",
  },
  {
    to: "/partners",
    label: "شركاؤنا",
    description: "القنوات الدراسية والمجتمعات الطلابية الشريكة",
  },
  {
    to: "/contact",
    label: "تواصل معنا",
    description: "قنوات التواصل المباشر مع الإدارة والدعم",
  },
] as const;

function BrandMark({ size = "header" }: { size?: "header" | "footer" }) {
  const dimensions = size === "footer" ? "h-10 w-10" : "h-9 w-9 sm:h-10 sm:w-10";
  return (
    <span
      className={`logo-ring relative grid ${dimensions} shrink-0 place-items-center overflow-hidden rounded-full p-[2px] transition-transform duration-300 group-hover:scale-105`}
    >
      <span className="orbit-spin absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,var(--color-primary,#0b1b36),var(--color-accent,#7fe8ff),var(--color-secondary,#1e56b6),var(--color-primary,#0b1b36))] opacity-90" />
      <span className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-white/95 dark:bg-white/90">
        <img
          src={site.logoUrl || "/favicon.png"}
          alt="شعار مفاتيح النجاح"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:rotate-[6deg]"
          onError={(e) => {
            const el = e.currentTarget;
            if (el.dataset["fallback"] === "done") return;
            el.dataset["fallback"] = "done";
            el.src = "/favicon.png";
          }}
        />
      </span>
    </span>
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const d = localStorage.getItem("theme") === "dark";
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
  }, []);
  const toggle = () => {
    const d = !dark;
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
    try {
      localStorage.setItem("theme", d ? "dark" : "light");
    } catch {
      /* Storage may be unavailable in restricted contexts. */
    }
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="تغيير الوضع"
      title={dark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي"}
      className="soft-diamond-utility h-9 w-9 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10 sm:w-10"
    >
      <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
        <span className="soft-diamond-icon -rotate-45">
          {dark ? (
            <Sun className="h-[16px] w-[16px] text-accent transition-transform duration-300" />
          ) : (
            <Moon className="h-[16px] w-[16px] text-primary transition-transform duration-300" />
          )}
        </span>
      </span>
    </button>
  );
}

export function SoundToggle() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setEnabled(readSoundEnabled());
    return subscribeToSoundChanges((next) => {
      setEnabled(next);
    });
  }, []);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    saveSoundEnabled(next);
    playSoundToggleCue(next);
  };

  return (
    <button
      type="button"
      data-testid="sound-toggle"
      data-sound-toggle="true"
      onClick={toggle}
      aria-pressed={!enabled}
      aria-label={enabled ? "كتم صوت التفاعل" : "تفعيل صوت التفاعل"}
      title={enabled ? "الصوت مفعّل — اضغط للكتم" : "الصوت مكتوم — اضغط للتفعيل"}
      className="soft-diamond-utility h-9 w-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-9"
    >
      <span
        className={`soft-diamond rotate-45 h-[72%] w-[72%] ${
          enabled ? "soft-diamond-glass text-primary" : "soft-diamond-muted text-muted-foreground"
        }`}
      >
        <span className="soft-diamond-icon -rotate-45">
          {enabled ? (
            <Volume2 className="h-[15px] w-[15px]" aria-hidden="true" />
          ) : (
            <VolumeX className="h-[15px] w-[15px]" aria-hidden="true" />
          )}
        </span>
      </span>
    </button>
  );
}

function usePreferredFontState(): [SiteFont, (next: SiteFont) => void] {
  const [font, setFont] = useState<SiteFont>(DEFAULT_SITE_FONT);

  useEffect(() => {
    const initial = readPreferredFont();
    setFont(initial);
    applySiteFont(initial);
    return subscribeToFontChanges((next) => {
      setFont(next);
    });
  }, []);

  const updateFont = (next: SiteFont) => {
    setFont(next);
    savePreferredFont(next);
  };

  return [font, updateFont];
}

function FontToggle() {
  const [font, updateFont] = usePreferredFontState();
  const isClassic = font === "classic";
  const nextFont: SiteFont = isClassic ? "aa-typo" : "classic";

  return (
    <button
      type="button"
      data-testid="font-switcher-toggle"
      onClick={() => updateFont(nextFont)}
      aria-pressed={isClassic}
      aria-label={isClassic ? "تبديل الخط إلى الخط الجديد AA-TYPO" : "تبديل الخط إلى الخط الأصلي"}
      title={
        isClassic
          ? "الخط الحالي: الأصلي — اضغط للتبديل إلى الخط الجديد (AA-TYPO)"
          : "الخط الحالي: AA-TYPO — اضغط للتبديل إلى الخط الأصلي"
      }
      className="btn-surface ripple-surface flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-card/90 px-2.5 text-xs font-bold text-foreground shadow-sm hover:border-primary sm:h-10 sm:px-3"
    >
      <Type className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span className="hidden sm:inline">{isClassic ? "الخط: الأصلي" : "الخط: AA-TYPO"}</span>
    </button>
  );
}

function MobileFontSelector() {
  const [font, updateFont] = usePreferredFontState();

  return (
    <div
      dir="rtl"
      className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-card/90 px-3.5 py-2.5 shadow-sm"
    >
      <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground">
        <Type className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span>خط الموقع</span>
      </span>
      <div
        role="group"
        aria-label="اختيار خط الموقع"
        className="inline-flex items-center rounded-xl border border-border/75 bg-muted/60 p-0.5"
      >
        <button
          type="button"
          onClick={() => updateFont("aa-typo")}
          aria-pressed={font === "aa-typo"}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
            font === "aa-typo"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          AA-TYPO
        </button>
        <button
          type="button"
          onClick={() => updateFont("classic")}
          aria-pressed={font === "classic"}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
            font === "classic"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          الأصلي
        </button>
      </div>
    </div>
  );
}

const palettes = [
  { id: "default", name: "شتوي (الأصلي)", c: ["#0B1B36", "#1E56B6", "#7FE8FF"] },
  { id: "ocean", name: "محيطي", c: ["#06263f", "#1f6fd0", "#7fdcff"] },
  { id: "sky", name: "سماوي", c: ["#0a3557", "#2f88d0", "#b8ecff"] },
  { id: "azure", name: "أزرق صافي", c: ["#083048", "#1d86b8", "#c4f0ff"] },
  { id: "ice", name: "جليدي", c: ["#16324a", "#3f7fc8", "#eaf6ff"] },
  { id: "steel", name: "فولاذي", c: ["#16303f", "#3f719c", "#d5e8f5"] },
  { id: "denim", name: "جينزي", c: ["#12233d", "#3c62c4", "#dbe7ff"] },
  { id: "indigo", name: "نيلي", c: ["#151a3d", "#4650cf", "#c9d0ff"] },
  { id: "midnight", name: "ليلي", c: ["#0a1230", "#2f45a8", "#93b4ff"] },
  { id: "periwinkle", name: "أزرق هادئ", c: ["#22264a", "#5b6cd8", "#e2e6ff"] },
  { id: "slate", name: "أزرق رمادي", c: ["#1e2733", "#4f6e8d", "#dfe8f0"] },
  { id: "cyan", name: "سماوي فيروزي", c: ["#062e3a", "#0f95b8", "#c8f6ff"] },
  { id: "teal", name: "زمردي", c: ["#033030", "#0f948c", "#d6fff5"] },
  { id: "mint", name: "نعناعي", c: ["#0c3530", "#2f9a82", "#d8ffe9"] },
  { id: "sage", name: "مريمية", c: ["#22352a", "#4f8a68", "#e3f2d8"] },
  { id: "forest", name: "غابي", c: ["#0f2820", "#2f8f5b", "#dff5c8"] },
  { id: "moss", name: "طحلبي", c: ["#24311c", "#5f7f36", "#f0f7d0"] },
  { id: "olive", name: "زيتوني", c: ["#2a2f18", "#6f7f2e", "#f5f2c0"] },
  { id: "mist", name: "ضبابي", c: ["#23323a", "#5f8798", "#eaf5f7"] },
  { id: "graphite", name: "فحمي", c: ["#1c1f22", "#55606a", "#eceff1"] },
  { id: "lavender", name: "لافندر", c: ["#2a2440", "#7a68d0", "#e6dcff"] },
  { id: "lilac", name: "ليلكي", c: ["#2b2338", "#8a58c0", "#f3e5ff"] },
  { id: "plum", name: "برقوقي", c: ["#2a1830", "#8a3fa8", "#f0d0f0"] },
  { id: "rose", name: "وردي", c: ["#4a0f1e", "#d9306a", "#f5a070"] },
  { id: "blush", name: "وردي شاحب", c: ["#3a2028", "#b85f80", "#ffe6ee"] },
  { id: "sunset", name: "غروب", c: ["#5a1a10", "#e8552a", "#f5b942"] },
  { id: "amber", name: "كهرماني", c: ["#4a2a10", "#d9821a", "#f7e04a"] },
  { id: "coral", name: "مرجاني", c: ["#5a1f1a", "#e85a44", "#f2d08a"] },
  { id: "ember", name: "جمر", c: ["#2e140c", "#c42a1e", "#f0a030"] },
  { id: "peach", name: "خوخي", c: ["#5a3020", "#e07a4a", "#f5e0a0"] },
  { id: "sand", name: "رملي", c: ["#3a2f1c", "#a87c3e", "#fff3d0"] },
  { id: "honey", name: "عسلي", c: ["#3a2a10", "#c08810", "#fff0b0"] },
  { id: "clay", name: "طيني", c: ["#3a241c", "#9a5a3a", "#f5dcc0"] },
  { id: "coffee", name: "قهوائي", c: ["#2a1e16", "#6a4529", "#f0dcc0"] },
];

export function PalettePicker() {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState("default");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = localStorage.getItem("palette") || "default";
    setCur(p);
    document.documentElement.dataset["palette"] = p;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const pick = (id: string) => {
    setCur(id);
    document.documentElement.dataset["palette"] = id;
    try {
      localStorage.setItem("palette", id);
    } catch {
      /* Storage may be unavailable in restricted contexts. */
    }
  };

  const activePalette = palettes.find((p) => p.id === cur) ?? palettes[0];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        aria-label="تغيير ثيم الألوان"
        aria-expanded={open}
        aria-haspopup="dialog"
        title={`ثيم الألوان (${activePalette?.name ?? "شتوي"})`}
        className="soft-diamond-utility h-9 w-9 p-0 hover:bg-transparent sm:h-10 sm:w-10"
      >
        <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
          <span className="soft-diamond-icon -rotate-45">
            <Palette className="h-[15px] w-[15px] text-primary" />
          </span>
        </span>
      </Button>

      {open && (
        <div
          role="dialog"
          aria-label="ثيم الألوان"
          className="menu-pop studio-squircle absolute left-0 top-full z-50 mt-2.5 w-[min(21rem,calc(100vw-2rem))] border border-border/80 bg-card/95 p-4 text-card-foreground shadow-glow backdrop-blur-xl"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="font-display text-sm font-extrabold">ثيم ألوان المنصة</p>
              <p className="text-[11px] font-medium text-muted-foreground">
                الحالي: {activePalette?.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق قائمة الألوان"
              className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid max-h-72 grid-cols-6 gap-2 overflow-y-auto p-1">
            {palettes.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.name}
                aria-label={`ثيم ${p.name}`}
                aria-pressed={cur === p.id}
                onClick={() => pick(p.id)}
                className={`relative grid h-9 w-9 place-items-center overflow-hidden rounded-full transition-transform duration-150 hover:scale-110 active:scale-95 ${
                  cur === p.id
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : "ring-1 ring-black/10 dark:ring-white/15"
                }`}
                style={{ background: `linear-gradient(135deg, ${p.c[0]}, ${p.c[1]}, ${p.c[2]})` }}
              >
                {cur === p.id && <Check className="h-4 w-4 text-white drop-shadow" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<"curricula" | "more" | null>(null);
  const [copiedFooterKey, setCopiedFooterKey] = useState<"telegram" | "email" | null>(null);
  const navAreaRef = useRef<HTMLElement | null>(null);
  const navIndicator = useSlidingTabIndicator<HTMLElement>(`${pathname}:${activeDropdown ?? ""}`);

  const copyFooterContact = async (key: "telegram" | "email", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedFooterKey(key);
      playWorkspaceTick("tool");
      window.setTimeout(() => {
        setCopiedFooterKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      /* Clipboard may be restricted in headless contexts. */
    }
  };

  const safeTelegramContact = sanitizeSafeUrl(tg(site.contactUsername), { allowRelative: false });
  const safeMailto = sanitizeSafeUrl(`mailto:${site.email}`, {
    allowMailto: true,
    allowRelative: false,
  });

  useEffect(() => {
    setActiveDropdown(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!activeDropdown) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!navAreaRef.current?.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveDropdown(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [activeDropdown]);

  const isCurriculaActive = pathname.startsWith("/notes") || pathname.startsWith("/books");
  const isMoreActive =
    pathname.startsWith("/minimums") ||
    pathname.startsWith("/tips") ||
    pathname.startsWith("/partners") ||
    pathname.startsWith("/contact");

  const isAiStudioRoute = pathname === "/ai" || pathname.startsWith("/ai/");

  if (isAiStudioRoute) {
    return (
      <OwnerPortalProvider pathname={pathname}>
        <div dir="rtl" className="relative flex min-h-[100dvh] flex-col overflow-x-clip">
          <WinterSnowfall />
          <MotionEffects />
          <main className="flex flex-1 flex-col">{children}</main>
        </div>
      </OwnerPortalProvider>
    );
  }

  return (
    <OwnerPortalProvider pathname={pathname}>
      <div dir="rtl" className="relative flex min-h-screen flex-col overflow-x-clip">
        <WinterSnowfall />

        <header className="sticky top-0 z-40 border-b border-border/80 bg-card/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 lg:gap-6 lg:px-8">
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <SoundToggle />
              <Link
                to="/"
                onClick={() => {
                  setMobileOpen(false);
                  setActiveDropdown(null);
                  smoothScrollToTop();
                }}
                className="group flex shrink-0 items-center gap-2 sm:gap-3"
              >
                <BrandMark />
                <span className="whitespace-nowrap font-display text-sm font-extrabold tracking-tight text-foreground sm:text-lg lg:text-xl">
                  {site.name}
                </span>
              </Link>
            </div>

            <nav
              ref={(node) => {
                navAreaRef.current = node;
                navIndicator.listRef.current = node;
              }}
              aria-label="التنقل الرئيسي"
              className="relative hidden items-center gap-1 pb-0.5 lg:flex xl:gap-2"
            >
              <Link
                to="/"
                onClick={smoothScrollToTop}
                activeOptions={{ exact: true }}
                className="nav-link-line whitespace-nowrap shrink-0 rounded-lg px-2 py-2 text-[13px] font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground xl:px-2.5 xl:text-sm"
                activeProps={{ className: "!text-primary !font-bold" }}
              >
                الرئيسية
              </Link>

              <div className="relative shrink-0">
                <button
                  type="button"
                  data-active-tab={
                    isCurriculaActive || activeDropdown === "curricula" ? "true" : undefined
                  }
                  onClick={() =>
                    setActiveDropdown((prev) => (prev === "curricula" ? null : "curricula"))
                  }
                  aria-expanded={activeDropdown === "curricula"}
                  aria-haspopup="menu"
                  className={`nav-link-line inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg px-2 py-2 text-[13px] font-semibold transition-colors duration-150 xl:px-2.5 xl:text-sm ${
                    isCurriculaActive || activeDropdown === "curricula"
                      ? "font-bold text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>المناهج والكتب</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      activeDropdown === "curricula" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {activeDropdown === "curricula" && (
                  <div
                    role="menu"
                    aria-label="قائمة المناهج والكتب"
                    className="menu-pop studio-squircle absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] border border-border/80 bg-card/95 p-2 text-card-foreground shadow-glow backdrop-blur-xl"
                  >
                    {curriculaMenuItems.map((item) => {
                      const ItemIcon = item.Icon;
                      const key = item.params ? `${item.to}-${item.params.track}` : item.to;
                      return item.to === "/notes/$track" ? (
                        <Link
                          key={key}
                          to="/notes/$track"
                          params={item.params}
                          role="menuitem"
                          onClick={() => {
                            setActiveDropdown(null);
                            smoothScrollToTop();
                          }}
                          className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-secondary/80"
                          activeProps={{ className: "!bg-secondary text-primary" }}
                        >
                          <SoftDiamondBadge variant="secondary" size="sm" className="mt-0.5">
                            <ItemIcon className="h-3.5 w-3.5" />
                          </SoftDiamondBadge>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-foreground group-hover:text-primary">
                              {item.label}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      ) : (
                        <Link
                          key={key}
                          to={item.to}
                          role="menuitem"
                          onClick={() => {
                            setActiveDropdown(null);
                            smoothScrollToTop();
                          }}
                          className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-secondary/80"
                          activeProps={{ className: "!bg-secondary text-primary" }}
                        >
                          <SoftDiamondBadge variant="secondary" size="sm" className="mt-0.5">
                            <ItemIcon className="h-3.5 w-3.5" />
                          </SoftDiamondBadge>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-foreground group-hover:text-primary">
                              {item.label}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              <Link
                to="/excellence"
                onClick={smoothScrollToTop}
                className="nav-link-line whitespace-nowrap shrink-0 rounded-lg px-2.5 py-2 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground"
                activeProps={{ className: "!text-primary !font-bold" }}
              >
                المتميزين 2026
              </Link>

              <Link
                to="/about"
                onClick={smoothScrollToTop}
                className="nav-link-line whitespace-nowrap shrink-0 rounded-lg px-2.5 py-2 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground"
                activeProps={{ className: "!text-primary !font-bold" }}
              >
                من نحن
              </Link>

              <Link
                to="/suggestions"
                onClick={smoothScrollToTop}
                className="nav-link-line whitespace-nowrap shrink-0 rounded-lg px-2.5 py-2 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground"
                activeProps={{ className: "!text-primary !font-bold" }}
              >
                الاقتراحات
              </Link>

              <div className="relative shrink-0">
                <button
                  type="button"
                  data-active-tab={isMoreActive || activeDropdown === "more" ? "true" : undefined}
                  onClick={() => setActiveDropdown((prev) => (prev === "more" ? null : "more"))}
                  aria-expanded={activeDropdown === "more"}
                  aria-haspopup="menu"
                  className={`nav-link-line inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg px-2 py-2 text-[13px] font-semibold transition-colors duration-150 xl:px-2.5 xl:text-sm ${
                    isMoreActive || activeDropdown === "more"
                      ? "font-bold text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>المزيد</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      activeDropdown === "more" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {activeDropdown === "more" && (
                  <div
                    role="menu"
                    aria-label="روابط إضافية"
                    className="menu-pop studio-squircle absolute left-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] border border-border/80 bg-card/95 p-2 text-card-foreground shadow-glow backdrop-blur-xl"
                  >
                    {moreMenuItems.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => {
                          setActiveDropdown(null);
                          smoothScrollToTop();
                        }}
                        className="group block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-secondary/80"
                        activeProps={{ className: "!bg-secondary text-primary" }}
                      >
                        <span className="block text-sm font-bold text-foreground group-hover:text-primary">
                          {item.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {item.description}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <span
                aria-hidden="true"
                className="sliding-tab-indicator pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-l from-primary via-accent to-primary transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={navIndicator.indicatorStyle}
              />
            </nav>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <GlobalSearch />
              <PWAInstallButton compact />
              <FontToggle />
              <PalettePicker />
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="القائمة"
                aria-expanded={mobileOpen}
                className="soft-diamond-utility h-9 w-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10 sm:w-10 lg:hidden"
              >
                <span className="soft-diamond soft-diamond-brand rotate-45 h-[74%] w-[74%]">
                  <span className="soft-diamond-icon -rotate-45">
                    {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                  </span>
                </span>
              </button>
            </div>
          </div>

          <AnnouncementBar />

          {mobileOpen && (
            <div className="menu-pop border-t border-border/60 bg-background/95 backdrop-blur-xl lg:hidden">
              <div className="mx-auto max-w-7xl space-y-4 p-4">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {nav.map((n, index) => (
                    <Link
                      key={n.to}
                      to={n.to}
                      data-tactile="true"
                      onClick={() => {
                        setMobileOpen(false);
                        smoothScrollToTop();
                      }}
                      activeOptions={{ exact: n.to === "/" }}
                      activeProps={{
                        className:
                          "!border-primary !bg-primary !text-primary-foreground shadow-glow",
                      }}
                      style={{ animationDelay: `${index * 20}ms` }}
                      className="rise ripple-surface tactile-card studio-card-asym-a flex min-h-11 items-center border border-border/70 bg-card/90 px-3.5 py-2.5 text-sm font-bold shadow-sm transition hover:border-primary"
                    >
                      <span className="truncate">{n.label}</span>
                    </Link>
                  ))}
                </div>
                <MobileFontSelector />
                <div className="flex justify-center empty:hidden">
                  <PWAInstallButton />
                </div>
              </div>
            </div>
          )}

          <MotionEffects />
        </header>

        <PageNavigation />

        <main className="flex-1">{children}</main>

        <footer className="grain relative mt-16 overflow-hidden rounded-t-[2.25rem] bg-brand text-teal-foreground sm:rounded-t-[3rem]">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l from-transparent via-accent to-transparent opacity-90"
          />
          <div
            aria-hidden="true"
            className="winter-morph-orb aura-breathe -left-16 -bottom-24 h-60 w-60 bg-accent/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="winter-morph-orb -right-20 -top-24 h-56 w-56 bg-primary/35 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
            {/* Row 1: 2 Asymmetric Squircle Blocks */}
            <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
              {/* Block A (wider): Brand + Headline + Geometric Hairlines */}
              <div className="studio-squircle relative flex items-center overflow-hidden border border-white/15 bg-white/[0.06] px-5 py-6 backdrop-blur-md sm:px-7 sm:py-7 lg:col-span-7">
                <WinterFrostRim align="right" />
                <HeadingBlueprintBackdrop variant="brand" className="opacity-60" />
                <div className="relative z-10 flex items-center gap-4">
                  <BrandMark size="footer" />
                  <div className="min-w-0">
                    <p className="font-display text-lg font-black tracking-tight sm:text-xl">
                      {site.name}
                    </p>
                    <p className="mt-1 max-w-xl text-xs leading-relaxed opacity-85 sm:text-sm">
                      {site.tagline}
                    </p>
                  </div>
                </div>
              </div>

              {/* Block B (compact): Contact Cluster Pills */}
              <div className="studio-squircle relative flex flex-col justify-between gap-4 overflow-hidden border border-white/15 bg-white/[0.06] px-5 py-6 backdrop-blur-md sm:px-6 sm:py-7 lg:col-span-5">
                <WinterFrostRim align="left" />
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-sm font-extrabold opacity-95">التواصل المباشر</p>
                  <Link
                    to="/contact"
                    data-tactile="true"
                    onClick={smoothScrollToTop}
                    className="whitespace-nowrap text-xs font-bold text-accent underline-offset-4 transition hover:underline"
                  >
                    تواصل معنا
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {safeTelegramContact && (
                    <div className="inline-flex max-w-full items-center overflow-hidden rounded-full border border-white/18 bg-white/[0.08] text-xs font-bold text-teal-foreground shadow-sm transition hover:border-accent/65 hover:bg-white/[0.12]">
                      <a
                        href={safeTelegramContact}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-tactile="true"
                        className="inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 transition hover:text-accent"
                      >
                        <Send className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                        <span dir="ltr">@{site.contactUsername}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          void copyFooterContact("telegram", `@${site.contactUsername}`)
                        }
                        aria-label={`نسخ معرف تيليكرام @${site.contactUsername}`}
                        title="نسخ معرف التيليكرام"
                        className="grid h-8 w-8 shrink-0 place-items-center border-r border-white/15 text-teal-foreground/80 transition hover:bg-white/10 hover:text-accent"
                      >
                        {copiedFooterKey === "telegram" ? (
                          <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}

                  {safeMailto && (
                    <div className="inline-flex max-w-full items-center overflow-hidden rounded-full border border-white/18 bg-white/[0.08] text-xs font-bold text-teal-foreground shadow-sm transition hover:border-accent/65 hover:bg-white/[0.12]">
                      <a
                        href={safeMailto}
                        data-tactile="true"
                        className="inline-flex min-w-0 items-center gap-1.5 px-3.5 py-2 transition hover:text-accent"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                        <span dir="ltr" className="truncate">
                          {site.email}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => void copyFooterContact("email", site.email)}
                        aria-label={`نسخ البريد الإلكتروني ${site.email}`}
                        title="نسخ البريد الإلكتروني"
                        className="grid h-8 w-8 shrink-0 place-items-center border-r border-white/15 text-teal-foreground/80 transition hover:bg-white/10 hover:text-accent"
                      >
                        {copiedFooterKey === "email" ? (
                          <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Row 2: Centered Floating Navigation Capsule */}
            <div className="flex justify-center">
              <nav
                aria-label="روابط سريعة"
                className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-3xl border border-white/18 bg-white/[0.08] p-1.5 shadow-sm backdrop-blur-md sm:gap-1.5 sm:rounded-full sm:px-3 sm:py-2"
              >
                <Link
                  to="/notes"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold text-teal-foreground/90 transition duration-200 hover:-translate-y-0.5 hover:bg-white/15 hover:text-white sm:px-5 sm:text-sm"
                >
                  الملازم
                </Link>
                <Link
                  to="/books"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold text-teal-foreground/90 transition duration-200 hover:-translate-y-0.5 hover:bg-white/15 hover:text-white sm:px-5 sm:text-sm"
                >
                  الكتب
                </Link>
                <Link
                  to="/about"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold text-teal-foreground/90 transition duration-200 hover:-translate-y-0.5 hover:bg-white/15 hover:text-white sm:px-5 sm:text-sm"
                >
                  من نحن
                </Link>
                <Link
                  to="/suggestions"
                  data-tactile="true"
                  onClick={smoothScrollToTop}
                  className="btn-surface whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold text-teal-foreground/90 transition duration-200 hover:-translate-y-0.5 hover:bg-white/15 hover:text-white sm:px-5 sm:text-sm"
                >
                  الاقتراحات
                </Link>
              </nav>
            </div>

            {/* Row 3: Bottom Micro-Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4 text-xs text-teal-foreground/75">
              <p>{site.name} - جميع الحقوق محفوظة</p>
              <div className="flex items-center gap-4">
                {pathname === "/" ? (
                  <button
                    type="button"
                    data-testid="footer-reopen-welcome"
                    onClick={() => requestReopenWelcomeOverlay()}
                    className="whitespace-nowrap font-medium text-teal-foreground/70 underline-offset-4 transition-colors hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    إعادة عرض الترحيب
                  </button>
                ) : (
                  <Link
                    to="/"
                    data-testid="footer-reopen-welcome"
                    onClick={() => {
                      requestReopenWelcomeOverlay();
                      smoothScrollToTop();
                    }}
                    className="whitespace-nowrap font-medium text-teal-foreground/70 underline-offset-4 transition-colors hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    إعادة عرض الترحيب
                  </Link>
                )}
                <OwnerFooterTrigger />
              </div>
            </div>
          </div>
        </footer>

        <StudyAssistantWidget />
      </div>
    </OwnerPortalProvider>
  );
}

export function PageHero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <section className="relative px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8">
      <div className="grain studio-shell group relative mx-auto max-w-7xl border border-white/15 bg-brand px-5 py-11 text-center text-primary-foreground shadow-glow sm:px-8 md:py-16">
        <WinterFrostRim align="center" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
        >
          <HeroConnectorAccents variant="brand" />
          <div className="hero-grid absolute inset-0" />
          <div className="winter-morph-orb scroll-drift-accent -right-16 -top-20 h-64 w-64 bg-primary/45 blur-[76px]" />
          <div className="winter-morph-orb scroll-drift-accent float-reverse -bottom-24 left-6 h-56 w-56 bg-accent/35 blur-[76px]" />
          <div className="orbit-spin pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full border border-white/10" />
          <div
            className="orbit-spin pointer-events-none absolute -bottom-28 -right-24 h-72 w-72 rounded-full border border-dashed border-accent/25"
            style={{ animationDirection: "reverse" }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl">
          <HeadingBlueprintBackdrop variant="brand" />
          <div className="relative z-10">
            <h1 className="rise mx-auto max-w-4xl font-display text-[clamp(1.85rem,3.6vw,3.1rem)] font-black leading-[1.2] text-balance">
              {title}
            </h1>
            <span
              aria-hidden="true"
              className="hero-accent-line mx-auto mt-4 block h-1 w-16 rounded-full bg-accent/90"
            />
            {subtitle && (
              <p
                className="rise mx-auto mt-4 max-w-2xl text-sm leading-relaxed opacity-90 sm:text-base md:text-lg"
                style={{ animationDelay: "90ms" }}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export const meta = (title: string) => ({
  meta: [
    { title: `${title} | مفاتيح النجاح` },
    { name: "description", content: title },
    { property: "og:description", content: title },
    { name: "twitter:description", content: title },
    { property: "og:title", content: `${title} | مفاتيح النجاح` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
