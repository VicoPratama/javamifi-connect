"use client";
import { ChartNoAxesColumn, CreditCard, ExternalLink, FileText, Layers, MapPinned, Menu, Package, ReceiptText, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LogoutButton } from "@/components/layout/logout-button";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const NAV = [
  { title: "Sales", links: [["/admin", "Dashboard", ChartNoAxesColumn], ["/admin/orders", "Orders", ReceiptText], ["/admin/payments", "Payments", CreditCard]] },
  { title: "Catalogue", links: [["/admin/products", "Products", Package], ["/admin/destinations", "Destinations", MapPinned], ["/admin/categories", "Categories", Layers]] },
  { title: "Site", links: [["/admin/content", "Content", FileText], ["/admin/automation", "Automation", Workflow]] },
] as const;

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="grid gap-6">
      {NAV.map((g) => (
        <div key={g.title}>
          <h2 className="mb-1.5 px-3 font-sans text-xs font-semibold tracking-normal text-ice/65">{g.title}</h2>
          <ul className="grid gap-0.5">{g.links.map(([href, label, Icon]) => {
            const active = href === "/admin" ? path === href : path.startsWith(href);
            return <li key={href}><Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cn("on-dark flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold text-ice transition-colors hover:bg-white/10 hover:text-white", active && "bg-brand text-white hover:bg-brand")}><Icon className={cn("size-4.5", active && "text-yellow")} aria-hidden />{label}</Link></li>;
          })}</ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between overflow-y-auto border-r border-white/10 bg-navy p-4 lg:flex dark:bg-surface">
        <div><Logo inverted href="/admin" className="on-dark mb-8 px-2 pt-2" /><Nav /></div>
        <div className="mt-8 border-t border-white/10 px-3 pt-4 text-sm text-ice"><p className="truncate font-semibold text-white">{email}</p><p className="text-[13px]">Administrator</p></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-surface/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 lg:invisible"><Button variant="soft" size="icon" aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="size-5" /></Button><Logo href="/admin" className="max-sm:hidden" /></div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button asChild variant="ghost" size="sm"><Link href="/"><ExternalLink className="size-4" />View store</Link></Button>
            <ThemeToggle /><LogoutButton size="sm" to="/login" />
          </div>
        </header>
        <main id="main" className="w-full max-w-[90rem] flex-1 px-4 py-7 sm:px-6 lg:py-9">{children}</main>
      </div>
      <Dialog open={open} onOpenChange={setOpen} title="Menu" variant="sheet" className="max-w-xs"><div className="-m-5 min-h-full bg-navy p-5 sm:-mx-6"><Nav onNavigate={() => setOpen(false)} /></div></Dialog>
    </div>
  );
}
