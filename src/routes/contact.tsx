import { createFileRoute } from "@tanstack/react-router";
import { Send, Mail, Megaphone, Users, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/MotionEffects";
import { meta, PageHero } from "@/components/SiteShell";
import { SoftDiamondBadge } from "@/components/SoftDiamond";
import { EditorialCardRule, WinterFrostRim } from "@/components/WinterAtmosphere";
import { site, tg } from "@/data/site";
import { sanitizeSafeUrl } from "@/lib/security";

type ContactItem = {
  icon: LucideIcon;
  title: string;
  action: string;
  href: string;
  allowMailto?: boolean;
};

const items: ContactItem[] = [
  { icon: Send, title: "راسل الإدارة", action: "مراسلة", href: tg(site.contactUsername) },
  { icon: Megaphone, title: "قناة التليكرام", action: "انضم الآن", href: site.telegramChannel },
  { icon: Megaphone, title: "قناة السشنات", action: "انضم الآن", href: site.sanaatChannel },
  { icon: Users, title: "كروب الواتساب", action: "انضم الآن", href: site.whatsappGroup },
  {
    icon: Mail,
    title: "البريد الإلكتروني",
    action: "أرسل بريداً",
    href: `mailto:${site.email}`,
    allowMailto: true,
  },
];

export const Route = createFileRoute("/contact")({
  head: () => meta("تواصل معنا"),
  component: ContactPage,
});

function ContactPage() {
  return (
    <>
      <PageHero title="تواصل معنا" subtitle="نحن هنا للإجابة على أسئلتك" />
      <div className="mx-auto grid max-w-5xl gap-5 px-4 py-14 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ icon: I, title, action, href, allowMailto }, index) => {
          const safeHref = sanitizeSafeUrl(href, {
            allowMailto: Boolean(allowMailto),
            allowRelative: false,
          });
          if (!safeHref) return null;
          const silhouette =
            index % 3 === 0
              ? "studio-card-asym-a"
              : index % 3 === 1
                ? "studio-squircle"
                : "studio-card-asym-b";
          const delayMs = index * 65;
          return (
            <Reveal
              key={title}
              delay={delayMs}
              className={`diamond-frame-card card-lift card-glow rise studio-glass ${silhouette} group relative flex flex-col items-center border border-border/80 p-7 text-center shadow-sm`}
              style={{ animationDelay: `${delayMs}ms` }}
            >
              <WinterFrostRim align={index % 2 === 0 ? "right" : "left"} />
              <SoftDiamondBadge variant="brand" size="xl">
                <I className="h-6 w-6" />
              </SoftDiamondBadge>
              <h3 className="mt-4 font-display text-lg font-extrabold">{title}</h3>
              <EditorialCardRule className="mx-auto w-20" delayMs={delayMs + 50} />
              <a
                href={safeHref}
                target={allowMailto ? undefined : "_blank"}
                rel={allowMailto ? undefined : "noopener noreferrer"}
                data-tactile="true"
                className="btn-brand mt-6 w-full text-sm"
              >
                {action}
                <ArrowUpRight className="arrow-nudge-diag h-4 w-4" />
              </a>
            </Reveal>
          );
        })}
      </div>
    </>
  );
}
