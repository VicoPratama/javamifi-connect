import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, open, test } from "./fixtures";

const PAGES = ["/", "/destinations", "/destinations/jp", "/products", "/products/japan-travel-esim", "/cart", "/checkout", "/track-order", "/travel-assistant", "/login", "/help"];
const WIDTHS = [1440, 1280, 768, 390, 375];

/** Scrolls through the page so lazy images load, then lists the ones that did not. */
async function brokenImages(page: Page) {
  return page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
    const images = [...document.images].filter((i) => i.offsetParent);
    for (const image of images) {
      if (image.complete && image.naturalWidth) continue;
      image.scrollIntoView();
      for (let n = 0; n < 100 && !(image.complete && image.currentSrc); n++) await new Promise((r) => setTimeout(r, 100));
    }
    return images.filter((i) => !i.naturalWidth).map((i) => i.currentSrc || i.src);
  });
}

for (const path of PAGES) {
  for (const theme of ["light", "dark"] as const) {
    test(`${path} in ${theme}: widths, images, accessibility`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.setViewportSize({ width: WIDTHS[0], height: 900 });
      await open(page, path);
      expect(await brokenImages(page)).toEqual([]);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(120);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
        if (width === 1440 || width === 390) {
          const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
          expect(violations.map((v) => `${width}px ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`)).toEqual([]);
        }
      }
    });
  }
}
test("internal links work, unknown pages return 404", async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page.locator("a[href^='/']").evaluateAll((a) => a.map((x) => x.getAttribute("href")!.split("#")[0]))) links.add(href);
  }
  expect(links.size).toBeGreaterThan(30);
  const broken: string[] = [];
  for (const href of links) { const r = await request.get(href); if (r.status() >= 400) broken.push(`${r.status()} ${href}`); }
  expect(broken).toEqual([]);
  for (const missing of ["/nope", "/destinations/zz", "/products/nope"]) expect((await request.get(missing)).status(), missing).toBe(404);
});
