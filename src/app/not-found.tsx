import type { Metadata } from "next";
import { ShopFrame } from "@/components/layout/shop-frame";
import { NotFoundMessage } from "@/components/shop/not-found-message";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

/** Hiçbir rotayla eşleşmeyen adresler: route grubunun dışında olduğu için çerçeve burada verilir. */
export default function RootNotFound() {
  return (
    <ShopFrame>
      <NotFoundMessage />
    </ShopFrame>
  );
}
