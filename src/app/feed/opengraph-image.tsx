import { FeedArt } from "@/components/art";
import { PREVIEW_SIZE, previewImage } from "@/lib/preview-image";

export const alt = "Topic feed: one topic, several platforms";
export const size = PREVIEW_SIZE;
export const contentType = "image/png";

export default function Image() {
  return previewImage("Topic feed", "One topic, from YouTube, Mastodon, Bluesky and Hacker News.", <FeedArt {...PREVIEW_SIZE} />);
}
