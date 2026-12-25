import type { Tx } from "@/lib/db";
import { env } from "@/config/env";
import { hashPassword } from "./password";

/** Embedded database only: creates the administrator from ADMIN_EMAIL / ADMIN_PASSWORD once. */
export async function ensureLocalAdmin(tx: Tx) {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) return;
  const email = env.ADMIN_EMAIL.toLowerCase();
  const [existing] = await tx.query("select 1 from public.profiles where role = 'admin' limit 1");
  if (existing) return;
  if (env.ADMIN_PASSWORD.length < 10) {
    console.warn("[auth] ADMIN_PASSWORD must have at least 10 characters. Administrator not created.");
    return;
  }
  await tx.query(
    `insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1, $2, '{"full_name":"Store Admin"}')
     on conflict (email) do nothing`,
    [email, await hashPassword(env.ADMIN_PASSWORD)],
  );
  await tx.query("update public.profiles set role = 'admin' where email = $1", [email]);
  console.info("[auth] local administrator created from ADMIN_EMAIL");
}
