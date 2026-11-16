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
  name: "EvGençleri",
  description: "Koyu temalı giyim ve aksesuar mağazası.",
  /**
   * `dark`: koyu yüzey için şeffaf, beyaz/turuncu yatay logo (header, footer, mobil menü).
   * `onLight`: açık yüzey için krem plakalı sürüm (ödeme sayfası, JSON-LD). `mark`: yalnız ev işareti.
   */
  logo: {
    dark: { src: "/brand/logo-dark.png", width: 872, height: 264 },
    onLight: { src: "/brand/logo-on-light.png", width: 995, height: 302 },
    mark: "/brand/mark.png",
  },
  // Yer tutucu metinler — gerçek içerik kullanıcıdan gelir (CLAUDE.md §4 Marka / IP).
  announcements: ["Yeni sezon ürünleri satışta!", "Seçili ürünlerde sezon indirimi başladı!"] as string[],
  promoMarquee: ["Kampanya metni buraya gelecek!", "Tüm siparişlerde güvenli ödeme!"] as string[],
  /** Ana sayfa hero slaytları (yer tutucu görseller; ilk slayt `priority`). */
  heroSlides: [
    {
      image: "/hero/hero-scooter-yeni.webp",
      alt: "YakupTv Scooterle Yakalanma Koleksiyonu: sokakta scooter süren, kulaklıklı model",
      href: "/urun/yakuptv-scooterle-yakalanma-koleksiyonu",
    },
    {
      image: "/hero/hero-derbederberk.webp",
      alt: "DerbederBerk Perişane Koleksiyonu: tişört, bol paça pantolon ve sneaker giymiş, ayakta duran model",
      href: "/urun/derbederberk-perisane-koleksiyonu",
    },
    {
      image: "/hero/hero-homeboy.webp",
      alt: "Orhan Yenen Homeboy Orhan Koleksiyonu: ceket, mavi kapüşonlu sweatshirt ve eşofman altı giymiş, ayakta duran model",
      href: "/urun/orhan-yenen-homeboy-orhan-koleksiyonu",
    },
    {
      image: "/hero/hero-bugenckim.webp",
      alt: "Bilge Adam Reis BuGençKim Koleksiyonu: mont ve kazak giymiş, elinde telefonla tarlada duran model",
      href: "/urun/bilge-adam-reis-bugenckim-koleksiyonu",
    },
  ] as HeroSlide[],
  /** Arama panelindeki "Popüler aramalar" çipleri (yer tutucu; gerçek içerik kullanıcıdan). */
  popularSearches: ["tshirt", "hoodie", "sweatshirt", "kolye", "termos"] as string[],
  featuredTitle: "Öne Çıkanlar",
  /**
   * "Öne çıkanlar" şeridinin soldan sağa sırası (ürün slug'ları). Listede olmayan öne çıkan ürünler en yeni önce
   * şekilde bunların arkasına eklenir. Hangi ürünlerin öne çıkarılacağı veritabanındaki isFeatured işaretidir
   * (seed: FEATURED_SLUGS, yönetim paneli).
   */
  featuredOrder: [
    "derbederberk-perisane-koleksiyonu",
    "bilge-adam-reis-bugenckim-koleksiyonu",
    "orhan-yenen-homeboy-orhan-koleksiyonu",
    "baris-ozbay-ev-gencleri-lideri-kiyafeti",
    "yakuptv-baron-koleksiyonu",
    "yakuptv-beni-cok-zorladi-koleksiyonu",
    "yakuptv-scooterle-yakalanma-koleksiyonu",
  ] as string[],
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
