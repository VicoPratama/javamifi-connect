import { PackageSearch, Sparkles } from "lucide-react";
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
        <aside className="grid gap-4 lg:sticky lg:top-26">
          {[{ href: "/track-order", icon: PackageSearch, title: "Track an order", text: "Use your reference and email." }, { href: "/travel-assistant", icon: Sparkles, title: "Ask the travel assistant", text: "Get a plan for your trip." }].map(({ href, icon: Icon, title, text }) => (
            <Link key={href} href={href} className="flex gap-4 rounded-xl border bg-surface p-5 transition-shadow hover:shadow-lift"><Icon className="mt-0.5 size-6 shrink-0 text-link" aria-hidden /><span><span className="block font-bold">{title}</span><span className="text-sm text-fg-2">{text}</span></span></Link>
          ))}
        </aside>
      </div>
    </>
  );
}
