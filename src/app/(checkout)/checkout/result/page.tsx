import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaymentResult } from "@/components/checkout/payment-result";
import { orderAccessSchema } from "@/lib/validation";
import { orderByToken } from "@/services/orders";

export const metadata: Metadata = { title: "Order status", robots: { index: false }, referrer: "no-referrer" };

/** Shows the status stored in the database. Query parameters added by a payment redirect are ignored. */
export default async function ResultPage({ searchParams }: { searchParams: Promise<{ order?: string | string[]; token?: string | string[]; start?: string }> }) {
  const q = await searchParams;
  const access = orderAccessSchema.safeParse({ reference: q.order, token: q.token });
  if (!access.success) notFound();
  const order = await orderByToken(access.data.reference, access.data.token);
  if (!order) notFound();
  return <PaymentResult order={order} token={access.data.token} startFailed={q.start === "failed"} />;
}
