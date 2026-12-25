import { randomBytes, randomUUID } from "node:crypto";

/** Values shared by the test runner, its workers and both servers. Secrets are random for every run. */
const share = (key: string, make: () => string) => (process.env[key] ??= make());
export const run = {
  id: share("E2E_RUN_ID", () => String(Date.now())),
  adminEmail: "e2e-admin@javamifi.test",
  adminPassword: share("E2E_ADMIN_PASSWORD", () => randomBytes(12).toString("hex")),
  midtransKey: share("E2E_MIDTRANS_KEY", () => `test-only-${randomUUID()}`),
  midtransSignatureKey: share("E2E_MIDTRANS_SIGNATURE_KEY", () => `test-only-${randomUUID()}`),
  n8nUrl: share("E2E_N8N_URL", () => "http://127.0.0.1:4599/webhook"),
  n8nSecret: share("E2E_N8N_SECRET", () => randomBytes(16).toString("hex")),
};
export const MAIN = "http://localhost:3100";
export const DEGRADED = "http://localhost:3101";
export const ADMIN_STATE = `.data-e2e/${run.id}/admin.json`;
export const usesN8nStub = run.n8nUrl.includes(":4599");
