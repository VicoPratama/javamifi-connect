import { mkdirSync, rmSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (!process.env.E2E_RUN_ID) rmSync(".data-e2e", { recursive: true, force: true }); // databases of earlier runs
import { DEGRADED, MAIN, run, usesN8nStub } from "./tests/helpers/env";
mkdirSync(`.data-e2e/${run.id}`, { recursive: true });

// Empty values switch off anything set in .env.local, so tests never touch a hosted service.
const base = {
  DATABASE_URL: "", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "", SUPABASE_SECRET_KEY: "", ANTHROPIC_API_KEY: "", REST_COUNTRIES_API_KEY: "",
  MIDTRANS_IS_PRODUCTION: "false", AUTH_SECRET: `e2e-${run.id}`, ADMIN_EMAIL: run.adminEmail, ADMIN_PASSWORD: run.adminPassword, SEED_SAMPLE_ORDERS: "true", N8N_WEBHOOK_SECRET: run.n8nSecret,
};
const web = (port: number, env: Record<string, string>) => ({
  command: `npx next start -p ${port}`, url: `http://localhost:${port}/api/products`, timeout: 90_000, reuseExistingServer: false,
  env: { ...base, APP_URL: `http://localhost:${port}`, PGLITE_DIR: `.data-e2e/${run.id}/${port}`, ...env },
});

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: Number(process.env.E2E_WORKERS ?? 3),
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: MAIN, trace: "retain-on-failure", screenshot: "only-on-failure", channel: "chrome", ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
  projects: [
    { name: "setup", testMatch: /setup\.ts/ },
    { name: "store", testMatch: /(customer|map|quality)\.spec\.ts/ },
    { name: "admin", testMatch: /cms\.spec\.ts/, dependencies: ["setup"] },
    { name: "integrations", testMatch: /integrations\.spec\.ts/, dependencies: ["setup"] },
  ],
  webServer: [
    web(3100, { MIDTRANS_SERVER_KEY: "", MIDTRANS_SIGNATURE_KEY: "", N8N_WEBHOOK_URL: run.n8nUrl, COUNTRIES_API_DISABLED: "" }),
    // Second store with every integration broken on purpose.
    web(Number(new URL(DEGRADED).port), { MIDTRANS_SERVER_KEY: run.midtransKey, MIDTRANS_SIGNATURE_KEY: run.midtransSignatureKey, N8N_WEBHOOK_URL: "http://127.0.0.1:4598/webhook", COUNTRIES_API_DISABLED: "true" }),
    ...(usesN8nStub ? [{ command: "node tests/helpers/n8n-stub.mjs", url: "http://127.0.0.1:4599/healthz", env: { N8N_WEBHOOK_SECRET: run.n8nSecret } }] : []),
  ],
});
