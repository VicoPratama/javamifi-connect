"use client";
import { Menu, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useCart } from "@/hooks/use-cart";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/products?category=esim", label: "eSIM", category: "esim" },
  { href: "/products?category=pocket-wifi", label: "Pocket WiFi", category: "pocket-wifi" },
  { href: "/products?category=travel-sim", label: "Travel SIM", category: "travel-sim" },
  { href: "/destinations", label: "Destinations" },
  { href: "/help", label: "Help Center" },
];
interface Account { label: string; href: string }

export function CartLink() {
  const { count, ready } = useCart();
  return (
    <Link href="/cart" aria-label={ready && count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"} className="relative grid size-10 shrink-0 place-items-center rounded-md text-fg transition-colors hover:bg-surface-2">
      <ShoppingBag className="size-5" aria-hidden />
      {ready && count > 0 && <span data-testid="cart-count" className="num absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-yellow px-1 text-[11px] font-bold text-navy">{count}</span>}
    </Link>
  );
}

export function SiteHeader({ account }: { account: Account }) {
  const pathname = usePathname();
  const category = useSearchParams().get("category");
  const [open, setOpen] = useState(false);
  const active = (item: (typeof NAV)[number]) => (item.category ? pathname === "/products" && category === item.category : pathname.startsWith(item.href));

  return (
    <header className="sticky top-0 z-40 border-b bg-surface">
      <div className="page flex h-16 items-center justify-between gap-4 lg:h-18">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-7 self-stretch lg:flex">
          {NAV.map((item) => (
            <Link key={item.label} href={item.href} aria-current={active(item) ? "page" : undefined}
              className={cn("flex items-center self-stretch border-b-3 border-transparent pt-[3px] text-[15px] font-medium text-fg transition-colors hover:text-link", active(item) && "border-yellow")}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle className="hidden sm:grid" />
          <CartLink />
          <Link href={account.href} className="hidden px-3 py-2 text-[15px] font-medium text-fg hover:text-link lg:block">{account.label}</Link>
          <Button asChild className="hidden lg:inline-flex"><Link href="/products">Explore Plans</Link></Button>
          <Button variant="soft" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></Button>
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen} title="Menu" variant="sheet" className="max-w-sm">
        <nav aria-label="Mobile" className="flex flex-col">
          {[...NAV, { href: "/travel-assistant", label: "Travel Assistant" }, { href: "/track-order", label: "Track Order" }].map((item) => (
            <Link key={item.label} href={item.href} onClick={() => setOpen(false)} className="border-b py-3.5 font-display text-title font-semibold hover:text-link">{item.label}</Link>
          ))}
        </nav>
        <div className="mt-6 flex items-center justify-between"><span className="text-sm text-fg-2">Theme</span><ThemeToggle /></div>
        <div className="mt-6 grid gap-3">
          <Button asChild size="lg"><Link href="/products" onClick={() => setOpen(false)}>Explore Plans</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href={account.href} onClick={() => setOpen(false)}><UserRound className="size-4" />{account.label}</Link></Button>
        </div>
      </Dialog>
    </header>
  );
}
