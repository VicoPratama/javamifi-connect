"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DestinationSearch, type SearchChoice, type SearchDestination } from "@/components/destinations/destination-search";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";
import { Flag } from "@/components/ui/media";
import { SwapPhoto } from "@/components/ui/swap-photo";
import { formatData, formatDays, formatUsd } from "@/lib/utils";
import { VALIDITY_BUCKETS } from "@/lib/utils/filters";
import { offerKey, type Offers } from "@/lib/utils/offers";
import type { SiteContent } from "@/types";

const TYPES = { esim: "eSIM", "pocket-wifi": "Pocket WiFi", "travel-sim": "Travel SIM" } as const;
export type HeroDestination = SearchDestination & { imageUrl: string };

/** Plan finder next to a full-height photo. Both follow the chosen destination, with a real price from the catalogue. */
export function Hero({ content, destinations, offers }: { content: SiteContent["hero"]; destinations: HeroDestination[]; offers: Offers }) {
  const router = useRouter();
  const [type, setType] = useState<keyof typeof TYPES>("esim");
  const [length, setLength] = useState("short");
  const [choice, setChoice] = useState<SearchChoice | null>(null);
  const chosen = choice?.available ? destinations.find((d) => d.code === choice.code) : undefined;
  const shown = chosen ?? destinations[0];
  const offer = shown && offers[offerKey(shown.code, type, length)];

  const search = () => {
    if (choice && !choice.available) return;
    const q = new URLSearchParams({ category: type, validity: length });
    if (choice) q.set("destination", choice.code);
    router.push(`/products?${q}`);
  };

  return (
    <section className="grid bg-brand text-white dark:bg-deep lg:min-h-[min(44rem,calc(100dvh-4.5rem))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col justify-center px-[clamp(1rem,4vw,1.5rem)] py-10 lg:py-14 lg:pr-14 xl:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
        <h1 className="text-[2.5rem] font-bold leading-[1.04] sm:text-display-lg lg:text-[2.75rem] xl:text-display-xl">{content.headline}<br />{content.headlineAccent}</h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-ice">{content.subtext}</p>
        <form role="search" aria-label="Find plans" onSubmit={(e) => { e.preventDefault(); search(); }} className="mt-8 grid max-w-lg gap-4 rounded-lg bg-surface p-5 text-fg">
          <div className="flex flex-col gap-1.5">
            <span aria-hidden className="text-[13px] font-semibold">Going to</span>
            <DestinationSearch destinations={destinations} value={choice} onChange={setChoice} placeholder="Country or city" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Plan type">{(p) => <Select {...p} value={type} onChange={(e) => setType(e.target.value as keyof typeof TYPES)}>{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
            <Field label="Trip length">{(p) => <Select {...p} value={length} onChange={(e) => setLength(e.target.value)}>{Object.entries(VALIDITY_BUCKETS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
          </div>
          {choice && !choice.available && <p role="status" className="text-sm text-danger">We do not sell plans for {choice.name} yet. Pick another destination, or ask the travel assistant.</p>}
          <Button type="submit" size="lg" variant="yellow" disabled={choice?.available === false}>Find plans</Button>
        </form>
      </div>
      <div className="relative min-h-80 overflow-hidden bg-navy sm:min-h-[26rem]">
        <SwapPhoto src={chosen?.imageUrl ?? content.imageUrl} alt="" preload={!chosen} sizes="(min-width:1024px) max(55vw, 1120px), max(100vw, 640px)" />
        {shown && (
          <div aria-live="polite" className="absolute inset-x-0 bottom-0 flex items-stretch bg-surface text-fg sm:inset-x-auto sm:bottom-8 sm:left-8 sm:min-w-96">
            <span aria-hidden className="w-2 shrink-0 bg-yellow" />
            <div className="flex flex-1 items-center justify-between gap-6 px-5 py-4">
              <div>
                <p className="flex items-center gap-2 text-sm text-fg-2"><Flag code={shown.code} className="h-3 w-auto" />{shown.name}, {TYPES[type]}</p>
                {offer ? <p className="mt-0.5 text-title font-bold">{formatData(offer.dataGb)}, {formatDays(offer.days)}</p> : <p className="mt-0.5 font-semibold">Nothing for this trip length</p>}
              </div>
              {offer
                ? <Link href={offer.href} aria-label={`${offer.name}, ${formatUsd(offer.price)}`} className="group flex items-center gap-3 text-h-md font-bold"><span className="num">{formatUsd(offer.price)}</span><ArrowRight className="size-5 text-link transition-transform group-hover:translate-x-1" aria-hidden /></Link>
                : <Link href={`/destinations/${shown.code.toLowerCase()}`} className="text-sm font-semibold text-link underline underline-offset-4">All plans</Link>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
