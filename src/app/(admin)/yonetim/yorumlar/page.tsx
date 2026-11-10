import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { REVIEW_STATUS, StatusBadge } from "@/components/admin/status-badge";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/constants";
import { formatAdminDate } from "@/lib/admin/format";
import { first, pageCountOf, parsePage, type SearchParams } from "@/lib/admin/order-query";
import { cn } from "@/lib/utils";
import { listAdminReviews } from "@/server/admin/reviews";
import { requireAdmin } from "@/server/session";
import { moderateReviewAction } from "./actions";

export const metadata: Metadata = { title: "Yorumlar" };

const STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

function href(durum: string | null, sayfa?: number) {
  const search = new URLSearchParams();
  if (durum) search.set("durum", durum);
  if (sayfa && sayfa > 1) search.set("sayfa", String(sayfa));
  const query = search.toString();
  return query ? `/yonetim/yorumlar?${query}` : "/yonetim/yorumlar";
}

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === first(sp.durum)) ?? null;
  const requestedPage = parsePage(sp.sayfa);
  const { rows, total } = await listAdminReviews({ status, page: requestedPage });
  const pageCount = pageCountOf(total, ADMIN_PAGE_SIZE);
  const page = Math.min(requestedPage, pageCount);
  const back = href(status, page);

  return (
    <>
      <PageHeader title="Yorumlar" description={`${total} yorum`} />
      <nav aria-label="Yorum durumu" className="-mx-4 overflow-x-auto px-4 pb-4">
        <ul className="flex min-w-max gap-2">
          {[null, ...STATUSES].map((value) => {
            const active = status === value;
            return (
              <li key={value ?? "all"}>
                <Link
                  href={href(value)}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-hit items-center border px-3 text-sm",
                    active ? "border-fg bg-fg font-bold text-header" : "border-surface-line hover:border-fg",
                  )}
                >
                  {value ? REVIEW_STATUS[value].label : "Tümü"}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Table label="Yorumlar">
        <thead>
          <tr>
            <Th>Yorum</Th>
            <Th>Ürün</Th>
            <Th>Durum</Th>
            <Th>İşlem</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={4}>Bu filtreyle eşleşen yorum yok.</EmptyRow>
          ) : (
            rows.map((review) => {
              const badge = REVIEW_STATUS[review.status];
              return (
                <tr key={review.id}>
                  <Td className="max-w-md min-w-72 align-top">
                    <p className="font-semibold">
                      {review.authorName}
                      <span className="ml-2 font-normal text-fg-muted">
                        {review.rating}/5{review.isVerifiedPurchase ? " · Satın aldı" : ""}
                      </span>
                    </p>
                    {review.title ? <p className="mt-1 text-15 font-semibold">{review.title}</p> : null}
                    {/* Kullanıcı içeriği: React metin olarak kaçışlar; HTML olarak yorumlanmaz. */}
                    <p className="mt-1 text-15 break-words whitespace-pre-line text-review-text">{review.body}</p>
                    <p className="mt-1 text-13 text-fg-muted">{formatAdminDate(review.createdAt)}</p>
                  </Td>
                  <Td className="align-top">
                    <Link href={`/yonetim/urunler/${review.product.id}`} className="underline">
                      {review.product.name}
                    </Link>
                  </Td>
                  <Td className="align-top">
                    <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  </Td>
                  <Td className="align-top">
                    <div className="flex flex-wrap gap-2">
                      {(["APPROVED", "REJECTED", "PENDING"] as const)
                        .filter((next) => next !== review.status)
                        .map((next) => (
                          <form key={next} action={moderateReviewAction}>
                            <input type="hidden" name="id" value={review.id} />
                            <input type="hidden" name="status" value={next} />
                            <input type="hidden" name="geri" value={back} />
                            <Button type="submit" variant={next === "APPROVED" ? "admin" : "admin-outline"}>
                              {next === "APPROVED" ? "Onayla" : next === "REJECTED" ? "Reddet" : "Beklemeye al"}
                            </Button>
                          </form>
                        ))}
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>
      <Pagination page={page} pageCount={pageCount} hrefFor={(next) => href(status, next)} />
    </>
  );
}
