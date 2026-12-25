import { existsSync } from "node:fs";
/** Loads .env.local for command-line scripts. Existing variables win. */
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
export function need(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`Missing ${name}. Set it in .env.local and run the command again.`);
    process.exit(1);
  }
  return value;
}
