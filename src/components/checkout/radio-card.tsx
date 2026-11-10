import type { ComponentPropsWithRef, ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

type RadioCardProps = Omit<ComponentPropsWithRef<"input">, "type" | "children" | "title"> & {
  /** Kartın başlık satırı (radyo etiketi). */
  title: ReactNode;
  /** Başlığın sağındaki öğe (kargo ücreti vb.). */
  aside?: ReactNode;
  /** Seçili kartta görünen içerik (adres formu gibi). */
  children?: ReactNode;
  /** Kart seçili görünüm (kontrollü radyo için). */
  selected: boolean;
  hint?: ReactNode;
};

/**
 * Radyo kartı (ref 11 "Yeni Adres" kartı): seçiliyken 2 px `co-primary` çerçeve, değilken 1 px açık gri;
 * radius `co`. Yerel `<input type="radio">` (klavye/oklar tarayıcıdan); görsel daire ✓ ikonuyla.
 */
export function RadioCard({ title, aside, children, selected, hint, className, ...rest }: RadioCardProps) {
  return (
    <div
      data-selected={selected || undefined}
      className={cn(
        "rounded-co",
        selected && children ? "bg-co-panel" : "bg-co-bg",
        selected ? "border-2 border-co-primary" : "border border-line",
        className,
      )}
    >
      <label
        className={cn(
          "flex min-h-14 items-center gap-3 px-4 py-2 text-15",
          rest.disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        )}
      >
        <span className="relative inline-flex size-5 shrink-0">
          <input
            type="radio"
            className="peer size-5 cursor-pointer appearance-none rounded-pill border border-co-primary bg-co-bg checked:bg-co-primary disabled:cursor-not-allowed"
            {...rest}
          />
          <Icon
            name="check"
            className="pointer-events-none absolute inset-0 m-auto size-3.5 text-fg opacity-0 peer-checked:opacity-100"
          />
        </span>
        <span className="flex-1">{title}</span>
        {aside ? <span className="font-semibold">{aside}</span> : null}
      </label>
      {hint ? <p className="px-4 pb-3 text-13 text-co-subtle">{hint}</p> : null}
      {selected && children ? <div className="px-4 pb-4">{children}</div> : null}
    </div>
  );
}
