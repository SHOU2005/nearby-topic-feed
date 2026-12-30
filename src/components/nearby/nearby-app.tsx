"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { arrange, type SortBy } from "@/lib/nearby/arrange";
import type { Coordinates, NearbyResponse } from "@/lib/nearby/types";
import { Icon } from "@/components/icons";
import { useApi } from "@/lib/use-api";
import { useMediaQuery } from "@/lib/use-media-query";
import { Intro } from "./intro";
import { PlaceList, PlaceListPlaceholder, PlaceRow } from "./place-list";
import { PlacesMap } from "./places-map";
import { SearchForm, type Search } from "./search-form";

const WIDE = "(min-width: 64rem)";

/** The URL holds the search, so a result can be shared, reloaded and reached with Back. */
function writeUrl(search: Search) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (value) params.set(key, value);
  window.history.pushState(null, "", params.size ? `?${params}` : window.location.pathname);
}

export function NearbyApp() {
  const params = useSearchParams();
  const search: Search = {
    q: params.get("q") ?? "",
    place: params.get("place") ?? "",
    lat: params.get("lat") ?? "",
    lng: params.get("lng") ?? "",
    from: params.get("from") ?? "",
  };
  const [retry, setRetry] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const [hoveredId, setHoveredId] = useState<string>();
  const isWide = useMediaQuery(WIDE);
  /** Phones show the list or the map. The map is first created when someone opens it. */
  const [mapOpen, setMapOpen] = useState(false);
  const [mapUsed, setMapUsed] = useState(false);
  /** Set when the visitor drags the map, until the next search. */
  const [moved, setMoved] = useState<Coordinates>();
  const [sortBy, setSortBy] = useState<SortBy | null>(null);
  const [openOnly, setOpenOnly] = useState(false);

  // Any new address, including Back and Forward, starts clean.
  const address = params.toString();
  const [shownAddress, setShownAddress] = useState(address);
  if (shownAddress !== address) {
    setShownAddress(address);
    setSelectedId(undefined);
    setHoveredId(undefined);
    setMoved(undefined);
    // "Search this area" is pressed on the map, so it stays open for the answer.
    setMapOpen(mapOpen && search.from === "map");
  }

  const url = search.q
    ? `/api/nearby?${new URLSearchParams(Object.entries(search).filter(([, value]) => value))}`
    : null;
  const { data, previous, error, loading } = useApi<NearbyResponse>(url, retry);

  // The map stays mounted between searches: each new Google map counts towards the daily limit.
  const shown = data ?? previous;
  const visible = useMemo(
    () => (shown ? { ...shown, places: arrange(shown.places, sortBy, openOnly && shown.provider === "google") } : undefined),
    [shown, sortBy, openOnly],
  );

  function run(next: Search) {
    if (JSON.stringify({ ...search, ...next, from: next.from ?? "" }) === JSON.stringify(search)) setRetry((n) => n + 1);
    else writeUrl(next);
  }

  function searchThisArea() {
    if (!moved || !shown) return;
    // The understood request, because "biryani in Gachibowli" would jump back to Gachibowli.
    const q = shown.openNow ? `${shown.searchedFor} open now` : shown.searchedFor;
    run({ q, place: "", lat: moved.lat.toFixed(4), lng: moved.lng.toFixed(4), from: "map" });
  }

  function openMap() {
    setMapUsed(true);
    setMapOpen(true);
  }

  function selectFromList(id: string) {
    setSelectedId(id);
    if (!isWide) openMap();
  }

  const mapShown = mapOpen && Boolean(visible);
  const mapMessage = error ?? (data && visible?.places.length === 0 ? "Nothing found in this area." : undefined);

  const selectedIndex = visible?.places.findIndex((p) => p.id === selectedId) ?? -1;

  return (
    <main className="flex flex-1 flex-col lg:grid lg:h-[calc(100dvh-3.5rem)] lg:flex-none lg:grid-cols-[28rem_minmax(0,1fr)]">
      <div className="lg:overflow-y-auto lg:border-r lg:border-line lg:bg-surface">
        <div className="px-4 py-5 lg:px-6">
          <h1 className="sr-only">Nearby</h1>
          <SearchForm search={search} lastArea={shown?.location.label} onSearch={run} />
        </div>

        <section aria-label="Results" aria-busy={loading}>
          <p role="status" className="sr-only">
            {loading ? "Searching" : visible && !error ? `${visible.places.length} results` : ""}
          </p>

          {error && (
            <div role="alert" className="mx-4 mb-4 rounded-lg bg-warn-soft px-4 py-3 text-warn lg:mx-6">
              <p>{error}</p>
              <button type="button" onClick={() => setRetry((n) => n + 1)} className="mt-1 min-h-10 font-semibold underline">Try again</button>
            </div>
          )}

          {!search.q && <div className="border-t border-line lg:hidden"><Intro onSearch={run} /></div>}
          {loading && <PlaceListPlaceholder />}

          {data && visible && (
            <>
              <div className="border-b border-line px-4 pb-4 lg:px-6">
                <h2 className="font-display text-xl font-semibold text-balance">
                  {visible.places.length} {visible.places.length === 1 ? "result" : "results"} for “{data.searchedFor}”
                </h2>
                <p className="text-muted">Within {data.radiusKm} km of {data.location.label}</p>
                {data.notices.map((notice) => (
                  <p key={notice} className="mt-2 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">{notice}</p>
                ))}
                {data.provider === "google" && data.places.length > 1 && (
                  <div role="group" aria-label="Sort and filter" className="mt-3 flex flex-wrap gap-2 text-sm">
                    <Toggle on={sortBy === "distance"} onClick={() => setSortBy(sortBy === "distance" ? null : "distance")}>Nearest</Toggle>
                    <Toggle on={sortBy === "rating"} onClick={() => setSortBy(sortBy === "rating" ? null : "rating")}>Highest rated</Toggle>
                    <Toggle on={openOnly} onClick={() => setOpenOnly(!openOnly)}>Open now</Toggle>
                  </div>
                )}
              </div>
              {visible.places.length > 0 ? (
                <PlaceList data={visible} selectedId={selectedId} onSelect={selectFromList} onHover={setHoveredId} />
              ) : (
                <div className="px-4 py-6 lg:px-6">
                  <p className="font-semibold">{data.places.length > 0 ? "None of these are open right now." : "Nothing found here."}</p>
                  <p className="mt-1 text-muted">{data.places.length > 0 ? "Turn off “Open now” to see them all." : "Try a simpler word, or another area."}</p>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {data && visible && visible.places.length > 0 && !mapOpen && (
        <button type="button" onClick={openMap} className="fixed bottom-5 left-1/2 z-30 flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-6 font-semibold text-paper shadow-lg lg:hidden">
          <Icon name="map" className="size-5" /> Map
        </button>
      )}

      {/* Hidden with visibility, not display, so the map keeps its size and can fit new results. */}
      <div className={`relative max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:bg-surface ${mapShown ? "" : "max-lg:invisible"}`}>
        {visible && (isWide || mapUsed) && (
          <div className={`h-full transition-opacity ${loading || error ? "opacity-50" : ""}`}>
            <PlacesMap data={visible} selectedId={selectedId} hoveredId={hoveredId} onSelect={setSelectedId} onMoved={setMoved} />
          </div>
        )}
        {moved && !loading && (
          <button type="button" onClick={searchThisArea} className="absolute top-4 left-1/2 z-10 flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-surface px-5 font-semibold text-brand shadow-lg hover:bg-brand-soft">
            <Icon name="search" /> Search this area
          </button>
        )}
        {!visible && !loading && <div className="hidden h-full lg:block"><Intro onSearch={run} /></div>}

        {mapShown && visible && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 grid justify-items-center gap-3 p-4 pb-8 lg:hidden">
            <button type="button" onClick={() => setMapOpen(false)} className="pointer-events-auto flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-semibold text-paper shadow-lg">
              <Icon name="list" className="size-5" /> List
            </button>
            {mapMessage && <p role="status" className="pointer-events-auto rounded-xl bg-surface px-5 py-3 font-semibold shadow-lg">{mapMessage}</p>}
            {selectedIndex >= 0 && (
              <ul className="pointer-events-auto w-full max-w-lg overflow-hidden rounded-2xl bg-surface shadow-lg">
                <PlaceRow
                  place={visible.places[selectedIndex]}
                  number={selectedIndex + 1}
                  sourceName={visible.provider === "google" ? "Google Maps" : "OpenStreetMap"}
                  selected={false}
                  onSelect={() => setMapOpen(false)}
                />
              </ul>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function Toggle({ on, ...props }: { on: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className="min-h-10 rounded-full border border-line bg-surface px-4 font-medium hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand"
      {...props}
    />
  );
}
