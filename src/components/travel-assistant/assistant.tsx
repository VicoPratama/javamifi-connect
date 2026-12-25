"use client";
import { ArrowRight, RotateCcw, SendHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addToCart } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { USAGE_LABELS, type UsageKey } from "@/lib/ai/usage";
import { api, messageOf } from "@/lib/api-client";
import { formatData, formatDays, formatUsd } from "@/lib/utils";
import type { Requirements } from "@/lib/validation";
import type { AssistantReply } from "@/services/assistant";

type Message = { id: number; from: "user"; text: string } | { id: number; from: "assistant"; reply: AssistantReply } | { id: number; from: "error"; text: string; retry: string };

const PROMPTS = ["I'm traveling to Japan for 7 days. I use Google Maps, Instagram and video calls.", "4 people going to Singapore for 5 days, we want to share one connection.", "Remote work in Australia for 30 days with a budget of $60."];

function Recommendation({ r }: { r: AssistantReply["recommendations"][number] }) {
  return (
    <article data-testid="recommendation" className="grid gap-x-6 gap-y-3 border-b py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-link">{r.label}</p>
        <h3 className="text-title font-bold">{r.name}</h3>
        <p className="num text-fg-2">{formatData(r.dataGb)}, {formatDays(r.validityDays)}{r.quantity > 1 && ` × ${r.quantity}`}</p>
        <p className="mt-1.5 max-w-prose text-sm text-fg-2">{r.reason}</p>
      </div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-start">
        <span className="num text-h-md font-bold">{formatUsd(r.total)}</span>
        <span className="flex gap-2"><Button size="sm" onClick={() => addToCart(r, r.variantId, r.quantity)} aria-label={`Add to cart: ${r.name}`}>Add to cart</Button><Button asChild size="sm" variant="outline"><Link href={`/products/${r.slug}?variant=${r.variantId}`} aria-label={`Details: ${r.name}`}>Details</Link></Button></span>
      </div>
    </article>
  );
}

const EMPTY_TRIP = { destination: "Japan", days: "7", travelers: "1", budget: "" };

