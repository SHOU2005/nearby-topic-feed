import { describe, expect, it } from "vitest";
import { toItems as fromBluesky } from "@/lib/feed/bluesky";
import { toItems as fromMastodon } from "@/lib/feed/mastodon";
import { mergeFeeds } from "@/lib/feed/merge";
import { relatedTopics } from "@/lib/feed/related";
import { htmlToText, isoDurationToSeconds, mentions, truncate } from "@/lib/feed/text";
import { parseTopics } from "@/lib/feed/topics";
import type { FeedItem, Source } from "@/lib/feed/types";
import { toItems as fromYouTube } from "@/lib/feed/youtube";
import { allow } from "@/lib/rate-limit";

const now = Date.parse("2026-12-30T12:00:00Z");
const item = (source: Source, id: string, hoursAgo: number, extra: Partial<FeedItem> = {}): FeedItem => ({
  id: `${source}:${id}`, source, kind: "post", text: id, creator: { name: `${source}-${id}` }, url: `https://example.com/${id}`,
  publishedAt: new Date(now - hoursAgo * 3_600_000).toISOString(), ...extra,
});

describe("relatedTopics", () => {
  it("needs two people, and skips current, reach and YouTube tags", () => {
    const post = (id: string, text: string, source: Source = "mastodon") => item(source, id, 1, { text });
    const items = [
      post("a", "#AI #LLM #viral"), post("b", "#llm #robots #viral"), post("c", "#Robots #LLM #2027"),
      post("d", "#alone #alone #2027"), post("e", "#gadgets", "youtube"), post("f", "#gadgets"),
    ];
    expect(relatedTopics(items, ["ai"])).toEqual(["llm", "robots"]);
  });
});

describe("parseTopics", () => {
  it.each([
    ["latest AI updates", ["ai"]],
    ["#AI #Robotics", ["ai", "robotics"]],
    ["New York", ["new york"]],
    ["video games", ["video games"]],
    ["fake news", ["fake news"]],
    ["latest news on climate", ["climate"]],
    ["climate change, solar, climate change", ["climate change", "solar"]],
    ["news", ["news"]],
    ["a1, b2, c3, d4", ["a1", "b2", "c3"]],
    [" , ", []],
  ])("%s", (raw, expected) => expect(parseTopics(raw)).toEqual(expected));
});

describe("mergeFeeds", () => {
  it("lets sources take turns", () => {
    const busy = [1, 2, 3].map((n) => item("mastodon", `m${n}`, n / 10));
    const merged = mergeFeeds([busy, [item("youtube", "y1", 20)]], now);
    expect(merged.map((i) => i.id)).toEqual(["mastodon:m1", "youtube:y1", "mastodon:m2", "mastodon:m3"]);
  });
  it("keeps one copy of a shared link", () => {
    const link = { url: "https://news.example/a", title: "A" };
    expect(mergeFeeds([[item("bluesky", "1", 1, { link })], [item("hackernews", "2", 2, { link })]], now)).toHaveLength(1);
  });
  it("drops posts older than 7 days", () =>
    expect(mergeFeeds([[item("mastodon", "old", 24 * 8), item("mastodon", "fresh", 24 * 6)]], now).map((i) => i.id)).toEqual(["mastodon:fresh"]));
  it("drops future and broken dates", () =>
    expect(mergeFeeds([[item("bluesky", "1", -5), item("bluesky", "2", 1, { publishedAt: "?" })]], now)).toEqual([]));
  it("limits one creator to three posts", () => {
    const posts = [1, 2, 3, 4, 5].map((n) => item("mastodon", `${n}`, n, { creator: { name: "Same" } }));
    expect(mergeFeeds([posts], now)).toHaveLength(3);
  });
});

