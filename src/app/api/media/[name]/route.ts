import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR, UPLOAD_TYPES } from "@/lib/utils/uploads";

/** Serves images uploaded in embedded mode. Hosted deployments use Supabase Storage URLs. */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[0-9a-f-]{36}\.(png|jpg|webp|avif)$/.exec(name);
  if (!match) return new Response("Not found", { status: 404 });
  try {
    const file = await readFile(path.join(UPLOAD_DIR, name));
    const type = Object.entries(UPLOAD_TYPES).find(([, ext]) => ext === match[1])![0];
    return new Response(new Uint8Array(file), { headers: { "content-type": type, "cache-control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
