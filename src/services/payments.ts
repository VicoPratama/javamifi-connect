import "server-only";
import { after } from "next/server";
import { appUrl, env, modes } from "@/config/env";
import { db, json } from "@/lib/db";
import { createSnapTransaction, fetchTransactionStatus, mapStatus, verifySignature, type MidtransNotification } from "@/lib/payments/midtrans";
import { ApiError } from "@/lib/utils/api";
import type { PaymentStatus } from "@/types";
import { emitAutomation } from "./automation";

interface PaymentRow {
  id: string;
  orderId: string;
  provider: "midtrans" | "mock";
  transactionRef: string;
  chargeAmount: number;
  status: PaymentStatus;
  snapToken: string | null;
  redirectUrl: string | null;
  reference: string;
  name: string;
  email: string;
  phone: string;
  method: string;
}
type Source = "webhook" | "status_api" | "mock";

const SELECT = `
  select p.id, p.order_id as "orderId", p.provider, p.transaction_ref as "transactionRef", p.charge_amount::float8 as "chargeAmount",
    p.status, p.snap_token as "snapToken", p.redirect_url as "redirectUrl", o.reference, o.customer_name as name,
    o.customer_email as email, o.customer_phone as phone, o.payment_method as method
  from public.payments p join public.orders o on o.id = p.order_id`;

async function paymentForOrder(reference: string, token: string): Promise<PaymentRow> {
  const [payment] = await db.service((tx) =>
    tx.query<PaymentRow>(`${SELECT} where o.reference = $1 and o.access_token = $2 order by p.created_at desc limit 1`, [reference, token]),
  );
  if (!payment) throw new ApiError(404, "ORDER_NOT_FOUND", "We could not find that order.");
  return payment;
}

export type PaymentStart =
  | { mode: "midtrans"; snapToken: string; redirectUrl: string }
  | { mode: "mock"; redirectUrl: string };

const resultPath = (reference: string, token: string) => `/checkout/result?order=${reference}&token=${token}`;

export async function startPayment(reference: string, token: string): Promise<PaymentStart> {
  const payment = await paymentForOrder(reference, token);
  if (payment.status === "paid") throw new ApiError(409, "ALREADY_PAID", "This order is already paid.");
  if (!["pending", "failed"].includes(payment.status)) {
    throw new ApiError(409, "PAYMENT_CLOSED", "This payment has ended. Place a new order to try again.");
  }
  if (payment.provider === "mock") {
    return { mode: "mock", redirectUrl: `/checkout/simulator?order=${reference}&token=${token}` };
  }
  if (payment.snapToken && payment.redirectUrl) {
    return { mode: "midtrans", snapToken: payment.snapToken, redirectUrl: payment.redirectUrl };
  }
  const snap = await createSnapTransaction({
    transactionRef: payment.transactionRef,
    amountIdr: payment.chargeAmount,
    orderReference: payment.reference,
    method: payment.method,
    customer: { name: payment.name, email: payment.email, phone: payment.phone },
    finishUrl: `${appUrl()}${resultPath(reference, token)}`,
  });
  await db.service((tx) =>
    tx.query("update public.payments set snap_token = $2, redirect_url = $3 where id = $1", [payment.id, snap.token, snap.redirectUrl]),
  );
  return { mode: "midtrans", snapToken: snap.token, redirectUrl: snap.redirectUrl };
}

interface Applied { changed: boolean; outcome: "applied" | "duplicate" | "ignored"; order_id: string; status: PaymentStatus }

/** Single write path for payment state. Runs only after the caller has verified the source. */
async function applyStatus(input: {
  payment: Pick<PaymentRow, "id" | "provider" | "transactionRef">;
  status: PaymentStatus; rawStatus: string; paymentType?: string; providerTxn?: string; source: Source;
}) {
  const { payment, status, rawStatus, source } = input;
  const result = await db.service(async (tx) => {
    const [{ result }] = await tx.query<{ result: Applied }>("select public.apply_payment_status($1, $2, $3, $4) as result", [
      payment.transactionRef, status, input.paymentType ?? null, input.providerTxn ?? null,
    ]);
    await tx.query(
      `insert into public.payment_events (payment_id, provider, transaction_ref, transaction_status, source, outcome, detail, payload)
       values ($1, $2, $3, $4, $5, $6, $7, $8::text::jsonb)`,
      [payment.id, payment.provider, payment.transactionRef, rawStatus, source, result.outcome,
        result.changed ? null : `Payment stays ${result.status}.`, json({ paymentType: input.paymentType, transactionId: input.providerTxn })],
    );
    return result;
  });
  // Sent only once the verified status is committed, and after the response has gone out.
  if (result.changed && status === "paid") after(() => emitAutomation("payment.succeeded", result.order_id));
  return result;
}

