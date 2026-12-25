import { PGlite } from "@electric-sql/pglite";
import { migrate } from "@/lib/db/migrate";

/** Fresh in-memory database with the project's own migrations and seed. */
export async function freshDatabase(samples = false) {
  const pg = await PGlite.create();
  await migrate({ exec: (t) => pg.exec(t), rows: async <T,>(t: string) => (await pg.query<T>(t)).rows }, { bootstrap: true, seed: true, samples });
  return pg;
}
