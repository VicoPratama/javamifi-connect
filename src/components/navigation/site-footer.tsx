import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import type { SiteContent } from "@/types";

const GROUPS = [
  { title: "Products", links: [["Travel eSIM", "/products?category=esim"], ["Pocket WiFi", "/products?category=pocket-wifi"], ["Travel SIM", "/products?category=travel-sim"]] },
  { title: "Travel tools", links: [["Destination Explorer", "/destinations"], ["Travel Assistant", "/travel-assistant"], ["Track Order", "/track-order"]] },
  { title: "Support", links: [["Help Center", "/help"], ["Your account", "/account"], ["Admin CMS", "/admin"]] },
];

export function SiteFooter({ content }: { content: SiteContent["footer"] }) {
  return (
    <footer className="mt-auto border-t border-white/10 bg-navy text-ice dark:bg-surface">
      <div className="page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo inverted className="on-dark" />
          <p className="mt-4 max-w-xs text-sm">{content.tagline}</p>
        </div>
        {GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="font-sans text-sm font-semibold tracking-normal text-white">{group.title}</h2>
            <ul className="mt-3">
              {group.links.map(([label, href]) => <li key={label}><Link href={href} className="on-dark inline-block py-1.5 text-sm transition-colors hover:text-yellow">{label}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10"><p className="page py-5 text-[13px] text-ice/80">{content.note}</p></div>
    </footer>
  );
}
