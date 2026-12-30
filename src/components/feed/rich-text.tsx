const PARTS = /(https?:\/\/[^\s…]+|#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*)/gu;

/** Plain text with working links, and hashtags that open their own feed. */
export function RichText({ text, onTopic }: { text: string; onTopic: (topic: string) => void }) {
  return text.split(PARTS).map((part, index) => {
    if (part.startsWith("#") && part.length > 1) {
      return (
        <button key={index} type="button" onClick={() => onTopic(part.slice(1).toLowerCase())} className="text-brand hover:underline">{part}</button>
      );
    }
    if (/^https?:\/\//.test(part)) {
      const url = part.replace(/[.,;:!?)\]]+$/, "");
      const short = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
      return (
        <span key={index}>
          <a href={url} target="_blank" rel="noreferrer" className="text-brand underline underline-offset-2">{short.length > 34 ? `${short.slice(0, 33)}…` : short}</a>
          {part.slice(url.length)}
        </span>
      );
    }
    return part;
  });
}
