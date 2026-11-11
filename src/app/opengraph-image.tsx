import { renderOgImage } from "@/lib/og-image";

export const alt = "Mağaza paylaşım görseli";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderOgImage();
}
