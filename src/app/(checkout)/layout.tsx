import { ArrowLeft, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";

export default async function CheckoutLayout({ children }: { children: ReactNode }) {
  await connection();
  return (
    <>
      <header className="border-b bg-surface">
        <div className="page grid h-18 grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Link href="/cart" className="flex items-center gap-2 text-sm font-semibold text-fg-2 hover:text-fg"><ArrowLeft className="size-4" /><span className="sr-only sm:not-sr-only">Back to cart</span></Link>
          <Logo />
          <p className="flex items-center justify-end gap-2 text-sm font-semibold text-fg-2"><LockKeyhole className="size-4 text-success" aria-hidden /><span className="sr-only sm:not-sr-only">Checkout</span></p>
        </div>
      </header>
      <main id="main" className="page flex-1 py-10 lg:py-12">{children}</main>
      <footer className="border-t"><p className="page py-5 text-[13px] text-fg-3">Demonstration build for a technical assessment. Do not enter real payment details.</p></footer>
    </>
  );
}
