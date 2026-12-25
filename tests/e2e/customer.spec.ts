import { buy, expect, open, test } from "./fixtures";

test("full purchase: configure, coupon, checkout, pay, track", async ({ page, problems }) => {
  await open(page, "/products/japan-travel-esim");
  await page.getByRole("radio", { name: "5 GB" }).click();
  await page.getByRole("radio", { name: "30 days" }).click();
  await expect(page.getByTestId("plan-price")).toHaveText("Rp 248.000");
  await page.getByRole("button", { name: "Add to Cart" }).click();
  await open(page, "/cart");
  await expect(page.getByTestId("subtotal")).toHaveText("Rp 248.000");
  await page.getByLabel("Coupon code").fill("flyjava15");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByTestId("total")).toHaveText("Rp 210.800");
  await page.getByRole("link", { name: "Continue to checkout" }).click();
  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Full name").fill("Test Traveler");
  await page.getByLabel("Email").fill("full@example.com");
  await page.getByLabel("Phone or WhatsApp").fill("+62 812 3456 7890");
  await page.getByRole("button", { name: /Place order/ }).click();
  await page.getByRole("button", { name: /Approve payment/ }).click();
  await expect(page.getByTestId("result-title")).toHaveAttribute("data-status", "paid");
  const reference = (await page.getByTestId("order-reference").textContent())!;
  await open(page, "/track-order");
  await page.getByLabel("Order reference").fill(reference);
  await page.getByLabel("Email used at checkout").fill("someone@example.com");
  await page.getByRole("button", { name: "Track order" }).click();
  await expect(page.getByText(/no order|not find|match/i).first()).toBeVisible();
  await expect(page.getByTestId("tracking-result")).toHaveCount(0);
  // Chrome logs the deliberate 404 above as a console error. Nothing else may be there.
  expect(problems.splice(0).filter((p) => !(p.includes("status of 404") && p.includes("/api/orders/track")))).toEqual([]);
  await page.getByLabel("Email used at checkout").fill("full@example.com");
  await page.getByRole("button", { name: "Track order" }).click();
  await expect(page.getByTestId("tracking-result")).toContainText("Payment confirmed");
});
test("unknown coupon is refused", async ({ page }) => {
  await open(page, "/products/japan-travel-esim");
  await page.getByRole("button", { name: "Add to Cart" }).click();
  await open(page, "/cart");
  await page.getByLabel("Coupon code").fill("FREE100");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("This code is not valid or has expired.")).toBeVisible();
  await expect(page.getByTestId("total")).toHaveText(await page.getByTestId("subtotal").innerText());
});
test("declined payment can be tried again", async ({ page }) => {
  await buy(page);
  await page.getByRole("button", { name: /Decline payment/ }).click();
  await expect(page.getByTestId("result-title")).toHaveAttribute("data-status", "failed");
  await page.getByRole("button", { name: /again|retry/i }).or(page.getByRole("link", { name: /again|retry/i })).first().click();
  await page.getByRole("button", { name: /Approve payment/ }).click();
  await expect(page.getByTestId("result-title")).toHaveAttribute("data-status", "paid");
});
test("cart quantity, removal and persistence", async ({ page }) => {
  await open(page, "/products/singapore-travel-esim");
  await page.getByRole("button", { name: "Add to Cart" }).click();
  await open(page, "/cart");
  const unit = await page.getByTestId("subtotal").innerText();
  await page.getByTestId("cart-line").getByRole("button", { name: /increase|add one|more/i }).click();
  await expect(page.getByTestId("subtotal")).toHaveText(`Rp ${new Intl.NumberFormat("id-ID").format(Number(unit.replace(/\D/g, "")) * 2)}`);
  await page.reload();
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  await page.getByTestId("cart-line").getByRole("button", { name: /remove/i }).click();
  await expect(page.getByTestId("cart-line")).toHaveCount(0);
});
test("destination search and catalogue filters", async ({ page }) => {
  await open(page, "/destinations");
  const all = await page.getByTestId("destination-card").count();
  await page.getByRole("searchbox").or(page.getByRole("combobox")).first().fill("Osaka");
  await expect(page.getByTestId("destination-card")).toHaveCount(1);
  await expect(page.getByTestId("destination-card")).toContainText("Japan");
  expect(all).toBeGreaterThan(5);
  await open(page, "/products?category=pocket-wifi");
  const cards = page.getByTestId("product-card");
  await expect(cards.first()).toBeVisible();
  for (const text of await cards.allInnerTexts()) expect(text).toMatch(/WiFi/i);
});
test("travel assistant answers from the catalogue and says it is rule-based", async ({ page }) => {
  await open(page, "/travel-assistant");
  await page.getByRole("textbox").first().fill("I'm traveling to Japan for 7 days. I use Google Maps, Instagram, and video calls.");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("assistant-reply").last()).toHaveAttribute("data-engine", "rules");
  const card = page.getByTestId("recommendation").first();
  await expect(card).toContainText("Japan");
  await expect(card).toContainText("Rp ");
});
test("theme follows the system, then remembers the choice", async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: "dark", baseURL: "http://localhost:3100" });
  const page = await context.newPage();
  await open(page, "/");
  const dark = () => page.evaluate(() => document.documentElement.classList.contains("dark") || document.documentElement.dataset.theme === "dark");
  expect(await dark()).toBe(true);
  await page.getByRole("button", { name: "Switch between light and dark theme" }).first().click();
  expect(await dark()).toBe(false);
  await page.goto("/products", { waitUntil: "commit" });
  await page.waitForSelector("body");
  expect(await dark()).toBe(false);
  await context.close();
});
test("mobile menu navigates", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: /Destinations/ }).first().click();
  await expect(page).toHaveURL(/\/destinations$/);
});
test("homepage photos have enough pixels for the size they are drawn at", async ({ page }) => {
  await open(page, "/");
  for (const name of ["Japan, Asia", "Singapore, Asia"]) {
    const photo = page.getByRole("img", { name }).first();
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    const { file, needed } = await photo.evaluate(async (img: HTMLImageElement) => {
      const copy = new Image(); copy.src = img.currentSrc; await copy.decode();
      return { file: copy.naturalWidth, needed: Math.max(img.offsetWidth, img.offsetHeight * (copy.naturalWidth / copy.naturalHeight)) * devicePixelRatio };
    });
    expect(file, name).toBeGreaterThanOrEqual(needed * 0.97);
  }
});
test("assistant form follows the chat", async ({ page }) => {
  await open(page, "/travel-assistant");
  await page.getByRole("textbox").first().fill("4 people going to Singapore for 5 days, we want to share one connection.");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("assistant-reply").last()).toBeVisible();
  await expect(page.getByLabel("Travelers")).toHaveValue("4");
  await expect(page.getByLabel("Days")).toHaveValue("5");
});
test("trip planner prices the whole group in rupiah and opens the chosen plan", async ({ page }) => {
  await open(page, "/");
  const planner = page.getByTestId("trip-planner");
  await planner.getByLabel("Destination").selectOption("JP");
  await planner.getByLabel("Travelers").selectOption("4");
  const first = planner.getByRole("listitem").first();
  await expect(first).toContainText("Pocket WiFi");
  await expect(first).toContainText("Rp 616.000");
  await expect(first).toContainText("Rp 154.000 per person");
  await planner.getByLabel("Trip length").selectOption("30");
  await expect(planner.getByRole("listitem").first()).toContainText("eSIM");
  await planner.getByRole("listitem").first().getByRole("link").click();
  await expect(page).toHaveURL(/\/products\/japan-travel-esim\?variant=/);
});
test("the globe chooses a destination, turns by dragging and can be paused", async ({ page }) => {
  await open(page, "/");
  const globe = page.getByTestId("globe"), destination = page.getByTestId("trip-planner").getByLabel("Destination");
  await destination.selectOption("JP");
  await expect(globe.getByRole("link", { name: /Japan/ })).toBeVisible();
  await page.waitForTimeout(1800); // the turn to Japan
  await globe.getByRole("button", { name: "Pause animation" }).click();
  const thailand = globe.locator('[data-place="TH"]');
  await expect(thailand.locator("span").first()).toBeVisible();
  const before = await thailand.getAttribute("style");
  await page.waitForTimeout(300);
  expect(await thailand.getAttribute("style")).toBe(before); // paused
  const box = (await globe.boundingBox())!;
  const x = box.x + box.width * 0.62, y = box.y + box.height * 0.6;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 6 });
  await page.mouse.up();
  const left = (style: string | null) => Number(/translate\(([\d.-]+)px/.exec(style ?? "")![1]);
  const shift = left(before) - left(await thailand.getAttribute("style"));
  expect(shift).toBeGreaterThan(30); // follows the pointer, without running ahead of it
  expect(shift).toBeLessThan(110);
  await expect(destination).toHaveValue("JP"); // dragging never chooses
  await page.waitForTimeout(1200); // the spin settles
  await thailand.locator("span").first().click();
  await expect(destination).toHaveValue("TH");
  await expect(globe.getByRole("link", { name: /Thailand/ })).toBeVisible();
});
test("a question typed on the homepage reaches the assistant", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("textbox", { name: "Describe your trip" }).fill("Japan for 7 days, maps");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/travel-assistant\?q=/);
  await expect(page.getByRole("textbox").first()).toHaveValue("Japan for 7 days, maps");
});
test("a missing product keeps the dark theme", async ({ page, problems }) => {
  await page.addInitScript(() => localStorage.setItem("jm-theme", "dark"));
  for (const path of ["/", "/products/not-a-plan"]) {
    await open(page, path);
    await expect(page.locator("html")).toHaveClass(/(^| )dark( |$)/);
  }
  // The missing page itself answers 404, which the browser logs. Nothing else may appear.
  expect(problems.splice(0).filter((p) => !(p.includes("404") && p.includes("/products/not-a-plan")))).toEqual([]);
});
