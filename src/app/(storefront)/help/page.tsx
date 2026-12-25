import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
import { Accordion } from "@/components/ui/accordion";
import { getFaqs } from "@/services/content";

export const metadata: Metadata = { title: "Help Center", description: "Answers about eSIM setup, Pocket WiFi and orders." };
const TOPICS = [["esim", "eSIM and Travel SIM"], ["device", "Phones and Pocket WiFi"], ["orders", "Orders and payment"], ["general", "About this store"]] as const;

export default async function HelpPage() {
  const faqs = await getFaqs();
  return (
    <>
      <PageHero title="Help Center" text="Setup, devices and orders, answered in plain language." />
      <div className="page grid items-start gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-16">
        <div className="grid gap-12">
          {TOPICS.map(([topic, title]) => { const items = faqs.filter((f) => f.topic === topic); return items.length ? <section key={topic} id={topic} aria-labelledby={`t-${topic}`}><h2 id={`t-${topic}`} className="mb-4 text-h-md font-bold">{title}</h2><Accordion items={items} /></section> : null; })}
        </div>
        <aside className="divide-y divide-line border-y lg:sticky lg:top-24">
          {[{ href: "/track-order", title: "Track an order", text: "Use your reference and email." }, { href: "/travel-assistant", title: "Ask the travel assistant", text: "Get a plan for your trip." }].map(({ href, title, text }) => (
            <Link key={href} href={href} className="group flex items-center justify-between gap-4 py-5"><span><span className="block text-title font-bold group-hover:text-link">{title}</span><span className="text-fg-2">{text}</span></span><ArrowRight className="size-5 shrink-0 text-link transition-transform group-hover:translate-x-1" aria-hidden /></Link>
          ))}
        </aside>
      </div>
    </>
  );
}
