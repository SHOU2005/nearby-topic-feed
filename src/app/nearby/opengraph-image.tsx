import { MapArt } from "@/components/art";
import { PREVIEW_SIZE, previewImage } from "@/lib/preview-image";

export const alt = "Nearby: find what you need around you";
export const size = PREVIEW_SIZE;
export const contentType = "image/png";

export default function Image() {
  return previewImage("Nearby", "Ask in plain words. See real places around you.", <MapArt {...PREVIEW_SIZE} />);
}
