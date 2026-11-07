import type { ComponentPropsWithoutRef, ElementType } from "react";
import { cn } from "@/lib/utils";

type ContainerProps<T extends ElementType> = {
  /** `content` ≈ 1483 px ortalı (sepet, PDP, giriş, ödeme) · `wide` tam genişlik, yan boşluk 12–16 px (liste, ana sayfa). */
  variant?: "content" | "wide";
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

export function Container<T extends ElementType = "div">({
  variant = "content",
  as,
  className,
  ...rest
}: ContainerProps<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag
      className={cn(
        "w-full",
        variant === "content" ? "mx-auto max-w-content px-4" : "px-3 sm:px-4",
        className,
      )}
      {...rest}
    />
  );
}
