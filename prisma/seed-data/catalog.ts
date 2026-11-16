/**
 * Seed kataloğu — SAF ve deterministik (aynı çıktı her çalışmada). DB'ye dokunmaz;
 * `prisma/seed.ts` bunu yazar. Yer tutucu içerik: Türkçe, nötr, marka adı yok.
 * Fiyatlar `tl()` ile (kuruş Int).
 */
import { applyPercentDiscount } from "../../src/lib/pricing";
import { tl } from "../../src/lib/money";

export type SeedCollection = {
  slug: string;
  name: string;
  tileImage: string;
  wordmark: string | null;
  accentHex: string;
  parentSlug: string | null;
  sortOrder: number;
  /** Yalnız false ise belirtilir: koleksiyon vitrinden gizlenir (veri silinmez). Varsayılan true. */
  isActive?: boolean;
};

export type SeedCategory = {
  slug: string;
  name: string;
  parentSlug: string | null;
  layout: "SIDEBAR" | "WIDE";
  imageAspect: "SQUARE" | "PORTRAIT";
  sortOrder: number;
};

export type SeedReview = {
  authorName: string;
  rating: number;
  title: string | null;
  body: string;
  imageUrl: string | null;
  isVerifiedPurchase: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: Date;
};

export type SeedProduct = {
  slug: string;
  name: string;
  descriptionHtml: string;
  features: string[];
  sizeNote: string | null;
  categorySlug: string;
  collectionSlug: string | null;
  groupKey: string | null;
  colorName: string | null;
  colorHex: string | null;
  accentHex: string | null;
  listPriceMinor: number;
  priceMinor: number;
  status: "DRAFT" | "ACTIVE";
  isFeatured: boolean;
  upsellSlug: string | null;
  upsellDiscountPct: number | null;
  images: { url: string; alt: string; width: number; height: number; blurData: string; sortOrder: number }[];
  variants: { sizeLabel: string; sku: string; stock: number; sortOrder: number }[];
  reviews: SeedReview[];
};

export type Catalog = {
  collections: SeedCollection[];
  categories: SeedCategory[];
  products: SeedProduct[];
};

// ---------------------------------------------------------------- yardımcılar

const TR_MAP: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u",
};

