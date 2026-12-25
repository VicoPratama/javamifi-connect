/**
 * Applies migrations and the demo catalogue to Supabase.
 *   npm run db:setup                 migrations + demo catalogue
 *   npm run db:setup -- --samples    also adds sample orders for the dashboard
 *   npm run db:setup -- --no-seed    migrations only
 * Safe to run again: finished steps are recorded in app_private.migrations.
 */
import postgres from "postgres";
import { migrate } from "../src/lib/db/migrate";
import { need } from "./load-env";

const flags = new Set(process.argv.slice(2));
const sql = postgres(need("DATABASE_URL"), { prepare: false, max: 1, connect_timeout: 15, onnotice: () => {} });

async function main() {
  const [{ ready }] = await sql<{ ready: boolean }[]>`select to_regclass('auth.users') is not null as ready`;
  if (!ready) throw new Error("This database has no auth.users table. DATABASE_URL must point to a Supabase project.");
  const applied = await migrate(
    { exec: (text) => sql.unsafe(text).simple(), rows: async <T,>(text: string) => [...(await sql.unsafe(text))] as T[] },
    { bootstrap: false, seed: !flags.has("--no-seed"), samples: flags.has("--samples") },
  );
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Nothing to do. The database is up to date.");
}

main()
  .catch((error) => {
    console.error("Database setup failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
