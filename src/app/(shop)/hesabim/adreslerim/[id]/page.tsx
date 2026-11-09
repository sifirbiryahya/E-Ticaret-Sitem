import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddressForm } from "@/components/account/address-form";
import { idSchema } from "@/lib/validators/address";
import { getAddress } from "@/server/addresses";
import { requireUser } from "@/server/session";

type PageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Adresi düzenle" };

export default async function EditAddressPage({ params }: PageProps) {
  const { id } = await params;
  const session = await requireUser(`/hesabim/adreslerim/${encodeURIComponent(id)}`);
  const parsed = idSchema.safeParse(id);
  // IDOR: userId ile sınırlı sorgu; başkasının (ya da olmayan) adresi aynı 404.
  const address = parsed.success ? await getAddress(session.user.id, parsed.data) : null;
  if (!address) notFound();
  return (
    <section aria-labelledby="edit-addr-title">
      <h2 id="edit-addr-title" className="mb-6 text-xl font-bold">
        Adresi düzenle
      </h2>
      <AddressForm address={address} />
    </section>
  );
}
