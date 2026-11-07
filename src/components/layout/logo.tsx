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
};

/** Wordmark (`siteConfig.logo.light`). Alt metin marka adından gelir. */
export function Logo({
  asLink = true,
  className,
  priority = false,
}: LogoProps) {
  const image = (
    <Image
      src={siteConfig.logo.light}
      alt={siteConfig.name}
      width={160}
      height={40}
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