export function Assistant({ destinations, engine, initialMessage = "" }: { destinations: { code: string; name: string }[]; engine: "llm" | "rules"; initialMessage?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [context, setContext] = useState<Requirements>();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState<UsageKey[]>(["maps", "social"]);
  const [trip, setTrip] = useState(EMPTY_TRIP);
  const log = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    const el = log.current;
    const last = el?.lastElementChild as HTMLElement | null;
    // Show the start of a new answer instead of jumping past it.
    if (el && last) el.scrollTo({ top: last.offsetTop - 24, behavior: "smooth" });
  }, [messages, busy]);

  const send = async (message: string, previous = context) => {
    const clean = message.trim();
    if (!clean || busy) return;
    setText("");
    setBusy(true);
    setMessages((m) => [...m, { id: nextId.current++, from: "user", text: clean }]);
    try {
      const reply = await api<AssistantReply>("/api/travel-assistant/recommend", { body: { message: clean, context: previous } });
      setContext(reply.requirements);
      // The form always shows what the assistant understood from the chat.
      const known = reply.requirements;
      setTrip((t) => ({
        destination: destinations.find((d) => d.code === known.destinationCode)?.name ?? t.destination,
        days: known.days ? String(known.days) : t.days,
        travelers: known.travelers ? String(known.travelers) : t.travelers,
        budget: known.budgetUsd ? String(known.budgetUsd) : t.budget,
      }));
      if (known.usage.length) setUsage(known.usage);
      setMessages((m) => [...m, { id: nextId.current++, from: "assistant", reply }]);
    } catch (e) {
      setMessages((m) => [...m, { id: nextId.current++, from: "error", text: messageOf(e), retry: clean }]);
    } finally { setBusy(false); }
  };
  const restart = () => { setMessages([]); setContext(undefined); setTrip(EMPTY_TRIP); };

  // A question typed on the homepage is sent once, on arrival.
  const sent = useRef(false);
  useEffect(() => {
    if (!initialMessage || sent.current) return;
    sent.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    void send(initialMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs for the first message only
  }, []);

  return (
    <div className="page grid grid-cols-[minmax(0,1fr)] items-start gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14 lg:pb-20">
      <aside className="order-2">
        <form className="lg:sticky lg:top-24" onSubmit={(e) => {
          e.preventDefault();
          const activities = usage.map((u) => USAGE_LABELS[u].toLowerCase()).join(", ");
          const people = Number(trip.travelers);
          void send(`${trip.destination} for ${trip.days} days, ${people} ${people === 1 ? "person" : "people"}. I use ${activities || "maps"}.${trip.budget ? ` My budget is $${trip.budget}.` : ""}`, undefined);
        }}>
          <h2 className="text-h-sm font-bold">Trip details</h2>
          <p className="mt-1 text-sm text-fg-2">Filled in from the chat. You can also edit it and search again.</p>
          <div className="mt-5 grid gap-4">
            <Field label="Destination">{(p) => <Select {...p} value={trip.destination} onChange={(e) => setTrip({ ...trip, destination: e.target.value })}>{destinations.map((d) => <option key={d.code}>{d.name}</option>)}</Select>}</Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Days">{(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={180} value={trip.days} onChange={(e) => setTrip({ ...trip, days: e.target.value })} required />}</Field>
              <Field label="Travelers">{(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={20} value={trip.travelers} onChange={(e) => setTrip({ ...trip, travelers: e.target.value })} required />}</Field>
            </div>
            <fieldset><legend className="mb-2 text-[13px] font-semibold">What you use online</legend>
              {(Object.keys(USAGE_LABELS) as UsageKey[]).map((k) => <Checkbox key={k} label={USAGE_LABELS[k]} checked={usage.includes(k)} onChange={() => setUsage((u) => (u.includes(k) ? u.filter((x) => x !== k) : [...u, k]))} />)}
            </fieldset>
            <Field label="Budget in USD (optional)">{(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={10000} value={trip.budget} onChange={(e) => setTrip({ ...trip, budget: e.target.value })} placeholder="30" />}</Field>
            <Button type="submit" disabled={busy}>Find matching plans</Button>
          </div>
        </form>
      </aside>

      <section aria-label="Conversation" className="order-1 flex h-[min(46rem,calc(100dvh-7rem))] min-h-[32rem] flex-col overflow-hidden rounded-lg border border-line-strong bg-surface">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <p className="text-sm font-semibold">{engine === "llm" ? "Answers written by AI" : "Rule-based answers, no AI"}</p>
          {messages.length > 0 && <Button size="sm" variant="ghost" onClick={restart}><RotateCcw className="size-3.5" />Start over</Button>}
        </div>
        <div ref={log} role="log" aria-live="polite" aria-busy={busy} className="relative flex-1 overflow-y-auto p-5 sm:p-6">
          {messages.length === 0 && (
            <div className="flex h-full flex-col justify-center">
              <h2 className="max-w-md text-h-md font-bold">Where are you going, for how long, and what do you do online?</h2>
              <p className="mt-2 max-w-lg text-fg-2">{engine === "llm" ? "Every plan and price comes from our catalogue. The wording is written by AI, so check the plan page before you order." : "This mode reads your message with fixed rules, not AI. Every plan and price comes from our catalogue."}</p>
              <div className="mt-6 divide-y divide-line border-y">{PROMPTS.map((p) => <button key={p} type="button" onClick={() => send(p)} className="group flex w-full items-center justify-between gap-3 py-3.5 text-left font-medium transition-colors hover:text-link">{p}<ArrowRight className="size-4 shrink-0 text-link transition-transform group-hover:translate-x-0.5" aria-hidden /></button>)}</div>
            </div>
          )}
          {messages.map((m) => m.from === "user" ? (
            <p key={m.id} className="mb-5 ml-auto w-fit max-w-[85%] rounded-md bg-surface-3 px-4 py-2.5 text-fg">{m.text}</p>
          ) : m.from === "error" ? (
            <div key={m.id} role="alert" className="mb-5 w-fit rounded-lg bg-danger-soft px-4 py-3 text-on-danger-soft">{m.text} <button type="button" className="font-bold underline underline-offset-4" onClick={() => send(m.retry)}>Try again</button></div>
          ) : (
            <div key={m.id} data-testid="assistant-reply" data-engine={m.reply.engine} className="mb-8">
              <div>
                <p className="max-w-prose text-base">{m.reply.reply}</p>
                <p className="mt-1 text-[13px] text-fg-3">{m.reply.engine === "llm" ? "Written by AI from catalogue data" : "Rule-based answer from catalogue data"}</p>
                {m.reply.recommendations.length > 0 && <div className="mt-4 border-y-2 border-fg">{m.reply.recommendations.map((r) => <Recommendation key={r.variantId} r={r} />)}</div>}
                {m.id === messages[messages.length - 1].id && m.reply.suggestions.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{m.reply.suggestions.map((s) => <button key={s} type="button" disabled={busy} onClick={() => send(s)} className="min-h-9 rounded-md border border-line-strong px-3.5 text-sm font-semibold transition-colors hover:border-primary hover:text-link">{s}</button>)}</div>}
              </div>
            </div>
          ))}
          {busy && <p className="flex w-fit items-center gap-1.5 rounded-lg bg-surface-2 px-4 py-4"><span className="sr-only">Finding plans</span>{[0, 1, 2].map((i) => <span key={i} aria-hidden className="size-2 animate-pulse rounded-full bg-fg-3" style={{ animationDelay: `${i * 160}ms` }} />)}</p>}
        </div>
        <form className="flex items-end gap-3 border-t p-4" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
          <Textarea aria-label="Your message" rows={1} maxLength={600} value={text} placeholder="Describe your trip" onChange={(e) => setText(e.target.value)} className="max-h-32 min-h-11 flex-1 resize-none"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }} />
          <Button type="submit" size="icon" className="size-11" aria-label="Send" disabled={busy || !text.trim()}><SendHorizontal className="size-5" /></Button>
        </form>
      </section>
    </div>
  );
}
