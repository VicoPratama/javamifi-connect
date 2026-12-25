import { Media } from "@/components/ui/media";
import { cn, formatData, formatDays } from "@/lib/utils";

const Contacts = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 44 34" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="1" y="1" width="42" height="32" rx="5" /><path d="M1 12h13v10H1M43 12H30v10h13M14 1v32M30 1v32M14 17h16" />
  </svg>
);

/** The plan drawn as the thing you receive: a SIM-shaped card, or the hotspot itself. */
export function PlanArt({ category, imageUrl, place, dataGb, days, className }: { category: string; imageUrl: string; place: string; dataGb: number | null; days: number; className?: string }) {
  if (category === "pocket-wifi") {
    return (
      <div className={cn("relative aspect-[8/5] overflow-hidden rounded-lg bg-[#e4e1dc]", className)}>
        <Media src={imageUrl} alt="Pocket WiFi hotspot" fill sizes="(min-width:1024px) 400px, 100vw" className="object-cover object-[50%_62%]" />
        <p className="absolute left-5 top-4 text-title font-bold leading-tight text-navy">{formatData(dataGb)}, {formatDays(days)}</p>
      </div>
    );
  }
  const physical = category === "travel-sim";
  return (
    <div className={cn("relative aspect-[8/5] rounded-lg p-5 [clip-path:polygon(0_0,calc(100%-3rem)_0,100%_3rem,100%_100%,0_100%)]", physical ? "bg-yellow text-navy" : "bg-brand text-white", className)}>
      <p className="text-title font-bold leading-tight">{place}</p>
      <p className="text-sm">{physical ? "Travel SIM" : "eSIM"}</p>
      <p className="num absolute bottom-4 left-5 text-[clamp(2.5rem,4.6vw,3.75rem)] font-bold leading-none tracking-tight">{formatData(dataGb)}<span className="mt-1.5 block text-title font-semibold tracking-normal">{formatDays(days)}</span></p>
      <Contacts className={cn("absolute bottom-5 right-5 w-12", physical ? "text-navy" : "text-yellow")} />
    </div>
  );
}
