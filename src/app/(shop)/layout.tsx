import { ShopFrame } from "@/components/layout/shop-frame";

export default function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <ShopFrame>{children}</ShopFrame>;
}
