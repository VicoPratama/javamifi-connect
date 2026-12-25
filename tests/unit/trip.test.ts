import { describe, expect, it } from "vitest";
import { planTrip, type TripPlan } from "@/lib/utils/trip";

const v = (id: string, gb: number | null, days: number, price: number) => ({ id, gb, days, price });
const plans: TripPlan[] = [
  { slug: "esim", type: "esim", name: "eSIM", codes: ["JP"], stock: null, variants: [v("e3", 3, 7, 96_000), v("e10", 10, 7, 264_000), v("e10l", 10, 30, 384_000)] },
  { slug: "wifi", type: "pocket-wifi", name: "WiFi", codes: ["JP", "FR"], stock: 1, variants: [v("w7", null, 7, 616_000)] },
];
describe("trip planner", () => {
  it("skips plans that are too small and multiplies per traveler", () =>
    expect(planTrip(plans, "JP", 7, 2)).toMatchObject([{ variantId: "e10", units: 2, total: 528_000, perPerson: 264_000 }, { variantId: "w7", units: 1, total: 616_000, perPerson: 308_000 }]));
  it("puts the shared hotspot first once it is cheaper", () => expect(planTrip(plans, "JP", 7, 4)[0]).toMatchObject({ type: "pocket-wifi", total: 616_000, perPerson: 154_000 }));
  it("flags a plan that may be too small and leaves out products that end early", () =>
    expect(planTrip(plans, "JP", 30, 1)).toMatchObject([{ variantId: "e10l", enough: false }]));
  it("respects stock and destination", () => {
    expect(planTrip(plans, "JP", 7, 6).map((o) => o.type)).toEqual(["esim"]);
    expect(planTrip(plans, "US", 7, 1)).toEqual([]);
  });
});
