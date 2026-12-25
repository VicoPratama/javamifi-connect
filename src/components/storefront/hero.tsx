"use client";
import { ArrowRight, CardSim, ChevronDown, QrCode, Router } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { formatData, formatIdr, plural } from "@/lib/utils";
import { GB_PER_DAY, planTrip, type TripPlan } from "@/lib/utils/trip";
import type { Destination, SiteContent } from "@/types";
import { Orbits, Sky } from "./sky";

/** Loaded after the page is readable. A plain blue circle holds its place until then. */
const Globe = dynamic(() => import("./globe"), { ssr: false });

const TYPE = {
  esim: { label: "eSIM", icon: QrCode, each: "each", note: "installed by QR code" },
  "travel-sim": { label: "Travel SIM", icon: CardSim, each: "each", note: "a card for unlocked phones" },
  "pocket-wifi": { label: "Pocket WiFi", icon: Router, each: "shared", note: "one device for up to 5 people" },
} as const;
const DAYS = [3, 5, 7, 10, 15, 30];
const PEOPLE = [1, 2, 3, 4, 5];

/** A select that reads as a word in the sentence. */
function Blank({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  const id = useId();
  return (
    <span className="relative inline-flex items-center">
      <label htmlFor={id} className="sr-only">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-sm border-b-2 border-sky bg-primary-soft py-1 pl-2.5 pr-8 font-bold text-on-primary-soft transition-colors [field-sizing:content] hover:bg-surface-3 [&>option]:bg-surface [&>option]:text-base [&>option]:font-normal [&>option]:text-fg">
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 size-4.5 text-on-primary-soft" />
    </span>
  );
}

/** The first screen answers one question: what does this trip cost, for all of us, with each product? */
export function Hero({ content, destinations, plans }: { content: SiteContent["hero"]; destinations: Destination[]; plans: TripPlan[] }) {
  const [code, setCode] = useState(destinations[0]?.code ?? "");
  const [days, setDays] = useState(7);
  const [people, setPeople] = useState(2);
  const place = destinations.find((d) => d.code === code);
  const options = place ? planTrip(plans, code, days, people) : [];

  return (
    <section className="relative isolate overflow-hidden bg-sky pb-10 text-navy lg:pb-20">
      <Sky />
      <div className="relative mx-auto mt-6 aspect-square w-[min(86vw,24rem)] lg:absolute lg:right-[max(-3rem,calc(50vw-44rem))] lg:top-6 lg:mt-0 lg:w-[min(47vw,42rem)]">
        <Orbits />
        <span aria-hidden className="absolute inset-[4%] rounded-full bg-brand" />
        <Globe destinations={destinations} selected={code} onSelect={setCode} />
      </div>
      <div aria-hidden className="absolute inset-x-0 -bottom-px -z-10 h-10 bg-canvas [clip-path:ellipse(75%_100%_at_50%_100%)] lg:h-20" />
      <div className="page pointer-events-none relative">
        <div className="pointer-events-auto py-8 lg:w-[53%] lg:py-14">
          <h1 className="text-[2.375rem] font-extrabold leading-[1.08] sm:text-display-lg">{content.headline} <span className="block">{content.headlineAccent}</span></h1>
          <p className="mt-3 max-w-xl text-base lg:text-lg">{content.subtext}</p>

          <div role="group" aria-label="Plan your trip" data-testid="trip-planner" className="mt-7 rounded-xl bg-surface p-5 text-fg shadow-lift sm:p-7">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-2.5 font-display text-h-sm font-semibold sm:text-h-md">
              <Blank label="Travelers" value={String(people)} onChange={(v) => setPeople(Number(v))}>{PEOPLE.map((n) => <option key={n} value={n}>{plural(n, "person", "people")}</option>)}</Blank>
              going to
              <Blank label="Destination" value={code} onChange={setCode}>{destinations.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}</Blank>
              for
              <Blank label="Trip length" value={String(days)} onChange={(v) => setDays(Number(v))}>{DAYS.map((d) => <option key={d} value={d}>{d} days</option>)}</Blank>
            </p>
            <ul aria-live="polite" className="mt-5 divide-y border-y lg:min-h-[14.75rem]">
              {options.map((o, i) => {
                const { label, icon: Icon, each, note } = TYPE[o.type];
                return (
                  <li key={o.type}>
                    <Link href={`/products/${o.slug}?variant=${o.variantId}`} className="group flex items-center gap-3 py-3.5 transition-colors hover:bg-surface-2 sm:gap-4 sm:px-2">
                      <Icon className="size-6 shrink-0 text-link max-sm:hidden" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-display text-title font-bold">{label}{i === 0 && options.length > 1 && <Badge tone="yellow">Lowest total</Badge>}</span>
                        <span className="block text-[13px] text-fg-2">{formatData(o.gb)} {each}, {o.enough ? note : "light use only on this trip"}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="num block font-display text-h-sm font-bold">{formatIdr(o.total)}</span>
                        {people > 1 && <span className="num block text-[13px] text-fg-2">{formatIdr(o.perPerson)} per person</span>}
                      </span>
                      <ArrowRight className="size-4.5 shrink-0 text-link transition-transform group-hover:translate-x-1" aria-hidden />
                    </Link>
                  </li>
                );
              })}
              {!options.length && <li className="py-6 text-fg-2">Nothing in the catalogue covers this trip yet. Try a shorter stay.</li>}
            </ul>
            <p className="mt-3 text-[13px] text-fg-2">Total for the whole trip, sized at about {GB_PER_DAY} GB a day per person. Demo prices.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