export function slugify(text: string): string {
  return text
    .replace(/İ/g, "i")
    .toLowerCase()
    .replace(/[çğıöşüâîû]/g, (ch) => TR_MAP[ch] ?? ch)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** mulberry32: küçük, sabit tohumlu sözde-rastgele üreteç. */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BLUR_DATA = `data:image/svg+xml;base64,${Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="12"><rect width="8" height="12" fill="#151717"/></svg>',
).toString("base64")}`;

const COLORS: Record<string, string> = {
  Siyah: "#111111",
  Beyaz: "#f2f2f2",
  Antrasit: "#3a3d40",
  Gri: "#8a8d90",
  Bordo: "#5b1a22",
  Lacivert: "#1c2541",
  Haki: "#5c6148",
  Gümüş: "#c0c0c0",
  Kahverengi: "#5a3e2b",
};

// ------------------------------------------------------------ koleksiyon/kategori

/** Koleksiyon karosu fotoğrafları (`public/tiles/`). Dosyayı değiştirirken adı da değiştir: tarayıcı/Next önbelleği eski görseli tutmasın. */
const TILE_PHOTOS: Record<string, string> = {
  "baris-ozbay": "/tiles/baris-ozbay.webp",
  yakuptv: "/tiles/yakuptv-baron.webp",
  "orhan-yenen": "/tiles/orhan-yenen-outdoor.webp",
  "bilge-adam-reis": "/tiles/bilge-adam-reis-special.webp",
  derbederberk: "/tiles/derbederberk.webp",
  "ev-gencleri-special": "/tiles/ev-gencleri-special-yasin.webp",
};

const collections: SeedCollection[] = [
  { slug: "baris-ozbay", name: "Barış Özbay Koleksiyonu", accentHex: "#842215" },
  { slug: "yakuptv", name: "YakupTv Koleksiyonu", accentHex: "#46afa1" },
  { slug: "orhan-yenen", name: "Orhan Yenen Koleksiyonu", accentHex: "#2f5d8a" },
  { slug: "derbederberk", name: "DerbederBerk Koleksiyonu", accentHex: "#7a5c1e" },
  { slug: "ev-gencleri-special", name: "Ev Gençleri Special Koleksiyonu", accentHex: "#c15b24" },
  // Şimdilik kapalı (içerik yok): vitrinde görünmez. Geri açmak için isActive: false kaldırılır.
  { slug: "streaming", name: "Streaming Koleksiyonu", accentHex: "#5b3a7a", isActive: false },
  { slug: "gaming-seti", name: "Gaming Seti", accentHex: "#2d7d46", isActive: false },
  { slug: "ev-genci-101-seti", name: "Ev Genci 101 Seti", accentHex: "#a63d2f", isActive: false },
  // Sona eklenir: yer tutucu ürünlerin koleksiyon dağılımı (index % 9) değişmesin.
  { slug: "bilge-adam-reis", name: "Bilge Adam Reis Koleksiyonu", accentHex: "#3f6b73" },
].map((c, index) => ({
  // Gerçek model fotoğrafı olan koleksiyonların karosu `public/tiles/<slug>.webp`; diğerleri yer tutucu.
  tileImage: TILE_PHOTOS[c.slug] ?? "/placeholders/tile.svg",
  wordmark: null,
  parentSlug: null,
  sortOrder: index,
  ...c,
}));

type CategoryInput = [slug: string, name: string, parent: string | null, layout: "SIDEBAR" | "WIDE"];

// Slug'lar `src/config/navigation.ts` ile eşleşir.
const categories: SeedCategory[] = (
  [
    ["giyim", "Giyim", null, "SIDEBAR"],
    ["tshirt", "Tshirt", "giyim", "SIDEBAR"],
    ["corap", "Çorap", "giyim", "SIDEBAR"],
    ["sweatshirt", "Sweatshirt", "giyim", "SIDEBAR"],
    ["zip-hoodie", "Zip Hoodie", "giyim", "SIDEBAR"],
    ["taki", "Takı", null, "WIDE"],
    ["kolye", "Kolye", "taki", "WIDE"],
    ["bileklik", "Bileklik", "taki", "WIDE"],
    ["yuzuk", "Yüzük", "taki", "WIDE"],
    ["ihtiyaclar", "İhtiyaçlar", null, "SIDEBAR"],
    ["masa-setup", "Masa & Setup", "ihtiyaclar", "SIDEBAR"],
    ["uyku-dinlenme", "Uyku & Dinlenme", "ihtiyaclar", "SIDEBAR"],
    ["kupa-termos", "Kupa & Termos", "ihtiyaclar", "SIDEBAR"],
    ["rutin-plan", "Rutin & Plan", "ihtiyaclar", "SIDEBAR"],
    ["yeme-icme", "Yeme & İçme", "ihtiyaclar", "SIDEBAR"],
    ["teknoloji", "Teknoloji", "ihtiyaclar", "SIDEBAR"],
    ["market", "Market", "ihtiyaclar", "SIDEBAR"],
    ["esofman", "Eşofman", "giyim", "SIDEBAR"],
    ["kargo", "Kargo", "ihtiyaclar", "SIDEBAR"],
    ["motivasyon", "Motivasyon", null, "SIDEBAR"],
  ] satisfies CategoryInput[]
).map(([slug, name, parentSlug, layout], index) => ({
  slug,
  name,
  parentSlug,
  layout,
  // Giyim ağacı: poster görselleri 1:1 kutuda `contain` (REFERENCE-NOTES B2).
  imageAspect: slug === "giyim" || parentSlug === "giyim" ? ("SQUARE" as const) : ("PORTRAIT" as const),
  sortOrder: index,
}));

// ------------------------------------------------------------------- ürünler

type Spec = {
  cat: string;
  name: string;
  color?: string;
  group?: string;
  price: number; // TL (liste fiyatı)
  discountPct?: number;
  soldOut?: boolean;
  draft?: boolean;
  upsell?: boolean;
  /** Gerçek ürün: yer tutucu görsel/metin/yorum yerine bunlar kullanılır (fiyat ve stok hâlâ yer tutucu). */
  real?: {
    collectionSlug: string | null;
    sizes: string[];
    stockPerSize: number;
    descriptionHtml: string;
    features: string[];
    images: { file: string; alt: string; width: number; height: number }[];
  };
};

const SPECS: Spec[] = [
  { cat: "tshirt", name: "Oversize Tshirt", color: "Siyah", group: "oversize-tshirt", price: 849, upsell: true },
  { cat: "tshirt", name: "Oversize Tshirt", color: "Beyaz", group: "oversize-tshirt", price: 849, upsell: true },
  { cat: "tshirt", name: "Baskılı Tshirt", color: "Antrasit", price: 749, discountPct: 20 },
  { cat: "tshirt", name: "Basic Tshirt", color: "Siyah", price: 599, upsell: true },
  { cat: "tshirt", name: "Uzun Kollu Tshirt", color: "Gri", price: 899, discountPct: 15 },
  { cat: "tshirt", name: "Cep Detaylı Tshirt", color: "Bordo", price: 699, soldOut: true },
  { cat: "tshirt", name: "Grafik Tshirt", color: "Siyah", price: 799, discountPct: 8 },
  { cat: "corap", name: "Spor Çorap", color: "Siyah", price: 199 },
  { cat: "corap", name: "Uzun Çorap", color: "Beyaz", price: 179 },
  { cat: "corap", name: "Desenli Çorap", color: "Gri", price: 219, discountPct: 25 },
  { cat: "sweatshirt", name: "Kapüşonlu Sweatshirt", color: "Siyah", group: "kapusonlu-sweatshirt", price: 1299 },
  { cat: "sweatshirt", name: "Kapüşonlu Sweatshirt", color: "Gri", group: "kapusonlu-sweatshirt", price: 1299, discountPct: 10 },
  { cat: "sweatshirt", name: "Bisiklet Yaka Sweatshirt", color: "Lacivert", price: 1099 },
  { cat: "sweatshirt", name: "Yarım Fermuarlı Sweatshirt", color: "Siyah", price: 1199, soldOut: true },
  { cat: "zip-hoodie", name: "Fermuarlı Hoodie", color: "Siyah", group: "fermuarli-hoodie", price: 1499 },
  { cat: "zip-hoodie", name: "Fermuarlı Hoodie", color: "Haki", group: "fermuarli-hoodie", price: 1499, discountPct: 20 },
  { cat: "zip-hoodie", name: "Oversize Fermuarlı Hoodie", color: "Antrasit", price: 1699 },
  { cat: "kolye", name: "Zincir Kolye", color: "Gümüş", price: 449 },
  { cat: "kolye", name: "Madalyon Kolye", color: "Siyah", price: 549, discountPct: 15 },
  { cat: "kolye", name: "Kolye Seti", color: "Gümüş", price: 699 },
  { cat: "bileklik", name: "Deri Bileklik", color: "Siyah", price: 299 },
  { cat: "bileklik", name: "Örgü Bileklik", color: "Kahverengi", price: 249, soldOut: true },
  { cat: "bileklik", name: "Çelik Bileklik", color: "Gümüş", price: 399, discountPct: 30 },
  { cat: "yuzuk", name: "Mühür Yüzük", color: "Gümüş", price: 599 },
  { cat: "yuzuk", name: "Halka Yüzük", color: "Siyah", price: 349, discountPct: 10 },
  { cat: "yuzuk", name: "Taşlı Yüzük", color: "Gümüş", price: 649 },
  { cat: "masa-setup", name: "Mouse Pad XXL", price: 349 },
  { cat: "uyku-dinlenme", name: "Peluş Battaniye", price: 899 },
  { cat: "kupa-termos", name: "Paslanmaz Termos 500 ml", price: 549, discountPct: 15 },
  { cat: "rutin-plan", name: "Günlük Planlayıcı", price: 179, draft: true },
  // Faz 6: Giyim listesinde sonsuz kaydırmayı (> 24 ürün) sınamak için eklendi; sona eklenir → önceki ürünler değişmez.
  { cat: "tshirt", name: "Rölyef Baskılı Tshirt", color: "Siyah", price: 829 },
  { cat: "tshirt", name: "Rölyef Baskılı Tshirt", color: "Beyaz", price: 829, discountPct: 10 },
  { cat: "tshirt", name: "Vintage Yıkama Tshirt", color: "Gri", price: 879 },
  { cat: "tshirt", name: "Slim Fit Tshirt", color: "Lacivert", price: 649, discountPct: 12 },
  { cat: "sweatshirt", name: "Polarlı Sweatshirt", color: "Haki", price: 1349 },
  { cat: "sweatshirt", name: "Oversize Sweatshirt", color: "Siyah", price: 1249, discountPct: 18 },
  { cat: "zip-hoodie", name: "Fermuarlı Polar Hoodie", color: "Gri", price: 1599 },
  { cat: "zip-hoodie", name: "Kısa Kesim Hoodie", color: "Siyah", price: 1399, soldOut: true },
  { cat: "corap", name: "Bilek Çorap Seti", color: "Siyah", price: 239 },
  { cat: "corap", name: "Havlu Taban Çorap", color: "Beyaz", price: 189, discountPct: 10 },
  // İhtiyaçlar menüsü: her kategoride en az bir herkese açık ürün olsun diye sona eklendi.
  { cat: "masa-setup", name: "Kulaklık Standı", price: 449 },
  { cat: "uyku-dinlenme", name: "Uyku Maskesi", price: 199 },
  { cat: "rutin-plan", name: "Alışkanlık Takip Defteri", price: 149 },
  { cat: "kupa-termos", name: "Seramik Kupa", price: 249 },
  { cat: "yeme-icme", name: "Atıştırmalık Kutusu", price: 299 },
  { cat: "teknoloji", name: "Kablosuz Kulaklık", price: 999 },
  { cat: "market", name: "Ev Market Paketi", price: 399 },
  { cat: "kargo", name: "Koli Bandı Seti", price: 129 },
  { cat: "motivasyon", name: "Motivasyon Posteri", price: 199 },
  { cat: "motivasyon", name: "Sticker Paketi", price: 99 },
  { cat: "motivasyon", name: "Motivasyon Kartları", price: 149 },
  // Gerçek ürün (fotoğraflar `public/products/`). Fiyat ve stok yer tutucu → yönetim panelinden güncellenir.
  {
    cat: "esofman",
    name: "Barış Özbay Ev Gençleri Lideri Kıyafeti",
    price: 1899,
    real: {
      collectionSlug: "baris-ozbay",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Ev Gençleri liderinin kıyafeti: peluş kapüşonlu üst, eşofman altı ve eldivenden oluşan tam takım. Masa başından yatağa, evde geçen uzun saatler için.</p><p><span class=\"accent\">Üçü bir arada set</span> — üst, alt ve eldiven.</p>",
      features: [
        "Set içeriği: peluş kapüşonlu üst, eşofman altı, eldiven",
        "Renk: gri (üst ve alt), siyah (eldiven)",
      ],
      // Sıra: önce kıyafetin kendisi (üst, alt, eldiven), sonra manken üzerindeki fotoğraflar.
      images: [
        { file: "04-ust", alt: "Gri peluş kapüşonlu üst, düz yüzeyde", width: 687, height: 1024 },
        { file: "05-alt", alt: "Gri eşofman altı, düz yüzeyde", width: 687, height: 1024 },
        { file: "06-eldiven", alt: "Siyah eldiven, düz yüzeyde", width: 687, height: 1024 },
        { file: "01-model-yatak", alt: "Peluş kapüşonlu üst, eşofman altı ve eldivenden oluşan set, yatakta oturan model üzerinde", width: 765, height: 1024 },
        { file: "02-model-masa", alt: "Aynı set, bilgisayar masasında sandalyede oturan model üzerinde", width: 765, height: 1024 },
        { file: "03-model-yer", alt: "Aynı set, yerde bilgisayarla oturan model üzerinde", width: 765, height: 1024 },
      ],
    },
  },
  // Gerçek ürün (Barış Özbay Koleksiyonu). Fiyat ve stok yer tutucu.
  {
    cat: "esofman",
    name: "Testo Taylan Ziyaret Kıyafeti",
    price: 1799,
    real: {
      collectionSlug: "baris-ozbay",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Ziyaret günü için hazırlanan set: bisiklet yaka sweatshirt, eşofman altı ve eldiven. Koltukta, kanepede, evde geçen her an için.</p><p><span class=\"accent\">Üçü bir arada set</span> — üst, alt ve eldiven.</p>",
      features: [
        "Set içeriği: bisiklet yaka sweatshirt, eşofman altı, eldiven",
        "Renk: gül kurusu (üst), açık gri (alt), koyu renk (eldiven)",
      ],
      // Sıra: üst, alt, eldiven, sonra manken fotoğrafları.
      images: [
        { file: "01-ust", alt: "Gül kurusu bisiklet yaka sweatshirt, düz yüzeyde", width: 424, height: 513 },
        { file: "02-alt", alt: "Açık gri eşofman altı, düz yüzeyde", width: 425, height: 1024 },
        { file: "03-eldiven", alt: "Koyu renk eldiven, düz yüzeyde", width: 687, height: 1024 },
        { file: "04-model-koltuk", alt: "Sweatshirt, eşofman altı ve eldivenden oluşan set, koltukta oyun kolu tutan model üzerinde", width: 1024, height: 1011 },
        { file: "05-model-kanepe", alt: "Aynı set, kanepede telefona bakan model üzerinde", width: 1024, height: 1011 },
      ],
    },
  },
  // Gerçek ürün (Barış Özbay Koleksiyonu). Fiyat ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "Barış Özbay İha Röportaj Koleksiyonu",
    price: 1699,
    real: {
      collectionSlug: "baris-ozbay",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Röportaj günü için hazırlanan set: baskılı kırmızı tişört ve lacivert eşofman altı.</p><p><span class=\"accent\">İkisi bir arada set</span> — üst ve alt.</p>",
      features: [
        "Set içeriği: baskılı tişört, eşofman altı",
        "Renk: kırmızı (üst), lacivert (alt)",
        "Ön yüz baskısı: \"MICH KANN MAN NICHT MEHR ERZIEHEN!\"",
      ],
      // Sıra: üst, alt, sonra manken fotoğrafları.
      images: [
        { file: "01-ust", alt: "Ön yüzünde sarı ve siyah yazı baskısı olan kırmızı tişört, düz yüzeyde", width: 1248, height: 832 },
        { file: "02-alt", alt: "Lacivert eşofman altı, düz yüzeyde", width: 1376, height: 768 },
        { file: "03-model-buzdolabi", alt: "Kırmızı tişört ve lacivert eşofman altından oluşan set, açık buzdolabının önünde duran model üzerinde", width: 2496, height: 1664 },
        { file: "04-model-mutfak", alt: "Aynı set, mutfakta buzdolabının yanında duran model üzerinde", width: 2496, height: 1664 },
      ],
    },
  },
  // Gerçek ürün (Barış Özbay Koleksiyonu). Fiyat ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "Barış Özbay Berbere Götürülme Koleksiyonu",
    price: 1599,
    real: {
      collectionSlug: "baris-ozbay",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Berbere gidiş günü için hazırlanan set: V yaka desenli kazak ve yeşil eşofman altı.</p><p><span class=\"accent\">İkisi bir arada set</span> — üst ve alt.</p>",
      features: [
        "Set içeriği: V yaka desenli kazak, eşofman altı",
        "Renk: gri-siyah (üst), yeşil (alt)",
      ],
      // Sıra: üst, alt, sonra manken fotoğrafları.
      images: [
        { file: "01-ust", alt: "Gri ve siyah desenli V yaka kazak, düz yüzeyde", width: 2048, height: 2048 },
        { file: "02-alt", alt: "Yeşil eşofman altı, düz yüzeyde", width: 1248, height: 832 },
        { file: "03-model-evden", alt: "Kazak ve yeşil eşofman altından oluşan set, evden iki kişi tarafından taşınan model üzerinde", width: 1264, height: 1264 },
        { file: "04-model-berber", alt: "Aynı set, berber koltuğunda oturan model üzerinde", width: 1264, height: 1264 },
      ],
    },
  },
  // Gerçek ürün (YakupTv Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "YakupTv Bakkale Gitme Koleksiyonu",
    price: 2299,
    real: {
      collectionSlug: "yakuptv",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Bakkala gitme günü için hazırlanan set: siyah şapka, siyah palto, gri bol paça eşofman altı ve siyah terlik.</p><p><span class=\"accent\">Dördü bir arada set</span> — şapka, palto, alt ve terlik.</p>",
      features: [
        "Set içeriği: şapka, palto, eşofman altı, terlik",
        "Renk: siyah (şapka, palto, terlik), gri (eşofman altı)",
      ],
      // Sıra: baştan ayağa (şapka, palto, eşofman altı, terlik).
      images: [
        { file: "01-sapka", alt: "Siyah şapka, arkadan, düz yüzeyde", width: 1264, height: 1264 },
        { file: "02-palto", alt: "Siyah palto, düz yüzeyde", width: 1264, height: 1264 },
        { file: "03-alt", alt: "Gri bol paça eşofman altı, düz yüzeyde", width: 1264, height: 1264 },
        { file: "04-terlik", alt: "Siyah terlik, düz yüzeyde", width: 1264, height: 1264 },
        { file: "05-model-bakkal", alt: "Şapka, palto, eşofman altı ve terlikten oluşan set, bakkalın önünde yürüyen model üzerinde", width: 1264, height: 1264 },
      ],
    },
  },
  // Gerçek ürün (YakupTv Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "YakupTv Scooterle Yakalanma Koleksiyonu",
    price: 2399,
    real: {
      collectionSlug: "yakuptv",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Scooterle sokakta yakalanma günü için hazırlanan set: ayı nakışlı siyah şapka, kulaklık, kulaklıklı baskılı siyah tişört, siyah eşofman altı ve gri terlik.</p><p><span class=\"accent\">Beşi bir arada set</span> — şapka, kulaklık, tişört, alt ve terlik. Scooter sete dahil değildir.</p>",
      features: [
        "Set içeriği: şapka, kulaklık, tişört, eşofman altı, terlik",
        "Renk: siyah (şapka, tişört, alt), beyaz (kulaklık), gri (terlik)",
        "Şapka ön yüzünde ayı nakışı, tişört ön yüzünde kulaklık ve oynatıcı baskısı",
      ],
      // Sıra: önce scooter ve terlik, sonra şapka, kulaklık, tişört, alt, en sonda manken fotoğrafları.
      images: [
        { file: "06-scooter", alt: "Siyah elektrikli scooter, düz yüzeyde", width: 1456, height: 1088 },
        { file: "05-terlik", alt: "Gri terlik, düz yüzeyde", width: 1456, height: 1088 },
        { file: "01-sapka", alt: "Ön yüzünde ayı nakışı olan siyah şapka, düz yüzeyde", width: 1264, height: 1264 },
        { file: "02-kulaklik", alt: "Beyaz kablolu kulaklık, düz yüzeyde", width: 1456, height: 1088 },
        { file: "03-tisort", alt: "Ön yüzünde kulaklık ve oynatıcı çubuğu baskısı olan siyah tişört, düz yüzeyde", width: 1456, height: 1088 },
        { file: "04-alt", alt: "Siyah bol paça eşofman altı, düz yüzeyde", width: 1456, height: 1088 },
        { file: "07-model-yan", alt: "Şapka, tişört, alt, terlik ve kulaklıktan oluşan set, sokakta scooter süren model üzerinde, yandan", width: 1456, height: 1088 },
        { file: "08-model-on-yeni", alt: "Sokakta scooter süren, kulaklıklı model, önden", width: 944, height: 1680 },
      ],
    },
  },
  // Gerçek ürün (YakupTv Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "YakupTv Beni Çok Zorladı Koleksiyonu",
    price: 1999,
    real: {
      collectionSlug: "yakuptv",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Masa başında geçen zorlu yayınlar için hazırlanan set: beyaz tişört, mikrofonlu oyuncu kulaklığı, ıslak mendil ve 5 litrelik su.</p><p><span class=\"accent\">Dördü bir arada set</span> — tişört, kulaklık, ıslak mendil ve su.</p>",
      features: [
        "Set içeriği: tişört, kulaklık, ıslak mendil, 5 litre su",
        "Renk: beyaz (tişört), siyah (kulaklık)",
        "Tişört sol göğüs baskısı: \"UBPA\"",
      ],
      // Sıra: tişört, kulaklık, mendil, su, sonra manken fotoğrafları.
      images: [
        { file: "01-tisort", alt: "Sol göğsünde gri \"UBPA\" baskısı olan beyaz tişört, düz yüzeyde", width: 1264, height: 1264 },
        { file: "02-kulaklik", alt: "Mikrofonlu siyah oyuncu kulaklığı, düz yüzeyde", width: 1264, height: 1264 },
        { file: "03-mendil", alt: "80'lik mavi ıslak mendil paketi, kapağı açık, düz yüzeyde", width: 1264, height: 1264 },
        { file: "04-su", alt: "Mavi kapaklı 5 litrelik Doğal Su bidonu, düz yüzeyde", width: 1264, height: 1264 },
        { file: "05-model-mendil", alt: "Tişört ve kulaklıkla bilgisayar başında oturan, yüzünü ıslak mendille silen model; yanında su ve mendil paketi", width: 1264, height: 1264 },
        { file: "06-model-su", alt: "Aynı set, bilgisayar başında 5 litrelik su bidonunu dikip içen model üzerinde", width: 1264, height: 1264 },
      ],
    },
  },
  // Gerçek ürün (YakupTv Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "YakupTv Baron Koleksiyonu",
    price: 1899,
    real: {
      collectionSlug: "yakuptv",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Şehre tepeden bakanların seti: siyah oversize gömlek, siyah güneş gözlüğü ve deri-çelik bileklik.</p><p><span class=\"accent\">Üçü bir arada set</span> — gömlek, gözlük ve bileklik.</p>",
      features: [
        "Set içeriği: gömlek, güneş gözlüğü, bileklik",
        "Renk: siyah (gömlek, gözlük), kahverengi ve çelik (bileklik)",
      ],
      // Sıra: gömlek, gözlük, bileklik, sonra manken fotoğrafı.
      images: [
        { file: "01-gomlek", alt: "Önü açık siyah oversize gömlek, düz yüzeyde", width: 1136, height: 1408 },
        { file: "02-gozluk", alt: "Siyah kare çerçeveli güneş gözlüğü, düz yüzeyde", width: 1136, height: 1408 },
        { file: "03-bileklik", alt: "Kahverengi örgü deri ve çelik boncuklu bileklik, düz yüzeyde", width: 1136, height: 1408 },
        { file: "04-model-sehir", alt: "Siyah gömlek, güneş gözlüğü ve bileklikle, kollarını açmış halde şehre bakan model üzerinde", width: 1264, height: 1264 },
      ],
    },
  },
  // Gerçek ürün (DerbederBerk Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "DerbederBerk Perişane Koleksiyonu",
    price: 2199,
    real: {
      collectionSlug: "derbederberk",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Yıpranmışlığıyla karakter kazanan set: yıkamalı baskılı beyaz tişört, desenli siyah bol paça pantolon ve eskitme siyah sneaker.</p><p><span class=\"accent\">Üçü bir arada set</span> — tişört, pantolon ve ayakkabı.</p>",
      features: [
        "Set içeriği: tişört, pantolon, ayakkabı",
        "Renk: kırık beyaz (tişört), siyah (pantolon, ayakkabı)",
        "Tişört: eskitme yıkama, yırtık detaylı yaka ve etek, ön yüzde çizim baskı",
      ],
      // Sıra: tişört, pantolon, ayakkabı, sonra manken fotoğrafı.
      images: [
        { file: "01-tisort", alt: "Ön yüzünde çizim baskısı olan, eskitme yıkamalı yırtık detaylı kırık beyaz tişört, düz yüzeyde", width: 944, height: 1680 },
        { file: "02-pantolon", alt: "Desenli siyah bol paça kot pantolon, düz yüzeyde", width: 944, height: 1680 },
        { file: "03-ayakkabi", alt: "Eskitme görünümlü siyah deri sneaker, düz yüzeyde", width: 944, height: 1680 },
        { file: "04-model", alt: "Tişört, bol paça pantolon ve sneakerdan oluşan set, ayakta duran model üzerinde", width: 944, height: 1680 },
      ],
    },
  },
  // Gerçek ürün (Orhan Yenen Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "Orhan Yenen Outdoor Olan Orhan Koleksiyonu",
    price: 3499,
    real: {
      collectionSlug: "orhan-yenen",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Dışarıya çıkan Orhan için hazırlanan set: siyah ceket, siyah kumaş pantolon, siyah balıkçı yaka kazak ve siyah deri sneaker.</p><p><span class=\"accent\">Dördü bir arada set</span> — ceket, pantolon, kazak ve ayakkabı.</p>",
      features: [
        "Set içeriği: ceket, pantolon, balıkçı yaka kazak, ayakkabı",
        "Renk: tamamı siyah",
      ],
      // Sıra: ceket, pantolon, kazak, ayakkabı, sonra manken fotoğrafı.
      images: [
        { file: "01-ceket", alt: "Siyah tek düğmeli ceket, düz yüzeyde", width: 896, height: 1776 },
        { file: "02-pantolon", alt: "Siyah kumaş pantolon, düz yüzeyde", width: 896, height: 1776 },
        { file: "03-kazak", alt: "Siyah balıkçı yaka kazak, düz yüzeyde", width: 896, height: 1776 },
        { file: "04-ayakkabi", alt: "Siyah deri sneaker çifti, düz yüzeyde", width: 896, height: 1776 },
        { file: "05-model", alt: "Ceket, pantolon, balıkçı yaka kazak ve sneakerdan oluşan set, güneş gözlüklü ayakta duran model üzerinde", width: 896, height: 1776 },
      ],
    },
  },
  // Gerçek ürün (Orhan Yenen Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "Orhan Yenen Homeboy Orhan Koleksiyonu",
    price: 2999,
    real: {
      collectionSlug: "orhan-yenen",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Rahat sokak stili için hazırlanan set: bej ceket, mavi baskılı kapüşonlu sweatshirt, siyah eşofman altı ve siyah çorap.</p><p><span class=\"accent\">Dördü bir arada set</span> — ceket, sweatshirt, alt ve çorap.</p>",
      features: [
        "Set içeriği: ceket, kapüşonlu sweatshirt, eşofman altı, çorap",
        "Renk: bej (ceket), mavi (sweatshirt), siyah (alt, çorap)",
        "Sweatshirt ön yüzünde yazı baskısı, eşofman altında dikey \"ACADEMY\" baskısı",
      ],
      // Sıra: ceket, sweatshirt, alt, çorap, sonra manken fotoğrafları.
      images: [
        { file: "01-ceket", alt: "Bej yün görünümlü iki düğmeli ceket, düz yüzeyde", width: 896, height: 1776 },
        { file: "02-kapusonlu", alt: "Ön yüzünde beyaz yazı baskısı olan mavi kapüşonlu sweatshirt, düz yüzeyde", width: 1264, height: 1264 },
        { file: "03-alt", alt: "Bacağında dikey \"ACADEMY\" baskısı olan siyah eşofman altı, düz yüzeyde", width: 1264, height: 1264 },
        { file: "04-corap", alt: "Siyah çorap çifti, düz yüzeyde", width: 1264, height: 1264 },
        { file: "05-model-ayakta", alt: "Ceket, mavi kapüşonlu sweatshirt, eşofman altı ve çorap giymiş, ayakta duran model üzerinde", width: 1264, height: 1264 },
        { file: "06-model-oturan", alt: "Aynı set, puf üzerinde oturan model üzerinde", width: 1264, height: 1264 },
      ],
    },
  },
  // Gerçek ürün (Bilge Adam Reis Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "Bilge Adam Reis BuGençKim Koleksiyonu",
    price: 2599,
    real: {
      collectionSlug: "bilge-adam-reis",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Kışlık set: lacivert şişme mont, siyah-beyaz çizgili balıkçı yaka kazak ve cep telefonu.</p><p><span class=\"accent\">Üçü bir arada set</span> — mont, kazak ve telefon.</p>",
      features: [
        "Set içeriği: mont, kazak, telefon",
        "Renk: lacivert (mont), siyah-gri-beyaz çizgili (kazak), siyah (telefon)",
      ],
      // Sıra: mont, kazak, telefon, sonra manken fotoğrafları.
      images: [
        { file: "01-mont", alt: "Lacivert fermuarlı şişme mont, düz yüzeyde", width: 1264, height: 1264 },
        { file: "02-kazak", alt: "Siyah, gri ve beyaz yatay çizgili kazak, düz yüzeyde", width: 1264, height: 1264 },
        { file: "03-telefon", alt: "Üç kameralı siyah cep telefonu, arka yüzü, düz yüzeyde", width: 1264, height: 1264 },
        { file: "04-model-kapi", alt: "Mont ve kazak giymiş, elinde telefonla ahşap kapı önünde duran model üzerinde", width: 1264, height: 1264 },
        { file: "05-model-tarla", alt: "Aynı mont ve kazak, elinde telefonla tarlada duran model üzerinde", width: 1088, height: 1456 },
      ],
    },
  },
  // Gerçek ürün (Bilge Adam Reis Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  {
    cat: "esofman",
    name: "Bilge Adam Reis Special Moments Koleksiyonu",
    price: 1299,
    real: {
      collectionSlug: "bilge-adam-reis",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Özel anlar için hazırlanan set: beyaz uzun kollu klasik gömlek ve beyaz bisiklet yaka tişört.</p><p><span class=\"accent\">İkisi bir arada set</span> — gömlek ve tişört.</p>",
      features: [
        "Set içeriği: gömlek, tişört",
        "Renk: beyaz",
      ],
      // Sıra (kullanıcının verdiği): gömlek, gömlekli model, tişört, tişörtlü model.
      images: [
        { file: "01-gomlek", alt: "Beyaz uzun kollu klasik gömlek, düz yüzeyde", width: 1088, height: 1456 },
        { file: "03-model-gomlek", alt: "Beyaz gömlek giymiş, balkon kapısı önünde oturan model üzerinde", width: 1456, height: 1088 },
        { file: "02-tisort", alt: "Beyaz bisiklet yaka tişört, düz yüzeyde", width: 1088, height: 1456 },
        { file: "04-model-tisort", alt: "Beyaz tişört giymiş, gülümseyen model üzerinde", width: 1456, height: 1088 },
      ],
    },
  },
  // Gerçek ürün (Ev Gençleri Special Koleksiyonu). Fiyat, beden ve stok yer tutucu. Görseller özgün çözünürlükte.
  // Ürün sayfası açılınca müzik çalar: `src/config/product-audio.ts`.
  {
    cat: "esofman",
    name: "Ev Gençleri Special İzmirli Yasin Koleksiyonu",
    price: 1999,
    real: {
      collectionSlug: "ev-gencleri-special",
      sizes: ["S", "M", "L", "XL", "2XL"],
      stockPerSize: 10,
      descriptionHtml:
        "<p>Tribün ruhunu eve getiren set: kırmızı-sarı yarım yarıya forma, mavi detaylı oyuncu kulaklığı ve abonelik rozeti.</p><p><span class=\"accent\">Üçü bir arada set</span> — forma, kulaklık ve abonelik rozeti.</p>",
      features: [
        "Set içeriği: forma, kulaklık, abonelik rozeti",
        "Renk: kırmızı-sarı (forma), siyah-mavi (kulaklık)",
      ],
      // Sıra: forma, kulaklık, abonelik görseli, sonra manken fotoğrafı.
      images: [
        { file: "01-forma", alt: "Kırmızı ve sarı yarım yarıya, siyah yakalı kısa kollu forma, düz yüzeyde", width: 1264, height: 1264 },
        { file: "02-kulaklik", alt: "Mavi kulak yastıklı, mikrofonlu siyah oyuncu kulaklığı, düz yüzeyde", width: 1264, height: 1264 },
        { file: "03-abonelik", alt: "Taçlı kırmızı rozet: \"İzmirli Yasin Abonelik Satın Al\"", width: 1264, height: 1264 },
        { file: "04-model", alt: "Forma ve kulaklıkla kameraya bakan, ellerini birleştirmiş model üzerinde", width: 1456, height: 1088 },
      ],
    },
  },
];

