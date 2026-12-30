"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { relatedTopics } from "@/lib/feed/related";
import { MAX_TOPICS, parseTopics } from "@/lib/feed/topics";
import { SOURCES, type FeedResponse, type Source } from "@/lib/feed/types";
import { timeAgo } from "@/lib/time";
import { useApi } from "@/lib/use-api";
import { FeedCard } from "./feed-card";
import { SOURCE_NAMES, SourceMark, WHY_MISSING } from "./sources";
import { WhyTheseSources } from "./why-these-sources";

const START_TOPIC = "ai";
const IDEAS = ["robotics", "climate", "cricket", "startups", "space"];
const PAGE = 20;

export function FeedApp() {
  const params = useSearchParams();
  const topics = parseTopics(params.get("topics") ?? START_TOPIC);
  return <Feed topics={topics.length > 0 ? topics : [START_TOPIC]} />;
}

function setTopics(topics: string[]) {
  window.history.pushState(null, "", `?${new URLSearchParams({ topics: topics.join(",") })}`);
}

/** Topics are kept in lower case for matching. Short ones are nearly always initials, like AI or EV. */
const display = (topic: string) => (topic.length <= 2 ? topic.toUpperCase() : topic.charAt(0).toUpperCase() + topic.slice(1));

function Feed({ topics }: { topics: string[] }) {
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string>();
  const [only, setOnly] = useState<Source | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [version, setVersion] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  // New topics start a fresh feed. The text box stays, so keyboard focus is not lost.
  const topicsKey = topics.join(",");
  const [shownTopics, setShownTopics] = useState(topicsKey);
  if (shownTopics !== topicsKey) {
    setShownTopics(topicsKey);
    setDraft("");
    setHint(undefined);
    setOnly(null);
    setShown(PAGE);
  }

  const { data, error, loading } = useApi<FeedResponse>(`/api/feed?${new URLSearchParams({ topics: topics.join(",") })}`, version);

  function add(raw: string) {
    const added = parseTopics(raw).filter((t) => !topics.includes(t));
    if (added.length === 0) return setHint(raw.trim() ? "That topic is already in your feed." : "Type a topic first.");
    if (topics.length + added.length > MAX_TOPICS) return setHint(`You can follow ${MAX_TOPICS} topics at a time. Remove one first.`);
    setTopics([...topics, ...added]);
  }

  /** From a hashtag deep in the feed, so the reader goes back to the top of the new one. */
  function openTopic(raw: string) {
    const next = parseTopics(raw);
    if (next.length > 0 && next.join(",") !== topicsKey) setTopics(next);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "center" });
  }

  function filter(source: Source | null) {
    setOnly(source);
    setShown(PAGE);
  }

  const items = data?.items.filter((item) => !only || item.source === only) ?? [];
  const allFailed = data?.sources.every((s) => !s.ok) ?? false;
  const missing = data?.sources.filter((s) => !s.ok) ?? [];
  const related = useMemo(() => relatedTopics(data?.items ?? [], topics), [data, topics]);
  const checked = data?.sources.flatMap((s) => (s.ok ? [s.fetchedAt] : [])).sort()[0];
  const hasMore = items.length > shown;

  // Loads the next posts before the reader reaches the end. The button still works without it.
  const more = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!hasMore || !more.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setShown((n) => n + PAGE), { rootMargin: "800px" });
    observer.observe(more.current);
    return () => observer.disconnect();
  }, [hasMore, shown]);

  const inFeed = (source: Source) => data?.items.filter((item) => item.source === source).length;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            add(draft);
          }}
        >
          <label htmlFor="topic" className="font-semibold">Follow a topic</label>
          <div className="mt-2 flex items-center rounded-xl border border-line bg-surface pr-1 pl-3 focus-within:border-brand focus-within:ring-1 focus-within:ring-brand">
            <input
              id="topic"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setHint(undefined);
              }}
              maxLength={100}
              enterKeyHint="search"
              placeholder="Latest AI updates"
              className="h-12 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted"
            />
            <button type="submit" className="min-h-10 shrink-0 rounded-lg bg-brand px-4 font-semibold text-on-brand hover:bg-ink">Add</button>
          </div>
        </form>
        {hint && <p role="alert" className="mt-2 text-sm text-warn">{hint}</p>}

        <ul aria-label="Topics in this feed" className="mt-3 flex flex-wrap gap-2">
          {topics.map((topic) => (
            <li key={topic} className="flex min-h-10 items-center rounded-full bg-brand pl-4 font-medium text-on-brand">
              {display(topic)}
              {topics.length > 1 ? (
                <button type="button" aria-label={`Remove ${topic}`} onClick={() => setTopics(topics.filter((t) => t !== topic))} className="grid size-10 place-items-center rounded-full hover:bg-ink">
                  <Icon name="close" />
                </button>
              ) : (
                <span className="pr-4" />
              )}
            </li>
          ))}
        </ul>
        {related.length > 0 && (
          <Suggestions title="Often mentioned with it">
            {related.map((topic) => (
              <button key={topic} type="button" onClick={() => add(topic)} aria-label={`Add ${topic}`} className="flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-line bg-surface pr-4 pl-3 text-sm font-medium hover:border-brand hover:text-brand">
                <Icon name="plus" className="size-3.5" /> #{topic}
              </button>
            ))}
          </Suggestions>
        )}
        <Suggestions title="Start a new feed">
          {IDEAS.filter((idea) => !topics.includes(idea)).map((idea) => (
            <button key={idea} type="button" onClick={() => setTopics([idea])} className="min-h-10 shrink-0 pr-2 text-sm font-semibold text-brand underline-offset-4 hover:underline">{display(idea)}</button>
          ))}
        </Suggestions>

        <div role="group" aria-label="Show posts from" className="mt-4 border-y border-line py-3 no-scrollbar max-lg:-mx-4 max-lg:flex max-lg:gap-2 max-lg:overflow-x-auto max-lg:px-4">
          <SourceButton active={!only} onClick={() => filter(null)} count={data?.items.length}>All sources</SourceButton>
          {SOURCES.map((source) => (
            <SourceButton key={source} active={only === source} count={inFeed(source)} disabled={inFeed(source) === 0} onClick={() => filter(source)}>
              <SourceMark source={source} /> {SOURCE_NAMES[source]}
            </SourceButton>
          ))}
        </div>
        <button type="button" onClick={() => setVersion((n) => n + 1)} disabled={loading} className="mt-2 hidden min-h-10 items-center gap-2 font-semibold text-brand underline-offset-4 hover:underline disabled:opacity-50 lg:inline-flex">
          <Icon name="refresh" /> Refresh feed
        </button>
        <WhyTheseSources />
        <Link href="/privacy" className="hidden min-h-10 items-center text-sm text-muted underline underline-offset-4 lg:inline-flex">Terms and privacy</Link>
      </aside>

      <section aria-label="Feed" aria-busy={loading} className="max-w-2xl max-lg:mx-auto max-lg:mt-6">
        <div className="flex items-center justify-between gap-4">
          <h1 ref={heading} tabIndex={-1} className="font-display text-3xl outline-none font-semibold text-balance">Latest on {topics.map(display).join(", ")}</h1>
          <button type="button" aria-label="Refresh feed" onClick={() => setVersion((n) => n + 1)} disabled={loading} className="grid size-11 shrink-0 place-items-center rounded-full text-brand hover:bg-brand-soft disabled:opacity-50 lg:hidden">
            <Icon name="refresh" className="size-5" />
          </button>
        </div>
        <p className="mt-1 text-muted">From the last 7 days, newest first, with sources taking turns.{checked && ` Checked ${timeAgo(checked)}.`}</p>
        <p role="status" className="sr-only">{loading ? "Loading posts" : `${items.length} posts`}</p>

        {missing.length > 0 && (
          <p className="mt-4 rounded-lg bg-warn-soft px-4 py-2 text-sm text-warn">
            {missing.map((s) => `${SOURCE_NAMES[s.source]} ${s.ok ? "" : WHY_MISSING[s.reason]}.`).join(" ")}
            {data && data.items.length > 0 && " The rest of the feed is live."}
          </p>
        )}
        {error && (
          <div role="alert" className="mt-4 rounded-lg bg-warn-soft px-4 py-3 text-warn">
            <p>{error}</p>
            <button type="button" onClick={() => setVersion((n) => n + 1)} className="mt-1 min-h-10 font-semibold underline">Try again</button>
          </div>
        )}

        <div className="mt-5">
          {loading && <Placeholder />}
          {allFailed && (
            <div className="rounded-xl border border-line bg-surface p-6">
              <p>None of the sources answered. This is on our side or theirs, not your topic.</p>
              <button type="button" onClick={() => setVersion((n) => n + 1)} className="mt-1 min-h-10 font-semibold text-brand underline">Try again</button>
            </div>
          )}
          {data && !allFailed && items.length === 0 && (
            <p className="rounded-xl border border-line bg-surface p-6 text-muted">Nothing from the last 7 days matches. Try a broader topic, or a single word.</p>
          )}
          <ol className="space-y-4">
            {items.slice(0, shown).map((item, index) => (
              <li key={item.id}><FeedCard item={item} onTopic={openTopic} first={index < 2} /></li>
            ))}
          </ol>
          {hasMore && (
            <button ref={more} type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-6 h-12 w-full rounded-xl border border-line bg-surface font-semibold text-brand hover:bg-brand-soft">
              Show more
            </button>
          )}
          {data && items.length > 0 && !hasMore && (
            <p className="py-8 text-center text-muted">You are up to date. <Link href="/privacy" className="underline">Terms and privacy</Link></p>
          )}
        </div>
      </section>
    </main>
  );
}

function Suggestions({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <h2 className="text-sm text-muted">{title}</h2>
      <div className="no-scrollbar mt-1.5 flex gap-2 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 lg:flex-wrap">{children}</div>
    </div>
  );
}

function SourceButton({ active, count, children, ...props }: { active: boolean; count?: number } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 font-medium hover:bg-brand-soft disabled:opacity-45 disabled:hover:bg-transparent aria-pressed:bg-brand-soft aria-pressed:text-brand lg:w-full"
      {...props}
    >
      {children}
      {count !== undefined && <span className="ml-auto text-sm text-muted tabular-nums">{count}</span>}
    </button>
  );
}

function Placeholder() {
  return (
    <div aria-hidden className="space-y-4">
      {[0, 1].map((n) => (
        <div key={n} className="overflow-hidden rounded-xl border border-line bg-surface motion-safe:animate-pulse">
          <div className="aspect-video bg-line" />
          <div className="space-y-3 p-5">
            <div className="h-4 w-1/3 rounded bg-line" />
            <div className="h-5 w-4/5 rounded bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}
