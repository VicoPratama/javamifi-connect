"use client";
import { useState } from "react";
import { Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";

const TYPES = [{ value: "esim", label: "eSIM" }, { value: "pocket-wifi", label: "Pocket WiFi" }, { value: "travel-sim", label: "Travel SIM" }] as const;
type Type = (typeof TYPES)[number]["value"];
const STEPS: Record<Type, [when: string, title: string, text: string][]> = {
  esim: [["Today", "Order and get your code", "The QR code is in your order as soon as payment clears."], ["Before you fly", "Install it over WiFi", "Scan the code a few hours before departure. It stays asleep until you land."], ["On arrival", "Switch on its data", "Your home number stays active for calls and WhatsApp."]],
  "pocket-wifi": [["Today", "Reserve the device", "Choose the days you need. One device covers the group."], ["Before you fly", "Charge and pack it", "It comes with a pouch, cable and adapter."], ["On arrival", "Power on and share", "Connect up to 5 phones, tablets or laptops."]],
  "travel-sim": [["Today", "Order the card", "Check first that your phone is not locked to a carrier."], ["Before you fly", "Pack it with the SIM pin", "The pin is included, so there is nothing to look for at the airport."], ["On arrival", "Swap and turn on roaming", "Insert the card, switch on roaming for it and go online."]],
};

export function HowItWorks({ photo }: { photo: string }) {
  const [type, setType] = useState<Type>("esim");
  return (
    <section className="py-20 lg:py-28">
      <div className="page grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl lg:col-span-6 lg:aspect-[5/4]"><Media src={photo} alt="Friends on a trip together" fill sizes="(min-width:1024px) 760px, max(100vw, 480px)" className="object-cover object-[55%_50%]" /></div>
        <div className="lg:col-span-6">
          <h2 className="text-h-lg font-bold lg:text-display-md">What happens after you order</h2>
          <Segmented label="Show steps for" value={type} onChange={setType} options={[...TYPES]} className="mt-6" />
          <ol className="mt-6 divide-y border-y">
            {STEPS[type].map(([when, title, text]) => (
              <li key={when} className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[8rem_1fr]">
                <span className="text-sm font-semibold text-link">{when}</span>
                <div><h3 className="text-title font-bold">{title}</h3><p className="mt-1 text-fg-2">{text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
