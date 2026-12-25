import { randomInt, randomUUID } from "node:crypto";
import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";

/** Every test is its own client for rate limiting, and fails on browser errors or broken images. */
export const test = base.extend<{ problems: string[] }>({
  extraHTTPHeaders: async ({}, provide) => provide({ "x-forwarded-for": `10.${randomInt(255)}.${randomInt(255)}.${randomInt(255)}` }),
  problems: [async ({ page }, provide) => {
    const problems: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") problems.push(`console: ${m.text()} ${m.location().url}`); });
    page.on("pageerror", (e) => problems.push(`error: ${e.message}`));
    page.on("response", (r) => { if (r.status() >= 400 && r.request().resourceType() === "image") problems.push(`image ${r.status()}: ${r.url()}`); });
    await provide(problems);
    expect(problems, "browser errors").toEqual([]);
  }, { auto: true }],
});
export { expect };

/** Waits until React has attached its handlers. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export async function buy(page: Page, slug = "japan-travel-esim", email = "traveler@example.com") {
  await open(page, `/products/${slug}`);
  await page.getByRole("button", { name: "Add to Cart" }).click();
  await expect(page.getByTestId("cart-count")).toHaveText("1");
  await open(page, "/checkout");
  await page.getByLabel("Full name").fill("Test Traveler");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Phone or WhatsApp").fill("+62 812 3456 7890");
  await page.getByRole("button", { name: /Place order/ }).click();
}

export async function orderByApi(request: APIRequestContext, origin = "", slug = "japan-travel-esim") {
  const { data: product } = await (await request.get(`${origin}/api/products/${slug}`)).json();
  const variant = product.variants.find((v: { isDefault: boolean }) => v.isDefault);
  const response = await request.post(`${origin}/api/orders`, { data: { name: "Api Traveler", email: "api@example.com", phone: "+6281234567890", destination: "Japan", travelDate: "", paymentMethod: "card", lines: [{ variantId: variant.id, quantity: 1 }], coupon: null, expectedTotal: variant.price, idempotencyKey: randomUUID() } });
  expect(response.status(), await response.text()).toBe(201);
  return { ...(await response.json()).data, total: variant.price } as { reference: string; token: string; total: number };
}