/** Ana sayfa "Öne çıkanlar" şeridi: yalnız gerçek fotoğraflı ürünler (yer tutucu ürünler çıkarıldı). */
const FEATURED_SLUGS = new Set([
  "yakuptv-scooterle-yakalanma-koleksiyonu",
  "yakuptv-beni-cok-zorladi-koleksiyonu",
  "yakuptv-baron-koleksiyonu",
  "derbederberk-perisane-koleksiyonu",
  "baris-ozbay-ev-gencleri-lideri-kiyafeti",
  "orhan-yenen-homeboy-orhan-koleksiyonu",
  "bilge-adam-reis-bugenckim-koleksiyonu",
]);
const UPSELL_TARGET_SLUG = "spor-corap-siyah";
const UPSELL_DISCOUNT_PCT = 30;

const LETTER_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL"];

function sizesFor(spec: Spec, index: number): string[] {
  switch (spec.cat) {
    case "tshirt":
      return index === 0 ? LETTER_SIZES : LETTER_SIZES.slice(0, 7);
    case "sweatshirt":
    case "zip-hoodie":
      return LETTER_SIZES.slice(1, 7);
    case "corap":
      return ["36-40", "40-46"];
    case "yuzuk":
      return ["7", "8", "9", "10", "11", "12"];
    default:
      return ["Std"];
  }
}

