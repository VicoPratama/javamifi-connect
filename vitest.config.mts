import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/helpers/empty.ts") } },
  test: { include: ["tests/unit/**/*.test.ts"], testTimeout: 20_000, hookTimeout: 60_000 },
});
