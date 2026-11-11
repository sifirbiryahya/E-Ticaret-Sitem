import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Varsayılan paylaşım görseli (yer tutucu): koyu zemin + marka adı. Gerçek görsel kullanıcıdan gelir. */
export function renderOgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#080b0b",
          color: "#ffffff",
          fontSize: 96,
          fontWeight: 800,
          letterSpacing: 4,
        }}
      >
        {siteConfig.name}
      </div>
    ),
    OG_SIZE,
  );
}
