import { cacheLife } from "next/cache";
import { fetchJson, SourceError } from "@/lib/http";
import { matchCategory } from "./categories";
import { distanceM } from "./geo";
import { BEST, type ParsedQuery } from "./parse-query";
import type { Coordinates, Place } from "./types";

type OsmElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const RADII_M = [2000, 5000, 10_000];
const ENOUGH = 5;
const MAX_RESULTS = 30;
const BUSINESS_KEYS = ["shop", "amenity", "craft", "office", "healthcare", "leisure", "tourism"];

/** Keep only letters, digits and spaces so visitor text cannot change the Overpass query. */
export const safeTerm = (text: string) =>
  text.replace(/[^\p{L}\p{M}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40);

export function buildOverpassQuery(subject: string, at: Coordinates, radiusM: number): string | null {
  const around = `(around:${radiusM},${at.lat},${at.lng})`;
  const category = matchCategory(subject);
  // Nobody maps a shop as "best", so quality words would only hide real matches.
  const term = safeTerm(subject.replace(BEST, " "));
  if (!category && term.length < 3) return null;
  const filters = category
    ? category.tags.map(([k, v]) => `nwr${around}["${k}"="${v}"];`)
    : [...BUSINESS_KEYS.map((k) => `nwr${around}["${k}"]["name"~"${term}",i];`), `nwr${around}["cuisine"~"${term.replace(/ /g, "_")}",i];`];
  return `[out:json][timeout:12];(${filters.join("")});out center tags 150;`;
}

const humanise = (value: string) => {
  const text = value.replace(/_/g, " ").split(";")[0];
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const webUrl = (value?: string) => (value && /^https?:\/\//i.test(value) ? value : undefined);

export function toPlaces(elements: OsmElement[], origin: Coordinates, categoryLabel?: string): Place[] {
  const seen = new Set<string>();
  const places = elements.flatMap((el): Place[] => {
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    const tags = el.tags ?? {};
    if (lat === undefined || lng === undefined) return [];
    const kind = BUSINESS_KEYS.map((k) => tags[k]).find(Boolean);
    const category = categoryLabel ?? (kind ? humanise(kind) : "Business");
    const name = tags["name:en"] ?? tags.name ?? tags.brand ?? tags.operator;
    // The same shop is sometimes mapped twice, as a point and as a building.
    const key = name ? `${name.toLowerCase()}|${lat.toFixed(3)}|${lng.toFixed(3)}` : `${el.type}${el.id}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
    return [
      {
        id: `${el.type}/${el.id}`,
        name: name ?? "",
        category,
        address: tags["addr:full"] ?? ([street, tags["addr:suburb"], tags["addr:city"]].filter(Boolean).join(", ") || undefined),
        lat,
        lng,
        distanceM: distanceM(origin, { lat, lng }),
        phone: tags.phone ?? tags["contact:phone"],
        website: webUrl(tags.website ?? tags["contact:website"]),
        hoursText: tags.opening_hours,
        sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
      },
    ];
  });
  places.sort((a, b) => a.distanceM - b.distanceM);
  const named = places.filter((p) => p.name);
  // Unnamed entries are real places, but only worth showing when little else exists.
  const list = named.length >= ENOUGH ? named : [...named, ...places.filter((p) => !p.name)];
  return list.slice(0, MAX_RESULTS).map((p) => (p.name ? p : { ...p, name: `${p.category} (name not listed)` }));
}

/** Success is kept for hours. Failures throw, so they are never cached. */
async function runOverpass(query: string): Promise<OsmElement[]> {
  "use cache: remote";
  cacheLife("hours");
  const deadline = Date.now() + 20_000;
  let lastError: unknown = new SourceError("timeout", "Overpass took too long");
  // Two rounds: a busy public server often recovers within a couple of seconds.
  for (const [attempt, server] of [...SERVERS, ...SERVERS].entries()) {
    if (attempt === SERVERS.length) await new Promise((done) => setTimeout(done, 2000));
    const timeoutMs = Math.min(14_000, deadline - Date.now());
    if (timeoutMs < 2000) break;
    try {
      const result = await fetchJson<{ elements: OsmElement[]; remark?: string }>(server, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }).toString(),
        timeoutMs,
        retries: 0,
      });
      // On timeout Overpass returns 200 with partial data and an explanation in "remark".
      if (result.remark?.includes("error")) throw new SourceError("timeout", result.remark);
      return result.elements;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export async function searchOsm(query: ParsedQuery, origin: Coordinates): Promise<{ places: Place[]; radiusM: number }> {
  // About 100 m of rounding lets neighbours share a cached answer. Distances use the exact point.
  const rounded = { lat: Number(origin.lat.toFixed(3)), lng: Number(origin.lng.toFixed(3)) };
  const label = matchCategory(query.subject)?.label;
  let best: { places: Place[]; radiusM: number } = { places: [], radiusM: RADII_M[0] };

  const started = Date.now();

  for (const radiusM of RADII_M) {
    // A few close results now are better than a longer wait for a wider search.
    if (best.places.length > 0 && Date.now() - started > 12_000) return best;
    const overpassQuery = buildOverpassQuery(query.subject, rounded, radiusM);
    if (!overpassQuery) return best;
    try {
      best = { places: toPlaces(await runOverpass(overpassQuery), origin, label), radiusM };
    } catch (error) {
      // A failed wider search should not throw away the closer results we already have.
      if (best.places.length > 0) return best;
      throw error;
    }
    if (best.places.length >= ENOUGH) return best;
  }
  return best;
}
