import type { FailureKind } from "@/lib/http";
import type { Source } from "@/lib/feed/types";

export const SOURCE_NAMES: Record<Source, string> = {
  youtube: "YouTube",
  mastodon: "Mastodon",
  bluesky: "Bluesky",
  hackernews: "Hacker News",
};

export const WHY_MISSING: Record<FailureKind, string> = {
  not_configured: "is not set up on this server",
  rate_limited: "is at its limit for now, so try it again in an hour",
  denied: "refused the request",
  timeout: "took too long to answer",
  unavailable: "is not responding",
};

export function SourceMark({ source }: { source: Source }) {
  if (source === "youtube") {
    return (
      <svg aria-hidden viewBox="0 0 28 20" className="h-4 w-auto">
        <rect width="28" height="20" rx="5" fill="#f03" />
        <path d="M11 5.8v8.4l7.3-4.2z" fill="#fff" />
      </svg>
    );
  }
  const look = { mastodon: ["#563acc", "M"], bluesky: ["#0a6cff", "B"], hackernews: ["#d9480f", "Y"] }[source];
  return (
    <span aria-hidden className="grid size-4 place-items-center rounded text-[10px] font-bold text-white" style={{ background: look[0] }}>
      {look[1]}
    </span>
  );
}