const CLOTHING = new Set(["tshirt", "corap", "sweatshirt", "zip-hoodie"]);

const REVIEW_AUTHORS = [
  "Ahmet K.", "Mehmet Y.", "Ali D.", "Emre S.", "Burak T.", "Can A.", "Kerem B.",
  "Onur Ç.", "Murat G.", "Serkan Ö.", "Tolga E.", "Yusuf H.",
];
const REVIEW_TITLES = [
  "Beklentimi karşıladı", "Kalitesi güzel", "Tavsiye ederim", "Hızlı kargo", "Fiyatına değer",
  "Tam istediğim gibi", null, null,
];
const REVIEW_BODIES = [
  "Ürün fotoğraflardaki gibi geldi, kalitesinden memnun kaldım.",
  "Kumaşı ve dikişleri sağlam. Beden tablosuna uygun, tam oturdu.",
  "Paketleme özenliydi, kargo beklediğimden önce geldi.",
  "Fiyatına göre gayet iyi. Tekrar sipariş vermeyi düşünüyorum.",
  "Rengi ekranda gördüğüm gibi. Günlük kullanımda rahat.",
  "Birkaç yıkamadan sonra da şeklini korudu.",
  "Hediye aldım, çok beğenildi.",
  "Biraz bol geldi ama genel olarak güzel bir ürün.",
];

