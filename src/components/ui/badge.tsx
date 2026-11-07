import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva("inline-flex items-center justify-center whitespace-nowrap", {
  variants: {
    variant: {
      /** Liste / ana sayfa: beyaz kare 38×38, siyah metin. */
      discount: "size-badge bg-fg text-13 font-extrabold text-header",
      /** PDP fiyatı: siyah kare, beyaz metin. */
      "discount-pdp": "size-badge bg-header text-13 font-extrabold text-fg",
      /** "Avantajlı Toplam" ve PDP %10 rozeti: kırmızı. */
      "discount-danger": "bg-danger px-2 py-1 text-13 font-extrabold text-fg",
      /** Görselin sağ üst köşesi: siyah "Tükendi". */
      soldout: "bg-header px-1.25 py-1.25 text-13 font-normal text-fg",
      /** Çapraz satış kartı: ürün vurgu rengi. */
      accent: "bg-accent px-2 py-1 text-13 font-bold text-fg",
    },
  },
  defaultVariants: { variant: "discount" },
});

type BadgeProps = ComponentPropsWithoutRef<"span"> &
  VariantProps<typeof badgeVariants> & { children?: ReactNode };

/** İçerik yoksa hiçbir şey çizmez (rozet yalnızca gerçek indirimde görünür). */
export function Badge({ variant, className, children, ...rest }: BadgeProps) {
  if (children === null || children === undefined || children === false || children === "") {
    return null;
  }
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...rest}>
      {children}
    </span>
  );
}
