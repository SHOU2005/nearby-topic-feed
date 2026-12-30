import { fetchJson } from "@/lib/http";
import { htmlToText, httpUrl, mentions, truncate } from "./text";
import type { FeedItem } from "./types";

type Status = {
  id: string;
  created_at: string;
  url: string | null;
  content: string;
  sensitive: boolean;
  spoiler_text: string;
  language: string | null;
  in_reply_to_id: string | null;
  account: { display_name: string; acct: string; url: string; avatar_static: string; bot: boolean };
  media_attachments: { type: string; preview_url: string | null; description: string | null }[];
  card: { url: string; title: string; image: string | null } | null;
};

/** Three or more posts within one fetch means the account is flooding the hashtag. */
const FLOOD = 3;

/** Posts carrying more hashtags than this are after reach, not the topic. */
const MAX_HASHTAGS = 10;
const HASHTAG = /#[\p{L}\p{N}_]+/gu;

/** True when the words themselves, not only the hashtags, are about a topic. */
function isAbout(s: Status, topics: string[]): boolean {
  const words = `${htmlToText(s.content).replace(HASHTAG, " ")} ${s.card?.title ?? ""}`;
  return topics.some((topic) => mentions(words, topic));
}

export function toItems(statuses: Status[], topics: string[]): FeedItem[] {
  const postsBy = new Map<string, number>();
  for (const s of statuses) postsBy.set(s.account.acct, (postsBy.get(s.account.acct) ?? 0) + 1);

  return statuses.flatMap((s): FeedItem[] => {
    const url = httpUrl(s.url);
    const readable = s.language === null || s.language.startsWith("en");
    if (!url || s.sensitive || s.spoiler_text || s.account.bot || s.in_reply_to_id || !readable) return [];
    if (postsBy.get(s.account.acct)! >= FLOOD && !isAbout(s, topics)) return [];
    if ((htmlToText(s.content).match(HASHTAG)?.length ?? 0) > MAX_HASHTAGS) return [];
    const media = s.media_attachments.find((m) => httpUrl(m.preview_url));
    const picture = httpUrl(media?.preview_url) ?? httpUrl(s.card?.image);
    const cardUrl = httpUrl(s.card?.url);
    return [
      {
        id: `mastodon:${url}`,
        source: "mastodon",
        kind: media ? "image" : cardUrl ? "link" : "post",
        text: truncate(htmlToText(s.content), 600),
        creator: { name: s.account.display_name || s.account.acct, url: httpUrl(s.account.url), avatar: httpUrl(s.account.avatar_static) },
        url,
        publishedAt: s.created_at,
        image: picture ? { url: picture, alt: media?.description?.slice(0, 200) ?? "" } : undefined,
        link: cardUrl && s.card?.title ? { url: cardUrl, title: s.card.title } : undefined,
      },
    ];
  });
}

/** Open API, no login. Without an account it offers hashtags only, not full-text search. */
export async function fetchMastodon(topics: string[]): Promise<FeedItem[]> {
  const perTopic = await Promise.all(
    topics.map((topic) => {
      const tag = topic.replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
      return tag
        ? fetchJson<Status[]>(`https://mastodon.social/api/v1/timelines/tag/${encodeURIComponent(tag)}?limit=40`)
        : Promise.resolve([]);
    }),
  );
  return toItems(
    perTopic.flatMap((statuses, i) => {
      // A hashtag cannot hold "+" or ".", so "C++" becomes #c. Then the words must name the topic.
      const lostSymbols = /[+.]/.test(topics[i]);
      return lostSymbols ? statuses.filter((s) => isAbout(s, [topics[i]])) : statuses;
    }),
    topics,
  );
}
