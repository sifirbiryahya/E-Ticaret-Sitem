import type { ComponentPropsWithoutRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const iconButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center transition-[filter,opacity] hover:brightness-108 disabled:cursor-not-allowed disabled:opacity-40",
  {
    variants: {
      variant: {
        /** Header ikonları (arama, kullanıcı, sepet), ✕ — arka plan yok. */
        plain: "size-hit text-current",
        /** PDP galeri ‹ › kare 40×40. */
        gallery: "size-10 bg-btn-dark text-fg",
        /** Hero ‹ › 50×50 siyah, radius 6. */
        hero: "size-hero-arrow rounded-arrow bg-header text-fg",
        /** Yorum carousel okları: 44 px siyah daire. */
        round: "size-hit rounded-pill bg-header text-fg",
      },
    },
    defaultVariants: { variant: "plain" },
  },
);

type IconButtonProps = Omit<ComponentPropsWithoutRef<"button">, "aria-label"> &
  VariantProps<typeof iconButtonVariants> & {
    /** Zorunlu: yalnızca ikon içeren butonun erişilebilir adı. */
    "aria-label": string;
  };

export function IconButton({
  variant,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(iconButtonVariants({ variant }), className)}
      {...rest}
    />
  );
}
