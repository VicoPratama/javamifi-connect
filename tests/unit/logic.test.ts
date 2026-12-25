import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseRequirements } from "@/lib/ai/parse";
import { recommend } from "@/lib/ai/recommend";
import { estimateFromHours, estimateTrip } from "@/lib/ai/usage";
import { mapStatus, verifySignature } from "@/lib/payments/midtrans";
import { filterProducts, parseFilters } from "@/lib/utils/filters";
import { totals } from "@/lib/utils/money";
import { resolveVariant } from "@/lib/utils/product";
import { customerSchema, orderUpdateSchema, productSchema } from "@/lib/validation";
import type { Product } from "@/types";

const places = [
  { code: "JP", name: "Japan", capital: "Tokyo", cities: ["Osaka", "Kyoto"] },
  { code: "SG", name: "Singapore", capital: "Singapore", cities: [] },
  { code: "US", name: "United States", capital: "Washington, D.C.", cities: ["New York"] },
];
const variant = (id: string, dataGb: number | null, validityDays: number, price: number, isDefault = false) => ({ id, dataGb, validityDays, price, isDefault });
const product = (over: Partial<Product>): Product => ({
  id: over.slug ?? "p", slug: "p", name: "Plan", tagline: "", description: "", imageUrl: "/x.webp", badge: null, categoryId: "c", categorySlug: "esim", categoryName: "eSIM", isPhysical: false,
  networkProvider: null, networkType: "5G", hotspot: true, features: [], activationSteps: [], supportedDevices: [], stock: null, status: "active", isFeatured: false, sortOrder: 1, isDemo: true,
  destinations: [{ code: "JP", name: "Japan", isPrimary: true }], variants: [variant("a", 3, 7, 96_000, true), variant("b", 10, 15, 288_000), variant("c", null, 30, 720_000)], ...over,
});

describe("money", () => {
  it("multiplies whole rupiah", () => expect(totals([{ unitPrice: 96_000, quantity: 3 }])).toEqual({ subtotal: 288_000, discount: 0, total: 288_000 }));
  it("rounds a percentage discount to whole rupiah", () => expect(totals([{ unitPrice: 99_999, quantity: 1 }], 15)).toEqual({ subtotal: 99_999, discount: 15_000, total: 84_999 }));
});

describe("Midtrans", () => {
  const n = { order_id: "JM-1", status_code: "200", gross_amount: "10000.00" };
  const signature_key = createHash("sha512").update("JM-120010000.00test-key").digest("hex");
  it("accepts a correct signature", () => expect(verifySignature({ ...n, signature_key }, "test-key")).toBe(true));
  it("rejects another key, a changed amount and junk", () => {
    expect(verifySignature({ ...n, signature_key }, "other")).toBe(false);
    expect(verifySignature({ ...n, gross_amount: "1.00", signature_key }, "test-key")).toBe(false);
    expect(verifySignature({ ...n, signature_key: "x" }, "test-key")).toBe(false);
  });
  it.each([["settlement", undefined, "paid"], ["capture", "accept", "paid"], ["capture", "challenge", "challenge"], ["pending", undefined, "pending"], ["deny", undefined, "failed"], ["expire", undefined, "expired"], ["cancel", undefined, "cancelled"], ["partial_refund", undefined, null], ["made_up", undefined, null]] as const)(
    "maps %s/%s to %s", (status, fraud, expected) => expect(mapStatus(status, fraud)).toBe(expected));
});

