import type { Metadata } from "next";
import Link from "next/link";
import { CouponForm } from "@/components/admin/coupon-form";
import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Yeni kupon" };

export default async function NewCouponPage() {
  await requireAdmin();
  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/kuponlar" className="underline">
          ‹ Kuponlar
        </Link>
      </p>
      <PageHeader title="Yeni kupon" />
      <CouponForm
        couponId={null}
        initial={{ code: "", type: "PERCENT", value: "", minSubtotal: "", usageLimit: "", startsAt: "", endsAt: "", isActive: true }}
      />
    </>
  );
}
