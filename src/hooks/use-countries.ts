"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { CountryInfo } from "@/types";

export type CountryOption = CountryInfo & { inCatalogue: boolean };
let request: Promise<{ source: string; countries: CountryOption[] }> | undefined;

/** Loads the external country list once per session, the first time `enabled` is true. */
export function useCountries(enabled: boolean) {
  const [countries, setCountries] = useState<CountryOption[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    request ??= api("/api/countries");
    request.then((r) => live && setCountries(r.countries)).catch(() => { request = undefined; });
    return () => { live = false; };
  }, [enabled]);
  return countries;
}
