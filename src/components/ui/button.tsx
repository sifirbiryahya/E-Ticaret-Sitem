import type { ComponentPropsWithoutRef, ReactNode } from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

/**
 * Buton varyantları (DESIGN-SYSTEM §4). Köşe 0 px; yalnızca `checkout` (radius-co)
 * ve `outline-pill` yuvarlak. Hover: %8 aydınlat · disabled: opacity .4.
 */
export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 text-center transition-[filter,opacity]",
    "hover:brightness-108 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40",
  ],
  {
    variants: {
      variant: {
        /** PDP "HEMEN AL": ürün vurgusu. */
        accent:
          "h-btn-pdp w-full bg-accent text-base font-extrabold tracking-btn text-fg uppercase",
        /** PDP "SEPETE EKLE": vurgunun koyu varyantı. */
        "accent-dark":
          "h-btn-pdp w-full bg-accent-dark text-base font-extrabold tracking-btn text-fg uppercase",
        /** Çekmece: siyah, tam genişlik. */
        drawer:
          "h-btn-drawer w-full bg-drawer-fg text-base font-extrabold tracking-btn text-drawer-bg uppercase",
        /** Koyu yüzeyde beyaz tam genişlik buton (sepet sayfası boş durum; REF-YOK). */
        inverse:
          "h-btn-drawer w-full bg-fg text-base font-extrabold tracking-btn text-header uppercase",
        /** "ALIŞVERİŞİ TAMAMLA ›": zemin yok. */
        "cta-text":
          "text-sm font-extrabold tracking-btn text-current uppercase hover:brightness-100 hover:underline",
        /** Ürün kartı üstü beyaz "SEPETE EKLE". */
        overlay:
          "h-btn-overlay w-full bg-fg text-13 font-bold tracking-btn text-header uppercase",
        /** Ödeme: co-primary zemin, radius-co, cümle düzeni. */
        checkout:
          "h-field-co w-full rounded-co bg-co-primary text-15 font-semibold text-fg",
        /** Yönetim paneli (REF-YOK): kompakt birincil / ikincil / tehlike / sade. */
        admin: "h-10 px-4 bg-fg text-sm font-bold text-header",
        "admin-outline":
          "h-10 px-4 border border-surface-line bg-surface-2 text-sm font-semibold text-fg",
        "admin-danger": "h-10 px-4 bg-danger text-sm font-bold text-fg",
        "admin-ghost": "h-10 px-3 text-sm font-semibold text-fg-muted hover:text-fg",
        /** "Google ile giriş yap": pill, 1 px beyaz çerçeve. */
        "outline-pill":
          "min-h-hit rounded-pill border border-fg bg-transparent px-6 py-2 text-13 font-bold text-fg",
      },
    },
    defaultVariants: { variant: "accent" },
  },
);

type Variant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;

type CommonProps = {
  variant?: Variant;
  /** Sağdaki ikon/öğe. `cta-text` varsayılan olarak › ekler. */
  trailing?: ReactNode;
  /** Soldaki ikon/öğe (ör. Google "G"). */
  leading?: ReactNode;
};

function Content({
  variant,
  leading,
  trailing,
  loading,
  children,
}: CommonProps & { loading?: boolean; children: ReactNode }) {
  const tail =
    trailing ??
    (variant === "cta-text" ? <Icon name="chevron-right" className="size-4" /> : null);
  return (
    <>
      {loading ? <Spinner className="size-4" /> : leading}
      {children}
      {tail}
    </>
  );
}

type ButtonProps = ComponentPropsWithoutRef<"button"> &
  CommonProps & {
    /** Yüklenirken tıklanamaz (`aria-busy`), etiket yerinde kalır → genişlik sıçramaz. */
    loading?: boolean;
  };

export function Button({
  variant = "accent",
  leading,
  trailing,
  loading = false,
  disabled,
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant }), className)}
      {...rest}
    >
      <Content variant={variant} leading={leading} trailing={trailing} loading={loading}>
        {children}
      </Content>
    </button>
  );
}

type ButtonLinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "children"> &
  CommonProps & { children: ReactNode };

/** Gezinti için: aynı görünüm, gerçek `<a>`. */
export function ButtonLink({
  variant = "accent",
  leading,
  trailing,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cn(buttonVariants({ variant }), className)} {...rest}>
      <Content variant={variant} leading={leading} trailing={trailing}>
        {children}
      </Content>
    </Link>
  );
}
