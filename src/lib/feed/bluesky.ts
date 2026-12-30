import { fetchJson } from "@/lib/http";
import { httpUrl, mentions } from "./text";
import type { FeedItem } from "./types";

type Label = { val: string };
type Post = {
  uri: string;
  indexedAt: string;
  likeCount?: number;
  author: { handle: string; displayName?: string; avatar?: string; labels?: Label[] };
  record: { text: string; createdAt: string; reply?: unknown };
  labels?: Label[];
  embed?: {
    images?: { thumb: string; alt: string }[];
    thumbnail?: string;
    alt?: string;
    external?: { uri: string; title: string; thumb?: string };
  };
};

export function toItems(posts: Post[], topics: string[]): FeedItem[] {
  return posts.flatMap((p): FeedItem[] => {
    // Labels cover adult content, and "!no-unauthenticated" means the author
    // asked not to be shown to logged-out visitors. We respect both.
    const labelled = [...(p.labels ?? []), ...(p.author.labels ?? [])].length > 0;
    const about = [p.record.text, p.embed?.external?.title].join(" ");
    if (labelled || p.record.reply || !topics.some((t) => mentions(about, t))) return [];
    // On small topics even "top" posts include search spam, which nobody has liked.
    if (!p.likeCount) return [];
    // Top text-only posts are mostly jokes. Posts that carry a picture, video or link inform more.
    if (!p.embed?.images && !p.embed?.thumbnail && !p.embed?.external) return [];

    const picture = p.embed?.images?.[0];
    const image = httpUrl(picture?.thumb ?? p.embed?.thumbnail ?? p.embed?.external?.thumb);
    const link = httpUrl(p.embed?.external?.uri);
    return [
      {
        id: `bluesky:${p.uri}`,
        source: "bluesky",
        kind: p.embed?.thumbnail ? "video" : picture ? "image" : link ? "link" : "post",
        text: p.record.text,
        creator: { name: p.author.displayName || p.author.handle, url: `https://bsky.app/profile/${p.author.handle}`, avatar: httpUrl(p.author.avatar) },
        url: `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split("/").pop()}`,
        // The author's clock can be wrong or faked, so never show a time later than indexing.
        publishedAt: p.record.createdAt < p.indexedAt ? p.record.createdAt : p.indexedAt,
        image: image ? { url: image, alt: picture?.alt ?? p.embed?.alt ?? "" } : undefined,
        link: link && p.embed?.external?.title ? { url: link, title: p.embed.external.title } : undefined,
      },
    ];
  });
}

/** "latest" is flooded with ads, so we take the top posts of the recent window. */
export async function fetchBluesky(topics: string[], since: Date): Promise<FeedItem[]> {
  const perTopic = await Promise.all(
    topics.map((q) => {
      const params = new URLSearchParams({ q, sort: "top", since: since.toISOString(), lang: "en", limit: "50" });
      return fetchJson<{ posts: Post[] }>(`https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?${params}`);
    }),
  );
  return toItems(perTopic.flatMap((r) => r.posts), topics);
}
