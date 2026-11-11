import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { StatusBadge } from "@/components/admin/status-badge";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/constants";
import { formatAdminDate } from "@/lib/admin/format";
import { first, pageCountOf, parsePage, type SearchParams } from "@/lib/admin/order-query";
import { cn } from "@/lib/utils";
import { listAdminMessages } from "@/server/contact";
import { requireAdmin } from "@/server/session";
import { toggleMessageReadAction } from "./actions";

export const metadata: Metadata = { title: "Mesajlar" };

function href(unreadOnly: boolean, sayfa?: number) {
  const search = new URLSearchParams();
  if (unreadOnly) search.set("durum", "okunmadi");
  if (sayfa && sayfa > 1) search.set("sayfa", String(sayfa));
  const query = search.toString();
  return query ? `/yonetim/mesajlar?${query}` : "/yonetim/mesajlar";
}

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const unreadOnly = first(sp.durum) === "okunmadi";
  const requestedPage = parsePage(sp.sayfa);
  const { rows, total, unread } = await listAdminMessages({ page: requestedPage, unreadOnly });
  const pageCount = pageCountOf(total, ADMIN_PAGE_SIZE);
  const page = Math.min(requestedPage, pageCount);
  const back = href(unreadOnly, page);

  return (
    <>
      <PageHeader title="Mesajlar" description={`${unread} okunmamış mesaj`} />
      <nav aria-label="Mesaj durumu" className="-mx-4 overflow-x-auto px-4 pb-4">
        <ul className="flex min-w-max gap-2">
          {[false, true].map((value) => (
            <li key={String(value)}>
              <Link
                href={href(value)}
                aria-current={unreadOnly === value ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-hit items-center border px-3 text-sm",
                  unreadOnly === value ? "border-fg bg-fg font-bold text-header" : "border-surface-line hover:border-fg",
                )}
              >
                {value ? "Okunmamış" : "Tümü"}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Table label="İletişim mesajları">
        <thead>
          <tr>
            <Th>Mesaj</Th>
            <Th>Durum</Th>
            <Th>İşlem</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={3}>Mesaj yok.</EmptyRow>
          ) : (
            rows.map((message) => (
              <tr key={message.id}>
                <Td className="max-w-md min-w-72 align-top">
                  <p className="font-semibold">
                    {message.name}
                    <a href={`mailto:${message.email}`} className="ml-2 font-normal text-fg-muted underline">
                      {message.email}
                    </a>
                  </p>
                  {message.subject ? <p className="mt-1 text-15 font-semibold">{message.subject}</p> : null}
                  {/* Ziyaretçi içeriği: React metin olarak kaçışlar; HTML olarak yorumlanmaz. */}
                  <p className="mt-1 text-15 break-words whitespace-pre-line text-review-text">{message.message}</p>
                  <p className="mt-1 text-13 text-fg-muted">{formatAdminDate(message.createdAt)}</p>
                </Td>
                <Td className="align-top">
                  <StatusBadge tone={message.readAt ? "neutral" : "strong"}>
                    {message.readAt ? "Okundu" : "Yeni"}
                  </StatusBadge>
                </Td>
                <Td className="align-top">
                  <form action={toggleMessageReadAction}>
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="read" value={message.readAt ? "0" : "1"} />
                    <input type="hidden" name="geri" value={back} />
                    <Button type="submit" variant={message.readAt ? "admin-outline" : "admin"}>
                      {message.readAt ? "Okunmadı yap" : "Okundu yap"}
                    </Button>
                  </form>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
      <Pagination page={page} pageCount={pageCount} hrefFor={(next) => href(unreadOnly, next)} />
    </>
  );
}
