"use client";
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { fulfillmentLabel, paymentLabel } from "@/components/ui/status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { FULFILLMENT_STATUSES, PAYMENT_STATUSES, type FulfillmentStatus, type PaymentStatus } from "@/types";
import { useSave } from "./parts";

export function OrderFilters() {
  const router = useRouter(), params = useSearchParams();
  const set = (changes: Record<string, string>) => { const q = new URLSearchParams(params); q.delete("page"); for (const [k, v] of Object.entries(changes)) if (v) q.set(k, v); else q.delete(k); router.replace(`/admin/orders?${q}`); };
  return (
    <form role="search" className="mb-5 flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); set({ search: String(new FormData(e.currentTarget).get("search")).trim() }); }}>
      <div className="flex min-w-64 flex-1 gap-2"><Input type="search" name="search" aria-label="Search orders" placeholder="Reference, name or email" defaultValue={params.get("search") ?? ""} /><Button type="submit" variant="soft" size="md"><Search className="size-4" />Search</Button></div>
      <Select aria-label="Payment status" value={params.get("payment") ?? ""} onChange={(e) => set({ payment: e.target.value })} className="w-full sm:w-48"><option value="">All payments</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{paymentLabel(s)}</option>)}</Select>
      <Select aria-label="Fulfilment status" value={params.get("fulfillment") ?? ""} onChange={(e) => set({ fulfillment: e.target.value })} className="w-full sm:w-48"><option value="">All fulfilment</option>{FULFILLMENT_STATUSES.map((s) => <option key={s} value={s}>{fulfillmentLabel(s)}</option>)}</Select>
    </form>
  );
}

export function FulfillmentForm({ id, current, payment }: { id: string; current: FulfillmentStatus; payment: PaymentStatus }) {
  const [status, setStatus] = useState(current);
  const { save, busy } = useSave();
  const settled = ["paid", "refunded"].includes(payment);
  return (
    <div className="grid gap-4">
      <Field label="Fulfilment status" hint={settled ? "The customer sees this on the tracking page." : `Payment is "${paymentLabel(payment).toLowerCase()}". Only paid orders can move forward.`}>{(p) => <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as FulfillmentStatus)}>{FULFILLMENT_STATUSES.map((s) => <option key={s} value={s} disabled={!settled && !["unfulfilled", "cancelled"].includes(s)}>{fulfillmentLabel(s)}</option>)}</Select>}</Field>
      <Button loading={busy} disabled={status === current} onClick={() => save(`/api/admin/orders/${id}`, { method: "PATCH", body: { fulfillmentStatus: status } }, "Fulfilment status updated")}>Update fulfilment</Button>
    </div>
  );
}

export function RemoveSamples({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const { save, busy } = useSave();
  if (!count) return null;
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>Remove sample orders</Button>
      <Dialog open={open} onOpenChange={setOpen} title={`Remove ${count} sample orders?`} description="This cannot be undone." footer={<><Button variant="soft" onClick={() => setOpen(false)}>Keep them</Button><Button variant="danger" loading={busy} onClick={async () => { if (await save<{ removed: number }>("/api/admin/orders/samples", { method: "DELETE" }, (r) => `${r.removed} sample orders removed`)) setOpen(false); }}>Remove samples</Button></>}><p className="text-fg-2">Only seeded demonstration orders are removed. Orders placed through checkout stay.</p></Dialog>
    </>
  );
}
