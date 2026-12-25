/** Browser helper for the app's JSON envelope. */
export class RequestError extends Error {
  constructor(message: string, readonly code: string, readonly fields: Record<string, string> = {}, readonly status = 0) {
    super(message);
  }
}

export async function api<T>(url: string, options: { method?: string; body?: unknown; headers?: Record<string, string>; signal?: AbortSignal } = {}): Promise<T> {
  const form = options.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? (options.body === undefined ? "GET" : "POST"),
      headers: { ...(options.body !== undefined && !form ? { "content-type": "application/json" } : {}), ...options.headers },
      body: form ? (options.body as FormData) : options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new RequestError("You appear to be offline. Check your connection and try again.", "NETWORK");
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || !json || json.error) {
    throw new RequestError(json?.error?.message ?? "Something went wrong. Try again.", json?.error?.code ?? "UNKNOWN", json?.error?.fields, response.status);
  }
  return json.data as T;
}

export const messageOf = (error: unknown) => (error instanceof RequestError ? error.message : "Something went wrong. Try again.");
