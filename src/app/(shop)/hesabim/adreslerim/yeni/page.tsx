import type { Metadata } from "next";
import { AddressForm } from "@/components/account/address-form";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Yeni adres" };

export default async function NewAddressPage() {
  await requireUser("/hesabim/adreslerim/yeni");
  return (
    <section aria-labelledby="new-addr-title">
      <h2 id="new-addr-title" className="mb-6 text-xl font-bold">
        Yeni adres
      </h2>
      <AddressForm />
    </section>
  );
}
