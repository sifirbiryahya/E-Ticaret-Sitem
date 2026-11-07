import { cn } from "@/lib/utils";

type MarqueeProps = {
  items: readonly string[];
  /** Bir grubun içinde listenin kaç kez tekrarlanacağı (dar listede şeridin boşalmaması için). */
  repeat?: number;
  /** Maddeler arası "•" ayırıcı. Ana sayfa referansında ayırıcı yok (aynı cümle boşlukla tekrarlanır). */
  separator?: boolean;
  className?: string;
};

/**
 * Beyaz kayan şerit (DESIGN-SYSTEM §4): 32 px, siyah BÜYÜK HARF 16/500, sola sonsuz kayma (~30 sn).
 * İki özdeş grup + `translateX(-50%)` → kesintisiz döngü. Hover'da duraklar;
 * `prefers-reduced-motion`'da animasyon yoktur. Ekran okuyucu metni bir kez okur.
 */
export function Marquee({ items, repeat = 4, separator = true, className }: MarqueeProps) {
  const group = Array.from({ length: repeat }, () => items).flat();
  return (
    <div
      className={cn("group relative flex h-strip items-center overflow-hidden bg-strip text-header", className)}
    >
      <p className="sr-only">{items.join(" • ")}</p>
      <div
        aria-hidden="true"
        className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none"
      >
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center">
            {group.map((text, i) => (
              <li
                key={`${text}-${i}`}
                className="flex shrink-0 items-center text-base font-medium whitespace-nowrap uppercase"
              >
                <span className="px-4">{text}</span>
                {separator ? <span>•</span> : null}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
