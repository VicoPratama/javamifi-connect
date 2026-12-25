import "server-only";
import { env, modes } from "@/config/env";
import type { SqlRunner } from "./migrate";

/**
 * One SQL interface over two PostgreSQL drivers:
 *  - postgres.js → Supabase (DATABASE_URL)
 *  - PGlite      → embedded development database (no DATABASE_URL)
 *
 * Every call picks the least privilege it needs. `anon` and `user` switch to the
 * Supabase roles inside the transaction, so Row Level Security applies to
 * server-side queries as well. `service` bypasses RLS and is reserved for order,
 * payment and automation writes.
 */
export interface Tx {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}
type Work<T> = (tx: Tx) => Promise<T>;
interface Driver {
  transaction<T>(work: Work<T>): Promise<T>;
}

const store = globalThis as unknown as { __jmDriver?: Promise<Driver> };

async function createPostgresDriver(url: string): Promise<Driver> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, {
    prepare: false, // required by the Supabase transaction pooler
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  });
  return {
    transaction: (work) =>
      sql.begin((t) =>
        work({ query: async <T,>(text: string, params: unknown[] = []) => [...(await t.unsafe(text, params as never[]))] as T[] }),
      ) as unknown as Promise<never>,
  };
}

async function createEmbeddedDriver(): Promise<Driver> {
  if (env.VERCEL) {
    throw new Error("DATABASE_URL is required on Vercel. The embedded database only works on a persistent local disk.");
  }
  const [{ PGlite }, { migrate }, { ensureLocalAdmin }, { mkdir }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("./migrate"),
    import("@/lib/auth/local-admin"),
    import("node:fs/promises"),
  ]);
  await mkdir(".data", { recursive: true });
  const pg = await PGlite.create(process.env.PGLITE_DIR ?? ".data/pgdata");
  const runner: SqlRunner = {
    exec: (text) => pg.exec(text),
    rows: async <T,>(text: string) => (await pg.query<T>(text)).rows,
  };
  const applied = await migrate(runner, { bootstrap: true, seed: true, samples: env.SEED_SAMPLE_ORDERS === "true" });
  if (applied.length) console.info("[db] embedded database prepared:", applied.join(", "));
  const driver: Driver = {
    transaction: (work) =>
      pg.transaction((t) =>
        work({ query: async <T,>(text: string, params: unknown[] = []) => (await t.query<T>(text, params as never[])).rows }),
      ) as unknown as Promise<never>,
  };
  await driver.transaction((tx) => ensureLocalAdmin(tx));
  return driver;
}

function driver(): Promise<Driver> {
  store.__jmDriver ??= (
    modes.database === "postgres" ? createPostgresDriver(env.DATABASE_URL!) : createEmbeddedDriver()
  ).catch((error) => {
    store.__jmDriver = undefined; // allow a retry on the next request
    throw error;
  });
  return store.__jmDriver;
}

export const db = {
  /** Visitor privileges: published catalogue and content only. */
  async anon<T>(work: Work<T>): Promise<T> {
    return (await driver()).transaction(async (tx) => {
      await tx.query("set local role anon");
      return work(tx);
    });
  },
  /** Signed-in privileges. RLS decides between "own rows" and admin access. */
  async user<T>(userId: string, work: Work<T>): Promise<T> {
    return (await driver()).transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: userId, role: "authenticated" }),
      ]);
      await tx.query("set local role authenticated");
      return work(tx);
    });
  },
  /** Full privileges. Callers must have validated and authorised the operation. */
  async service<T>(work: Work<T>): Promise<T> {
    return (await driver()).transaction(work);
  },
};

/** Bind JSON as text so both drivers serialise it identically: `$1::text::jsonb`. */
export const json = (value: unknown) => JSON.stringify(value);
