import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PaymentSimulator } from "@/components/checkout/payment-simulator";
import { modes } from "@/config/env";
import { orderAccessSchema } from "@/lib/validation";
import { orderByToken } from "@/services/orders";

export const metadata: Metadata = { title: "Demo payment", robots: { index: false }, referrer: "no-referrer" };

export default async function SimulatorPage({ searchParams }: { searchParams: Promise<{ order?: string; token?: string }> }) {
  const q = await searchParams;
  const access = orderAccessSchema.safeParse({ reference: q.order, token: q.token });
  if (!access.success || modes.payment !== "mock") notFound();
  const order = await orderByToken(access.data.reference, access.data.token);
  if (!order || order.payment?.provider !== "mock") notFound();
  if (!["pending", "failed"].includes(order.paymentStatus)) redirect(`/checkout/result?order=${order.reference}&token=${access.data.token}`);
  return <PaymentSimulator reference={order.reference} token={access.data.token} total={order.total} chargeIdr={Number(order.payment.chargeAmount)} />;
}
