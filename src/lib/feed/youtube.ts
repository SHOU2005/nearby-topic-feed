import { fetchJson, SourceError } from "@/lib/http";
import { isoDurationToSeconds, mentions, truncate } from "./text";
import type { FeedItem } from "./types";

type SearchResult = { items: { id: { videoId?: string } }[] };
type VideoResult = {
  items: {
    id: string;
    snippet: {
      title: string;
      description: string;
      channelId: string;
      channelTitle: string;
      publishedAt: string;
      liveBroadcastContent?: string;
      defaultLanguage?: string;
      defaultAudioLanguage?: string;
      thumbnails: Record<string, { url: string } | undefined>;
    };
    contentDetails?: { duration?: string };
    status?: { embeddable?: boolean };
  }[];
};

const API = "https://www.googleapis.com/youtube/v3";

export function toItems(videos: VideoResult["items"], topics: string[]): FeedItem[] {
  return videos
    .filter(({ snippet: s }) => {
      const language = s.defaultAudioLanguage ?? s.defaultLanguage ?? "en";
      const about = `${s.title} ${s.description}`;
      return s.liveBroadcastContent !== "upcoming" && language.startsWith("en") && topics.some((t) => mentions(about, t));
    })
    .map((v) => {
      const { thumbnails: t, ...s } = v.snippet;
      const thumb = t.maxres ?? t.standard ?? t.high ?? t.medium ?? t.default;
      return {
        id: `youtube:${v.id}`,
        source: "youtube",
        kind: "video",
        title: s.title,
        text: truncate(s.description, 280) || undefined,
        creator: { name: s.channelTitle, url: `https://www.youtube.com/channel/${s.channelId}` },
        url: `https://www.youtube.com/watch?v=${v.id}`,
        publishedAt: s.publishedAt,
        image: thumb && { url: thumb.url, alt: "" },
        videoId: v.status?.embeddable === false ? undefined : v.id,
        durationSec: isoDurationToSeconds(v.contentDetails?.duration ?? "") || undefined,
      };
    });
}

/** All topics go into one search, because the free quota is 100 searches a day. */
export async function fetchYouTube(topics: string[], since: Date): Promise<FeedItem[]> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new SourceError("not_configured", "YOUTUBE_API_KEY is not set");
  const headers = { "X-Goog-Api-Key": key };

  const search = new URLSearchParams({
    part: "id",
    type: "video",
    q: topics.map((t) => (t.includes(" ") ? `"${t}"` : t)).join("|"),
    // Sorting by date returns mostly spam. Relevance within a recent window works better.
    order: "relevance",
    publishedAfter: since.toISOString(),
    maxResults: "50",
    safeSearch: "moderate",
    relevanceLanguage: "en",
  });
  const found = await fetchJson<SearchResult>(`${API}/search?${search}`, { headers, retries: 0 });
  const ids = found.items.flatMap((i) => i.id.videoId ?? []);
  if (ids.length === 0) return [];

  const details = new URLSearchParams({ part: "snippet,contentDetails,status", id: ids.join(",") });
  const { items } = await fetchJson<VideoResult>(`${API}/videos?${details}`, { headers });
  return toItems(items, topics);
}
