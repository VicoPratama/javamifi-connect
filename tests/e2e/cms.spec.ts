import AxeBuilder from "@axe-core/playwright";
import { ADMIN_STATE } from "../helpers/env";
import { buy, expect, open, test } from "./fixtures";

test.describe("access", () => {
  test("visitors are sent to the login page and the API refuses them", async ({ page, request }) => {
    await page.goto("/admin/products");
    await expect(page).toHaveURL(/\/login\?next=/);
    expect((await request.get("/api/admin/dashboard")).status()).toBe(401);
    expect((await request.post("/api/admin/products", { data: {} })).status()).toBe(401);
  });
  test("customers cannot open the CMS", async ({ page, request }) => {
    expect((await page.request.post("/api/auth/signup", { data: { name: "Customer", email: `c${Date.now()}@example.com`, password: "customer-pass-1", role: "admin" } })).status()).toBeLessThan(300);
    expect((await page.request.get("/api/admin/orders")).status()).toBe(403);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toHaveCount(0);
    expect((await request.get("/api/admin/orders", { headers: { cookie: "jm_session=forged.9999999999.sig" } })).status()).toBe(401);
  });
});

test.describe("administrator", () => {
  test.use({ storageState: ADMIN_STATE });

  test("dashboard and every section load", async ({ page }) => {
    await open(page, "/admin");
    await expect(page.getByTestId("revenue")).toContainText("Rp ");
    for (const name of ["Orders", "Payments", "Products", "Destinations", "Categories", "Content", "Automation"]) {
      await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name }).click();
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    }
  });
  test("product: create, sell, change price, delete", async ({ page }) => {
    const name = `E2E Plan ${Date.now()}`, slug = name.toLowerCase().replaceAll(" ", "-");
    await open(page, "/admin/products/new");
    await page.getByLabel("Name", { exact: true }).fill(name);
    await expect(page.getByLabel("Slug")).toHaveValue(slug);
    await page.getByLabel("Tagline").fill("Created by an automated test");
    await page.getByLabel("Description").fill("A plan that exists only while the test runs.");
    await page.getByLabel("Price (Rp)").fill("200000");
    await page.getByLabel("Status").selectOption("active");
    await page.getByLabel("Highlights").fill("One\nTwo");
    await page.getByLabel("Activation steps").fill("Scan");
    await page.getByLabel("Supported devices").fill("Phones");
    await page.getByLabel("Japan").check();
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page).toHaveURL(/\/admin\/products$/);
    await open(page, `/products/${slug}`);
    await expect(page.getByTestId("plan-price")).toHaveText("Rp 200.000");
    await open(page, "/admin/products");
    await page.getByRole("link", { name: `Edit ${name}` }).click();
    await page.getByLabel("Price (Rp)").fill("156000");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page).toHaveURL(/\/admin\/products$/);
    await open(page, `/products/${slug}`);
    await expect(page.getByTestId("plan-price")).toHaveText("Rp 156.000");
    await open(page, "/admin/products");
    await page.getByRole("button", { name: `Delete ${name}` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);
    expect((await page.request.get(`/api/products/${slug}`)).status()).toBe(404);
  });
  test("destination edits reach the store", async ({ page }) => {
    await open(page, "/admin/destinations");
    await page.getByRole("button", { name: "Edit Thailand" }).click();
    const headline = `Thailand, checked ${Date.now()}`;
    await page.getByRole("dialog").getByLabel("Headline").fill(headline);
    await page.getByRole("button", { name: "Save destination" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await open(page, "/destinations/th");
    await expect(page.getByText(headline).first()).toBeVisible();
  });
  test("content: FAQ and footer reach the store", async ({ page }) => {
    const question = `Is this test ${Date.now()}?`, note = `Footer note ${Date.now()}`;
    await open(page, "/admin/content");
    await page.getByRole("button", { name: "New FAQ" }).click();
    await page.getByLabel("Question").fill(question);
    await page.getByLabel("Answer").fill("Yes, it was written by an automated test.");
    await page.getByRole("button", { name: "Save FAQ" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByLabel("Note").fill(note);
    await page.getByRole("button", { name: "Save footer" }).click();
    await expect(page.getByText("Footer updated")).toBeVisible();
    await open(page, "/help");
    await expect(page.getByText(question)).toBeVisible();
    await expect(page.getByText(note)).toBeVisible();
  });
  test("categories can be added and removed", async ({ page }) => {
    await open(page, "/admin/categories");
    await page.getByRole("button", { name: "New category" }).click();
    const name = `Cat ${Date.now()}`;
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Slug").fill(name.toLowerCase().replace(" ", "-"));
    await page.getByLabel("Description").fill("Temporary");
    await page.getByRole("button", { name: "Save category" }).click();
    await page.getByRole("button", { name: `Delete ${name}` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("cell", { name })).toHaveCount(0);
  });
  test("orders: find, fulfil, and no way to fake a payment", async ({ page }) => {
    const email = `fulfil${Date.now()}@example.com`;
    await buy(page, "singapore-travel-esim", email);
    await page.getByRole("button", { name: /Approve payment/ }).click();
    const reference = (await page.getByTestId("order-reference").textContent())!;
    await open(page, `/admin/orders?search=${reference}`);
    await page.getByRole("link", { name: reference }).click();
    await expect(page.getByLabel("Payment status")).toHaveCount(0);
    await page.getByLabel("Fulfilment status").selectOption("ready");
    await page.getByRole("button", { name: "Update fulfilment" }).click();
    await expect(page.getByText("Fulfilment status updated")).toBeVisible();
    const id = page.url().split("/").pop();
    expect((await page.request.patch(`/api/admin/orders/${id}`, { data: { fulfillmentStatus: "ready", paymentStatus: "refunded" } })).status()).toBe(422);
    const tracked = await (await page.request.get(`/api/orders/track?reference=${reference}`, { headers: { "x-order-email": email } })).json();
    expect(tracked.data).toMatchObject({ paymentStatus: "paid", fulfillmentStatus: "ready" });
  });
  test("image upload accepts pictures and refuses other files", async ({ page }) => {
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    const good = await page.request.post("/api/admin/uploads", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: png } } });
    expect(good.ok(), await good.text()).toBe(true);
    expect((await page.request.get((await good.json()).data.url)).headers()["content-type"]).toContain("image/png");
    const bad = await page.request.post("/api/admin/uploads", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("<svg onload=alert(1)>") } } });
    expect(bad.status()).toBeGreaterThanOrEqual(400);
  });

  for (const path of ["", "/orders", "/payments", "/products", "/products/new", "/destinations", "/categories", "/content", "/automation"]) {
    test(`/admin${path}: widths and accessibility in both themes`, async ({ page }) => {
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await open(page, `/admin${path}`);
        for (const width of [1440, 768, 390]) {
          await page.setViewportSize({ width, height: 900 });
          await page.waitForTimeout(100);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
        }
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        expect(violations.map((v) => `${colorScheme} ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`)).toEqual([]);
        await page.setViewportSize({ width: 1440, height: 900 });
      }
    });
  }
});