function buildReviews(rng: () => number, count: number, productIndex: number): SeedReview[] {
  const reviews: SeedReview[] = [];
  for (let i = 0; i < count; i += 1) {
    const roll = rng();
    const rating = roll < 0.65 ? 5 : roll < 0.9 ? 4 : roll < 0.97 ? 3 : 2;
    // İlk yorumlar onaylı; bir kısmı bekleyen/reddedilen (moderasyon süzgecini sınamak için).
    const statusRoll = rng();
    const status = statusRoll < 0.88 ? "APPROVED" : statusRoll < 0.96 ? "PENDING" : "REJECTED";
    reviews.push({
      authorName: REVIEW_AUTHORS[Math.floor(rng() * REVIEW_AUTHORS.length)],
      rating,
      title: REVIEW_TITLES[Math.floor(rng() * REVIEW_TITLES.length)],
      body: REVIEW_BODIES[Math.floor(rng() * REVIEW_BODIES.length)],
      imageUrl: rng() < 0.3 ? `/placeholders/product-${(i % 3) + 1}.svg` : null,
      isVerifiedPurchase: rng() < 0.6,
      status,
      createdAt: new Date(Date.UTC(2026, 0, 1) + ((productIndex * 29 + i * 37) % 300) * 86_400_000),
    });
  }
  return reviews;
}

