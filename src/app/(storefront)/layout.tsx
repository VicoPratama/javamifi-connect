import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "@/components/navigation/site-footer";
import { SiteHeader } from "@/components/navigation/site-header";
import { getSession } from "@/lib/auth";
import { getSiteContent } from "@/services/content";

export default async function StorefrontLayout({ children }: { children: ReactNode }) {
  const [session, content] = await Promise.all([getSession(), getSiteContent()]);
  const account = !session ? { label: "Login", href: "/login" } : session.role === "admin" ? { label: "Admin", href: "/admin" } : { label: "Account", href: "/account" };
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-md bg-yellow px-4 py-2 font-semibold text-navy focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Suspense><SiteHeader account={account} /></Suspense>
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter content={content.footer} />
    </>
  );
}
