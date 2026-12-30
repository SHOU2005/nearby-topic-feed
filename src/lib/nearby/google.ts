import { fetchJson, SourceError } from "@/lib/http";
import { matchCategory } from "./categories";
import { distanceM } from "./geo";
import type { ParsedQuery } from "./parse-query";
import type { Coordinates, Place } from "./types";

type GooglePlace = {
  id: string;
  displayName?: { text: string };
  primaryTypeDisplayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  googleMapsUri?: string;
  businessStatus?: string;
  nationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  currentOpeningHours?: { openNow?: boolean };
};

const BASIC = ["id", "displayName", "primaryTypeDisplayName", "formattedAddress", "location", "googleMapsUri", "businessStatus"];
const DETAILED = [...BASIC, "nationalPhoneNumber", "websiteUri", "rating", "userRatingCount", "currentOpeningHours"];

export const GOOGLE_RADIUS_M = 10_000;

export function toPlaces(results: GooglePlace[], origin: Coordinates): Place[] {
  return results.flatMap((p) => {
    if (!p.location || !p.displayName || p.businessStatus === "CLOSED_PERMANENTLY") return [];
    const at = { lat: p.location.latitude, lng: p.location.longitude };
    return [
      {
        id: p.id,
        name: p.displayName.text,
        category: p.primaryTypeDisplayName?.text ?? "Business",
        address: p.formattedAddress,
        ...at,
        distanceM: distanceM(origin, at),
        phone: p.nationalPhoneNumber,
        website: p.websiteUri,
        openNow: p.currentOpeningHours?.openNow,
        rating: p.rating,
        ratingCount: p.userRatingCount,
        sourceUrl: p.googleMapsUri ?? `https://www.google.com/maps/search/?api=1&query=${at.lat},${at.lng}&query_place_id=${p.id}`,
      },
    ];
  });
}

/**
 * One Text Search call per search, because the free key allows about 100 a day.
 * The circle matters: with a rectangle, DISTANCE ranking missed the closest places
 * (nearest pharmacy 4.8 km away instead of 0.8 km when measured in Gachibowli).
 * A circle is only a preference to Google, so anything beyond the radius is removed here.
 * Google's terms do not allow storing these results, so nothing here is cached.
 */
export async function searchGoogle(query: ParsedQuery, origin: Coordinates): Promise<Place[]> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new SourceError("not_configured", "GOOGLE_MAPS_API_KEY is not set");

  const call = (textQuery: string, fields: string[]) =>
    fetchJson<{ places?: GooglePlace[] }>("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      retries: 0,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": fields.map((f) => `places.${f}`).join(","),
      },
      body: JSON.stringify({
        textQuery,
        pageSize: 20,
        rankPreference: query.wantsBest ? "RELEVANCE" : "DISTANCE",
        locationBias: { circle: { center: { latitude: origin.lat, longitude: origin.lng }, radius: GOOGLE_RADIUS_M } },
        ...(query.openNow ? { openNow: true } : {}),
      }),
    });

  const find = async (textQuery: string) => {
    let response;
    try {
      response = await call(textQuery, DETAILED);
    } catch (error) {
      // A restricted key can refuse the richer fields. Names and locations still make a useful list.
      if (!(error instanceof SourceError) || error.kind !== "denied") throw error;
      response = await call(textQuery, BASIC);
    }
    return toPlaces(response.places ?? [], origin).filter((p) => p.distanceM <= GOOGLE_RADIUS_M);
  };

  let places = await find(query.subject);
  // Google finds nothing for "fix my leaking tap", but does for "Plumber".
  const category = places.length === 0 ? matchCategory(query.subject) : null;
  if (category) places = await find(category.label);
  return query.wantsBest ? places : places.sort((a, b) => a.distanceM - b.distanceM);
}
