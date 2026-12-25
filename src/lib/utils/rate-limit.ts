import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { ApiError } from "./api";

/** Per-client limit stored in Postgres so it holds across serverless instances. */
export async function rateLimit(request: Request, bucket: string, limit: number, windowSeconds: number) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const client = createHash("sha256").update(ip).digest("hex").slice(0, 24); // no raw IPs at rest
  const [{ allowed }] = await db.service((tx) =>
    tx.query<{ allowed: boolean }>("select public.hit_rate_limit($1, $2, $3) as allowed", [`${bucket}:${client}`, limit, windowSeconds]),
  );
  if (!allowed) throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Wait a minute and try again.");
}
