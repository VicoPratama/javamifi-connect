import { z } from "zod";
import { ApiError } from "./api";

export type IdContext = { params: Promise<{ id: string }> };

export async function idParam(context: IdContext) {
  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "That record does not exist.");
  return parsed.data;
}
