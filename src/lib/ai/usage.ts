import type { Requirements } from "@/lib/validation";

/** Rough planning figures in GB per hour of use. Shown to customers as estimates only. */
export const GB_PER_HOUR = { maps: 0.03, social: 0.25, calls: 0.7, streaming: 1.2, work: 0.4 } as const;

/** Typical daily hours assumed when the traveler names an activity without a duration. */
const TYPICAL_HOURS = { maps: 1.5, social: 1, calls: 0.5, streaming: 1, work: 1.5 } as const;

export type UsageKey = keyof typeof GB_PER_HOUR;
export const USAGE_LABELS: Record<UsageKey, string> = {
  maps: "Maps and transit", social: "Social media", calls: "Video calls", streaming: "Video streaming", work: "Remote work",
};

export function estimateFromHours(hours: Partial<Record<UsageKey, number>>, days: number) {
  const perDay = Object.entries(hours).reduce((sum, [key, h]) => sum + GB_PER_HOUR[key as UsageKey] * (h ?? 0), 0);
  return Math.round(perDay * days * 10) / 10;
}

/** Whole-trip estimate for the group, with 15% headroom. */
export function estimateTrip(req: Requirements): number {
  if (req.dataGb) return req.dataGb;
  const usage = req.usage.length ? req.usage : (["maps", "social"] as const);
  const perDay = usage.reduce((sum, key) => sum + GB_PER_HOUR[key] * TYPICAL_HOURS[key], 0);
  return Math.round(perDay * (req.days ?? 7) * (req.travelers ?? 1) * 1.15 * 10) / 10;
}
