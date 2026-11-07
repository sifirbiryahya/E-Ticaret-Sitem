import { FREE_SHIPPING_THRESHOLD_MINOR } from "@/config/shipping";

/** Marka ve sabit metinler. Marka adı koda gömülmez; her yerde buradan okunur. */
export const siteConfig = {
  name: "MARKA ADI",
  description: "Koyu temalı giyim ve aksesuar mağazası.",
  logo: { light: "/brand/logo.svg", mark: "/brand/mark.svg" },
  announcements: [] as string[],
  promoMarquee: [] as string[],
  story: { title: "", body: "" },
  social: { instagram: "" },
  contact: { email: "", phone: "", address: "", taxOffice: "", taxNo: "" },
  /** Kuruş cinsinden; bkz. `src/config/shipping.ts`. */
  freeShippingThresholdMinor: FREE_SHIPPING_THRESHOLD_MINOR,
} as const;
