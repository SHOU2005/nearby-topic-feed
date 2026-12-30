"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Icon, Star } from "@/components/icons";
import type { NearbyResponse, Place } from "@/lib/nearby/types";

const distance = (m: number) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`);

type Props = { data: NearbyResponse; selectedId?: string; onSelect: (id: string) => void; onHover: (id?: string) => void };

export function PlaceList({ data, selectedId, onSelect, onHover }: Props) {
  return (
    <>
      <ol className="divide-y divide-line border-b border-line max-lg:bg-surface">
        {data.places.map((place, index) => (
          <PlaceRow
            key={place.id}
            place={place}
            number={index + 1}
            sourceName={data.provider === "google" ? "Google Maps" : "OpenStreetMap"}
            selected={place.id === selectedId}
            onSelect={() => onSelect(place.id)}
            onHover={(over) => onHover(over ? place.id : undefined)}
          />
        ))}
      </ol>
      <p className="px-4 py-4 text-sm text-muted lg:px-6">
        {data.provider === "google" ? (
          <>Listings from <span translate="no">Google Maps</span>. Area lookup © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></>
        ) : (
          <>Listings © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></>
        )}
        . Distances are in a straight line. <Link className="underline" href="/privacy">Terms and privacy</Link>
      </p>
    </>
  );
}

export function PlaceRow({ place, number, sourceName, selected, onSelect, onHover }: {
  place: Place;
  number: number;
  sourceName: string;
  selected: boolean;
  onSelect: () => void;
  onHover?: (over: boolean) => void;
}) {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (selected) row.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const directions = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  const button = "inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-sm font-semibold text-brand hover:border-brand";
  const action = "inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline";

  return (
    <li ref={row} onMouseEnter={() => onHover?.(true)} onMouseLeave={() => onHover?.(false)} className={selected ? "bg-brand-soft" : "hover:bg-paper"}>
      <button type="button" onClick={onSelect} aria-pressed={selected} className="flex w-full gap-3 px-4 pt-4 text-left lg:px-6">
        <span aria-hidden className="pin mt-0.5 shrink-0" data-active={selected}>{number}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-lg leading-snug font-semibold break-words">{place.name}</span>
            <span className="shrink-0 font-semibold tabular-nums">{distance(place.distanceM)}</span>
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm">
            {place.rating !== undefined && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="size-4 text-star" />
                {place.rating.toFixed(1)}
                <span className="font-normal text-muted">({(place.ratingCount ?? 0).toLocaleString("en")})</span>
              </span>
            )}
            {place.openNow !== undefined && (
              <span className={`font-semibold ${place.openNow ? "text-brand" : "text-warn"}`}>{place.openNow ? "Open now" : "Closed now"}</span>
            )}
            <span className="text-muted">{place.category}</span>
          </span>
          {place.hoursText && <span className="block text-sm text-muted">Hours: {place.hoursText}</span>}
          {place.address && <span className="mt-1 line-clamp-2 text-sm text-muted">{place.address}</span>}
        </span>
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pb-4 lg:gap-x-4 lg:pl-16">
        <a className={button} href={directions} target="_blank" rel="noreferrer"><Icon name="directions" /> Directions</a>
        {place.phone && <a className={`${button} -ml-1`} href={`tel:${place.phone.split(";")[0].replace(/[^\d+]/g, "")}`}><Icon name="phone" /> Call</a>}
        {place.website && <a className={action} href={place.website} target="_blank" rel="noreferrer">Website</a>}
        <a className={action} href={place.sourceUrl} target="_blank" rel="noreferrer">{sourceName}</a>
      </div>
    </li>
  );
}

export function PlaceListPlaceholder() {
  return (
    <div aria-hidden className="divide-y divide-line border-y border-line max-lg:bg-surface">
      {[0, 1, 2, 3, 4].map((n) => (
        <div key={n} className="flex gap-3 px-4 py-5 motion-safe:animate-pulse lg:px-6">
          <div className="size-7 rounded-full bg-line" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-2/3 rounded bg-line" />
            <div className="h-4 w-1/2 rounded bg-line" />
            <div className="h-4 w-5/6 rounded bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}
