import "server-only";
import { z } from "zod";
import { env } from "@/config/env";
import { fetchJson } from "./http";

const schema = z.object({ date: z.string(), rates: z.object({ IDR: z.number().positive() }) });
let cached: { rate: number; source: string; at: number } | undefined;

/** USD→IDR reference rate (ECB via frankfurter.dev). The catalogue is in USD; Midtrans charges in IDR. */
export async function usdToIdr(): Promise<{ rate: number; source: string }> {
  if (cached && Date.now() - cached.at < 60 * 60 * 1000) return cached;
  try {
    const data = schema.parse(await fetchJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR", { timeoutMs: 4000 }));
    cached = { rate: data.rates.IDR, source: `ECB reference rate, ${data.date}`, at: Date.now() };
    return cached;
  } catch {
    return cached ?? { rate: env.FX_USD_IDR_FALLBACK, source: "Configured fallback rate" };
  }
}
