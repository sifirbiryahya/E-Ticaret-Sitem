import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

type LogoProps = {
  /** Footer'da tıklanamaz büyük işaret; header'da ana sayfa bağlantısı. */
  asLink?: boolean;
  className?: string;
  /** `priority`: header (LCP'ye yakın). */
  priority?: boolean;
  /** Açık yüzeyde (ödeme sayfası) krem plakalı sürüm; varsayılan koyu yüzey sürümü. */
  onLight?: boolean;
};

/** Logo (`siteConfig.logo`). Alt metin marka adından gelir. */
export function Logo({
  asLink = true,
  className,
  priority = false,
  onLight = false,
}: LogoProps) {
  const logo = onLight ? siteConfig.logo.onLight : siteConfig.logo.dark;
  const image = (
    <Image
      src={logo.src}
      alt={siteConfig.name}
      width={logo.width}
      height={logo.height}
      priority={priority}
      className="h-full w-auto"
    />
  );
  if (!asLink)
    return <span className={cn("inline-flex", className)}>{image}</span>;
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} – Anasayfa`}
      className={cn("inline-flex", className)}
    >
      {image}
    </Link>
  );
}
