import type { Metadata } from "next";
import { NotFoundMessage } from "@/components/shop/not-found-message";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

/** Mağaza sayfalarındaki `notFound()` (bilinmeyen ürün/kategori/blog yazısı): çerçeveyi `(shop)` düzeni verir. */
export default function ShopNotFound() {
  return <NotFoundMessage />;
}