function buildProducts(): SeedProduct[] {
  const rng = createRng(20261107);
  const seen = new Set<string>();

  return SPECS.map((spec, index): SeedProduct => {
    const slug = slugify(spec.color ? `${spec.name} ${spec.color}` : spec.name);
    if (seen.has(slug)) throw new Error(`Duplicate seed slug: ${slug}`);
    seen.add(slug);

    const listPriceMinor = tl(spec.price);
    const priceMinor = spec.discountPct
      ? applyPercentDiscount(listPriceMinor, spec.discountPct)
      : listPriceMinor;

    const sizes = spec.real?.sizes ?? sizesFor(spec, index);
    const variants = sizes.map((sizeLabel, sortOrder) => {
      let stock = rng() < 0.25 ? 0 : Math.floor(rng() * 20) + 1;
      if (spec.soldOut) stock = 0;
      if (spec.real) stock = spec.real.stockPerSize;
      return {
        sizeLabel,
        sku: `${slug}-${sizeLabel}`.toUpperCase().replace(/[^A-Z0-9]+/g, "-"),
        stock,
        sortOrder,
      };
    });
    // Tükenmiş olmayan ürünün en az bir bedeni stokta olsun.
    if (!spec.soldOut && variants.every((v) => v.stock === 0)) {
      variants[Math.floor(variants.length / 2)].stock = 7;
    }

    const images = spec.real
      ? spec.real.images.map((image, n) => ({
          url: `/products/${slug}/${image.file}.webp`,
          alt: image.alt,
          width: image.width,
          height: image.height,
          blurData: BLUR_DATA,
          sortOrder: n,
        }))
      : [0, 1, 2].map((n) => ({
          url: `/placeholders/product-${((index + n) % 3) + 1}.svg`,
          alt: `${spec.name}${spec.color ? ` ${spec.color}` : ""} — görsel ${n + 1}`,
          width: 800,
          height: 1200,
          blurData: BLUR_DATA,
          sortOrder: n,
        }));

    // Gerçek üründe sahte yorum üretilmez.
    const reviewCount = spec.real || spec.soldOut || index % 9 === 8 ? 0 : Math.floor(rng() * 13);
    const clothing = CLOTHING.has(spec.cat);

    return {
      slug,
      name: spec.color ? `${spec.name} ${spec.color}` : spec.name,
      descriptionHtml: spec.real
        ? spec.real.descriptionHtml
        : clothing
        ? `<p>${spec.name} için yer tutucu açıklama. Gerçek ürün metni yönetim panelinden girilecek.</p><p><span class="accent">Sınırlı seri üretim</span> — yer tutucu vurgu satırı.</p><p class="warn">Yer tutucu uyarı: ürün ölçüleri ±2 cm farklılık gösterebilir.</p>`
        : `<p>${spec.name} için yer tutucu açıklama. Gerçek ürün metni yönetim panelinden girilecek.</p>`,
      features: spec.real
        ? spec.real.features
        : clothing
        ? ["Kumaş: %100 pamuk (yer tutucu)", "Yıkama: 30 derecede, ters çevirerek"]
        : ["Malzeme: yer tutucu", "Bakım: kuru bezle silin"],
      sizeNote: (clothing || spec.real) && spec.cat !== "corap" ? "Beden tablosuna göz atmanızı öneririz." : null,
      categorySlug: spec.cat,
      // Her 9. ürün koleksiyonsuz; diğerleri koleksiyonlara dönüşümlü dağılır (hepsi dolu olsun).
      collectionSlug: spec.real
        ? spec.real.collectionSlug
        : index % 9 === 8
          ? null
          : collections[index % 9 % collections.length].slug,
      groupKey: spec.group ?? null,
      colorName: spec.color ?? null,
      colorHex: spec.color ? COLORS[spec.color] : null,
      accentHex: null,
      listPriceMinor,
      priceMinor,
      status: spec.draft ? "DRAFT" : "ACTIVE",
      isFeatured: FEATURED_SLUGS.has(slug),
      upsellSlug: spec.upsell ? UPSELL_TARGET_SLUG : null,
      upsellDiscountPct: spec.upsell ? UPSELL_DISCOUNT_PCT : null,
      images,
      variants,
      reviews: buildReviews(rng, reviewCount, index),
    };
  });
}

export function buildCatalog(): Catalog {
  const products = buildProducts();
  if (!products.some((p) => p.slug === UPSELL_TARGET_SLUG)) {
    throw new Error(`Upsell target missing: ${UPSELL_TARGET_SLUG}`);
  }
  return { collections, categories, products };
}
