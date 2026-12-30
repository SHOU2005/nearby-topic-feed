import type { FailureKind } from "@/lib/http";

export const SOURCES = ["youtube", "mastodon", "bluesky", "hackernews"] as const;
export type Source = (typeof SOURCES)[number];

export type FeedItem = {
  id: string;
  source: Source;
  kind: "video" | "image" | "post" | "link";
  title?: string;
  text?: string;
  creator: { name: string; url?: string; avatar?: string };
  /** The original post on its own platform. */
  url: string;
  publishedAt: string;
  image?: { url: string; alt: string };
  /** YouTube only: lets the card play the video in place. */
  videoId?: string;
  durationSec?: number;
  /** An article or page the post points to. */
  link?: { url: string; title: string };
};

export type SourceStatus =
  | { source: Source; ok: true; count: number; fetchedAt: string }
  | { source: Source; ok: false; reason: FailureKind };

export type FeedResponse = { topics: string[]; items: FeedItem[]; sources: SourceStatus[] };
export type FeedError = { error: "bad_request" | "too_many_requests"; message: string };
