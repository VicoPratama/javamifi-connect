/**
 * Creates the administrator in Supabase Auth from ADMIN_EMAIL and ADMIN_PASSWORD, or promotes an
 * existing account with that email. The embedded development database does this by itself.
 */
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { need } from "./load-env";

async function main() {
  const email = need("ADMIN_EMAIL").toLowerCase();
  const password = need("ADMIN_PASSWORD");
  if (password.length < 10) throw new Error("ADMIN_PASSWORD must have at least 10 characters.");
  const supabase = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SECRET_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Store Admin" } });
  if (error && error.code !== "email_exists") throw error;
  if (error) console.log("The account already exists. Its password is unchanged.");

  const sql = postgres(need("DATABASE_URL"), { prepare: false, max: 1, connect_timeout: 15 });
  try {
    const rows = await sql`update public.profiles set role = 'admin' where lower(email) = ${email} returning id`;
    if (!rows.length) throw new Error("No profile found for this account. Run npm run db:setup before creating users.");
    console.log("Administrator is ready. Log in at /login.");
  } finally {
    await sql.end();
  }
}
main().catch((error) => {
  console.error("Could not create the administrator:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
