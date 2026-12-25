"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PocketWifiArt } from "@/components/products/product-art";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";
import { cn, formatIdr } from "@/lib/utils";
import { SPLIT_DAYS, type SplitOption } from "@/lib/utils/split";

const GROUP = "https://images.unsplash.com/photo-1758652921017-eec74f770f37?auto=format&fit=crop&w=1600&q=80";
const PEOPLE = ["2", "3", "4", "5"].map((value) => ({ value, label: value }));
export function SplitCost({ options }: { options: SplitOption[] }) {
  const [people, setPeople] = useState("4");
  const [code, setCode] = useState(options[0]?.code);
  const o = options.find((x) => x.code === code) ?? options[0];
  if (!o) return null;
  const n = Number(people);
  const rows = [
    { label: "One Pocket WiFi, shared", each: Math.ceil(o.wifi / n), total: o.wifi, bar: "bg-sky" },
    { label: "An eSIM for everyone", each: o.esim, total: o.esim * n, bar: "bg-yellow" },
  ];
  const max = Math.max(...rows.map((r) => r.each));
  return (
    <section aria-labelledby="split" className="py-18 lg:py-24">
      <div className="page grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="relative">
          <div className="relative aspect-[5/4] overflow-hidden rounded-xl"><Media src={GROUP} alt="Five friends taking a selfie by the sea" fill sizes="(min-width:1024px) 760px, max(100vw, 480px)" className="object-cover object-[62%_50%]" /></div>
          <PocketWifiArt label={o.name.slice(0, 11)} className="absolute -bottom-8 right-6 h-48 rotate-6 sm:h-60 lg:-right-6" />
        </div>
        <div>
          <h2 id="split" className="text-h-lg font-normal lg:text-display-md">Travelling together? <span className="block font-extrabold">Split one Pocket WiFi.</span></h2>
          <p className="mt-3 max-w-lg text-base text-fg-2">Up to five devices share one connection. See what each person pays for unlimited data over {SPLIT_DAYS} days.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Select aria-label="Destination to compare" value={o.code} onChange={(e) => setCode(e.target.value)} className="w-52">{options.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</Select>
            <span className="flex items-center gap-3 text-sm font-semibold">People <Segmented label="People" value={people} onChange={setPeople} options={PEOPLE} /></span>
          </div>
          <dl data-testid="split-cost" aria-live="polite" className="mt-7 grid gap-5">
            {rows.map((r) => (
              <div key={r.label}>
                <dt className="flex items-baseline justify-between gap-4 text-sm"><span className="font-semibold">{r.label}</span><span className="num text-fg-2">{formatIdr(r.total)} in total</span></dt>
                <dd className="mt-1.5 flex items-center gap-3">
                  <span className="h-10 min-w-0 flex-1"><span className={cn("block h-full origin-left rounded-r-md transition-transform duration-300 ease-out-soft", r.bar)} style={{ transform: `scaleX(${r.each / max})` }} /></span>
                  <span className="num w-34 shrink-0 text-right text-title font-bold">{formatIdr(r.each)}<span className="block text-xs font-normal text-fg-2">per person</span></span>
                </dd>
              </div>
            ))}
          </dl>
          <Button asChild size="lg" className="mt-7"><Link href={`/products/${o.slug}?variant=${o.variantId}`}>See {o.name} Pocket WiFi <ArrowRight className="size-4" /></Link></Button>
        </div>
      </div>
    </section>
  );
}
