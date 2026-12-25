import { ArrowRight, Luggage, MessagesSquare, ReceiptText, Smartphone, Sparkles } from "lucide-react";
import Link from "next/link";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Media } from "@/components/ui/media";
import type { Banner, Faq, SiteContent } from "@/types";
import { CopyCode } from "./copy-code";

const REASONS = [
  { icon: ReceiptText, title: "One price, shown up front", text: "Plans are prepaid. The total you review is the total you pay, with the rupiah amount shown before payment." },
  { icon: Smartphone, title: "Keep your own number", text: "An eSIM adds a data line next to your home SIM, so WhatsApp and calls stay where they are." },
  { icon: Luggage, title: "Three ways to connect", text: "A digital plan, a shared hotspot or a physical SIM. Choose what suits your phone and your group." },
];
const STEPS = [
  ["Pick a destination", "Search by country or city, or choose a point on the map."],
  ["Match your plan", "Select data and days. The usage calculator helps if you are unsure."],
  ["Land connected", "Follow the activation steps in your order, then switch data on when you arrive."],
];

export function WhyAndHow() {
  return (
    <section className="py-20 lg:py-28">
      <div className="page grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <h2 className="text-h-lg font-bold lg:text-display-md">Why travel with JavaMifi</h2>
          <ul className="mt-8 grid gap-7">
            {REASONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-soft text-link"><Icon className="size-5" aria-hidden /></span>
                <div><h3 className="text-base font-bold tracking-normal">{title}</h3><p className="mt-1 text-fg-2">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border bg-surface p-7 sm:p-10 lg:col-span-7">
          <h2 className="text-h-md font-bold">How it works</h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="relative sm:border-t-2 sm:border-line sm:pt-6">
                <span className="num block text-display-md font-bold leading-none text-link">{i + 1}</span>
                <h3 className="mt-4 text-base font-bold tracking-normal">{title}</h3>
                <p className="mt-1.5 text-sm text-fg-2">{text}</p>
              </li>
            ))}
          </ol>
          <Button asChild variant="outline" className="mt-9"><Link href="/destinations">Start with a destination</Link></Button>
        </div>
      </div>
    </section>
  );
}

export function Promotions({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section aria-label="Promotions" className="bg-yellow text-navy">
      <div className="page grid divide-navy/20 max-md:divide-y md:grid-cols-2 md:divide-x">
        {banners.slice(0, 2).map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 py-7 md:px-8 md:first:pl-0 md:last:pr-0">
            <div className="max-w-sm"><h2 className="text-h-sm font-bold">{b.title}</h2><p className="mt-1 text-sm">{b.body}</p></div>
            <div className="flex items-center gap-4">
              {b.couponCode && <CopyCode code={b.couponCode} />}
              {b.ctaHref && <Link href={b.ctaHref} className="flex items-center gap-1 text-sm font-bold underline-offset-4 hover:underline focus-visible:outline-navy">{b.ctaLabel || "See plans"} <ArrowRight className="size-4" /></Link>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ConciergeBanner() {
  return (
    <section className="page pb-20 lg:pb-28">
      <div className="grid overflow-hidden rounded-xl bg-deep text-white lg:grid-cols-[1.35fr_1fr]">
        <div className="p-8 sm:p-12">
          <h2 className="max-w-md text-h-lg font-bold lg:text-display-md">Not sure how much data your trip needs?</h2>
          <p className="mt-4 max-w-lg text-base text-ice">Tell the travel assistant where you are going, for how long and what you use online. It answers with plans from our catalogue and explains each one.</p>
          <figure className="mt-7 max-w-md rounded-lg rounded-bl-none bg-navy/60 px-5 py-4 text-ice">“I’m traveling to Japan for 7 days. I use Google Maps, Instagram and video calls.”</figure>
          <Button asChild variant="yellow" size="lg" className="mt-7"><Link href="/travel-assistant"><Sparkles className="size-4.5" />Ask the assistant</Link></Button>
        </div>
        <div className="relative min-h-64"><Media src="/images/concierge.webp" alt="Traveler working on a laptop at a seaside café" fill sizes="(min-width:1024px) 840px, max(100vw, 480px)" className="object-cover object-[60%_50%]" /></div>
      </div>
    </section>
  );
}

export function VoicesAndFaq({ testimonials, faqs }: { testimonials: SiteContent["testimonials"]; faqs: Faq[] }) {
  return (
    <section className="border-t bg-surface py-20 dark:bg-canvas lg:py-28">
      <div className="page grid gap-14 lg:grid-cols-12 lg:gap-16">
        {testimonials.length > 0 && (
          <div className="lg:col-span-5">
            <h2 className="text-h-lg font-bold">What a trip could sound like</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-fg-3"><MessagesSquare className="size-4" aria-hidden />Sample quotes written for this demo, not real reviews.</p>
            <div className="mt-8 grid gap-8">
              {testimonials.map((t) => (
                <figure key={t.quote}>
                  <blockquote className="font-display text-h-sm font-semibold leading-snug">“{t.quote}”</blockquote>
                  <figcaption className="mt-3 text-sm text-fg-2">{t.name}, {t.context}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
        <div className={testimonials.length ? "lg:col-span-7" : "lg:col-span-12"}>
          <h2 className="text-h-lg font-bold">Questions before you fly</h2>
          <Accordion items={faqs.slice(0, 5)} className="mt-8" />
          <Link href="/help" className="mt-5 inline-flex items-center gap-1.5 font-semibold text-link">Visit the Help Center <ArrowRight className="size-4" /></Link>
        </div>
      </div>
    </section>
  );
}
