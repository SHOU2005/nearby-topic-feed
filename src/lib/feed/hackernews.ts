import { fetchJson } from "@/lib/http";
import { httpUrl, mentions } from "./text";
import type { FeedItem } from "./types";

type Hit = { objectID: string; title: string; url?: string; author: string; created_at: string; story_text?: string };

export function toItems(hits: Hit[], topics: string[]): FeedItem[] {
  return hits
    .filter((h) => topics.some((t) => mentions(h.title, t)))
    .map((h) => {
      const link = httpUrl(h.url);
      return {
        id: `hackernews:${h.objectID}`,
        source: "hackernews",
        kind: link ? "link" : "post",
        title: h.title,
        creator: { name: h.author, url: `https://news.ycombinator.com/user?id=${encodeURIComponent(h.author)}` },
        url: `https://news.ycombinator.com/item?id=${h.objectID}`,
        publishedAt: h.created_at,
        link: link ? { url: link, title: new URL(link).hostname.replace(/^www\./, "") } : undefined,
      };
    });
}

export async function fetchHackerNews(topics: string[], since: Date): Promise<FeedItem[]> {
  const perTopic = await Promise.all(
    topics.map((query) => {
      const params = new URLSearchParams({
        query,
        tags: "story",
        restrictSearchableAttributes: "title",
        numericFilters: `created_at_i>${Math.floor(since.getTime() / 1000)},points>3`,
        hitsPerPage: "30",
      });
      return fetchJson<{ hits: Hit[] }>(`https://hn.algolia.com/api/v1/search_by_date?${params}`);
    }),
  );
  return toItems(perTopic.flatMap((r) => r.hits), topics);
}
