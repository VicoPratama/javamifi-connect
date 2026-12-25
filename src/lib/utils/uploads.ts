import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env, modes } from "@/config/env";
import { ApiError } from "./api";

export const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");
export const UPLOAD_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" };
const MAX_BYTES = 4 * 1024 * 1024;

/** Reads the real format from the file header. The browser-supplied type is not trusted. */
export function sniffImage(bytes: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 12) === "ftypavif") return "image/avif";
  return null;
}

/** Stores an image in Supabase Storage, or on disk in embedded mode. Caller must be an admin. */
export async function storeImage(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new ApiError(413, "FILE_TOO_LARGE", "Images can be up to 4 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) throw new ApiError(415, "UNSUPPORTED_IMAGE", "Upload a PNG, JPG, WebP or AVIF image.");
  const name = `${randomUUID()}.${UPLOAD_TYPES[type]}`;

  if (modes.auth === "supabase") {
    if (!env.SUPABASE_SECRET_KEY) throw new ApiError(503, "STORAGE_NOT_CONFIGURED", "Set SUPABASE_SECRET_KEY to enable image uploads.");
    const { createClient } = await import("@supabase/supabase-js");
    const storage = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }).storage.from("media");
    const { error } = await storage.upload(name, bytes, { contentType: type });
    if (error) throw new ApiError(502, "UPLOAD_FAILED", "Supabase Storage did not accept the image.");
    return storage.getPublicUrl(name).data.publicUrl;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), bytes);
  return `/api/media/${name}`;
}
