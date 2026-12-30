import type { FeedItem } from "./types";

const PER_SOURCE = 25;
const MAX_AGE_MS = 7 * 86_400_000;
/** Stops one very active account from taking over a source. */
const PER_CREATOR = 3;

/** The same announcement is often posted from several accounts. */
const wording = (item: FeedItem) => {
  const text = (item.title ?? item.text ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 80);
  return text.length >= 40 ? text : undefined;
};

/**
 * Newest first within each source, then the sources take turns.
 * A plain sort by time would let Mastodon, which posts every minute, fill the whole feed.
 */
export function mergeFeeds(lists: FeedItem[][], now = Date.now()): FeedItem[] {
  const seen = new Set<string>();
  const queues = lists.map((items) =>
    items
      .filter((item) => {
        const time = Date.parse(item.publishedAt);
        if (Number.isNaN(time) || time > now + 60_000 || time < now - MAX_AGE_MS) return false;
        const keys = [item.id, item.link?.url, wording(item)].filter((k): k is string => Boolean(k));
        if (keys.some((k) => seen.has(k))) return false;
        keys.forEach((k) => seen.add(k));
        return true;
      })
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
      .filter((item, i, all) => all.slice(0, i).filter((other) => other.creator.name === item.creator.name).length < PER_CREATOR)
      .slice(0, PER_SOURCE),
  );

  const merged: FeedItem[] = [];
  const rounds = Math.max(0, ...queues.map((q) => q.length));
  for (let i = 0; i < rounds; i++) {
    const round = queues.flatMap((q) => q[i] ?? []);
    round.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    merged.push(...round);
  }
  return merged;
}
