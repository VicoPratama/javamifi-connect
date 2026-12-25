"use client";
import { ArrowRight, CardSim, QrCode, Router, SearchCheck, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DestinationSearch, type SearchChoice } from "@/components/destinations/destination-search";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";
import { cn, formatUsd, plural } from "@/lib/utils";
import type { Destination, SiteContent } from "@/types";

const CATEGORIES = [
  { value: "esim", label: <><QrCode className="size-4" />eSIM</> },
  { value: "pocket-wifi", label: <><Router className="size-4" />Pocket WiFi</> },
  { value: "travel-sim", label: <><CardSim className="size-4" />Travel SIM</> },
];
const DURATIONS = [{ value: "short", label: "7D" }, { value: "medium", label: "15D" }, { value: "long", label: "30D" }];
const TRUST = [
  { icon: SearchCheck, text: "Compare before you buy" },
  { icon: ShieldCheck, text: "Prices checked at checkout" },
  { icon: Sparkles, text: "Assistant for every trip" },
];

export function Hero({ content, destinations }: { content: SiteContent["hero"]; destinations: Destination[] }) {
  const router = useRouter();
  const [category, setCategory] = useState("esim");
  const [duration, setDuration] = useState("medium");
  const [choice, setChoice] = useState<SearchChoice | null>(null);
  const previews = destinations.filter((d) => d.isFeatured && d.startingPrice !== null).slice(0, 4);
  const [preview, setPreview] = useState(previews[0]?.code);
  const shown = previews.find((d) => d.code === preview) ?? previews[0];

  const search = () => {
    if (choice && !choice.available) return;
    const q = new URLSearchParams({ category, validity: duration });
    if (choice) q.set("destination", choice.code);
    router.push(`/products?${q}`);
  };

  return (
    <section className="relative isolate bg-navy text-white">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Media src={content.imageUrl} alt="" fill preload sizes="max(100vw, 1500px)" className="object-cover opacity-70" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#14243b_8%,rgb(16_76_145/0.78)_48%,rgb(20_36_59/0.3))]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(20_36_59/0.92),transparent_55%)]" />
      </div>
      <div className="page flex flex-col gap-10 pb-12 pt-14 lg:gap-12 lg:pb-20 lg:pt-20">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="animate-rise lg:col-span-8">
            <h1 className="text-[2.5rem] font-extrabold leading-[1.06] sm:text-display-lg xl:text-display-xl xl:tracking-[-0.035em]">
              {content.headline}<br /><span className="text-yellow">{content.headlineAccent}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ice">{content.subtext}</p>
          </div>
          {shown && (
            <div className="hidden animate-rise rounded-xl border border-yellow/40 bg-navy/90 p-5 shadow-lift [animation-delay:90ms] lg:col-span-4 lg:block">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold">Popular right now</span>
                <div role="group" aria-label="Preview a destination" className="flex gap-1.5">
                  {previews.map((d) => (
                    <button key={d.code} type="button" aria-label={`${d.code}, ${d.name}`} aria-pressed={d.code === shown.code} onClick={() => setPreview(d.code)}
                      className={cn("on-dark num h-7 rounded-full px-2.5 text-xs font-bold transition-colors", d.code === shown.code ? "bg-yellow text-navy" : "bg-deep text-ice hover:bg-brand")}>{d.code}</button>
                  ))}
                </div>
              </div>
              <Link href={`/destinations/${shown.code.toLowerCase()}`} className="on-dark group relative block h-44 overflow-hidden rounded-lg">
                <Media key={shown.code} src={shown.imageUrl} alt={`${shown.name} at a glance`} fill sizes="420px" className="animate-fade object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/20 to-transparent" />
                <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
                  <span className="font-display text-h-sm font-bold">{shown.name}</span>
                  <Badge tone="yellow" className="num">From {formatUsd(shown.startingPrice!)}</Badge>
                </div>
              </Link>
              <dl className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-md bg-deep/90 px-3 py-2"><dt className="text-xs text-ice">Network (demo)</dt><dd className="text-sm font-semibold leading-snug">{shown.networkProvider ?? "To be confirmed"}</dd></div>
                <div className="rounded-md bg-deep/90 px-3 py-2"><dt className="text-xs text-ice">Catalogue</dt><dd className="num text-sm font-bold">{plural(shown.productCount, "plan")}</dd></div>
              </dl>
            </div>
          )}
        </div>

        <form role="search" aria-label="Find plans" onSubmit={(e) => { e.preventDefault(); search(); }}
          className="relative z-20 animate-rise rounded-xl border bg-surface p-4 text-fg shadow-lift [animation-delay:160ms] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="-mx-1 max-w-full overflow-x-auto px-1 scrollbar-none"><Segmented label="Product type" value={category} onChange={setCategory} options={CATEGORIES} /></div>
            <div className="flex items-center gap-3"><span className="text-[13px] text-fg-2">Trip length</span><Segmented label="Trip length" value={duration} onChange={setDuration} options={DURATIONS} /></div>
          </div>
          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <DestinationSearch destinations={destinations} value={choice} onChange={setChoice} placeholder="Where are you traveling? Try Japan or Seoul" />
            <Button type="submit" size="lg" className="md:min-w-64" disabled={choice?.available === false}>Find plans <ArrowRight className="size-4" /></Button>
          </div>
          {choice && !choice.available && <p role="status" className="mt-3 text-sm text-danger">We do not have plans for {choice.name} yet. Pick another destination, or ask the travel assistant.</p>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t pt-4 text-[13px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-fg-2">Popular:</span>
              {destinations.filter((d) => d.isPopular).slice(0, 4).map((d) => (
                <Link key={d.code} href={`/destinations/${d.code.toLowerCase()}`} className="rounded-full bg-surface-2 px-3 py-1.5 font-semibold transition-colors hover:bg-surface-3">{d.name}</Link>
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {TRUST.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-1.5 font-semibold"><Icon className="size-4 text-link" aria-hidden />{text}</li>)}
            </ul>
          </div>
        </form>
      </div>
    </section>
  );
}
