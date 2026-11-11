import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

/** PWA değil; yalnız tarayıcı/arama motoru için ad ve tema rengi. Simge: `favicon.ico`. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    lang: "tr-TR",
    start_url: "/",
    display: "browser",
    background_color: "#080b0b",
    theme_color: "#000000",
  };
}
