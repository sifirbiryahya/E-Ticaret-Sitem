import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { ButtonLink } from "@/components/ui/button";
import { first, type SearchParams } from "@/lib/admin/order-query";
import { formatAdminDate } from "@/lib/admin/format";
import { formatTRY } from "@/lib/money";
import { listAdminCoupons } from "@/server/admin/coupons";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Kuponlar" };

const NOTICE: Record<string, { text: string; error?: boolean }> = {
  kaydedildi: { text: "Kupon kaydedildi." },
  silindi: { text: "Kupon silindi." },
};
const ERRORS: Record<string, string> = {
  kullanilmis: "Kullanılmış kupon silinemez; pasife alın.",
  gecersiz: "Geçersiz istek.",
};

export default async function AdminCouponsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const coupons = await listAdminCoupons();
  const notice = Object.keys(NOTICE).find((key) => first(sp[key]) === "1");
  const errorKey = first(sp.hata) ?? "";
  const error = Object.hasOwn(ERRORS, errorKey) ? ERRORS[errorKey] : undefined;
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Kuponlar"
        description={`${coupons.length} kupon`}
        actions={<ButtonLink href="/yonetim/kuponlar/yeni" variant="admin">Yeni kupon</ButtonLink>}
      />
      {notice ? (
        <p role="status" className="mb-4 border border-surface-line px-3 py-2 text-sm">
          {NOTICE[notice].text}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mb-4 border border-danger px-3 py-2 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Table label="Kuponlar">
        <thead>
          <tr>
            <Th>Kod</Th>
            <Th>İndirim</Th>
            <Th>Asgari sepet</Th>
            <Th className="text-right">Kullanım</Th>
            <Th>Geçerlilik</Th>
            <Th>Durum</Th>
          </tr>
        </thead>
        <tbody>
          {coupons.length === 0 ? (
            <EmptyRow colSpan={6}>Henüz kupon yok.</EmptyRow>
          ) : (
            coupons.map((coupon) => {
              const expired = coupon.endsAt !== null && coupon.endsAt < now;
              const upcoming = coupon.startsAt !== null && coupon.startsAt > now;
              const exhausted = coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit;
              return (
                <tr key={coupon.id}>
                  <Td>
                    <Link href={`/yonetim/kuponlar/${coupon.id}`} className="font-semibold underline">
                      {coupon.code}
                    </Link>
                  </Td>
                  <Td>{coupon.type === "PERCENT" ? `%${coupon.value}` : formatTRY(coupon.value)}</Td>
                  <Td>{coupon.minSubtotalMinor > 0 ? formatTRY(coupon.minSubtotalMinor) : "—"}</Td>
                  <Td className="text-right">
                    {coupon.usedCount}
                    {coupon.usageLimit !== null ? ` / ${coupon.usageLimit}` : ""}
                  </Td>
                  <Td className="text-13">
                    {coupon.startsAt ? formatAdminDate(coupon.startsAt) : "—"}
                    {" → "}
                    {coupon.endsAt ? formatAdminDate(coupon.endsAt) : "—"}
                  </Td>
                  <Td>
                    {!coupon.isActive ? (
                      <StatusBadge tone="neutral">Pasif</StatusBadge>
                    ) : expired ? (
                      <StatusBadge tone="muted">Süresi doldu</StatusBadge>
                    ) : exhausted ? (
                      <StatusBadge tone="muted">Limit doldu</StatusBadge>
                    ) : upcoming ? (
                      <StatusBadge tone="info">Yakında</StatusBadge>
                    ) : (
                      <StatusBadge tone="strong">Aktif</StatusBadge>
                    )}
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>
    </>
  );
}
