import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

type SkeletonProps = ComponentPropsWithoutRef<"div"> & {
  /** `dark` koyu yüzeyde, `light` açık yüzeyde (çekmece, ödeme). */
  tone?: "dark" | "light";
};

/** Yükleniyor yer tutucusu; boyutu çağıran verir (`h-… w-…`) → CLS yok. */
export function Skeleton({ tone = "dark", className, ...rest }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse",
        tone === "dark" ? "bg-surface-2" : "bg-drawer-line",
        className,
      )}
      {...rest}
    />
  );
}
