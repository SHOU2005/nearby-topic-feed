export const MAX_TOPICS = 3;

/** Request words at the two ends only, so "New York", "video games" and "fake news" stay whole. */
const LEAD = /^(?:(?:the\s+)?(?:latest|newest|recent|today'?s?)\s+|(?:news|updates?|posts?|videos?)\s+(?:about|on)\s+)+/i;
const TAIL = /(?<!\b(?:fake|breaking|hacker|music))\s+(?:updates?|news|posts|videos)$/i;

/**
 * "latest AI updates, #robotics" becomes ["ai", "robotics"].
 * The feed is always recent, so words like "latest" only make matching worse.
 */
export function parseTopics(raw: string): string[] {
  const topics = raw
    .split(/[,\n]|(?=#)/)
    .map((part) => {
      const clean = part.replace(/#/g, " ").replace(/[^\p{L}\p{M}\p{N}\s.+'-]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase();
      const focused = clean.replace(LEAD, "").replace(TAIL, "").trim();
      return (focused || clean).slice(0, 50);
    })
    .filter(Boolean);
  return [...new Set(topics)].slice(0, MAX_TOPICS);
}
