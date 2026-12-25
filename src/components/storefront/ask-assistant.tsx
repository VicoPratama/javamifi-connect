import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const EXAMPLES = ["Japan for 7 days, maps and Instagram", "4 people to Singapore for 5 days, sharing", "Remote work in Australia for 30 days"];

/** A plain GET form, so the question reaches the assistant page even before scripts load. */
export function AskAssistant() {
  return (
    <section className="page pb-20 lg:pb-28">
      <div className="rounded-xl bg-sky p-7 text-navy sm:p-12 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-5">
          <h2 className="text-h-lg font-bold lg:text-display-md">Not sure how much data you need?</h2>
          <p className="mt-3 text-base">Describe the trip in your own words. The assistant estimates the data and says why each plan fits.</p>
        </div>
        <div className="mt-7 lg:col-span-7 lg:mt-0">
          <form action="/travel-assistant" className="flex flex-col gap-3 sm:flex-row">
            <input name="q" required maxLength={300} aria-label="Describe your trip" placeholder="Where, how long, and what you use online" className="h-13 focus-visible:outline-navy w-full min-w-0 shrink-0 rounded-md sm:w-auto sm:flex-1 bg-white px-4 text-base text-navy placeholder:text-[#4b5b73]" />
            <Button type="submit" variant="navy" size="lg">Ask <ArrowRight className="size-4" /></Button>
          </form>
          <ul className="mt-4 flex flex-wrap gap-2">
            {EXAMPLES.map((e) => <li key={e}><Link href={`/travel-assistant?q=${encodeURIComponent(e)}`} className="block rounded-md border border-navy/40 px-3 py-2 text-[13px] font-semibold transition-colors hover:bg-white/30 focus-visible:outline-navy">{e}</Link></li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
