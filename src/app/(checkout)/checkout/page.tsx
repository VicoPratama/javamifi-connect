import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { modes } from "@/config/env";
import { getSession } from "@/lib/auth";
import { getDestinations } from "@/services/catalog";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [session, destinations] = await Promise.all([getSession(), getDestinations()]);
  return (
    <CheckoutForm
      mode={modes.payment} sandbox={!modes.midtransProduction} today={new Date().toISOString().slice(0, 10)}
      destinations={destinations.filter((d) => d.productCount > 0).map((d) => d.name)}
      customer={session?.role === "customer" ? { name: session.name ?? "", email: session.email } : null}
    />
  );
}
