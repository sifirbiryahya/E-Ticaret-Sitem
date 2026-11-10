import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Yönetim tablosu (REF-YOK, türetildi). Dar ekranda yatay kaydırılır (`overflow-x-auto`);
 * kaydırma alanı klavyeyle odaklanabilir (`tabIndex=0`) ve adlandırılır.
 */
export function Table({
  label,
  className,
  children,
  ...rest
}: ComponentPropsWithoutRef<"table"> & { label: string }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto border border-surface-line bg-surface-2"
    >
      <table className={cn("w-full min-w-max border-collapse text-left text-sm", className)} {...rest}>
        <caption className="sr-only">{label}</caption>
        {children}
      </table>
    </div>
  );
}

export function Th({ className, scope = "col", ...rest }: ComponentPropsWithoutRef<"th">) {
  return (
    <th
      scope={scope}
      className={cn(
        "border-b border-surface-line px-4 py-3 text-13 font-semibold whitespace-nowrap text-fg-muted",
        className,
      )}
      {...rest}
    />
  );
}

export function Td({ className, ...rest }: ComponentPropsWithoutRef<"td">) {
  return <td className={cn("border-b border-surface-line px-4 py-3 align-middle", className)} {...rest} />;
}

/** Boş liste satırı. */
export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-fg-muted">
        {children}
      </td>
    </tr>
  );
}
