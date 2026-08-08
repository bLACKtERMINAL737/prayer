export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 30;

const MAX_TRACKED_CLIENTS = 10_000;
const hits = new Map<string, number[]>();

/**
 * Best-effort client identity. Falls back to a shared bucket when the request
 * carries no proxy headers, so unidentified traffic is still throttled.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

function prune(now: number): void {
  for (const [key, timestamps] of hits) {
    if (!timestamps.some((at) => now - at < RATE_LIMIT_WINDOW_MS)) hits.delete(key);
  }
}

/**
 * Per-process sliding window limiter. Deployments running several instances
 * need a shared store to enforce a global limit.
 */
export function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > MAX_TRACKED_CLIENTS) prune(now);
  return recent.length > RATE_LIMIT_MAX_REQUESTS;
}

export function resetRateLimits(): void {
  hits.clear();
}