async function reject(provider: string, ref: string, status: string, detail: string, paymentId: string | null = null) {
  await db.service((tx) =>
    tx.query(
      `insert into public.payment_events (payment_id, provider, transaction_ref, transaction_status, source, outcome, detail)
       values ($1, $2, $3, $4, 'webhook', 'rejected', $5)`,
      [paymentId, provider, ref.slice(0, 80), status.slice(0, 40), detail],
    ),
  );
}

export async function handleMidtransNotification(n: MidtransNotification) {
  if (!env.MIDTRANS_SERVER_KEY) throw new ApiError(503, "MIDTRANS_NOT_CONFIGURED", "Midtrans is not configured.");
  // Older Midtrans accounts use the same value for both keys.
  if (!verifySignature(n, env.MIDTRANS_SIGNATURE_KEY ?? env.MIDTRANS_SERVER_KEY)) {
    // Not logged to the database: unauthenticated callers must not be able to fill it.
    throw new ApiError(403, "INVALID_SIGNATURE", "The notification signature is not valid.");
  }
  const [payment] = await db.service((tx) => tx.query<PaymentRow>(`${SELECT} where p.transaction_ref = $1 and p.provider = 'midtrans'`, [n.order_id]));
  if (!payment) {
    await reject("midtrans", n.order_id, n.transaction_status, "Unknown transaction reference.");
    throw new ApiError(404, "PAYMENT_NOT_FOUND", "Unknown transaction.");
  }
  if (Number(n.gross_amount) !== payment.chargeAmount) {
    await reject("midtrans", n.order_id, n.transaction_status, `Amount mismatch: received ${n.gross_amount}.`, payment.id);
    throw new ApiError(422, "AMOUNT_MISMATCH", "The amount does not match the order.");
  }
  const status = mapStatus(n.transaction_status, n.fraud_status);
  if (!status) {
    await reject("midtrans", n.order_id, n.transaction_status, "Status is not handled automatically.", payment.id);
    return { outcome: "ignored" as const };
  }
  return applyStatus({ payment, status, rawStatus: n.transaction_status, paymentType: n.payment_type, providerTxn: n.transaction_id, source: "webhook" });
}

/** Asks Midtrans directly for the latest state of a pending payment. */
export async function syncPayment(reference: string, token: string): Promise<PaymentStatus> {
  const payment = await paymentForOrder(reference, token);
  if (payment.provider !== "midtrans" || !["pending", "challenge", "failed"].includes(payment.status)) return payment.status;
  const remote = await fetchTransactionStatus(payment.transactionRef).catch(() => null);
  if (!remote?.transaction_status || Number(remote.gross_amount) !== payment.chargeAmount) return payment.status;
  const status = mapStatus(remote.transaction_status, remote.fraud_status);
  if (!status || status === payment.status) return payment.status;
  return (await applyStatus({
    payment, status, rawStatus: remote.transaction_status, paymentType: remote.payment_type, providerTxn: remote.transaction_id, source: "status_api",
  })).status;
}

const MOCK_STATUS = { success: "paid", pending: "pending", decline: "failed", expire: "expired" } as const;

/** DEMO ONLY. Completes simulator payments and refuses to touch a Midtrans payment. */
export async function completeMockPayment(reference: string, token: string, outcome: keyof typeof MOCK_STATUS) {
  if (modes.payment !== "mock") throw new ApiError(403, "SIMULATOR_DISABLED", "The payment simulator is off because Midtrans is configured.");
  const payment = await paymentForOrder(reference, token);
  if (payment.provider !== "mock") throw new ApiError(403, "SIMULATOR_DISABLED", "This order is not a simulated payment.");
  await applyStatus({ payment, status: MOCK_STATUS[outcome], rawStatus: `simulated_${outcome}`, paymentType: "simulated", source: "mock" });
  return { redirectUrl: resultPath(reference, token) };
}
