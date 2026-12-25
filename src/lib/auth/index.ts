import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { modes } from "@/config/env";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/utils/api";
import { hashPassword, verifyPassword } from "./password";
import { authSecret } from "./secret";
import { supabaseServer } from "./supabase";

export interface Session {
  userId: string;
  email: string;
  name: string | null;
  role: "customer" | "admin";
}
export type SignUpResult = { status: "signed_in" } | { status: "confirm_email" };

const COOKIE = "jm_session";
const MAX_AGE = 60 * 60 * 12;
const INVALID = "Email or password is incorrect.";

const sign = async (payload: string) => createHmac("sha256", await authSecret()).update(payload).digest("base64url");

async function writeLocalSession(userId: string) {
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  (await cookies()).set(COOKIE, `${payload}.${await sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.APP_URL?.startsWith("https") === true,
    path: "/",
    maxAge: MAX_AGE,
  });
}

async function readLocalSession(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const [userId, expires, signature] = value.split(".");
  if (!userId || !expires || !signature) return null;
  const expected = Buffer.from(await sign(`${userId}.${expires}`));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return Number(expires) > Date.now() / 1000 ? userId : null;
}

/** The current user with their role read from the database, never from the cookie. */
export const getSession = cache(async (): Promise<Session | null> => {
  let userId: string | null = null;
  if (modes.auth === "supabase") {
    const { data } = await (await supabaseServer()).auth.getUser();
    userId = data.user?.id ?? null;
  } else if (modes.auth === "local") {
    userId = await readLocalSession();
  }
  if (!userId) return null;
  const [profile] = await db.user(userId, (tx) =>
    tx.query<{ email: string; full_name: string | null; role: Session["role"] }>(
      "select email, full_name, role from public.profiles where id = $1",
      [userId],
    ),
  );
  return profile ? { userId, email: profile.email, name: profile.full_name, role: profile.role } : null;
});

/** Guard for every admin API handler and page. */
export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  if (session.role !== "admin") throw new ApiError(403, "FORBIDDEN", "This area is for administrators.");
  return session;
}

function assertConfigured() {
  if (modes.auth === "unconfigured") {
    throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Sign-in is not configured. Set the Supabase URL and publishable key.");
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  assertConfigured();
  if (modes.auth === "supabase") {
    const { error } = await (await supabaseServer()).auth.signInWithPassword({ email, password });
    if (error) {
      throw new ApiError(401, "INVALID_CREDENTIALS", error.code === "email_not_confirmed" ? "Confirm your email first, then sign in." : INVALID);
    }
    return;
  }
  const [user] = await db.service((tx) =>
    tx.query<{ id: string; encrypted_password: string }>("select id, encrypted_password from auth.users where email = $1", [email]),
  );
  // Hash even when the user is unknown so response time does not reveal accounts.
  const valid = await verifyPassword(password, user?.encrypted_password ?? `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`);
  if (!user || !valid) throw new ApiError(401, "INVALID_CREDENTIALS", INVALID);
  await writeLocalSession(user.id);
}

export async function signUp(name: string, email: string, password: string): Promise<SignUpResult> {
  assertConfigured();
  if (modes.auth === "supabase") {
    const { data, error } = await (await supabaseServer()).auth.signUp({ email, password, options: { data: { full_name: name } } });
    if (error) throw new ApiError(400, "SIGN_UP_FAILED", error.message);
    return { status: data.session ? "signed_in" : "confirm_email" };
  }
  const hash = await hashPassword(password);
  const [user] = await db.service((tx) =>
    tx.query<{ id: string }>(
      `insert into auth.users (email, encrypted_password, raw_user_meta_data)
       values ($1, $2, jsonb_build_object('full_name', $3::text)) on conflict (email) do nothing returning id`,
      [email, hash, name],
    ),
  );
  if (!user) throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists. Sign in instead.");
  await writeLocalSession(user.id);
  return { status: "signed_in" };
}

export async function signOut() {
  if (modes.auth === "supabase") await (await supabaseServer()).auth.signOut();
  (await cookies()).delete(COOKIE);
}
