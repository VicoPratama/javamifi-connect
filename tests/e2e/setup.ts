import { expect, test } from "@playwright/test";
import { ADMIN_STATE, run } from "../helpers/env";

test("administrator can sign in through the form", async ({ page }) => {
  await page.goto("/login?next=/admin");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email").fill(run.adminEmail);
  await page.getByLabel("Password").fill("wrong-password");
  await page.locator("form button[type=submit]").click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
  await page.getByLabel("Password").fill(run.adminPassword);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.context().storageState({ path: ADMIN_STATE });
});
