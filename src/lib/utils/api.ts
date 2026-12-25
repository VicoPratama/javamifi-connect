import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const ok = <T,>(data: T, status = 200) => NextResponse.json({ data, error: null }, { status });

export function fail(error: unknown, context: string) {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
    error = new ApiError(422, "VALIDATION_FAILED", "Check the highlighted fields.", fields);
  }
  if (error instanceof ApiError) {
    const { code, message, fields } = error;
    return NextResponse.json({ data: null, error: { code, message, fields } }, { status: error.status });
  }
  // Log the failure without request bodies: they can contain personal data.
  console.error(`[api] ${context}`, error instanceof Error ? error.message : "unknown error");
  return NextResponse.json(
    { data: null, error: { code: "INTERNAL_ERROR", message: "Something went wrong on our side. Try again in a moment." } },
    { status: 500 },
  );
}

/** Wraps a route handler with uniform error handling. */
export function route<C>(name: string, handler: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return fail(error, name);
    }
  };
}

export async function body<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "The request body is not valid JSON.");
  }
  return schema.parse(raw);
}

/** Rejects cross-site browser writes. Requests without an Origin header are server-to-server. */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (new URL(origin).host !== host) throw new ApiError(403, "CROSS_ORIGIN", "Cross-site requests are not allowed.");
}
