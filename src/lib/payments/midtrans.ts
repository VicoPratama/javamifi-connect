import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env, modes } from "@/config/env";
import { ApiError } from "@/lib/utils/api";
import type { PaymentStatus } from "@/types";

const hosts = modes.midtransProduction
  ? { snap: "https://app.midtrans.com", api: "https://api.midtrans.com" }
  : { snap: "https://app.sandbox.midtrans.com", api: "https://api.sandbox.midtrans.com" };

const authorization = () => `Basic ${Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString("base64")}`;

const ENABLED: Record<string, string[]> = {
  card: ["credit_card"],
  ewallet: ["gopay", "shopeepay", "other_qris"],
  bank_transfer: ["bca_va", "bni_va", "bri_va", "permata_va", "echannel", "other_va"],
};

export interface SnapInput {
  transactionRef: string;
  amountIdr: number;
  orderReference: string;
  method: string;
  customer: { name: string; email: string; phone: string };
  finishUrl: string;
}

export async function createSnapTransaction(input: SnapInput): Promise<{ token: string; redirectUrl: string }> {
  let response: Response;
  try {
    response = await fetch(`${hosts.snap}/snap/v1/transactions`, {
      method: "POST",
      headers: { authorization: authorization(), "content-type": "application/json", accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
      cache: "no-store",
      body: JSON.stringify({
        transaction_details: { order_id: input.transactionRef, gross_amount: input.amountIdr },
        // One line equal to gross_amount: a coupon discount would otherwise break the sum check.
        item_details: [{ id: input.orderReference, price: input.amountIdr, quantity: 1, name: `JavaMifi order ${input.orderReference}`.slice(0, 50) }],
        customer_details: { first_name: input.customer.name, email: input.customer.email, phone: input.customer.phone },
        enabled_payments: ENABLED[input.method],
        credit_card: { secure: true },
        callbacks: { finish: input.finishUrl },
        expiry: { unit: "hours", duration: 24 },
      }),
    });
  } catch {
    throw new ApiError(502, "PAYMENT_GATEWAY_UNREACHABLE", "The payment service is not responding. Your order is saved, so you can retry payment.");
  }
  const result = z.object({ token: z.string(), redirect_url: z.url() }).safeParse(await response.json().catch(() => null));
  if (!response.ok || !result.success) {
    console.error(`[midtrans] Snap transaction rejected with HTTP ${response.status}`);
    throw new ApiError(502, "PAYMENT_GATEWAY_REJECTED", response.status === 401 || response.status === 403
      ? "Midtrans rejected the server key. Check MIDTRANS_SERVER_KEY, its Snap permission and the sandbox setting."
      : "The payment service could not start this transaction. Your order is saved, so you can retry payment.");
  }
  return { token: result.data.token, redirectUrl: result.data.redirect_url };
}

export const notificationSchema = z.object({
  order_id: z.string().max(80),
  status_code: z.string(),
  gross_amount: z.string(),
  signature_key: z.string(),
  transaction_status: z.string(),
  transaction_id: z.string().optional(),
  payment_type: z.string().optional(),
  fraud_status: z.string().optional(),
});
export type MidtransNotification = z.infer<typeof notificationSchema>;

/** SHA-512(order_id + status_code + gross_amount + signature secret key), compared in constant time. */
export function verifySignature(n: Pick<MidtransNotification, "order_id" | "status_code" | "gross_amount" | "signature_key">, secret: string) {
  const expected = Buffer.from(createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + secret).digest("hex"));
  const received = Buffer.from(n.signature_key.toLowerCase());
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function mapStatus(transactionStatus: string, fraudStatus?: string): PaymentStatus | null {
  switch (transactionStatus) {
    case "capture": return fraudStatus === "challenge" ? "challenge" : fraudStatus === "deny" ? "failed" : "paid";
    case "settlement": return "paid";
    case "pending": case "authorize": return "pending";
    case "deny": case "failure": return "failed";
    case "cancel": return "cancelled";
    case "expire": return "expired";
    case "refund": case "chargeback": return "refunded";
    default: return null; // partial refunds and unknown states are logged, not applied
  }
}

/** Server-to-server status check. Used when the webhook has not arrived, for example on localhost. */
export async function fetchTransactionStatus(transactionRef: string) {
  const response = await fetch(`${hosts.api}/v2/${encodeURIComponent(transactionRef)}/status`, {
    headers: { authorization: authorization(), accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  const parsed = notificationSchema.partial().safeParse(await response.json().catch(() => null));
  // Midtrans answers status_code 404 until the customer has picked a payment method.
  if (!parsed.success || !parsed.data.transaction_status || parsed.data.order_id !== transactionRef) return null;
  return parsed.data;
}
