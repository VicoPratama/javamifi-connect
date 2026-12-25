import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { env } from "@/config/env";

const FILE = ".data/auth-secret";
let cached: string | undefined;

/** Session signing key for local auth: AUTH_SECRET, or a generated key kept in .data (git-ignored). */
export async function authSecret(): Promise<string> {
  if (env.AUTH_SECRET) return env.AUTH_SECRET;
  if (cached) return cached;
  try {
    cached = await readFile(FILE, "utf8");
  } catch {
    cached = randomBytes(32).toString("hex");
    await mkdir(".data", { recursive: true });
    await writeFile(FILE, cached, { mode: 0o600 });
  }
  return cached;
}
