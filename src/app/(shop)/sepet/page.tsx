import type { Metadata } from "next";
import { CartPageView } from "@/components/shop/cart/cart-page-view";

export const metadata: Metadata = {
  title: "Sepetim",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return <CartPageView />;
}
