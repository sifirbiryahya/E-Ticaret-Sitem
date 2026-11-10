import Link from "next/link";
import { cn } from "@/lib/utils";

/** Önceki / sonraki sayfa bağlantıları (REF-YOK). `hrefFor(page)` mevcut filtreleri korumalı. */
export function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  const link = "inline-flex min-h-hit items-center px-3 text-sm font-semibold";
  return (
    <nav aria-label="Sayfalama" className="flex items-center justify-between gap-4 pt-4">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={cn(link, "hover:underline")}>
          ‹ Önceki
        </Link>
      ) : (
        <span aria-hidden="true" className={cn(link, "text-fg-muted")}>
          ‹ Önceki
        </span>
      )}
      <p className="text-sm text-fg-muted" aria-live="polite">
        Sayfa {page} / {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} rel="next" className={cn(link, "hover:underline")}>
          Sonraki ›
        </Link>
      ) : (
        <span aria-hidden="true" className={cn(link, "text-fg-muted")}>
          Sonraki ›
        </span>
      )}
    </nav>
  );
}
