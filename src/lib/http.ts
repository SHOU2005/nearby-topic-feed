/** Why an upstream source failed. The UI turns each kind into a plain sentence. */
export type FailureKind =
  | "timeout"
  | "rate_limited"
  | "denied"
  | "unavailable"
  | "not_configured";

export class SourceError extends Error {
  constructor(
    readonly kind: FailureKind,
    message: string,
  ) {
    super(message);
    this.name = "SourceError";
  }
}

export function failureKind(error: unknown): FailureKind {
  return error instanceof SourceError ? error.kind : "unavailable";
}

/** Public OSM services require a User-Agent that names the app. */
const USER_AGENT =
  process.env.APP_USER_AGENT ?? "nearby-topic-feed-prototype/0.1";

type Options = {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  /** Extra attempts after a network error, timeout or 5xx. Never used for 4xx. */
  retries?: number;
};

function classify(status: number, body: string): SourceError {
  // YouTube reports an exhausted quota as 403, so the status alone is not enough.
  if (status === 429 || /quotaExceeded|rateLimitExceeded|RESOURCE_EXHAUSTED/.test(body)) {
    return new SourceError("rate_limited", `HTTP ${status}`);
  }
  if (status === 400 || status === 401 || status === 403) {
    return new SourceError("denied", `HTTP ${status}`);
  }
  return new SourceError("unavailable", `HTTP ${status}`);
}

export async function fetchJson<T>(url: string, options: Options = {}): Promise<T> {
  const { method = "GET", headers, body, timeoutMs = 8000, retries = 1 } = options;
  let lastError = new SourceError("unavailable", "No attempt was made");

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        method,
        body,
        headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      if (!response.ok) {
        lastError = classify(response.status, text);
        if (response.status < 500) throw lastError;
        continue;
      }
      try {
        return JSON.parse(text) as T;
      } catch {
        // Overpass can answer 200 with an HTML error page when it is overloaded.
        lastError = new SourceError("unavailable", "Response was not JSON");
      }
    } catch (error) {
      if (error instanceof SourceError) throw error;
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      lastError = new SourceError(
        timedOut ? "timeout" : "unavailable",
        error instanceof Error ? error.message : "Network error",
      );
    }
  }
  throw lastError;
}
