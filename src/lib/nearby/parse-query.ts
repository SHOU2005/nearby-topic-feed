export type ParsedQuery = {
  /** What the visitor wants, without location or filler words. */
  subject: string;
  /** A place named inside the request, as in "cafes in Adelaide". */
  place?: string;
  openNow: boolean;
  /** "best", "top" and so on mean quality matters more than distance. */
  wantsBest: boolean;
};

const OPEN_NOW = /\b(open(ed)?( right)? now|currently open|still open|open|abhi khul[aie]|khul[aie])\b/gi;
const NEAR_ME =
  /\b(near ?by|near(est)?( to)? me|close(st)? to me|around me|near here|around here|in my area|mere (paas|pass)|aas ?paas|paas (mein|me)|nearest|closest)\b/gi;
const FILLER = "(?:please|pls|find|show|get|search|look(?:ing)?|for|i|i'm|am|me|want|need|a|an|the|some|any|where|is|are|there|can|to|mujhe|chahiye|dikhao|batao)";
/** Only at the two ends: "I need a mechanic for my bike" should stay "mechanic for my bike". */
const FILLER_ENDS = new RegExp(`^(?:${FILLER}(?:\\s+|$))+|(?:(?:^|\\s+)${FILLER})+$`, "gi");
const BEST = /\b(best|top|famous|good|highest rated|acch[aie])\b/i;

const tidy = (text: string) => text.replace(/[?!.,]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Rules rather than an LLM: instant, free, testable, and one less service that can fail.
 */
export function parseQuery(raw: string): ParsedQuery {
  const input = tidy(raw);
  const openNow = new RegExp(OPEN_NOW.source, "i").test(input);
  let text = tidy(input.replace(OPEN_NOW, " ").replace(NEAR_ME, " "));

  let place: string | undefined;
  const named = text.match(/^(.+?)\s+(?:in|near|around|at)\s+(.{2,})$/i);
  if (named) {
    text = named[1];
    place = tidy(named[2]);
  }

  const withoutFiller = tidy(text.replace(FILLER_ENDS, " "));
  return {
    subject: withoutFiller || text || input,
    ...(place ? { place } : {}),
    openNow,
    wantsBest: BEST.test(input),
  };
}
