import "server-only";
import { z } from "zod";
import { env } from "@/config/env";
import type { CountryInfo } from "@/types";
import { fetchJson } from "./http";

/**
 * Country facts from external APIs. This data never decides what can be bought:
 * product availability comes from the local catalogue only.
 *
 * 1. REST Countries v5, when REST_COUNTRIES_API_KEY is set. (v3.1 was shut down and now
 *    answers HTTP 200 with `success: false`, which is why bodies are validated.)
 * 2. countries.dev, a keyless service with the classic REST Countries fields.
 * 3. The last good answer kept in memory.
 * 4. null / [] so callers fall back to their own catalogue fields.
 */
export type CountrySource = "restcountries" | "countries.dev" | "stale" | "unavailable";
export interface CountryResult<T> {
  data: T;
  source: CountrySource;
}

const DAY = 60 * 60 * 24;

const v5Country = z.object({
  names: z.object({ common: z.string() }),
  codes: z.object({ alpha_2: z.string().length(2), alpha_3: z.string().length(3) }),
  region: z.string().nullish(),
  capitals: z.array(z.object({ name: z.string() })).nullish(),
  currencies: z
    .union([
      z.array(z.object({ code: z.string(), name: z.string(), symbol: z.string().nullish() })),
      z.record(z.string(), z.object({ name: z.string(), symbol: z.string().nullish() })),
    ])
    .nullish(),
  flag: z.object({ url_svg: z.string().nullish() }).nullish(),
});
const v5Envelope = z.object({
  data: z.object({ objects: z.array(z.unknown()), meta: z.object({ more: z.boolean().nullish() }).nullish(), _demo: z.unknown().optional() }),
});

const classicCountry = z.object({
  name: z.string(),
  alpha2Code: z.string().length(2),
  alpha3Code: z.string().length(3),
  region: z.string().nullish(),
  capital: z.string().nullish(),
  currencies: z.array(z.object({ code: z.string().nullish(), name: z.string().nullish(), symbol: z.string().nullish() })).nullish(),
  flags: z.object({ svg: z.string().nullish() }).nullish(),
});

function fromV5(raw: unknown): CountryInfo | null {
  const parsed = v5Country.safeParse(raw);
  if (!parsed.success) return null;
  const c = parsed.data;
  const currencies = Array.isArray(c.currencies)
    ? c.currencies.map((x) => ({ code: x.code, name: x.name, symbol: x.symbol ?? null }))
    : Object.entries(c.currencies ?? {}).map(([code, x]) => ({ code, name: x.name, symbol: x.symbol ?? null }));
  return {
    code: c.codes.alpha_2,
    code3: c.codes.alpha_3,
    name: c.names.common,
    region: c.region ?? "",
    capital: c.capitals?.[0]?.name ?? null,
    currencies,
    flagUrl: c.flag?.url_svg ?? null,
  };
}

function fromClassic(raw: unknown): CountryInfo | null {
  const parsed = classicCountry.safeParse(raw);
  if (!parsed.success) return null;
  const c = parsed.data;
  return {
    code: c.alpha2Code,
    code3: c.alpha3Code,
    name: c.name,
    region: c.region ?? "",
    capital: c.capital || null,
    currencies: (c.currencies ?? []).flatMap((x) => (x.code && x.name ? [{ code: x.code, name: x.name, symbol: x.symbol ?? null }] : [])),
    flagUrl: c.flags?.svg ?? null,
  };
}

async function v5(path: string) {
  const json = await fetchJson(`https://api.restcountries.com/countries/v5${path}`, {
    headers: { Authorization: `Bearer ${env.REST_COUNTRIES_API_KEY}` },
    revalidate: DAY,
  });
  const { data } = v5Envelope.parse(json);
  if (data._demo) throw new Error("REST Countries demo key returns sample data only");
  return { countries: data.objects.flatMap((o) => fromV5(o) ?? []), more: data.meta?.more ?? false };
}

const lastGood = new Map<string, unknown>();

async function firstWorking<T>(key: string, empty: T, sources: [CountrySource, () => Promise<T | null>][]): Promise<CountryResult<T>> {
  for (const [source, load] of sources) {
    try {
      const data = await load();
      if (data && !(Array.isArray(data) && data.length === 0)) {
        lastGood.set(key, data);
        return { data, source };
      }
    } catch (error) {
      console.warn(`[countries] ${source} failed for ${key}:`, error instanceof Error ? error.message.slice(0, 160) : "unknown");
    }
  }
  const stale = lastGood.get(key) as T | undefined;
  return stale ? { data: stale, source: "stale" } : { data: empty, source: "unavailable" };
}

/** COUNTRIES_API_DISABLED simulates an outage so the fallback can be tested. */
const offline = () => process.env.COUNTRIES_API_DISABLED === "true";

export function getCountry(code: string): Promise<CountryResult<CountryInfo | null>> {
  const cc = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return Promise.resolve({ data: null, source: "unavailable" });
  const matching = (list: (CountryInfo | null)[]) => list.find((c) => c?.code === cc) ?? null;
  return firstWorking<CountryInfo | null>(`country:${cc}`, null, offline() ? [] : [
    ...(env.REST_COUNTRIES_API_KEY
      ? [["restcountries", async () => matching((await v5(`/codes.alpha_2/${cc}`)).countries)] as [CountrySource, () => Promise<CountryInfo | null>]]
      : []),
    ["countries.dev", async () => matching([fromClassic(await fetchJson(`https://countries.dev/alpha/${cc}`, { revalidate: DAY }))])],
  ]);
}

export function getAllCountries(): Promise<CountryResult<CountryInfo[]>> {
  return firstWorking<CountryInfo[]>("all", [], offline() ? [] : [
    ...(env.REST_COUNTRIES_API_KEY
      ? [["restcountries", async () => {
          const all: CountryInfo[] = [];
          for (let offset = 0; offset < 400; offset += 100) {
            const page = await v5(`?limit=100&offset=${offset}&response_fields=names.common,codes,region,capitals,currencies,flag`);
            all.push(...page.countries);
            if (!page.more) break;
          }
          return all;
        }] as [CountrySource, () => Promise<CountryInfo[]>]]
      : []),
    ["countries.dev", async () => {
      const json = await fetchJson("https://countries.dev/countries?fields=name,alpha2Code,alpha3Code,flags,region,capital,currencies", { revalidate: DAY });
      return z.array(z.unknown()).parse(json).flatMap((c) => fromClassic(c) ?? []);
    }],
  ]);
}
