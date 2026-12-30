export type Coordinates = { lat: number; lng: number };

export type ResolvedLocation = Coordinates & { label: string };

export type Place = {
  id: string;
  name: string;
  category: string;
  address?: string;
  lat: number;
  lng: number;
  distanceM: number;
  phone?: string;
  website?: string;
  /** Only Google tells us this. OSM gives a text schedule instead. */
  openNow?: boolean;
  hoursText?: string;
  rating?: number;
  ratingCount?: number;
  /** Page for this listing on the source it came from. */
  sourceUrl: string;
};

export type Provider = "google" | "osm";

export type NearbyResponse = {
  provider: Provider;
  location: ResolvedLocation;
  /** What we understood the visitor to be looking for. */
  searchedFor: string;
  openNow: boolean;
  radiusKm: number;
  places: Place[];
  /** Plain sentences about anything that limits these results. */
  notices: string[];
};

export type NearbyError = {
  error: "bad_request" | "place_not_found" | "needs_location" | "too_many_requests" | "sources_down";
  message: string;
};
