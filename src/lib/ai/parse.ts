import type { Destination } from "@/types";
import type { Requirements } from "@/lib/validation";
import type { UsageKey } from "./usage";

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
};
const N = `(\\d{1,3}|${Object.keys(NUMBER_WORDS).join("|")})`;
const num = (v: string) => NUMBER_WORDS[v] ?? Number(v);

const USAGE: Record<UsageKey, RegExp> = {
  maps: /\b(maps?|navigat\w*|directions|gps|transit|grab|uber|gojek|peta)\b/,
  social: /\b(instagram|insta|ig|tiktok|facebook|social|stories|photos?|whatsapp|chat\w*|browsing|browse|twitter|medsos|foto)\b/,
  calls: /\b(video ?calls?|calls?|zoom|facetime|google meet|teams|telepon)\b/,
  streaming: /\b(stream\w*|netflix|youtube|movies?|films?|spotify|gam(?:e|es|ing)|nonton)\b/,
  work: /\b(work\w*|remote|business|laptop|emails?|office|conference|nomad|kerja|bisnis)\b/,
};
const ALIASES: Record<string, RegExp> = {
  US: /\b(usa|u\.s\.a?\.?|america|the states|amerika)\b/, GB: /\b(uk|u\.k\.|england|britain|scotland|inggris)\b/,
  AE: /\b(uae|emirates|dubai)\b/, KR: /\b(korea|korsel)\b/, ID: /\bbali\b/, JP: /\bjepang\b/, SG: /\bsingapura\b/,
  FR: /\b(prancis|europe|eropa)\b/, DE: /\bjerman\b/,
};
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Reads "Rp 500.000", "500k", "500 ribu", "1,5 juta" and "budget 750000". Data sizes and days are never taken for money. */
function rupiah(t: string): number | null {
  const hit =
    t.match(/\b(?:rp\.?|idr) ?(\d[\d.,]*) ?(k|rb|ribu|thousand|jt|juta|million)?\b/) ??
    t.match(/\b(\d[\d.,]*) ?(k|rb|ribu|thousand|jt|juta|million)\b/) ??
    t.match(/\bbudget\D{0,12}(\d[\d.,]{4,})/);
  if (!hit) return null;
  const digits = hit[1].replace(/[.,]+$/, "");
  const scale = !hit[2] ? 1 : /^(jt|juta|million)$/.test(hit[2]) ? 1_000_000 : 1_000;
  // Groups of three are thousands separators (500.000). Anything else is a decimal (1,5 juta).
  const value = Number(/^\d{1,3}([.,]\d{3})+$/.test(digits) ? digits.replace(/[.,]/g, "") : digits.replace(",", "."));
  const amount = Math.round(value * scale);
  return amount >= 1_000 && amount <= 100_000_000 ? amount : null;
}

/** Deterministic extraction. New facts override earlier ones, unmentioned facts are kept. */
export function parseRequirements(
  message: string,
  destinations: Pick<Destination, "code" | "name" | "cities" | "capital">[],
  previous?: Requirements,
): Requirements {
  const t = ` ${message.toLowerCase().replace(/[’']/g, "'")} `;
  const next: Requirements = previous
    ? { ...previous, usage: [...previous.usage] }
    : { destinationCode: null, days: null, travelers: null, usage: [], dataGb: null, budgetIdr: null };

  const mentions = destinations
    .map((d) => {
      const names = [d.name, d.capital, ...d.cities].filter(Boolean).map((n) => escape(n!.toLowerCase())).join("|");
      const at = Math.min(...[t.search(new RegExp(`\\b(${names})\\b`)), ALIASES[d.code] ? t.search(ALIASES[d.code]) : -1].map((i) => (i < 0 ? Infinity : i)));
      return { code: d.code, at };
    })
    .filter((m) => Number.isFinite(m.at))
    .sort((a, b) => a.at - b.at);
  if (mentions[0]) next.destinationCode = mentions[0].code;

  const days = t.match(new RegExp(`\\b${N}[ -]?(days?|nights?|hari|malam)\\b`));
  const weeks = t.match(new RegExp(`\\b${N}[ -]?(weeks?|minggu)\\b`));
  const months = t.match(new RegExp(`\\b${N}[ -]?(months?|bulan)\\b`));
  const length = days ? num(days[1]) : weeks ? num(weeks[1]) * 7 : months ? num(months[1]) * 30 : null;
  if (length && length >= 1) next.days = Math.min(180, length);

  const people = t.match(new RegExp(`\\b${N} (?:people|persons?|travell?ers?|friends|adults|of us|pax|orang)\\b`));
  const groupOf = t.match(new RegExp(`\\b(?:group|family|party|team) of ${N}\\b`));
  if (groupOf) next.travelers = Math.min(20, num(groupOf[1]));
  else if (people) next.travelers = Math.min(20, num(people[1]) + (/friends/.test(people[0]) ? 1 : 0));
  else if (/\b(alone|solo|by myself|just me|sendiri)\b/.test(t)) next.travelers = 1;
  else if (/\b(couple|my (wife|husband|partner|girlfriend|boyfriend)|berdua)\b/.test(t)) next.travelers = 2;
  else if (/\b(family|friends|group|team|keluarga|teman)\b/.test(t) && !previous?.travelers) next.travelers = 4;

  const data = t.match(/\b(\d{1,3}(?:\.\d)?) ?gb\b/);
  if (data && Number(data[1]) > 0) next.dataGb = Number(data[1]);
  const amount = rupiah(t);
  if (amount) next.budgetIdr = amount;

  const found = (Object.keys(USAGE) as UsageKey[]).filter((key) => USAGE[key].test(t));
  next.usage = [...new Set([...next.usage, ...found])];
  return next;
}
