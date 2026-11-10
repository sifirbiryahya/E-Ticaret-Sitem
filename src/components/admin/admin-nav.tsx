"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/(shop)/hesabim/actions";
import { ADMIN_NAV } from "@/lib/admin/constants";
import { cn } from "@/lib/utils";

/**
 * Yönetim gezintisi (REF-YOK, türetildi). ≥ 1024 px: sol dikey menü; altında: üstte yatay kaydırılan sekmeler.
 * Aktif öğe `aria-current="page"` + kalın + belirgin işaret (yalnız renge bağlı değil).
 */
export function AdminNav({ userName }: { userName: string }) {
  const pathname = usePathname();
  return (
    <div className="flex flex-col gap-2 lg:sticky lg:top-0 lg:h-dvh lg:gap-6 lg:overflow-y-auto lg:px-4 lg:py-8">
      <div className="hidden lg:block">
        <p className="text-xl font-extrabold">Yönetim</p>
        <p className="mt-1 truncate text-13 text-fg-muted">{userName}</p>
      </div>
      <nav aria-label="Yönetim" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
        <ul className="flex min-w-max gap-1 lg:min-w-0 lg:flex-col">
          {ADMIN_NAV.map((item) => {
            const active = "exact" in item ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-hit items-center border-b-2 px-3 text-15 lg:border-b-0 lg:border-l-2",
                    active
                      ? "border-fg bg-surface-2 font-extrabold"
                      : "border-transparent font-light hover:bg-surface-2",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="hidden flex-col gap-1 lg:mt-auto lg:flex">
        <Link href="/" className="flex min-h-hit items-center px-3 text-sm text-fg-muted hover:text-fg hover:underline">
          Siteye dön
        </Link>
        <form action={signOutAction}>
          <button
            type="submit"
            className="flex min-h-hit w-full items-center px-3 text-left text-sm text-fg-muted hover:text-fg hover:underline"
          >
            Çıkış Yap
          </button>
        </form>
      </div>
    </div>
  );
}
