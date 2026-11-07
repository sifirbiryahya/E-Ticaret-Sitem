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

const collections: SeedCollection[] = [
  { slug: "koleksiyon-1", name: "Koleksiyon 1", accentHex: "#842215" },
  { slug: "koleksiyon-2", name: "Koleksiyon 2", accentHex: "#46afa1" },
  { slug: "koleksiyon-3", name: "Koleksiyon 3", accentHex: "#2f5d8a" },
  { slug: "koleksiyon-4", name: "Koleksiyon 4", accentHex: "#7a5c1e" },
  { slug: "seri-1", name: "Seri 1", accentHex: "#5b3a7a" },
  { slug: "seri-1-ozel", name: "Seri 1 · Özel", accentHex: "#842215", parentSlug: "seri-1" },
].map((c, index) => ({
  tileImage: "/placeholders/tile.svg",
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
    ["kozmetik", "Kozmetik & Sağlık", null, "SIDEBAR"],
    ["sakal-yagi", "Sakal Yağı", "kozmetik", "SIDEBAR"],
    ["parfum", "Parfüm", "kozmetik", "SIDEBAR"],
    ["kolonya", "Kolonya", "kozmetik", "SIDEBAR"],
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
  { cat: "sakal-yagi", name: "Sakal Bakım Yağı", price: 329 },
  { cat: "parfum", name: "Erkek Parfüm 50 ml", price: 899 },
  { cat: "parfum", name: "Erkek Parfüm 100 ml", price: 1299, discountPct: 15 },
  { cat: "kolonya", name: "Limon Kolonyası", price: 149, draft: true },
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
];

const FEATURED_INDEXES = new Set([0, 2, 10, 14, 17, 23, 26, 28]);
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

    const sizes = sizesFor(spec, index);
    const variants = sizes.map((sizeLabel, sortOrder) => {
      let stock = rng() < 0.25 ? 0 : Math.floor(rng() * 20) + 1;
      if (spec.soldOut) stock = 0;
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

    const images = [0, 1, 2].map((n) => ({
      url: `/placeholders/product-${((index + n) % 3) + 1}.svg`,
      alt: `${spec.name}${spec.color ? ` ${spec.color}` : ""} — görsel ${n + 1}`,
      width: 800,
      height: 1200,
      blurData: BLUR_DATA,
      sortOrder: n,
    }));

    const reviewCount = spec.soldOut || index % 9 === 8 ? 0 : Math.floor(rng() * 13);
    const clothing = CLOTHING.has(spec.cat);

    return {
      slug,
      name: spec.color ? `${spec.name} ${spec.color}` : spec.name,
      descriptionHtml: clothing
        ? `<p>${spec.name} için yer tutucu açıklama. Gerçek ürün metni yönetim panelinden girilecek.</p><p><span class="accent">Sınırlı seri üretim</span> — yer tutucu vurgu satırı.</p><p class="warn">Yer tutucu uyarı: ürün ölçüleri ±2 cm farklılık gösterebilir.</p>`
        : `<p>${spec.name} için yer tutucu açıklama. Gerçek ürün metni yönetim panelinden girilecek.</p>`,
      features: clothing
        ? ["Kumaş: %100 pamuk (yer tutucu)", "Yıkama: 30 derecede, ters çevirerek"]
        : ["Malzeme: yer tutucu", "Bakım: kuru bezle silin"],
      sizeNote: clothing && spec.cat !== "corap" ? "Beden tablosuna göz atmanızı öneririz." : null,
      categorySlug: spec.cat,
      collectionSlug: index % 7 === 6 ? null : collections[index % 7 % collections.length].slug,
      groupKey: spec.group ?? null,
      colorName: spec.color ?? null,
      colorHex: spec.color ? COLORS[spec.color] : null,
      accentHex: null,
      listPriceMinor,
      priceMinor,
      status: spec.draft ? "DRAFT" : "ACTIVE",
      isFeatured: FEATURED_INDEXES.has(index),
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
