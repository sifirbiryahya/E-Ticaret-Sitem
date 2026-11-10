import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { CouponForm } from "@/components/admin/coupon-form";
import { PageHeader } from "@/components/admin/page-header";
import { isValidId } from "@/lib/admin/form-data";
import { formatIstanbulLocal } from "@/lib/admin/format";
import { minorToTlInput } from "@/lib/money";
import { getAdminCoupon } from "@/server/admin/coupons";
import { requireAdmin } from "@/server/session";
import { deleteCouponAction } from "../actions";

export const metadata: Metadata = { title: "Kupon düzenle" };

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isValidId(id)) notFound();
  const coupon = await getAdminCoupon(id);
  if (!coupon) notFound();

  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/kuponlar" className="underline">
          ‹ Kuponlar
        </Link>
      </p>
      <PageHeader
        title={coupon.code}
        actions={
          coupon.usedCount === 0 ? (
            <ConfirmButton
              label="Sil"
              title="Kupon silinsin mi?"
              description={`${coupon.code} kuponu kalıcı olarak silinecek.`}
              confirmLabel="Evet, sil"
              action={deleteCouponAction}
            >
              <input type="hidden" name="id" value={coupon.id} />
            </ConfirmButton>
          ) : undefined
        }
      />
      <CouponForm
        couponId={coupon.id}
        usedCount={coupon.usedCount}
        initial={{
          code: coupon.code,
          type: coupon.type,
          value: coupon.type === "PERCENT" ? String(coupon.value) : minorToTlInput(coupon.value),
          minSubtotal: coupon.minSubtotalMinor > 0 ? minorToTlInput(coupon.minSubtotalMinor) : "",
          usageLimit: coupon.usageLimit === null ? "" : String(coupon.usageLimit),
          startsAt: coupon.startsAt ? formatIstanbulLocal(coupon.startsAt) : "",
          endsAt: coupon.endsAt ? formatIstanbulLocal(coupon.endsAt) : "",
          isActive: coupon.isActive,
        }}
      />
    </>
  );
}
