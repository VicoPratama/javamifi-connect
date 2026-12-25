import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export interface SqlRunner {
  exec(sql: string): Promise<unknown>;
  rows<T>(sql: string): Promise<T[]>;
}

const root = path.join(process.cwd(), "supabase");

async function read(file: string) {
  return readFile(path.join(root, file), "utf8");
}

/** Applies pending migrations in filename order. Each file runs in its own transaction. */
export async function migrate(db: SqlRunner, options: { bootstrap: boolean; seed: boolean; samples?: boolean }) {
  const applied: string[] = [];
  if (options.bootstrap) {
    const [{ exists }] = await db.rows<{ exists: boolean }>("select to_regclass('auth.users') is not null as exists");
    if (!exists) await db.exec(`begin; ${await read("local/bootstrap.sql")}; commit;`);
  }
  await db.exec(
    `create schema if not exists app_private;
     create table if not exists app_private.migrations (name text primary key, applied_at timestamptz not null default now());`,
  );
  const done = new Set((await db.rows<{ name: string }>("select name from app_private.migrations")).map((r) => r.name));

  const run = async (name: string, file: string) => {
    if (done.has(name)) return;
    await db.exec(`begin; ${await read(file)}
      insert into app_private.migrations (name) values ('${name}'); commit;`);
    applied.push(name);
  };

  const files = (await readdir(path.join(root, "migrations"))).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) await run(file, `migrations/${file}`);
  if (options.seed) await run("seed.sql", "seed.sql");
  if (options.samples) await run("seed-sample-orders.sql", "seed-sample-orders.sql");
  return applied;
}