describe("travel assistant", () => {
  it("reads the example from the brief", () => expect(parseRequirements("I'm traveling to Japan for 7 days. I use Google Maps, Instagram, and video calls.", places)).toMatchObject({ destinationCode: "JP", days: 7, usage: ["maps", "social", "calls"] }));
  it("reads groups, weeks and budget", () => expect(parseRequirements("Family of 5 to New York for two weeks, budget Rp 1.200.000", places)).toMatchObject({ destinationCode: "US", travelers: 5, days: 14, budgetIdr: 1_200_000 }));
  it("reads Indonesian", () => expect(parseRequirements("4 orang ke Jepang selama 5 hari", places)).toMatchObject({ destinationCode: "JP", travelers: 4, days: 5 }));
  it.each([["my budget is Rp 500.000", 500_000], ["budget 750000", 750_000], ["500k for 7 days", 500_000], ["500 ribu", 500_000], ["1,5 juta untuk 4 orang", 1_500_000], ["IDR 2 million", 2_000_000], ["10 GB for 30 days", null], ["5 people, 2 weeks", null]])(
    "reads a rupiah budget from %s", (text, amount) => expect(parseRequirements(text, places).budgetIdr).toBe(amount));
  it("keeps earlier answers", () => {
    const first = parseRequirements("Japan", places);
    expect(parseRequirements("7 days", places, first)).toMatchObject({ destinationCode: "JP", days: 7 });
  });
  it("does not invent a destination", () => expect(parseRequirements("I am going to Atlantis for 3 days", places).destinationCode).toBeNull());
  it("recommends only plans on sale for the destination", () => {
    const items = [product({ slug: "jp" }), product({ slug: "sold-out", stock: 0 }), product({ slug: "sg", destinations: [{ code: "SG", name: "Singapore", isPrimary: true }] })];
    const result = recommend(items, parseRequirements("Japan for 7 days with maps", places));
    expect(result.map((r) => r.slug)).toEqual(["jp"]);
    expect(result[0]).toMatchObject({ price: 96_000, dataGb: 3, validityDays: 7 });
  });
  it("suggests one shared device for a group", () => {
    const wifi = product({ slug: "wifi", categorySlug: "pocket-wifi", stock: 10, variants: [variant("w", null, 7, 616_000, true)] });
    expect(recommend([product({ slug: "esim" }), wifi], parseRequirements("4 people Japan 7 days", places))[0]).toMatchObject({ slug: "wifi", quantity: 1, total: 616_000 });
  });
  it("estimates usage", () => {
    expect(estimateFromHours({ maps: 1.5, social: 1, calls: 0.5 }, 15)).toBe(9.7);
    expect(estimateTrip({ destinationCode: "JP", days: 7, travelers: 2, usage: [], dataGb: 12, budgetIdr: null })).toBe(12);
  });
});

describe("catalogue filters", () => {
  const list = [product({ slug: "a", isFeatured: true }), product({ slug: "b", networkType: "4G", variants: [variant("z", 20, 30, 640_000, true)] })];
  const run = (q: string) => filterProducts(list, parseFilters(new URLSearchParams(q))).map((p) => p.slug);
  it("requires data, validity and price to match on one option", () => {
    expect(run("data=medium&validity=medium")).toEqual(["a"]);
    expect(run("data=medium&maxPrice=150000")).toEqual([]);
  });
  it("filters 5G and sorts by price", () => { expect(run("5g=true")).toEqual(["a"]); expect(run("sort=price-desc")).toEqual(["b", "a"]); });
  it("ignores unknown sort values", () => expect(run("sort=constructor")).toEqual(["a", "b"]));
  it("resolves the closest validity", () => expect(resolveVariant(list[0].variants, 10, 30)?.id).toBe("b"));
});

describe("validation", () => {
  const customer = { name: "Ana", email: "ANA@example.com", phone: "+62 812 3456 7890", destination: "Japan", travelDate: "", paymentMethod: "card" };
  it("normalises input", () => expect(customerSchema.parse({ ...customer, name: " Ana  <b>Lee</b> " })).toMatchObject({ email: "ana@example.com", name: "Ana b Lee /b" }));
  it.each([[{ email: "nope" }], [{ phone: "123" }], [{ name: "  " }], [{ travelDate: "2020-01-01" }], [{ paymentMethod: "cash" }]])("rejects %j", (bad) => expect(customerSchema.safeParse({ ...customer, ...bad }).success).toBe(false));
  it("refuses a payment status in an order update", () => expect(orderUpdateSchema.safeParse({ fulfillmentStatus: "ready", paymentStatus: "paid" }).success).toBe(false));
  it("refuses unknown image hosts", () => expect(productSchema.shape.imageUrl.safeParse("https://evil.example/x.png").success).toBe(false));
});
