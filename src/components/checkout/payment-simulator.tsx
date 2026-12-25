"use client";
import { CircleCheck, CircleX, Clock3, FlaskConical, TimerOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, messageOf } from "@/lib/api-client";
import { formatIdr, formatUsd } from "@/lib/utils";

const OUTCOMES = [
  { value: "success", label: "Approve payment", text: "The order becomes paid.", icon: CircleCheck, tone: "text-success" },
  { value: "pending", label: "Leave pending", text: "Like an unpaid bank transfer.", icon: Clock3, tone: "text-warning" },
  { value: "decline", label: "Decline payment", text: "You can try again afterwards.", icon: CircleX, tone: "text-danger" },
  { value: "expire", label: "Let it expire", text: "The order closes and stock is returned.", icon: TimerOff, tone: "text-fg-3" },
] as const;

export function PaymentSimulator({ reference, token, total, chargeIdr }: { reference: string; token: string; total: number; chargeIdr: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const finish = async (outcome: string) => {
    setBusy(outcome);
    setError(null);
    try {
      const { redirectUrl } = await api<{ redirectUrl: string }>("/api/payments/mock", { body: { reference, token, outcome } });
      router.replace(redirectUrl);
    } catch (e) { setError(messageOf(e)); setBusy(null); }
  };
  return (
    <div className="mx-auto max-w-lg overflow-hidden rounded-xl border bg-surface shadow-card">
      <div className="flex items-center gap-3 bg-yellow px-6 py-4 text-navy"><FlaskConical className="size-5 shrink-0" aria-hidden /><p className="font-bold">Demo payment simulator. No money moves.</p></div>
      <div className="p-6 sm:p-8">
        <h1 className="text-h-md font-bold">Choose a payment outcome</h1>
        <p className="mt-2 text-fg-2">This page stands in for Midtrans while no sandbox key is configured. Never enter card details here.</p>
        <dl className="mt-6 flex items-end justify-between gap-4 rounded-lg bg-surface-2 p-4"><div><dt className="text-[13px] text-fg-2">Order</dt><dd className="num font-bold">{reference}</dd></div><div className="text-right"><dt className="sr-only">Amount</dt><dd className="num text-h-sm font-bold">{formatUsd(total)}</dd><dd className="num text-[13px] text-fg-2">{formatIdr(chargeIdr)}</dd></div></dl>
        <div className="mt-6 grid gap-3">
          {OUTCOMES.map(({ value, label, text, icon: Icon, tone }) => (
            <button key={value} type="button" disabled={busy !== null} aria-busy={busy === value} onClick={() => finish(value)} className="flex items-center gap-4 rounded-lg border p-4 text-left transition-colors hover:border-primary hover:bg-surface-2 disabled:opacity-60">
              <Icon className={`size-6 shrink-0 ${tone}`} aria-hidden /><span><span className="block font-bold">{label}</span><span className="block text-sm text-fg-2">{text}</span></span>
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      </div>
    </div>
  );
}
