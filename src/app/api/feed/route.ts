import { buildFeed } from "@/lib/feed/build-feed";
import { parseTopics } from "@/lib/feed/topics";
import type { FeedError } from "@/lib/feed/types";
import { allow, visitorId } from "@/lib/rate-limit";

const fail = (status: number, body: FeedError) => Response.json(body, { status });

export async function GET(request: Request) {
  const visitor = visitorId(request);
  const topics = parseTopics((new URL(request.url).searchParams.get("topics") ?? "").slice(0, 200));
  if (topics.length === 0) {
    return fail(400, { error: "bad_request", message: "Add at least one topic." });
  }
  if (!allow(`feed:${visitor}`, 30, 60_000)) {
    return fail(429, { error: "too_many_requests", message: "That was a lot of searches. Wait a minute and try again." });
  }
  return Response.json(await buildFeed(topics), { headers: { "Cache-Control": "no-store" } });
}
