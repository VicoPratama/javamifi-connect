"use client";
import { Search, X } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { Flag } from "@/components/ui/media";
import { useCountries } from "@/hooks/use-countries";
import { cn, formatUsd } from "@/lib/utils";
import type { Destination } from "@/types";

export type SearchDestination = Pick<Destination, "code" | "name" | "region" | "capital" | "cities" | "startingPrice">;
export type SearchChoice = { code: string; name: string; available: boolean };
interface Option extends SearchChoice { detail: string; price: number | null }

interface Props {
  destinations: SearchDestination[];
  value: SearchChoice | null;
  onChange: (choice: SearchChoice | null) => void;
  /** Fired by Enter or click on an option. */
  onCommit?: (choice: SearchChoice) => void;
  className?: string;
  placeholder?: string;
}

/**
 * Autocomplete over the catalogue, extended with every other country from the external
 * country API. Countries we do not sell are shown as unavailable, never as products.
 */
export function DestinationSearch({ destinations, value, onChange, onCommit, className, placeholder = "Where are you traveling?" }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value?.name ?? "");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const countries = useCountries(open);

  const options = useMemo<Option[]>(() => {
    const q = value && text === value.name ? "" : text.trim().toLowerCase();
    const sold = destinations
      .flatMap((d) => {
        const city = q ? d.cities.find((c) => c.toLowerCase().startsWith(q)) : undefined;
        const hit = !q || d.name.toLowerCase().includes(q) || d.code.toLowerCase() === q || d.capital?.toLowerCase().startsWith(q) || city;
        return hit ? [{ code: d.code, name: d.name, available: true, detail: city ?? d.region, price: d.startingPrice, rank: d.name.toLowerCase().startsWith(q) ? 0 : 1 }] : [];
      })
      .sort((a, b) => a.rank - b.rank);
    const codes = new Set(destinations.map((d) => d.code));
    const others = q.length < 2 ? [] : countries
      .filter((c) => !codes.has(c.code) && c.name.toLowerCase().includes(q)).slice(0, 4)
      .map((c) => ({ code: c.code, name: c.name, available: false, detail: "No plans yet", price: null }));
    return [...sold, ...others];
  }, [destinations, countries, text, value]);

  const choose = (option: Option) => {
    const choice = { code: option.code, name: option.name, available: option.available };
    setText(option.name);
    setOpen(false);
    onChange(choice);
    onCommit?.(choice);
  };

  return (
    <div className={cn("relative", className)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-fg-3" />
      <input
        ref={input} role="combobox" aria-label="Destination" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={open && options[index] ? `${id}-${index}` : undefined} autoComplete="off" placeholder={placeholder} value={text}
        className="h-13 w-full rounded-md border border-line bg-field pl-12 pr-11 text-base text-fg transition-colors placeholder:text-fg-3 hover:border-line-strong focus:border-primary focus:outline-none focus:ring-3 focus:ring-ring/25"
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={(e) => { setText(e.target.value); setIndex(0); setOpen(true); if (value) onChange(null); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setIndex((i) => Math.min(options.length - 1, open ? i + 1 : 0)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(0, i - 1)); }
          else if (e.key === "Escape") setOpen(false);
          else if (e.key === "Enter" && open && options[index] && text.trim()) { e.preventDefault(); choose(options[index]); }
        }}
      />
      {text && (
        <button type="button" aria-label="Clear destination" onClick={() => { setText(""); onChange(null); input.current?.focus(); }} className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-fg-3 hover:bg-surface-2 hover:text-fg"><X className="size-4" /></button>
      )}
      {open && (
        <ul id={`${id}-list`} role="listbox" aria-label="Destinations" className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 animate-fade overflow-y-auto rounded-md border border-line-strong bg-surface p-1.5 text-left shadow-lift">
          {options.map((o, i) => (
            <li key={o.code} id={`${id}-${i}`} role="option" aria-selected={i === index} onMouseEnter={() => setIndex(i)} onMouseDown={(e) => { e.preventDefault(); choose(o); }}
              className={cn("flex cursor-pointer items-center gap-3 rounded-sm px-3 py-2.5 text-sm", i === index && "bg-surface-2", !o.available && "text-fg-3")}>
              <Flag code={o.code} /><span className="font-semibold">{o.name}</span><span className="text-fg-3">{o.detail}</span>
              {o.price !== null && <span className="num ml-auto text-link">from {formatUsd(o.price)}</span>}
            </li>
          ))}
          {!options.length && <li className="px-3 py-4 text-sm text-fg-2">No country matches “{text}”. Check the spelling.</li>}
        </ul>
      )}
    </div>
  );
}
