import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

/** Dönen ikon (dekoratif). Hareket kısaltmada global kural animasyonu durdurur. */
export function Spinner({ className }: { className?: string }) {
  return <Icon name="spinner" className={cn("size-5 animate-spin", className)} />;
}

/** Liste sonu "Yükleniyor" (ortalı, DESIGN-SYSTEM §4). */
export function Loading({
  label = "Yükleniyor",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center justify-center gap-2 py-6 text-15 font-medium",
        className,
      )}
    >
      <Spinner />
      <span>{label}</span>
    </div>
  );
}
