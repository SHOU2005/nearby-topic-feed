export function WhyTheseSources() {
  return (
    <details className="mt-2 text-sm">
      <summary className="flex min-h-10 cursor-pointer items-center font-semibold text-brand underline-offset-4 hover:underline">Why these sources?</summary>
      <div className="space-y-2 pb-2 text-muted">
        <p>All four offer an official way to read public posts by topic, so nothing here is scraped.</p>
        <p><b className="text-ink">YouTube</b> has the most video. Its free limit is 100 searches a day, so results are kept for an hour.</p>
        <p><b className="text-ink">Mastodon</b> and <b className="text-ink">Bluesky</b> are open social networks with public access.</p>
        <p><b className="text-ink">Hacker News</b> adds technology and startup links.</p>
        <p><b className="text-ink">Not included:</b> Instagram needs Meta to approve the app first, and Reddit refused requests without a login.</p>
        <p>By using this feed you agree to the <a className="underline" href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>.</p>
      </div>
    </details>
  );
}
