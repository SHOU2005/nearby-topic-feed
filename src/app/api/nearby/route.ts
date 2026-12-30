import { z } from "zod";
import { NeedsLocation, PlaceNotFound, searchNearby } from "@/lib/nearby/search";
import type { NearbyError } from "@/lib/nearby/types";
import { allow, visitorId } from "@/lib/rate-limit";

const Input = z.object({
  q: z.string().trim().min(2).max(120),
  place: z.string().trim().min(2).max(120).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  from: z.literal("map").optional(),
});

const fail = (status: number, body: NearbyError) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  const visitor = visitorId(request);
  const parsed = Input.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return fail(400, { error: "bad_request", message: "Type what you are looking for, in 2 to 120 characters." });
  }
  if (!allow(`nearby:${visitor}`, 30, 60_000)) {
    return fail(429, { error: "too_many_requests", message: "That was a lot of searches. Wait a minute and try again." });
  }

  const { q, place, lat, lng, from } = parsed.data;
  try {
    const result = await searchNearby({
      q,
      place,
      coords: lat !== undefined && lng !== undefined ? { lat, lng } : undefined,
      fromMap: from === "map",
      // Vercel adds this header. India is the fallback, because that is where the first users are.
      country: request.headers.get("x-vercel-ip-country")?.toLowerCase() || "in",
      // One visitor should not be able to use up the shared daily Google allowance.
      allowGoogle: allow(`google:${visitor}`, 25, 60 * 60_000),
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof PlaceNotFound) {
      return fail(404, { error: "place_not_found", message: `We could not find “${error.message}”. Try a suburb and city, like “Gachibowli, Hyderabad”.` });
    }
    if (error instanceof NeedsLocation) {
      return fail(400, { error: "needs_location", message: "Enter an area or use your location first." });
    }
    console.error("Nearby search failed:", error);
    return fail(503, { error: "sources_down", message: "The map data services are busy. Try again in a few seconds." });
  }
}
