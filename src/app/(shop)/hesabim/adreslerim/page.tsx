import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { MAX_ADDRESSES, listAddresses } from "@/server/addresses";
import { requireUser } from "@/server/session";
import { deleteAddressAction, setDefaultAddressAction } from "../actions";

export const metadata: Metadata = { title: "Adreslerim" };

export default async function AddressesPage() {
  const session = await requireUser("/hesabim/adreslerim");
  const addresses = await listAddresses(session.user.id);

  return (
    <section aria-labelledby="addr-title">
      <div className="flex items-center justify-between gap-4">
        <h2 id="addr-title" className="text-xl font-bold">
          Adreslerim
        </h2>
        {addresses.length < MAX_ADDRESSES ? (
          <ButtonLink href="/hesabim/adreslerim/yeni" variant="outline-pill" className="px-5">
            Yeni adres
          </ButtonLink>
        ) : null}
      </div>

      {addresses.length === 0 ? (
        <p className="mt-6 text-15 text-fg-muted">Kayıtlı adresiniz yok.</p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 border border-surface-line bg-surface-2 p-5 text-15">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{a.title}</h3>
                {a.isDefault ? <span className="text-13 text-fg-muted">Varsayılan</span> : null}
              </div>
              <address className="not-italic">
                <span className="block">
                  {a.firstName} {a.lastName}
                </span>
                <span className="block">{a.line1}</span>
                {a.line2 ? <span className="block">{a.line2}</span> : null}
                <span className="block">
                  {a.postalCode} {a.district} / {a.city}
                </span>
                <span className="block">{a.phone}</span>
              </address>
              <div className="mt-1 flex flex-wrap items-center gap-x-5">
                <Link href={`/hesabim/adreslerim/${a.id}`} className="inline-flex min-h-hit items-center underline">
                  Düzenle
                </Link>
                <form action={deleteAddressAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" className="inline-flex min-h-hit items-center underline">
                    Sil
                  </button>
                </form>
                {a.isDefault ? null : (
                  <form action={setDefaultAddressAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="inline-flex min-h-hit items-center underline">
                      Varsayılan yap
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
