/**
 * Fixed-window limiter held in memory. Each server instance counts on its own,
 * so this slows down one noisy visitor but is not a hard global limit.
 * A production version would keep the counters in a shared store.
 */
const windows = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 5000;

export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    if (windows.size >= MAX_KEYS) {
      for (const [k, v] of windows) if (v.resetAt <= now) windows.delete(k);
      if (windows.size >= MAX_KEYS) windows.clear();
    }
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}

export function visitorId(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
