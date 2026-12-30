"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { arrange, type SortBy } from "@/lib/nearby/arrange";
import type { NearbyResponse } from "@/lib/nearby/types";
import { useApi } from "@/lib/use-api";
import { useMediaQuery } from "@/lib/use-media-query";
import { Intro } from "./intro";
import { PlaceList, PlaceListPlaceholder } from "./place-list";
import { PlacesMap } from "./places-map";
import { SearchForm, type Search } from "./search-form";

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
  };
  const [retry, setRetry] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const [sortBy, setSortBy] = useState<SortBy | null>(null);
  const [openOnly, setOpenOnly] = useState(false);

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
    setSelectedId(undefined);
    if (JSON.stringify(next) === JSON.stringify(search)) setRetry((n) => n + 1);
    else writeUrl(next);
  }

  return (
    <main className="flex-1 lg:grid lg:h-[calc(100dvh-3.5rem)] lg:flex-none lg:grid-cols-[28rem_minmax(0,1fr)]">
      <div className="lg:overflow-y-auto lg:border-r lg:border-line lg:bg-white">
        <div className="px-4 py-5 lg:px-6">
          <h1 className="sr-only">Nearby</h1>
          {/* A new URL resets the text boxes, for example after pressing Back. */}
          <SearchForm key={params.toString()} search={search} lastArea={shown?.location.label} onSearch={run} />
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

          {!search.q && <div className="lg:hidden"><Intro onSearch={run} /></div>}
          {search.q && visible && !error && (
            <div className="mx-4 mb-5 h-64 overflow-hidden rounded-xl border border-line sm:h-80 lg:hidden">
              <MapSlot visible={visible} loading={loading} selectedId={selectedId} onSelect={setSelectedId} wide={false} />
            </div>
          )}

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
                <PlaceList data={visible} selectedId={selectedId} onSelect={setSelectedId} />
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

      <div className="hidden lg:block">
        {visible ? (
          <MapSlot visible={visible} loading={loading || Boolean(error)} selectedId={selectedId} onSelect={setSelectedId} wide />
        ) : (
          !loading && <Intro onSearch={run} />
        )}
      </div>
    </main>
  );
}

const WIDE = "(min-width: 64rem)";

/** Phone and desktop show the map in different places. Only the visible one is created. */
function MapSlot({ visible, loading, wide, ...rest }: {
  visible: NearbyResponse;
  loading: boolean;
  wide: boolean;
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const isWide = useMediaQuery(WIDE);
  if (isWide !== wide) return null;
  return (
    <div className={`h-full transition-opacity ${loading ? "opacity-50" : ""}`}>
      <PlacesMap data={visible} {...rest} />
    </div>
  );
}

function Toggle({ on, ...props }: { on: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className="min-h-10 rounded-full border border-line bg-white px-4 font-medium hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand"
      {...props}
    />
  );
}
