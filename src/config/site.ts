import { FREE_SHIPPING_THRESHOLD_MINOR } from "@/config/shipping";
import { formatTRY } from "@/lib/money";

export type HeroSlide = {
  image: string;
  alt: string;
  href: string;
};

export type TrustItem = {
  icon: "shield" | "truck" | "check";
  text: string;
};

/** Marka ve sabit metinler. Marka adı koda gömülmez; her yerde buradan okunur. */
export const siteConfig = {
  name: "MARKA ADI",
  description: "Koyu temalı giyim ve aksesuar mağazası.",
  logo: { light: "/brand/logo.svg", mark: "/brand/mark.svg" },
  // Yer tutucu metinler — gerçek içerik kullanıcıdan gelir (CLAUDE.md §4 Marka / IP).
  announcements: ["Yeni sezon ürünleri satışta!", "Seçili ürünlerde sezon indirimi başladı!"] as string[],
  promoMarquee: ["Kampanya metni buraya gelecek!", "Tüm siparişlerde güvenli ödeme!"] as string[],
  /** Ana sayfa hero slaytları (yer tutucu görseller; ilk slayt `priority`). */
  heroSlides: [
    { image: "/placeholders/hero-1.svg", alt: "Vitrin görseli 1", href: "/koleksiyon" },
    { image: "/placeholders/hero-2.svg", alt: "Vitrin görseli 2", href: "/koleksiyon" },
    { image: "/placeholders/hero-3.svg", alt: "Vitrin görseli 3", href: "/koleksiyon" },
  ] as HeroSlide[],
  /** Arama panelindeki "Popüler aramalar" çipleri (yer tutucu; gerçek içerik kullanıcıdan). */
  popularSearches: ["tshirt", "hoodie", "sweatshirt", "kolye", "sakal yağı"] as string[],
  featuredTitle: "Öne Çıkanlar",
  reviewsTitle: "Müşterilerimizin Tercihi",
  story: {
    title: "Hikâyemiz",
    body: "Marka hikâyesi metni buraya gelecek.\nParagraflar arasında boş satır bırakılır.",
  },
  /** Ana sayfa güven satırı (REFERENCE-NOTES C9). Eşik `shipping.ts`'ten. */
  trustItems: [
    { icon: "shield", text: "256 Bit SSL ile güvende alışveriş" },
    {
      icon: "truck",
      text: `${formatTRY(FREE_SHIPPING_THRESHOLD_MINOR)} üzeri ücretsiz kargo`,
    },
    { icon: "check", text: "Özel tasarım ürünler" },
  ] as TrustItem[],
  social: { instagram: "" },
  contact: { email: "", phone: "", address: "", taxOffice: "", taxNo: "" },
  /** Kuruş cinsinden; bkz. `src/config/shipping.ts`. */
  freeShippingThresholdMinor: FREE_SHIPPING_THRESHOLD_MINOR,
} as const;
