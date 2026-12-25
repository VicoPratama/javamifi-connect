import "server-only";
import { z } from "zod";

const optional = z.string().trim().transform((v) => v || undefined).optional();

const schema = z.object({
  APP_URL: optional,
  DATABASE_URL: optional,
  NEXT_PUBLIC_SUPABASE_URL: optional,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optional,
  SUPABASE_SECRET_KEY: optional,
  AUTH_SECRET: optional,
  ADMIN_EMAIL: optional,
  ADMIN_PASSWORD: optional,
  REST_COUNTRIES_API_KEY: optional,
  MIDTRANS_SERVER_KEY: optional,
  /** Signs notifications. Separate from the server key since 28 October 2026. */
  MIDTRANS_SIGNATURE_KEY: optional,
  NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: optional,
  MIDTRANS_IS_PRODUCTION: optional,
  FX_USD_IDR_FALLBACK: z.coerce.number().positive().catch(16000),
  N8N_WEBHOOK_URL: optional,
  N8N_WEBHOOK_SECRET: optional,
  ANTHROPIC_API_KEY: optional,
  SEED_SAMPLE_ORDERS: optional,
  VERCEL: optional,
});

export const env = schema.parse(process.env);

export const modes = {
  /** Hosted Supabase Postgres, or the embedded development database. */
  database: env.DATABASE_URL ? ("postgres" as const) : ("embedded" as const),
  auth:
    env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ? ("supabase" as const)
      : env.DATABASE_URL
        ? ("unconfigured" as const)
        : ("local" as const),
  /** Midtrans when a server key exists, otherwise the labelled simulator. */
  payment: env.MIDTRANS_SERVER_KEY ? ("midtrans" as const) : ("mock" as const),
  midtransProduction: env.MIDTRANS_IS_PRODUCTION === "true",
  automation: Boolean(env.N8N_WEBHOOK_URL && env.N8N_WEBHOOK_SECRET),
  ai: env.ANTHROPIC_API_KEY ? ("llm" as const) : ("rules" as const),
};

export function appUrl(): string {
  if (env.APP_URL) return env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
