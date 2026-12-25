"use client";
import { BatteryCharging, CardSim, MapPin, PackageCheck, PlaneLanding, QrCode, Router, ScanLine, Users } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";

const TYPES = [
  { value: "esim", label: <><QrCode className="size-4" />eSIM</> },
  { value: "pocket-wifi", label: <><Router className="size-4" />Pocket WiFi</> },
  { value: "travel-sim", label: <><CardSim className="size-4" />Travel SIM</> },
];
const pick = { icon: MapPin, title: "Pick a destination", text: "Search a country or city, then set data and days." };
const STEPS = {
  esim: [pick, { icon: ScanLine, title: "Scan the code", text: "Install over WiFi a few hours before your flight." }, { icon: PlaneLanding, title: "Land and switch on", text: "Turn on data for the eSIM. Your home number stays active." }],
  "pocket-wifi": [pick, { icon: BatteryCharging, title: "Charge and pack", text: "The device comes with a pouch, cable and adapter." }, { icon: Users, title: "Share the connection", text: "Power on when you arrive and connect up to 5 devices." }],
  "travel-sim": [pick, { icon: PackageCheck, title: "Get it before you go", text: "Your card is prepared after payment, with a SIM pin included." }, { icon: PlaneLanding, title: "Swap it on arrival", text: "Insert the card, turn on roaming for it and go online." }],
};

export function HowItWorks() {
  const [type, setType] = useState<keyof typeof STEPS>("esim");
  return (
    <section className="py-18 lg:py-24">
      <div className="page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-h-lg font-normal lg:text-display-md">From order to online <span className="font-extrabold">in three steps</span></h2>
          <Segmented label="Show steps for" value={type} onChange={setType} options={TYPES as { value: keyof typeof STEPS; label: React.ReactNode }[]} />
        </div>
        <ol className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-0">
          {STEPS[type].map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative flex gap-5 sm:block sm:pr-8">
              {i < 2 && <span aria-hidden className="absolute left-8 top-16 h-full w-0.5 bg-sky sm:left-16 sm:top-8 sm:h-0.5 sm:w-full" />}
              <span className="relative grid size-16 shrink-0 place-items-center rounded-full bg-sky text-navy"><Icon className="size-7" aria-hidden /></span>
              <div className="sm:mt-5"><h3 className="text-title font-extrabold">{title}</h3><p className="mt-1 max-w-xs text-fg-2">{text}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
