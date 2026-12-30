import type { Place } from "./types";

export type SortBy = "distance" | "rating";

/**
 * Pulls ratings with few reviews towards an average 4.0, so one 5.0 from two people
 * does not outrank a 4.6 from nine hundred.
 */
export function trustedRating({ rating, ratingCount = 0 }: Place): number {
  if (rating === undefined) return 0;
  const AVERAGE = 4;
  const WEIGHT = 20;
  return (AVERAGE * WEIGHT + rating * ratingCount) / (WEIGHT + ratingCount);
}

/** Works on results we already have, so filtering never spends another API call. */
export function arrange(places: Place[], sortBy: SortBy | null, openOnly: boolean): Place[] {
  const list = openOnly ? places.filter((p) => p.openNow) : [...places];
  if (sortBy === "distance") list.sort((a, b) => a.distanceM - b.distanceM);
  if (sortBy === "rating") list.sort((a, b) => trustedRating(b) - trustedRating(a));
  return list;
}
