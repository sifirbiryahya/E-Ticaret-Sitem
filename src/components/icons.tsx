/**
 * İkon eşleme tablosu (DESIGN-SYSTEM §2/§4, prompts/phase-02).
 *
 * Kural: bileşenler ikonları lucide-react'ten doğrudan değil, buradan alır.
 * Not: lucide-react 1.x marka ikonlarını (Instagram…) içermez → özel SVG.
 */
import type { ComponentProps, ReactElement } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Info,
  LoaderCircle,
  Menu,
  MessageSquare,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Star,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** Tasarım adı → lucide bileşeni. */
export const iconMap = {
  search: Search,
  user: User,
  bag: ShoppingBag,
  cart: ShoppingCart, // boş çekmece (ref 09)
  menu: Menu, // hamburger (REF-YOK)
  trash: Trash2,
  close: X,
  "chevron-down": ChevronDown, // ▾
  "chevron-right": ChevronRight, // ›
  "chevron-left": ChevronLeft, // ‹
  shield: ShieldCheck,
  truck: Truck,
  eye: Eye,
  "eye-off": EyeOff,
  info: Info,
  plus: Plus,
  minus: Minus,
  spinner: LoaderCircle,
  star: Star,
  check: Check,
  message: MessageSquare, // "Yorum Yap" (ref 06)
  volume: Volume2, // ürün müziği açık (REF-YOK)
  "volume-off": VolumeX, // ürün müziği kapalı (REF-YOK)
} as const;

export type IconName = keyof typeof iconMap;

type SvgProps = Omit<ComponentProps<"svg">, "children"> & {
  /** Verilirse ikon erişilebilir bir görsel olur; verilmezse dekoratiftir. */
  title?: string;
};

type IconProps = SvgProps & { name: IconName };

/** `<Icon name="search" />` — varsayılan 24 px (size-6), dekoratif. */
export function Icon({ name, className, title, ...rest }: IconProps) {
  const Component = iconMap[name];
  return (
    <Component
      className={cn("size-6 shrink-0", className)}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      role={title ? "img" : undefined}
      {...rest}
    />
  );
}

function a11yProps(title?: string) {
  return title
    ? ({ role: "img", "aria-label": title } as const)
    : ({ "aria-hidden": true } as const);
}

/** Instagram — yalın çizgi işareti (currentColor). */
export function InstagramIcon({ className, title, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-6 shrink-0", className)}
      {...a11yProps(title)}
      {...rest}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

/** Google "G" — tek renkli (currentColor). */
export function GoogleGIcon({ className, title, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cn("size-4 shrink-0", className)}
      {...a11yProps(title)}
      {...rest}
    >
      <path d="M21.8 12.2H12v3.9h5.6c-.5 2.6-2.7 4-5.6 4a6.2 6.2 0 1 1 4.2-10.7l2.8-2.8A10.2 10.2 0 1 0 12 22.2c5.9 0 9.9-4.1 9.9-9.9 0-.7-.1-1.4-.1-2.1Z" />
    </svg>
  );
}

/** Sepet çantası + sağ üstte üst indis gibi sayı rozeti (header, DESIGN-SYSTEM §3). */
export function CartBagIcon({
  count = 0,
  className,
}: {
  count?: number;
  className?: string;
}): ReactElement {
  return (
    <span className={cn("relative inline-flex", className)}>
      <ShoppingBag className="size-6" aria-hidden="true" />
      {/* Boş sepette sayı gösterilmez; adet erişilebilir adda ("Sepet 0") kalır. */}
      {count > 0 ? (
        <span className="absolute -top-1 -right-2 text-11 leading-none font-bold">{count}</span>
      ) : null}
    </span>
  );
}

/** Dolu (solid) sepet — boş sepet çekmecesi (ref 09, ≈150×134). Özel çizim, `currentColor`. */
export function CartFilledIcon({ className, title, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 150 134"
      fill="currentColor"
      className={cn("shrink-0", className)}
      {...a11yProps(title)}
      {...rest}
    >
      <path d="M0 9a9 9 0 0 1 9-9h22a8 8 0 0 1 8 6.5L41 17h101a8 8 0 0 1 7.8 9.8l-10 52a12 12 0 0 1-11.8 9.7H62.5a12 12 0 0 1-11.8-9.8L32.6 17.5H9A9 9 0 0 1 0 9Z" />
      <rect x="44" y="92" width="86" height="14" rx="7" />
      <circle cx="56" cy="118" r="16" />
      <circle cx="122" cy="118" r="16" />
    </svg>
  );
}

/* ── Ödeme yöntemi işaretleri: basit tek renkli (currentColor), logo taklidi değil ── */

function CardFrame({
  title,
  className,
  children,
  ...rest
}: SvgProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 48 30"
      fill="none"
      stroke="currentColor"
      className={cn("h-6 w-auto shrink-0", className)}
      {...a11yProps(title)}
      {...rest}
    >
      <rect x="0.5" y="0.5" width="47" height="29" rx="4" />
      {children}
    </svg>
  );
}

export function VisaIcon(props: SvgProps) {
  return (
    <CardFrame {...props}>
      <text
        x="24"
        y="20"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="13"
        fontWeight="800"
        fontStyle="italic"
        fontFamily="sans-serif"
      >
        VISA
      </text>
    </CardFrame>
  );
}

export function MastercardIcon(props: SvgProps) {
  return (
    <CardFrame {...props}>
      <circle
        cx="19"
        cy="15"
        r="8"
        fill="currentColor"
        fillOpacity="0.55"
        stroke="none"
      />
      <circle
        cx="29"
        cy="15"
        r="8"
        fill="currentColor"
        fillOpacity="0.55"
        stroke="none"
      />
    </CardFrame>
  );
}

export function MaestroIcon(props: SvgProps) {
  return (
    <CardFrame {...props}>
      <circle cx="19" cy="15" r="8" strokeWidth={2} />
      <circle
        cx="29"
        cy="15"
        r="8"
        fill="currentColor"
        fillOpacity="0.35"
        strokeWidth={2}
      />
    </CardFrame>
  );
}

/** Türkiye bayrağı (ödeme telefon alanı, ref 11). Renkler token sınıflarından (`fill-danger`, `fill-fg`). */
export function TurkeyFlagIcon({ className, title, ...rest }: SvgProps) {
  return (
    <svg
      viewBox="0 0 30 20"
      className={cn("h-4 w-6 shrink-0", className)}
      {...a11yProps(title)}
      {...rest}
    >
      <rect width="30" height="20" className="fill-danger" />
      <circle cx="10.5" cy="10" r="5" className="fill-fg" />
      <circle cx="12" cy="10" r="4" className="fill-danger" />
      <polygon
        points="19.00,10.00 17.25,9.38 17.20,7.53 16.08,9.00 14.30,8.47 15.35,10.00 14.30,11.53 16.08,11.00 17.20,12.47 17.25,10.62"
        className="fill-fg"
      />
    </svg>
  );
}
