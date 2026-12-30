"use client";

import { useEffect, useRef, useState } from "react";
import type { Theme } from "@/lib/use-theme";
import { createPin } from "./pin";
import type { MapProps } from "./places-map";

/** Only the parts of the Maps JavaScript API used here. */
type LatLng = { lat: number; lng: number };
type GMap = {
  getCenter(): { toJSON(): LatLng };
  addListener(event: string, handler: () => void): void;
  fitBounds(bounds: unknown, padding: number): void;
  panTo(at: LatLng): void;
};
type GMarker = { map: GMap | null; zIndex: number; addListener(event: string, handler: () => void): void };
type Libraries = {
  maps: { Map: new (el: HTMLElement, options: object) => GMap };
  marker: { AdvancedMarkerElement: new (options: object) => GMarker };
  core: { LatLngBounds: new () => { extend(at: LatLng): void } };
};
type GoogleGlobal = { maps: { importLibrary<K extends keyof Libraries>(name: K): Promise<Libraries[K]> } };

/** Google reports a refused key or a used-up limit through one global function, not an error. */
const REFUSED = "google-maps-refused";
let refused = false;

let loading: Promise<GoogleGlobal> | undefined;
function loadGoogle(apiKey: string): Promise<GoogleGlobal> {
  loading ??= new Promise((resolve, reject) => {
    const scope = window as unknown as Record<string, unknown>;
    scope.onGoogleMapsReady = () => resolve(scope.google as GoogleGlobal);
    scope.gm_authFailure = () => {
      refused = true;
      window.dispatchEvent(new Event(REFUSED));
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key: apiKey, v: "weekly", loading: "async", callback: "onGoogleMapsReady" })}`;
    script.onerror = () => {
      loading = undefined;
      reject(new Error("Google Maps did not load"));
    };
    document.head.append(script);
  });
  return loading;
}

function raise(marker: GMarker, active: boolean) {
  marker.zIndex = active ? 1000 : 0;
}

export default function GoogleMap({ data, selectedId, hoveredId, onSelect, onMoved, apiKey, theme }: MapProps & { apiKey: string; theme: Theme }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<GMap>(null);
  const markers = useRef(new Map<string, { marker: GMarker; el: HTMLElement; at: LatLng }>());
  const [failed, setFailed] = useState(refused);
  /** Goes up when new pins are on the map, because they arrive after the first render. */
  const [pinsReady, setPinsReady] = useState(0);

  useEffect(() => {
    const onRefused = () => setFailed(true);
    window.addEventListener(REFUSED, onRefused);
    return () => window.removeEventListener(REFUSED, onRefused);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const created: GMarker[] = [];
    const pins = markers.current;
    (async () => {
      const google = await loadGoogle(apiKey);
      const [maps, marker, core] = await Promise.all([
        google.maps.importLibrary("maps"),
        google.maps.importLibrary("marker"),
        google.maps.importLibrary("core"),
      ]);
      if (cancelled || !container.current) return;
      const { lat, lng } = data.location;
      // One map instance for the whole visit, because every new map counts towards the daily limit.
      if (!map.current) {
        const created = new maps.Map(container.current, { center: { lat, lng }, zoom: 14, mapId: "DEMO_MAP_ID", colorScheme: theme.toUpperCase(), gestureHandling: "greedy", streetViewControl: false, mapTypeControl: false });
        created.addListener("dragend", () => onMoved(created.getCenter().toJSON()));
        map.current = created;
      }
      const bounds = new core.LatLngBounds();
      bounds.extend({ lat, lng });
      const you = document.createElement("div");
      you.className = "pin-you";
      created.push(new marker.AdvancedMarkerElement({ map: map.current, position: { lat, lng }, content: you, title: data.location.label }));
      data.places.forEach((place, index) => {
        const at = { lat: place.lat, lng: place.lng };
        const el = createPin(index + 1, place.name);
        const item = new marker.AdvancedMarkerElement({ map: map.current, position: at, content: el, title: place.name, gmpClickable: true });
        item.addListener("click", () => onSelect(place.id));
        created.push(item);
        pins.set(place.id, { marker: item, el, at });
        bounds.extend(at);
      });
      map.current.fitBounds(bounds, 40);
      setPinsReady((n) => n + 1);
    })().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      created.forEach((item) => (item.map = null));
      pins.clear();
    };
  }, [data, onSelect, onMoved, apiKey, theme]);

  useEffect(() => {
    for (const [id, { marker, el, at }] of markers.current) {
      const active = id === selectedId;
      el.setAttribute("data-active", String(active));
      raise(marker, active);
      if (active) map.current?.panTo(at);
    }
  }, [selectedId, pinsReady]);

  useEffect(() => {
    const pin = hoveredId ? markers.current.get(hoveredId) : undefined;
    if (!pin) return;
    pin.el.setAttribute("data-hover", "true");
    raise(pin.marker, true);
    return () => {
      pin.el.removeAttribute("data-hover");
      raise(pin.marker, pin.el.dataset.active === "true");
    };
  }, [hoveredId, pinsReady]);

  if (failed) {
    return <p className="grid h-full place-items-center bg-surface p-6 text-center text-muted">Google Maps did not load. The list still works.</p>;
  }
  return <div ref={container} className="h-full w-full" role="region" aria-label="Map of results" />;
}
