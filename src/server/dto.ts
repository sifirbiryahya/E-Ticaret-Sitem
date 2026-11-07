/**
 * Sunucu → UI veri sözleşmesi. Prisma tipleri dışarı sızmaz; yalnız düz, JSON-serileştirilebilir
 * tipler. Tutarlar kuruş (Int). Bu dosya yalnızca tip içerir (istemciden `import type` güvenli).
 */
import type { Facets } from "@/lib/facets";

export type ImageDTO = {
  url: string;
  alt: string;
  width: number;
  height: number;
  blurData: string | null;
};

export type ProductCardDTO = {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  colorName: string | null;
  colorHex: string | null;
  /** Çözümlenmiş vurgu rengi: ürün → koleksiyon → varsayılan. */
  accentHex: string;
  priceMinor: number;
  listPriceMinor: number;
  /** Rozet yüzdesi (0 = rozet yok). */
  discountPercent: number;
  image: ImageDTO | null;
  /** Hover için ikinci görsel. */
  hoverImage: ImageDTO | null;
  ratingAvg: number | null;
  ratingCount: number;
  soldOut: boolean;
  /** Kart alt satırı için: benzersiz beden adedi ve renk kardeşleri dahil renk adedi (≥ 1). */
  sizeCount: number;
  colorCount: number;
};

export type ListingContextDTO = {
  kind: "category" | "collection";
  slug: string;
  title: string;
  layout: "SIDEBAR" | "WIDE";
  imageAspect: "SQUARE" | "PORTRAIT";
  parent: { slug: string; name: string } | null;
};

export type ProductListDTO = {
  items: ProductCardDTO[];
  /** Sonraki sayfa için opak imleç; yoksa null. */
  nextCursor: string | null;
  /** Filtrelere uyan toplam ürün sayısı. */
  total: number;
};

export type VariantDTO = {
  id: string;
  sizeLabel: string;
  stock: number;
  inStock: boolean;
};

export type ColorSiblingDTO = {
  slug: string;
  colorName: string | null;
  colorHex: string | null;
  image: ImageDTO | null;
  soldOut: boolean;
};

export type UpsellDTO = {
  product: ProductCardDTO;
  variants: VariantDTO[];
  discountPct: number;
  /** Çapraz satış indirimli birim fiyat (kuruş). */
  upsellPriceMinor: number;
};

export type ProductDetailDTO = ProductCardDTO & {
  descriptionHtml: string | null;
  features: string[];
  sizeNote: string | null;
  images: ImageDTO[];
  variants: VariantDTO[];
  category: { slug: string; name: string; parent: { slug: string; name: string } | null };
  collection: { slug: string; name: string } | null;
  colorSiblings: ColorSiblingDTO[];
  upsell: UpsellDTO | null;
};

export type FacetsDTO = Facets;

export type CollectionDTO = {
  id: string;
  slug: string;
  name: string;
  tileImage: string;
  wordmark: string | null;
  accentHex: string;
  children: CollectionDTO[];
};

export type ReviewDTO = {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  body: string;
  imageUrl: string | null;
  isVerifiedPurchase: boolean;
  /** ISO 8601 */
  createdAt: string;
};

/** Ana sayfa yorum kartı: ad zaten kısaltılmış ("Yasemin A."). */
export type HomeReviewDTO = {
  id: string;
  authorName: string;
  rating: number;
  body: string;
  imageUrl: string | null;
  isVerifiedPurchase: boolean;
};

export type ReviewSummaryDTO = {
  ratingAvg: number | null;
  total: number;
};

export type ReviewsPageDTO = {
  items: ReviewDTO[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
  ratingAvg: number | null;
  /** Yıldız (1–5) → adet */
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
};
