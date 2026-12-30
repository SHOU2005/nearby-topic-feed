export const MAX_TOPICS = 3;

const FILLER = /\b(latest|newest|recent|new|today'?s?|updates?|news|posts?|videos?|about|on|the)\b/gi;

/**
 * "latest AI updates, #robotics" becomes ["ai", "robotics"].
 * The feed is always recent, so words like "latest" only make matching worse.
 */
export function parseTopics(raw: string): string[] {
  const topics = raw
    .split(/[,\n]|(?=#)/)
    .map((part) => {
      const clean = part.replace(/#/g, " ").replace(/[^\p{L}\p{M}\p{N}\s.+'-]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase();
      const focused = clean.replace(FILLER, " ").replace(/\s+/g, " ").trim();
      return (focused || clean).slice(0, 50);
    })
    .filter(Boolean);
  return [...new Set(topics)].slice(0, MAX_TOPICS);
}
