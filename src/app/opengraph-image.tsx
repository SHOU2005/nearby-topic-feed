import { MapArt } from "@/components/art";
import { PREVIEW_SIZE, previewImage } from "@/lib/preview-image";

export const alt = "Two working prototypes: Nearby and Topic feed";
export const size = PREVIEW_SIZE;
export const contentType = "image/png";

export default function Image() {
  return previewImage("Nearby and Topic feed", "Two working prototypes, both on live data.", <MapArt {...PREVIEW_SIZE} />);
}
