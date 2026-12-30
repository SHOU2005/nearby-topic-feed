# Nearby and Topic Feed

Two prototypes in one Next.js app. Both use live data only.

- `/nearby`: search for businesses in plain words, around your location or any area you type.
- `/feed`: one feed for up to three topics, from YouTube, Mastodon, Bluesky and Hacker News.

## Run it

Needs Node.js 24.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. It works without any keys: Nearby uses OpenStreetMap, and the feed
leaves out YouTube. The page says so when that happens.

| Key | Turns on | Free allowance |
| --- | --- | --- |
| `GOOGLE_MAPS_API_KEY` | Google Places results | Maps Demo Key: 100 requests a day per API, no billing account |
| `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` | The map for Google results | Same. Visible in the browser, so restrict it to your site |
| `YOUTUBE_API_KEY` | YouTube videos | 100 searches a day |

## How it works

```
browser -> /api/nearby -> parse request -> find area (Nominatim, then Photon)
                       -> Google Places, or OpenStreetMap if Google fails

browser -> /api/feed   -> 4 sources at the same time, each cached and allowed to fail
                       -> remove doubles, newest first, sources take turns
```

- `src/lib/nearby/search.ts` and `src/lib/feed/build-feed.ts` are the places to start reading.
- Each outside service has its own file that returns one shared shape.
- Google Places results are never cached and only appear on a Google map, as its terms require.

## Why these sources

| Source | Why | Limit to know about |
| --- | --- | --- |
| Google Places | Best coverage. OpenStreetMap had no plumbers within 10 km of Gachibowli, Google had 20 | 100 requests a day on the Demo Key |
| OpenStreetMap | Free backup that needs no key | Uneven coverage, shared public servers |
| YouTube | Most video, official API | 100 searches a day, so results are cached for an hour |
| Mastodon | Open network, no login | Hashtags only, not full text |
| Bluesky | Open network, no login | Only liked posts, because small topics attract spam |
| Hacker News | Technology and startup links | Quiet on other topics |

Not used: Instagram hashtag search needs Meta's app review, and Reddit refused requests without a login.

## Check it

```bash
npm test
npm run typecheck
npm run lint
```
