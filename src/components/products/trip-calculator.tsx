"use client";
import { MapPinned, Share2, Video } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { estimateFromHours } from "@/lib/ai/usage";
import { formatData, formatDays, formatIdr } from "@/lib/utils";
import type { Variant } from "@/types";

const ROWS = [
  { key: "maps", label: "Maps and transit", icon: MapPinned, max: 6 },
  { key: "social", label: "Social media", icon: Share2, max: 6 },
  { key: "calls", label: "Video calls", icon: Video, max: 4 },
] as const;

export function TripCalculator({ variants, days, current, onApply }: { variants: Variant[]; days: number; current: number | null; onApply: (v: Variant) => void }) {
  const [hours, setHours] = useState({ maps: 1.5, social: 1, calls: 0.5 });
  const need = estimateFromHours(hours, days);
  const options = variants.filter((v) => v.validityDays >= days);
  const match = options.filter((v) => v.dataGb === null || v.dataGb >= need).sort((a, b) => a.price - b.price)[0]
    ?? [...options].sort((a, b) => (b.dataGb ?? Infinity) - (a.dataGb ?? Infinity))[0];
  const enough = match && (match.dataGb === null || match.dataGb >= need);
  return (
    <section aria-labelledby="calc" className="rounded-xl border bg-surface p-6 sm:p-7">
      <h2 id="calc" className="text-h-sm font-bold">How much data will you use?</h2>
      <p className="mt-1 text-sm text-fg-2">Set your hours per day. Figures are planning estimates, not measurements.</p>
      <div className="mt-6 grid gap-6">
        {ROWS.map(({ key, label, icon: Icon, max }) => (
          <label key={key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5">
            <span className="flex items-center gap-2 font-semibold"><Icon className="size-4.5 text-link" aria-hidden />{label}</span>
            <span className="num text-sm">{hours[key]} h/day</span>
            <input type="range" min={0} max={max} step={0.5} value={hours[key]} aria-valuetext={`${hours[key]} hours per day`} onChange={(e) => setHours({ ...hours, [key]: Number(e.target.value) })} className="col-span-2 h-7 w-full" />
          </label>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-primary-soft p-5 text-on-primary-soft">
        <p className="text-sm">About <span data-testid="estimate" className="num text-h-md font-bold">{need} GB</span> for {formatDays(days)}
          {match && !enough && <span className="block">More than the largest option here. Consider two plans.</span>}</p>
        {match && (match.dataGb === current ? <p className="text-sm font-semibold">Your {formatData(match.dataGb)} selection {enough ? "covers this" : "is the closest option"}.</p>
          : <Button size="md" onClick={() => onApply(match)}>Use {formatData(match.dataGb)}, <span className="num">{formatIdr(match.price)}</span></Button>)}
      </div>
    </section>
  );
}
