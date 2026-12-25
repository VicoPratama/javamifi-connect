import type { Page } from "@playwright/test";
import { expect, open, test } from "./fixtures";

const zoom = async (page: Page) => Number(await page.getByTestId("world-map").getAttribute("data-zoom"));
async function toMap(page: Page) {
  await open(page, "/");
  await page.getByTestId("map-mount").scrollIntoViewIfNeeded();
  await page.getByTestId("world-map").scrollIntoViewIfNeeded();
}
const marker = (page: Page, code: string) => page.locator(`[data-code="${code}"]`);

test("marker opens database details and links to plans", async ({ page }) => {
  await toMap(page);
  await marker(page, "AU").click();
  const panel = page.getByTestId("map-panel");
  await expect(panel.getByRole("heading")).toHaveText("Australia");
  const { data } = await (await page.request.get("/api/destinations/AU")).json();
  const price = (data.destination ?? data).startingPrice as number;
  await expect(panel).toContainText(`Rp ${new Intl.NumberFormat("id-ID").format(price)}`);
  await panel.getByRole("link", { name: /Explore plans/ }).click();
  await expect(page).toHaveURL(/\/destinations\/au$/);
});
test("hover shows a tooltip and the keyboard selects", async ({ page }) => {
  await toMap(page);
  await marker(page, "FR").hover();
  await expect(page.getByTestId("world-map").getByText(/from Rp/i)).toBeVisible();
  await marker(page, "KR").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("map-panel").getByRole("heading")).toHaveText("South Korea");
});
test("zoom, drag, region filter and reset", async ({ page }) => {
  await toMap(page);
  const start = await zoom(page);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(() => zoom(page)).toBeGreaterThan(start);
  const box = (await page.getByTestId("world-map").boundingBox())!;
  const before = await marker(page, "JP").boundingBox();
  await page.mouse.move(box.x + box.width / 3, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 3 - 80, box.y + box.height * 0.8 - 30, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await marker(page, "JP").boundingBox())!.x - before!.x)).toBeGreaterThan(20);
  await page.getByRole("group", { name: "Filter by region" }).getByRole("button", { name: /Europe/ }).click();
  await expect(marker(page, "JP")).toHaveCount(0);
  await expect(marker(page, "FR")).toHaveCount(1);
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect(marker(page, "JP")).toHaveCount(1);
  await expect.poll(() => zoom(page)).toBeCloseTo(start, 1);
});
test("routes animate, and stay still with reduced motion", async ({ page }) => {
  await toMap(page);
  const moving = () => page.getByTestId("world-map").evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity).length);
  await expect.poll(moving).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.getByTestId("map-mount").scrollIntoViewIfNeeded();
  await page.getByTestId("world-map").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("map-routes").locator("path").first()).toBeAttached();
  expect(await moving()).toBe(0);
});
test("works by touch on a phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, baseURL: "http://localhost:3100" });
  const page = await context.newPage();
  await toMap(page);
  await marker(page, "TH").tap();
  await expect(page.getByTestId("map-panel").getByRole("heading")).toHaveText("Thailand");
  await context.close();
});
test("every region view keeps its destinations inside the frame", async ({ page }) => {
  await toMap(page);
  const { data } = await (await page.request.get("/api/destinations")).json();
  const list = (data.destinations ?? data) as { code: string; region: string }[];
  for (const region of ["Asia", "Europe", "Americas", "Oceania", "Middle East"]) {
    const codes = list.filter((d) => d.region === region).map((d) => d.code);
    expect(codes.length, region).toBeGreaterThan(0);
    await page.getByRole("button", { name: new RegExp(`^${region}`) }).click();
    await expect.poll(() => page.evaluate((all) => {
      const frame = document.querySelector('[data-testid="world-map"]')!.getBoundingClientRect();
      return all.filter((code) => {
        const box = document.querySelector(`[data-code="${code}"]`)!.getBoundingClientRect();
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        return x < frame.left || x > frame.right || y < frame.top || y > frame.bottom;
      });
    }, codes), region).toEqual([]);
  }
});
