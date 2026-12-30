import { cacheLife } from "next/cache";
import { failureKind, type FailureKind } from "@/lib/http";
import { fetchBluesky } from "./bluesky";
import { fetchHackerNews } from "./hackernews";
import { fetchMastodon } from "./mastodon";
import { mergeFeeds } from "./merge";
import { SOURCES, type FeedItem, type FeedResponse, type Source } from "./types";
import { fetchYouTube } from "./youtube";

const DAY_MS = 86_400_000;

const FETCHERS: Record<Source, (topics: string[], since: Date) => Promise<FeedItem[]>> = {
  youtube: fetchYouTube,
  mastodon: fetchMastodon,
  bluesky: fetchBluesky,
  hackernews: fetchHackerNews,
};

type Loaded = { ok: true; items: FeedItem[]; fetchedAt: string } | { ok: false; reason: FailureKind };

/**
 * Each source is cached on its own, so one failing source never spoils the others.
 * Failures are cached for a minute, which stops us hammering a service that is already down.
 */
async function loadSource(source: Source, topics: string[]): Promise<Loaded> {
  "use cache: remote";
  try {
    const items = await FETCHERS[source](topics, new Date(Date.now() - 7 * DAY_MS));
    // YouTube allows 100 searches a day, so its results are kept longer.
    cacheLife(source === "youtube" ? { revalidate: 3600, expire: 6 * 3600 } : { revalidate: 300, expire: 1800 });
    return { ok: true, items, fetchedAt: new Date().toISOString() };
  } catch (error) {
    cacheLife({ revalidate: 60, expire: 61 });
    const reason = failureKind(error);
    console.warn(`Feed source ${source} failed:`, reason);
    return { ok: false, reason };
  }
}

export async function buildFeed(topics: string[], allowYouTube: boolean): Promise<FeedResponse> {
  // Sorted, so "ai, robots" and "robots, ai" share one cache entry.
  const key = [...topics].sort();
  const loaded = await Promise.all(
    SOURCES.map((source): Promise<Loaded> | Loaded =>
      source === "youtube" && !allowYouTube ? { ok: false, reason: "rate_limited" } : loadSource(source, key),
    ),
  );
  return {
    topics,
    items: mergeFeeds(loaded.map((l) => (l.ok ? l.items : []))),
    sources: loaded.map((l, i) =>
      l.ok
        ? { source: SOURCES[i], ok: true, count: l.items.length, fetchedAt: l.fetchedAt }
        : { source: SOURCES[i], ok: false, reason: l.reason },
    ),
  };
}
