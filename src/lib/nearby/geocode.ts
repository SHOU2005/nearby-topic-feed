import { cacheLife } from "next/cache";
import { fetchJson } from "@/lib/http";
import type { ResolvedLocation } from "./types";

type NominatimHit = { lat: string; lon: string; name?: string; display_name: string; address?: Record<string, string> };
type PhotonResult = {
  features: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[];
};

const shorten = (label: string) => {
  const parts = [...new Set(label.split(",").map((p) => p.trim()).filter(Boolean))];
  return parts.length <= 3 ? parts.join(", ") : [parts[0], parts[1], parts[parts.length - 1]].join(", ");
};

// Nominatim allows one request per second. This spaces out calls within one instance.
let queue: Promise<unknown> = Promise.resolve();
function oncePerSecond<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined).then(() => new Promise((done) => setTimeout(done, 1000)));
  return run;
}

async function viaNominatim(text: string, within?: string): Promise<ResolvedLocation | null> {
  const params = new URLSearchParams({ q: text, format: "jsonv2", limit: "1", addressdetails: "1", "accept-language": "en" });
  if (within) params.set("countrycodes", within);
  const hits = await oncePerSecond(() =>
    fetchJson<NominatimHit[]>(`https://nominatim.openstreetmap.org/search?${params}`, { timeoutMs: 6000, retries: 0 }),
  );
  const hit = hits[0];
  if (!hit) return null;
  const { city, town, village, state, country } = hit.address ?? {};
  const label = hit.name ? [hit.name, city ?? town ?? village ?? state, country].filter(Boolean).join(", ") : hit.display_name;
  return { lat: Number(hit.lat), lng: Number(hit.lon), label: shorten(label) };
}

async function viaPhoton(text: string): Promise<ResolvedLocation | null> {
  const params = new URLSearchParams({ q: text, limit: "1", lang: "en" });
  const { features } = await fetchJson<PhotonResult>(`https://photon.komoot.io/api/?${params}`, { timeoutMs: 6000, retries: 0 });
  const hit = features[0];
  if (!hit) return null;
  const { name, city, state, country } = hit.properties;
  const [lng, lat] = hit.geometry.coordinates;
  return { lat, lng, label: shorten([name, city ?? state, country].filter(Boolean).join(", ")) };
}

/** "500032" is a real code in Hyderabad and in Taiwan, so a bare number needs a country. */
export const isPostalCode = (text: string) => /^\d[\d\s-]{2,8}\d$/.test(text.trim());

/** Place name to coordinates. Runs only when a search is submitted, never while typing. */
export async function geocode(text: string, postalCountry?: string): Promise<ResolvedLocation | null> {
  "use cache: remote";
  cacheLife("days");
  try {
    return (postalCountry && (await viaNominatim(text, postalCountry))) || (await viaNominatim(text));
  } catch {
    const country = postalCountry && new Intl.DisplayNames(["en"], { type: "region" }).of(postalCountry.toUpperCase());
    return await viaPhoton([text, country].filter(Boolean).join(", "));
  }
}
