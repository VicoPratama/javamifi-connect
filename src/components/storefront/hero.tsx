"use client";
import { ArrowRight, CardSim, QrCode, Router } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DestinationSearch, type SearchChoice } from "@/components/destinations/destination-search";
import { PhoneArt, Rings } from "@/components/products/product-art";
import { Button } from "@/components/ui/button";
import { Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";
import type { Destination, SiteContent } from "@/types";
import { PopularDestinations } from "./destination-showcase";

const CATEGORIES = [
  { value: "esim", label: <><QrCode className="size-4" />eSIM</> },
  { value: "pocket-wifi", label: <><Router className="size-4" />Pocket WiFi</> },
  { value: "travel-sim", label: <><CardSim className="size-4" />Travel SIM</> },
];
const DURATIONS = [{ value: "short", label: "7 days" }, { value: "medium", label: "15 days" }, { value: "long", label: "30 days" }];

export function Hero({ content, destinations }: { content: SiteContent["hero"]; destinations: Destination[] }) {
  const router = useRouter();
  const [category, setCategory] = useState("esim");
  const [duration, setDuration] = useState("short");
  const [choice, setChoice] = useState<SearchChoice | null>(null);

  const search = () => {
    if (choice && !choice.available) return;
    const q = new URLSearchParams({ category, validity: duration });
    if (choice) q.set("destination", choice.code);
    router.push(`/products?${q}`);
  };

  return (
    <section>
      <div className="relative isolate overflow-hidden bg-sky text-navy">
        <Rings className="-left-24 -top-10 -z-10 size-[34rem] -scale-x-100 text-white/15" />
        <div className="page grid lg:min-h-[31rem] lg:grid-cols-12 lg:items-center">
          <div className="relative z-10 pb-8 pt-12 lg:col-span-6 lg:pb-32 lg:pt-14">
            <h1 className="animate-rise text-[2.625rem] leading-[1.08] sm:text-display-lg xl:text-[4.25rem]">
              <span className="block font-normal">{content.headline}</span>
              <span className="block font-extrabold">{content.headlineAccent}</span>
            </h1>
            <p className="mt-5 max-w-md animate-rise text-lg leading-relaxed [animation-delay:70ms]">{content.subtext}</p>
          </div>
        </div>
        <div className="relative h-72 sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:h-auto lg:w-[60%]">
          <Media src={content.imageUrl} alt="" fill preload sizes="(min-width:1024px) max(62vw, 940px), max(100vw, 580px)" className="object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-linear-to-b from-sky to-transparent to-25% lg:bg-linear-to-r lg:to-45%" />
          <PhoneArt className="absolute bottom-14 right-[4%] h-48 rotate-6 sm:h-72 lg:bottom-28 lg:right-[7%] lg:h-80" />
        </div>
      </div>

      <div className="page relative z-20 -mt-12 lg:-mt-20">
        <form role="search" aria-label="Find plans" onSubmit={(e) => { e.preventDefault(); search(); }} className="rounded-xl border bg-surface p-5 shadow-lift sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="-mx-1 max-w-full overflow-x-auto px-1 scrollbar-none"><Segmented label="Product type" value={category} onChange={setCategory} options={CATEGORIES} /></div>
            <Segmented label="Trip length" value={duration} onChange={setDuration} options={DURATIONS} />
          </div>
          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <DestinationSearch destinations={destinations} value={choice} onChange={setChoice} placeholder="Where are you traveling? Try Japan or Seoul" />
            <Button type="submit" size="lg" className="md:min-w-56" disabled={choice?.available === false}>Find plans <ArrowRight className="size-4" /></Button>
          </div>
          {choice && !choice.available && <p role="status" className="mt-3 text-sm text-danger">We do not have plans for {choice.name} yet. Pick another destination, or ask the travel assistant.</p>}
          <PopularDestinations destinations={destinations} />
        </form>
      </div>
    </section>
  );
}
