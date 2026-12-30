/**
 * Maps everyday words (English and common Hinglish) to OpenStreetMap tags.
 * Only the OSM backup needs this. Google understands free text by itself.
 */
export type Category = { label: string; words: string[]; tags: [key: string, value: string][] };

export const CATEGORIES: Category[] = [
  { label: "Pharmacy", words: ["pharmacy", "chemist", "medical store", "medical shop", "medicine", "drugstore", "dawai", "dawa", "dava"], tags: [["amenity", "pharmacy"]] },
  { label: "Hospital", words: ["hospital", "emergency", "aspatal"], tags: [["amenity", "hospital"]] },
  { label: "Doctor or clinic", words: ["doctor", "clinic", "physician", "gp"], tags: [["amenity", "clinic"], ["amenity", "doctors"]] },
  { label: "Dentist", words: ["dentist", "dental", "tooth"], tags: [["amenity", "dentist"], ["healthcare", "dentist"]] },
  { label: "Optician", words: ["optician", "glasses", "spectacle", "chashma"], tags: [["shop", "optician"]] },
  { label: "Vet", words: ["vet", "veterinary", "pet doctor"], tags: [["amenity", "veterinary"]] },
  { label: "Grocery", words: ["grocery", "supermarket", "kirana", "convenience store", "ration"], tags: [["shop", "supermarket"], ["shop", "convenience"], ["shop", "grocery"]] },
  { label: "Restaurant", words: ["restaurant", "food", "dinner", "lunch", "khana", "dhaba"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"]] },
  { label: "Cafe", words: ["cafe", "coffee", "tea", "chai"], tags: [["amenity", "cafe"]] },
  { label: "Bakery", words: ["bakery", "bread", "cake"], tags: [["shop", "bakery"], ["shop", "pastry"]] },
  { label: "Bar or pub", words: ["bar", "pub", "beer"], tags: [["amenity", "bar"], ["amenity", "pub"]] },
  { label: "ATM", words: ["atm", "cash machine", "cash"], tags: [["amenity", "atm"]] },
  { label: "Bank", words: ["bank"], tags: [["amenity", "bank"]] },
  { label: "Fuel station", words: ["petrol", "petrol pump", "fuel", "gas station", "diesel"], tags: [["amenity", "fuel"]] },
  { label: "EV charging", words: ["ev charging", "ev charger", "charging station"], tags: [["amenity", "charging_station"]] },
  { label: "Car repair", words: ["mechanic", "car repair", "garage", "puncture", "tyre"], tags: [["shop", "car_repair"], ["shop", "tyres"]] },
  { label: "Parking", words: ["parking", "car park"], tags: [["amenity", "parking"]] },
  { label: "Plumber", words: ["plumber", "plumbing", "nal", "leaking tap", "tap", "pipe", "leak"], tags: [["craft", "plumber"]] },
  { label: "Electrician", words: ["electrician", "electrical", "bijli"], tags: [["craft", "electrician"], ["shop", "electrical"]] },
  { label: "Carpenter", words: ["carpenter", "woodwork", "barhai"], tags: [["craft", "carpenter"]] },
  { label: "Hardware store", words: ["hardware", "hardware store", "paint shop", "diy"], tags: [["shop", "hardware"], ["shop", "doityourself"], ["shop", "paint"]] },
  { label: "Mobile and electronics", words: ["mobile shop", "mobile repair", "phone repair", "electronic"], tags: [["shop", "mobile_phone"], ["shop", "electronics"]] },
  { label: "Salon", words: ["salon", "haircut", "barber", "hairdresser", "beauty parlour", "parlour", "nai"], tags: [["shop", "hairdresser"], ["shop", "beauty"]] },
  { label: "Laundry", words: ["laundry", "dry cleaner", "dry cleaning", "dhobi"], tags: [["shop", "laundry"], ["shop", "dry_cleaning"]] },
  { label: "Tailor", words: ["tailor", "darzi", "stitching"], tags: [["shop", "tailor"], ["craft", "tailor"]] },
  { label: "Gym", words: ["gym", "fitness", "workout"], tags: [["leisure", "fitness_centre"]] },
  { label: "Hotel", words: ["hotel", "hostel", "guest house", "lodge", "stay"], tags: [["tourism", "hotel"], ["tourism", "hostel"], ["tourism", "guest_house"]] },
  { label: "School", words: ["school"], tags: [["amenity", "school"]] },
  { label: "Library", words: ["library"], tags: [["amenity", "library"]] },
  { label: "Park", words: ["park", "garden", "playground"], tags: [["leisure", "park"], ["leisure", "garden"], ["leisure", "playground"]] },
  { label: "Police", words: ["police", "police station", "thana"], tags: [["amenity", "police"]] },
  { label: "Post office", words: ["post office", "courier"], tags: [["amenity", "post_office"]] },
  { label: "Clothes shop", words: ["clothes", "clothing", "kapde", "fashion"], tags: [["shop", "clothes"]] },
  { label: "Book shop", words: ["book shop", "book store", "bookshop", "stationery"], tags: [["shop", "books"], ["shop", "stationery"]] },
];

/** Crude singular form, applied to both sides so "pharmacies" meets "pharmacy". */
function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

const normalise = (text: string) =>
  ` ${text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean).map(stem).join(" ")} `;

/** The longest phrase wins, so "car park" is Parking and not Park. */
export function matchCategory(text: string): Category | null {
  const haystack = normalise(text);
  let best: { category: Category; length: number } | null = null;
  for (const category of CATEGORIES) {
    for (const word of category.words) {
      const needle = normalise(word);
      if (haystack.includes(needle) && needle.length > (best?.length ?? 0)) {
        best = { category, length: needle.length };
      }
    }
  }
  return best?.category ?? null;
}
