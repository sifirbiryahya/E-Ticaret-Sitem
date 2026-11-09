"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/(shop)/hesabim/actions";
import { cn } from "@/lib/utils";

const items = [
  { href: "/hesabim", label: "Siparişlerim", match: (p: string) => p === "/hesabim" || p.startsWith("/hesabim/siparis") },
  { href: "/hesabim/adreslerim", label: "Adreslerim", match: (p: string) => p.startsWith("/hesabim/adreslerim") },
  { href: "/hesabim/profil", label: "Profilim", match: (p: string) => p.startsWith("/hesabim/profil") },
];

/** Hesap alanı gezintisi (REF-YOK, türetildi): metin sekmeler, aktif = kalın + alt çizgi. */
export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Hesabım" className="-mx-4 overflow-x-auto px-4">
      <ul className="flex min-w-max items-center gap-5 sm:gap-8 border-b border-header-line">
        {items.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-hit items-center border-b-2 text-15",
                  active ? "border-fg font-extrabold" : "border-transparent font-light",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="ml-auto">
          <form action={signOutAction}>
            <button type="submit" className="inline-flex min-h-hit items-center text-15 font-light hover:underline">
              Çıkış Yap
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
