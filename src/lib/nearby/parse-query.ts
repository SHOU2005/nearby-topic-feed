export type ParsedQuery = {
  /** What the visitor wants, without location or filler words. */
  subject: string;
  /** A place named inside the request, as in "cafes in Adelaide". */
  place?: string;
  openNow: boolean;
  /** "best", "top" and so on mean quality matters more than distance. */
  wantsBest: boolean;
};

const OPEN_NOW = /\b(open(ed)?( right)? now|currently open|still open|open(?! (at|on|till|until|late|after|24)\b)|abhi khul[aie]|khul[aie])\b/gi;
const NEAR_ME =
  /\b(near ?by|near(est)?( to)? me|close(st)? to me|around me|near here|around here|in my area|mere (paas|pass)|aas ?paas|paas (mein|me)|nearest|closest)\b/gi;
const FILLER = "(?:please|pls|find|show|get|search|look(?:ing)?|for|i|i'm|am|me|want|need|a|an|the|some|any|where|is|are|there|can|to|mujhe|chahiye|dikhao|batao)";
/** Only at the two ends: "I need a mechanic for my bike" should stay "mechanic for my bike". */
const FILLER_ENDS = new RegExp(`^(?:${FILLER}(?:\\s+|$))+|(?:(?:^|\\s+)${FILLER})+$`, "gi");
/** Phrases after "near" or "at" that are a time, not a place. */
const TIME = /^(?:the\s+)?(?:late\s+|early\s+)?(?:night|evening|morning|afternoon|noon|midnight|weekends?|moment)\b|^\d{1,2}(?::\d\d)?\s*(?:[ap]m|o'?clock|baje)\b/i;
/** "The airport" means the one near the visitor. A map search for the words alone finds one in another country. */
const LANDMARK =
  /^(?:the\s+|a\s+|my\s+)?(?:(?:railway|metro|bus|train)\s+)?(?:station|stop|airport|mall|market|beach|hospital|school|college|university|office|home|house|stadium|temple|park|lake|downtown|city cent(?:re|er))$/i;
/** "Adelaide with wifi": the place ends where the next condition starts. */
const CONDITION = /\s+(?:with|for|that|which|who|having)\s.+$/i;
export const BEST = /\b(best|top|famous|good|highest rated|acch[aie])\b/i;

const tidy = (text: string) => text.replace(/[?!.,]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Rules rather than an LLM: instant, free, testable, and one less service that can fail.
 */
export function parseQuery(raw: string): ParsedQuery {
  const input = tidy(raw);
  const openNow = new RegExp(OPEN_NOW.source, "i").test(input);
  let text = tidy(input.replace(OPEN_NOW, " ").replace(NEAR_ME, " "));

  let place: string | undefined;
  for (const split of text.matchAll(/\s+(?:in|near|around|at)\s+(?=\S{2})/gi)) {
    const rest = text.slice(split.index + split[0].length);
    const condition = rest.match(CONDITION)?.[0] ?? "";
    const candidate = tidy(rest.slice(0, rest.length - condition.length));
    if (split.index === 0 || TIME.test(candidate) || LANDMARK.test(candidate)) continue;
    place = candidate;
    text = text.slice(0, split.index) + condition;
    break;
  }

  const withoutFiller = tidy(text.replace(FILLER_ENDS, " "));
  return {
    subject: withoutFiller || text || input,
    ...(place ? { place } : {}),
    openNow,
    wantsBest: BEST.test(input),
  };
}

/** For when the visitor picks a new area but the text still names the old one. */
export function withoutPlace(raw: string): string {
  const { place, subject, openNow } = parseQuery(raw);
  if (!place) return raw;
  return openNow ? `${subject} open now` : subject;
}
