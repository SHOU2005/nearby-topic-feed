import { ImageResponse } from "next/og";

export const PREVIEW_SIZE = { width: 1200, height: 630 };

/** The picture chat apps and email show when someone shares a link. */
export function previewImage(title: string, text: string, art: React.ReactNode) {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#e9efe9" }}>
        <div style={{ position: "absolute", top: 0, left: 0, display: "flex" }}>{art}</div>
        <div style={{ position: "absolute", left: 60, bottom: 60, width: 640, display: "flex", flexDirection: "column", padding: 48, borderRadius: 32, background: "#fff", color: "#14231f" }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          <div style={{ marginTop: 18, fontSize: 32, lineHeight: 1.35, color: "#566660" }}>{text}</div>
        </div>
      </div>
    ),
    PREVIEW_SIZE,
  );
}