describe("text helpers", () => {
  it("turns HTML into plain text", () =>
    expect(htmlToText("<p>A &amp; B<br/>c</p><p>&#39;d&#39; <script>x</script></p>")).toBe("A & B\nc\n\n'd' x"));
  it("shortens between words", () => {
    expect(truncate("one two three", 9)).toBe("one two…");
    expect(truncate("short", 9)).toBe("short");
  });
  it("reads durations", () => {
    expect(isoDurationToSeconds("PT1H2M3S")).toBe(3723);
    expect(isoDurationToSeconds("P0D")).toBe(0);
    expect(isoDurationToSeconds("nope")).toBeUndefined();
  });
  it("matches whole words only", () => {
    expect(mentions("New AI model", "ai")).toBe(true);
    expect(mentions("Air travel", "ai")).toBe(false);
  });
});

describe("source rules", () => {
  const post = {
    uri: "at://did:plc:x/app.bsky.feed.post/abc", likeCount: 4, indexedAt: "2026-12-30T10:00:00Z",
    author: { handle: "a.example" }, record: { text: "AI news", createdAt: "2027-01-05T00:00:00Z" },
    embed: { external: { uri: "https://news.example", title: "AI" } },
  };
  it("Bluesky: respects labels and corrects future dates", () => {
    expect(fromBluesky([{ ...post, author: { handle: "a.example", labels: [{ val: "!no-unauthenticated" }] } }], ["ai"])).toEqual([]);
    expect(fromBluesky([{ ...post, likeCount: 0 }], ["ai"])).toEqual([]);
    const [shown] = fromBluesky([post], ["ai"]);
    expect(shown.publishedAt).toBe(post.indexedAt);
    expect(shown.url).toBe("https://bsky.app/profile/a.example/post/abc");
  });
  it("Mastodon: skips sensitive posts and bots", () => {
    const status = {
      id: "1", created_at: "2026-12-30T10:00:00Z", url: "https://m.example/@a/1", content: "<p>AI</p>", sensitive: false, spoiler_text: "",
      language: "en", in_reply_to_id: null, media_attachments: [], card: null,
      account: { display_name: "A", acct: "a", url: "https://m.example/@a", avatar_static: "", bot: false },
    };
    const results = fromMastodon([status, { ...status, sensitive: true }, { ...status, account: { ...status.account, bot: true } }], ["ai"]);
    expect(results).toHaveLength(1);

    const tagSpam = `<p>AI ${Array.from({ length: 11 }, (_, n) => `#tag${n}`).join(" ")}</p>`;
    expect(fromMastodon([{ ...status, content: tagSpam }], ["ai"])).toEqual([]);

    const flood = (content: string) => [1, 2, 3].map((n) => ({ ...status, url: `https://m.example/@a/${n}`, content }));
    expect(fromMastodon(flood("<p>Retro game #ai</p>"), ["ai"])).toEqual([]);
    expect(fromMastodon(flood("<p>New AI model #ai</p>"), ["ai"])).toHaveLength(3);
  });
  it("YouTube: keeps on-topic English videos and never embeds where forbidden", () => {
    const video = {
      id: "v", snippet: { title: "New AI model", description: "", channelId: "c", channelTitle: "C", publishedAt: "2026-12-30T10:00:00Z", thumbnails: { high: { url: "https://i.example/v.jpg" } } },
      contentDetails: { duration: "PT58S" }, status: { embeddable: false },
    };
    const drama = { ...video, snippet: { ...video.snippet, defaultAudioLanguage: "fil" } };
    const unrelated = { ...video, snippet: { ...video.snippet, title: "Air show" } };
    expect(fromYouTube([drama, unrelated], ["ai"])).toEqual([]);
    expect(fromYouTube([video], ["ai"])[0]).toMatchObject({ videoId: undefined, durationSec: 58, url: "https://www.youtube.com/watch?v=v" });
  });
});

describe("rate limit", () => {
  it("blocks after the limit and resets", () => {
    const hits = [0, 1, 2].map(() => allow("k", 2, 1000, 0));
    expect(hits).toEqual([true, true, false]);
    expect(allow("k", 2, 1000, 1001)).toBe(true);
  });
});
