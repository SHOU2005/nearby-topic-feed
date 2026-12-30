"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import type { FeedItem } from "@/lib/feed/types";
import { timeAgo } from "@/lib/time";
import { RichText } from "./rich-text";
import { SOURCE_NAMES, SourceMark } from "./sources";

const KIND_NAMES: Record<FeedItem["kind"], string> = { video: "Video", image: "Image", post: "Post", link: "Link" };

function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function FeedCard({ item, onTopic, first }: { item: FeedItem; onTopic: (topic: string) => void; first: boolean }) {
  const source = SOURCE_NAMES[item.source];
  // Links get a small picture beside the text. Videos and photos are the content, so they lead.
  const compact = item.kind === "link";
  const action = "inline-flex min-h-10 max-w-full items-center gap-1.5 font-semibold text-brand underline-offset-4 hover:underline";
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-surface">
      {!compact && <Media item={item} first={first} />}
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Avatar item={item} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">
              {item.creator.url ? <a href={item.creator.url} target="_blank" rel="noreferrer" className="hover:underline">{item.creator.name}</a> : item.creator.name}
            </p>
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <SourceMark source={item.source} /> {source} {KIND_NAMES[item.kind].toLowerCase()},{" "}
              <time dateTime={item.publishedAt} title={new Date(item.publishedAt).toLocaleString()}>{timeAgo(item.publishedAt)}</time>
            </p>
          </div>
        </div>
        <div className="mt-3 flex gap-4">
          <div className="min-w-0 flex-1">
            {item.title && <h2 className="font-display text-xl leading-snug font-semibold break-words">{item.title}</h2>}
            {item.text && <p className={`break-words whitespace-pre-line ${item.title ? "mt-1.5 line-clamp-2 text-muted" : "line-clamp-6 text-lg leading-relaxed"}`}><RichText text={item.text.replace(/\n\s*\n/g, "\n")} onTopic={onTopic} /></p>}
          </div>
          {compact && item.image && <Thumbnail url={item.image.url} />}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-6 text-sm">
          <a href={item.url} target="_blank" rel="noreferrer" className={action}><Icon name="external" /> View on {source}</a>
          {item.link && (
            <a href={item.link.url} target="_blank" rel="noreferrer" className={action}>
              <span className="truncate">Read: {item.link.title}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function Thumbnail({ url }: { url: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  // eslint-disable-next-line @next/next/no-img-element -- hosts are unknown in advance, so next/image cannot list them
  return <img src={url} alt="" loading="lazy" onError={() => setBroken(true)} className="size-24 shrink-0 rounded-lg bg-line object-cover sm:size-28" />;
}

function Avatar({ item }: { item: FeedItem }) {
  const [broken, setBroken] = useState(false);
  if (item.creator.avatar && !broken) {
    // eslint-disable-next-line @next/next/no-img-element -- hosts are unknown in advance, so next/image cannot list them
    return <img src={item.creator.avatar} alt="" loading="lazy" width={40} height={40} onError={() => setBroken(true)} className="size-10 shrink-0 rounded-full bg-line object-cover" />;
  }
  return <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand">{[...item.creator.name][0]?.toUpperCase()}</span>;
}

/** Pictures near the top load at once. The rest wait until they are close to the screen. */
function Media({ item, first }: { item: FeedItem; first: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);
  if (!item.image || broken) return null;

  if (playing && item.videoId) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${item.videoId}?autoplay=1&playsinline=1`}
        title={item.title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video min-h-[200px] w-full"
      />
    );
  }

  const picture = (
    // eslint-disable-next-line @next/next/no-img-element -- hosts are unknown in advance, so next/image cannot list them
    <img src={item.image.url} alt={item.image.alt} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} onError={() => setBroken(true)} className={`aspect-video w-full bg-line ${item.kind === "video" ? "object-cover" : "object-contain"}`} />
  );
  if (item.kind !== "video") return picture;

  const overlay = (
    <>
      {picture}
      <span aria-hidden className="absolute inset-0 grid place-items-center">
        <span className="grid size-14 place-items-center rounded-full bg-black/70 pl-1 text-2xl text-white">▶</span>
      </span>
      {item.durationSec && <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">{clock(item.durationSec)}</span>}
    </>
  );
  return item.videoId ? (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${item.title}`} className="relative block w-full">{overlay}</button>
  ) : (
    <a href={item.url} target="_blank" rel="noreferrer" aria-label={`Watch on ${SOURCE_NAMES[item.source]}`} className="relative block">{overlay}</a>
  );
}
