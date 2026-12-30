import type { FeedItem } from "./types";

/** Tags people add for reach. They say nothing about the subject. */
const REACH_TAGS = new Set(["shorts", "viral", "trending", "fyp", "news", "video", "new", "follow"]);

/**
 * Hashtags used by at least two different people in this feed, most used first.
 * YouTube is left out: its terms limit what may be worked out from its data.
 */
export function relatedTopics(items: FeedItem[], topics: string[], max = 6): string[] {
  const current = new Set(topics.map((t) => t.replace(/\s/g, "")));
  const people = new Map<string, Set<string>>();
  for (const item of items) {
    if (item.source === "youtube") continue;
    for (const [, raw] of (item.text ?? "").matchAll(/#([\p{L}\p{N}_]+)/gu)) {
      const tag = raw.toLowerCase();
      if (tag.length < 2 || /^\d+$/.test(tag) || REACH_TAGS.has(tag) || current.has(tag)) continue;
      people.set(tag, (people.get(tag) ?? new Set()).add(item.creator.url ?? item.creator.name));
    }
  }
  return [...people]
    .filter(([, who]) => who.size >= 2)
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, max)
    .map(([tag]) => tag);
}
