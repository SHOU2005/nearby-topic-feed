import { failureKind, type FailureKind } from "@/lib/http";
import { geocode, isPostalCode } from "./geocode";
import { GOOGLE_RADIUS_M, searchGoogle } from "./google";
import { searchOsm } from "./osm";
import { parseQuery } from "./parse-query";
import type { Coordinates, NearbyResponse, ResolvedLocation } from "./types";

export class PlaceNotFound extends Error {}
export class NeedsLocation extends Error {}

const WHY_BACKUP: Record<FailureKind, string> = {
  not_configured: "Google Places is not set up on this server",
  rate_limited: "The free Google Places limit is used up for now",
  denied: "Google Places refused the request",
  timeout: "Google Places took too long to answer",
  unavailable: "Google Places is not responding",
};

export async function searchNearby(input: {
  q: string;
  coords?: Coordinates;
  /** True when the point is the middle of a map the visitor moved, not where they are. */
  fromMap?: boolean;
  place?: string;
  allowGoogle: boolean;
  /** Two letters, from the visitor's network. Decides which country a postal code belongs to. */
  country: string;
}): Promise<NearbyResponse> {
  const query = parseQuery(input.q);
  // A place written in the request ("cafes in Adelaide") beats the location box.
  const placeText = query.place ?? input.place;
  let location: ResolvedLocation;
  if (placeText) {
    const found = await geocode(placeText.toLowerCase(), isPostalCode(placeText) ? input.country : undefined);
    if (!found) throw new PlaceNotFound(placeText);
    location = found;
  } else if (input.coords) {
    location = { ...input.coords, label: input.fromMap ? "the middle of the map" : "your location" };
  } else {
    throw new NeedsLocation();
  }

  const notices: string[] = [];
  let why = "You have used this hour's share of Google searches on this prototype";
  if (input.allowGoogle) {
    try {
      const places = await searchGoogle(query, location);
      return { provider: "google", location, searchedFor: query.subject, openNow: query.openNow, radiusKm: GOOGLE_RADIUS_M / 1000, places, notices };
    } catch (error) {
      const reason = failureKind(error);
      why = WHY_BACKUP[reason];
      if (reason !== "not_configured") console.warn("Google Places failed:", reason);
    }
  }

  const { places, radiusM } = await searchOsm(query, location);
  notices.push(`${why}, so these come from OpenStreetMap. Some businesses may be missing.`);
  if (query.openNow) notices.push("OpenStreetMap cannot confirm what is open right now. Check the hours before you go.");
  return { provider: "osm", location, searchedFor: query.subject, openNow: query.openNow, radiusKm: radiusM / 1000, places, notices };
}
