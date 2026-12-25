import "server-only";

export class ExternalApiError extends Error {}

/** JSON fetch with timeout, one retry on 429/5xx and Next.js data-cache revalidation. */
export async function fetchJson(url: string, options: { headers?: HeadersInit; timeoutMs?: number; revalidate?: number } = {}) {
  const { headers, timeoutMs = 6000, revalidate } = options;
  const host = new URL(url).host;
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { accept: "application/json", ...headers },
        signal: AbortSignal.timeout(timeoutMs),
        ...(revalidate ? { next: { revalidate } } : { cache: "no-store" as const }),
      });
    } catch (error) {
      throw new ExternalApiError(`${host} ${error instanceof Error && error.name === "TimeoutError" ? "timed out" : "is unreachable"}`);
    }
    if (response.ok) {
      try {
        return (await response.json()) as unknown;
      } catch {
        throw new ExternalApiError(`${host} returned invalid JSON`);
      }
    }
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt >= 1) throw new ExternalApiError(`${host} responded ${response.status}`);
    const wait = Math.min(Number(response.headers.get("retry-after")) || 0.5, 2);
    await new Promise((resolve) => setTimeout(resolve, wait * 1000));
  }
}
