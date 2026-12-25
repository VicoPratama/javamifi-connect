import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/layout/auth-form";
import { Media } from "@/components/ui/media";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Only known internal areas are accepted, so the parameter cannot redirect elsewhere.
  const target = typeof next === "string" && /^\/(admin|account)(\/[\w/-]*)?$/.test(next) ? next : "/account";
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/account");
  return (
    <div className="page grid flex-1 items-center py-10 lg:py-16">
      <div className="grid overflow-hidden rounded-lg border bg-surface lg:grid-cols-2">
        <div className="relative isolate hidden flex-col justify-end p-10 text-white lg:flex">
          <Media src="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1200&q=80" alt="Aircraft wing above the clouds" fill sizes="600px" className="object-cover" />
        </div>
        <div className="mx-auto w-full max-w-md p-6 sm:p-10 lg:min-h-[34rem]">
          <h1 className="text-h-lg font-bold">Your account</h1>
          <p className="mb-7 mt-2 text-fg-2">Log in to see past orders. You can also <Link href="/track-order" className="font-semibold text-link underline-offset-4 hover:underline">track an order</Link> or check out without one.</p>
          <AuthForm next={target} />
        </div>
      </div>
    </div>
  );
}
