import { describe, expect, it } from "vitest";
import { arrange } from "@/lib/nearby/arrange";
import { matchCategory } from "@/lib/nearby/categories";
import { distanceM } from "@/lib/nearby/geo";
import { toPlaces as fromGoogle } from "@/lib/nearby/google";
import { buildOverpassQuery, safeTerm, toPlaces as fromOsm } from "@/lib/nearby/osm";
import { isPostalCode } from "@/lib/nearby/geocode";
import { parseQuery, withoutPlace } from "@/lib/nearby/parse-query";

const origin = { lat: 17.4435, lng: 78.3772 };

describe("parseQuery", () => {
  it.each([
    ["pharmacies near me", { subject: "pharmacies", openNow: false }],
    ["Find me the nearest ATM", { subject: "ATM", openNow: false }],
    ["cafes in Adelaide", { subject: "cafes", place: "Adelaide", openNow: false }],
    ["pharmacy open now in Banjara Hills, Hyderabad", { subject: "pharmacy", place: "Banjara Hills Hyderabad", openNow: true }],
    ["I need a mechanic for my bike", { subject: "mechanic for my bike" }],
    ["where can I find a quiet place to work", { subject: "quiet place to work" }],
    ["AC repair wala chahiye", { subject: "AC repair wala" }],
    ["cafes in Adelaide with wifi", { subject: "cafes with wifi", place: "Adelaide" }],
    ["dentist in Hyderabad for kids", { subject: "dentist for kids", place: "Hyderabad" }],
    ["doctor available at 9 pm in Hyderabad", { subject: "doctor available at 9 pm", place: "Hyderabad" }],
    ["mere paas dawai ki dukaan khuli", { subject: "dawai ki dukaan", openNow: true }],
  ])("%s", (raw, expected) => expect(parseQuery(raw)).toMatchObject(expected));

  it.each(["plumber around me", "pharmacy open at night", "places to eat in the evening", "restaurants near the airport", "cafe near the station"])(
    "does not invent a place: %s",
    (raw) => expect(parseQuery(raw).place).toBeUndefined(),
  );
  it("does not read opening hours at night as open now", () => expect(parseQuery("pharmacy open at night").openNow).toBe(false));
  it("drops the named place when the visitor picks another area", () => {
    expect(withoutPlace("Best biryani in Gachibowli, Hyderabad")).toBe("Best biryani");
    expect(withoutPlace("Pharmacy open now in Sector 48, Gurugram")).toBe("Pharmacy open now");
    expect(withoutPlace("plumber near me")).toBe("plumber near me");
  });
  it("notices when quality matters", () => expect(parseQuery("best biryani near me").wantsBest).toBe(true));
});

describe("isPostalCode", () => {
  it.each([["500032", true], ["5000", true], ["Sector 62", false], ["Gachibowli 500032", false], ["12", false]])("%s: %s", (text, expected) =>
    expect(isPostalCode(text)).toBe(expected));
});

describe("matchCategory", () => {
  it.each([
    ["pharmacies", "Pharmacy"],
    ["dawai ki dukaan", "Pharmacy"],
    ["car park", "Parking"],
    ["park", "Park"],
    ["petrol pump", "Fuel station"],
  ])("%s is %s", (text, label) => expect(matchCategory(text)?.label).toBe(label));
  it("does not match inside a word", () => expect(matchCategory("barometer")).toBeNull());
});

describe("Overpass query", () => {
  it("strips characters that could change the query", () => {
    expect(safeTerm('x"];node(1);out;//')).not.toMatch(/["[\];()/]/);
    expect(buildOverpassQuery('foo"](1)', origin, 2000)).toContain('["name"~"foo 1",i]');
  });
  it("ignores quality words and also looks at the kind of food", () => {
    const query = buildOverpassQuery("Best biryani", origin, 2000);
    expect(query).toContain('["name"~"biryani",i]');
    expect(query).toContain('["cuisine"~"biryani",i]');
  });
  it("asks for the tag when the category is known", () =>
    expect(buildOverpassQuery("pharmacies", origin, 2000)).toContain('["amenity"="pharmacy"]'));
});

describe("OSM results", () => {
  const node = (id: number, name: string | undefined, lat: number) => ({
    type: "node" as const, id, lat, lon: origin.lng, tags: { amenity: "pharmacy", ...(name ? { name } : {}) },
  });
  it("sorts by distance and removes doubles", () => {
    const places = fromOsm([node(1, "Far", 17.46), node(2, "Near", 17.444), node(3, "Near", 17.44401)], origin, "Pharmacy");
    expect(places.map((p) => p.name)).toEqual(["Near", "Far"]);
  });
  it("drops unnamed places once there are enough named ones", () => {
    const named = [1, 2, 3, 4, 5].map((n) => node(n, `Shop ${n}`, 17.44 + n / 100));
    expect(fromOsm([node(9, undefined, 17.4436), ...named], origin)).toHaveLength(5);
    expect(fromOsm([node(9, undefined, 17.4436)], origin, "Pharmacy")[0].name).toBe("Pharmacy (name not listed)");
  });
  it("ignores unsafe website links", () => {
    const el = { ...node(1, "A", 17.444), tags: { name: "A", shop: "books", website: "javascript:alert(1)" } };
    expect(fromOsm([el], origin)[0].website).toBeUndefined();
  });
});

describe("Google results", () => {
  it("skips closed businesses and entries without a location", () => {
    const location = { latitude: 17.444, longitude: 78.3772 };
    const places = fromGoogle(
      [
        { id: "a", displayName: { text: "Open shop" }, location },
        { id: "b", displayName: { text: "Gone" }, location, businessStatus: "CLOSED_PERMANENTLY" },
        { id: "c", displayName: { text: "Nowhere" } },
      ],
      origin,
    );
    expect(places.map((p) => p.id)).toEqual(["a"]);
  });
});

describe("geo", () => {
  it("measures a known distance (Delhi to Mumbai, about 1150 km)", () =>
    expect(distanceM({ lat: 28.6139, lng: 77.209 }, { lat: 19.076, lng: 72.8777 }) / 1000).toBeCloseTo(1150, -1.5));
});

describe("arrange", () => {
  const place = (id: string, distanceM: number, rating: number, ratingCount: number, openNow: boolean) => ({
    id, name: id, category: "Cafe", lat: 0, lng: 0, sourceUrl: "", distanceM, rating, ratingCount, openNow,
  });
  const places = [place("perfect-but-new", 300, 5, 2, true), place("loved", 200, 4.6, 900, false), place("okay", 100, 3.9, 50, true)];
  const ids = (list: { id: string }[]) => list.map((p) => p.id);

  it("ranks many good reviews above a couple of perfect ones", () =>
    expect(ids(arrange(places, "rating", false))).toEqual(["loved", "perfect-but-new", "okay"]));
  it("combines the open filter with sorting", () =>
    expect(ids(arrange(places, "distance", true))).toEqual(["okay", "perfect-but-new"]));
  it("keeps the source's own order by default", () => expect(arrange(places, null, false)).toEqual(places));
});
