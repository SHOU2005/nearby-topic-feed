"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { withoutPlace } from "@/lib/nearby/parse-query";

export type Search = {
  q: string;
  place: string;
  lat: string;
  lng: string;
  /** "map" when the point was picked by moving the map. */
  from?: string;
};

const QUICK = ["Pharmacies", "Cafes", "ATMs", "Plumbers"];

function geolocationMessage(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) return "Location access is blocked. Type an area instead.";
  if (error.code === error.TIMEOUT) return "Finding your location took too long. Try again or type an area.";
  return "Your device could not find its location. Type an area instead.";
}

type Props = {
  search: Search;
  /** Where the results on screen are from. Used when the box is empty, as after "biryani in Gachibowli". */
  lastArea?: string;
  onSearch: (next: Search) => void;
};

export function SearchForm({ search, lastArea, onSearch }: Props) {
  const hasCoords = Boolean(search.lat && search.lng);
  const here = search.from === "map" ? "Map area" : "Your location";
  const area = search.place || (hasCoords ? here : "");
  const [q, setQ] = useState(search.q);
  const [place, setPlace] = useState(area);
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<string>();

  // A new search, or Back, fills the boxes again. The boxes themselves stay, so focus is not lost.
  const searchKey = JSON.stringify(search);
  const [filledFrom, setFilledFrom] = useState(searchKey);
  if (filledFrom !== searchKey) {
    setFilledFrom(searchKey);
    setQ(search.q);
    setPlace(area);
    setLocating(false);
    setProblem(undefined);
  }

  /** Finding a location can take seconds. By then the text may have changed, or the page may be gone. */
  const latest = useRef({ q: search.q, searchKey, gone: false });
  useEffect(() => {
    latest.current = { q, searchKey, gone: false };
    return () => {
      latest.current.gone = true;
    };
  }, [q, searchKey]);

  function submit(text: string) {
    const where = place.trim() || (hasCoords ? here : (lastArea ?? ""));
    // "Biryani in Gachibowli" plus a newly typed area means the new area.
    const what = place.trim() && place !== area ? withoutPlace(text.trim()) : text.trim();
    if (text.trim().length < 2) return setProblem("Type what you are looking for.");
    setProblem(undefined);
    onSearch(
      where === here && hasCoords
        ? { ...search, q: what, place: "" }
        : { q: what, place: where, lat: "", lng: "" },
    );
  }

  function locate() {
    if (!("geolocation" in navigator)) return setProblem("This browser cannot share a location. Type an area instead.");
    setLocating(true);
    setProblem(undefined);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (latest.current.gone || latest.current.searchKey !== searchKey) return;
        setLocating(false);
        // Four decimals is about 11 m: accurate enough here, and less exact than the raw position.
        const lat = coords.latitude.toFixed(4);
        const lng = coords.longitude.toFixed(4);
        const what = withoutPlace(latest.current.q.trim());
        if (lat === search.lat && lng === search.lng && !search.from && what === search.q) return setPlace(here);
        onSearch({ q: what, place: "", lat, lng });
      },
      (failure) => {
        if (latest.current.gone || latest.current.searchKey !== searchKey) return;
        setLocating(false);
        setProblem(geolocationMessage(failure));
      },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(q);
        }}
      >
        <div className="divide-y divide-line rounded-xl border border-line bg-surface focus-within:border-brand focus-within:ring-1 focus-within:ring-brand">
          <div className="flex items-center gap-3 pl-3 text-muted">
            <Icon name="search" className="size-5" />
            <input
              aria-label="What do you need?"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              maxLength={120}
              enterKeyHint="search"
              placeholder="What do you need?"
              className="h-13 w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-muted"
            />
            <button type="submit" className="mr-1.5 min-h-10 shrink-0 rounded-lg bg-brand px-4 font-semibold text-on-brand hover:bg-ink">Search</button>
          </div>
          <div className="flex items-center gap-3 pl-3 text-muted">
            <Icon name="locate" className="size-5" />
            <input
              aria-label="Where?"
              id="place"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              onFocus={(event) => event.target.select()}
              maxLength={120}
              enterKeyHint="search"
              placeholder="Area or city"
              className="h-13 w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-muted"
            />
            <button type="button" onClick={locate} disabled={locating} className="mr-1 min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">
              {locating ? "Locating…" : "Use my location"}
            </button>
          </div>
        </div>
      </form>

      {problem && <p role="alert" className="mt-3 rounded-lg bg-warn-soft px-4 py-3 text-warn">{problem}</p>}

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-0.5 lg:-mx-6 lg:px-6" role="group" aria-label="Common searches">
        {QUICK.map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={search.q === label}
            onClick={() => {
              setQ(label);
              submit(label);
            }}
            className="min-h-10 shrink-0 rounded-full bg-paper px-3.5 text-sm font-medium hover:bg-brand-soft hover:text-brand aria-pressed:bg-brand aria-pressed:text-on-brand max-lg:bg-surface"
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
