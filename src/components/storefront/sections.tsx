import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@/lib/utils";
import type { Banner, Faq, SiteContent } from "@/types";
import { CopyCode } from "./copy-code";

export function Promotions({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section aria-label="Promotions" className="bg-yellow text-navy">
      <div className="page grid divide-navy/25 max-lg:divide-y lg:grid-cols-2 lg:divide-x">
        {banners.slice(0, 2).map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 lg:px-8 lg:first:pl-0 lg:last:pr-0">
            <p className="min-w-0"><span className="block text-title font-bold">{b.title}</span><span className="text-sm">{b.body}</span></p>
            <div className="flex items-center gap-4">
              {b.couponCode && <CopyCode code={b.couponCode} />}
              {b.ctaHref && <Link href={b.ctaHref} className="text-sm font-bold underline underline-offset-4 focus-visible:outline-navy">{b.ctaLabel || "See plans"}</Link>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const TYPES = [["esim", "eSIM"], ["pocket-wifi", "Pocket WiFi"], ["travel-sim", "Travel SIM"]] as const;
const COMPARE: [string, string, string, string][] = [
  ["Works with", "Unlocked phones that support eSIM", "Anything with WiFi, up to 5 devices", "Any unlocked phone with a SIM slot"],
  ["How you get it", "QR code in your order", "Pickup, or courier before departure", "Physical card, before you travel"],
  ["Your home number", "Stays active in the phone", "Stays active in the phone", "Needs a second SIM slot"],
  ["After the trip", "Nothing to do", "Return the device, pouch and cable", "Nothing to do"],
  ["Choose it when", "You travel alone or in a hurry", "A family or team shares one connection", "Your phone has no eSIM"],
];
const TIMELINE = [
  ["Before you leave", "Order, then install the eSIM over your home WiFi. Pocket WiFi and SIM cards need a little lead time for pickup or delivery."],
  ["When you land", "Turn on the JavaMifi line and data roaming, or power up the hotspot and join the network on its label."],
  ["If something is off", "Open Track Order with your reference and email. The setup steps for your plan are kept there."],
];

/** Why and how in one place: three products compared on what actually differs. */
export function WhyAndHow({ from }: { from: Record<string, number | null> }) {
  return (
    <section aria-labelledby="compare" className="page py-16 lg:py-24">
      <h2 id="compare" className="max-w-xl text-h-lg font-bold lg:text-display-md">Which one do you need?</h2>
      <div role="region" aria-labelledby="compare" tabIndex={0} className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[44rem] table-fixed text-left">
          <thead>
            <tr className="border-b-2 border-fg align-bottom">
              <td className="w-40 lg:w-52" />
              {TYPES.map(([slug, name]) => (
                <th key={slug} scope="col" className="pb-4 pr-6 font-normal">
                  <Link href={`/products?category=${slug}`} className="text-h-md font-bold hover:text-link">{name}</Link>
                  {typeof from[slug] === "number" && <span className="num block text-fg-2">from {formatUsd(from[slug])}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{COMPARE.map(([label, ...cells]) => <tr key={label} className="border-b align-top"><th scope="row" className="py-4 pr-6 font-semibold">{label}</th>{cells.map((c, i) => <td key={i} className="py-4 pr-6 text-fg-2">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <h2 className="mt-16 text-h-lg font-bold">From checkout to first message</h2>
      <ol className="mt-6 grid gap-8 md:grid-cols-3 md:gap-10">
        {TIMELINE.map(([title, text]) => <li key={title} className="border-t-3 border-yellow pt-4"><h3 className="text-title font-bold">{title}</h3><p className="mt-1.5 text-fg-2">{text}</p></li>)}
      </ol>
    </section>
  );
}

const EXAMPLES = ["Two weeks in France, mostly maps and Instagram", "4 people in Singapore for 5 days, one shared connection"];

export function ConciergeBanner() {
  return (
    <section aria-labelledby="assistant" className="bg-brand text-white dark:bg-deep">
      <div className="page grid gap-8 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14 lg:py-20">
        <div>
          <h2 id="assistant" className="text-h-lg font-bold lg:text-display-md">Not sure how much data you need?</h2>
          <p className="mt-3 max-w-md text-base text-ice">Describe the trip. The travel assistant estimates your usage and picks plans from our catalogue.</p>
        </div>
        <div>
          <form action="/travel-assistant" className="flex flex-col gap-3 sm:flex-row">
            <input name="q" required maxLength={600} aria-label="Describe your trip" placeholder="7 days in Japan, maps and video calls" className="on-dark h-13 min-w-0 flex-1 rounded-md border border-transparent bg-white px-4 text-base text-navy placeholder:text-[#5c6b81]" />
            <Button type="submit" variant="yellow" size="lg">Get a suggestion</Button>
          </form>
          <ul className="mt-4 grid gap-1.5 text-sm">{EXAMPLES.map((e) => <li key={e}><Link href={`/travel-assistant?q=${encodeURIComponent(e)}`} className="on-dark text-ice underline decoration-white/40 underline-offset-4 hover:text-white">{e}</Link></li>)}</ul>
        </div>
      </div>
    </section>
  );
}

export function VoicesAndFaq({ testimonials, faqs }: { testimonials: SiteContent["testimonials"]; faqs: Faq[] }) {
  return (
    <section aria-labelledby="faq" className="page grid gap-14 py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-20 lg:py-24">
      <div>
        <h2 id="faq" className="text-h-lg font-bold">Before you buy</h2>
        <Accordion items={faqs.slice(0, 5)} className="mt-6" />
        <Link href="/help" className="mt-5 inline-flex items-center gap-1.5 font-semibold text-link">All help topics <ArrowRight className="size-4" aria-hidden /></Link>
      </div>
      {testimonials.length > 0 && (
        <div>
          <h2 className="text-h-lg font-bold">Traveler notes</h2>
          <p className="mt-1.5 text-sm text-fg-3">Sample quotes written for this demo, not real reviews.</p>
          {testimonials.map((t) => (
            <figure key={t.quote} className="mt-7">
              <blockquote className="text-title font-medium leading-relaxed">“{t.quote}”</blockquote>
              <figcaption className="mt-2 text-sm text-fg-2">{t.name}, {t.context}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
