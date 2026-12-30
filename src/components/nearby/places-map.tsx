"use client";

import dynamic from "next/dynamic";
import type { Coordinates, NearbyResponse } from "@/lib/nearby/types";
import { useTheme } from "@/lib/use-theme";

export type MapProps = { data: NearbyResponse; selectedId?: string; hoveredId?: string; onSelect: (id: string) => void; onMoved: (centre: Coordinates) => void };

const OsmMap = dynamic(() => import("./osm-map"), { ssr: false });
const GoogleMap = dynamic(() => import("./google-map"), { ssr: false });
const BROWSER_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY;

/** Google's terms allow its places on a Google map only, so the map follows the data source. */
export function PlacesMap(props: MapProps) {
  const [theme] = useTheme();
  if (props.data.provider === "osm") return <OsmMap {...props} />;
  if (BROWSER_KEY) return <GoogleMap key={theme} {...props} theme={theme} apiKey={BROWSER_KEY} />;
  return (
    <p className="grid h-full place-items-center bg-surface p-6 text-center text-muted">
      The map is not available. Use Directions on any result to open it in Google Maps.
    </p>
  );
}
