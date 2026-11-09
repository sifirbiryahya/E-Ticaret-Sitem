import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  /** `giris` / `uye-ol`: iki sekme (aktif olan `h1`). `null`: tek başlık (parola akışları). */
  active: "giris" | "uye-ol" | null;
  /** `active === null` iken `h1` metni. */
  title?: string;
  children: ReactNode;
};

const tab = "text-26 leading-[1.2]";

/**
 * Giriş / Üye Ol kabuğu (wf-08, ref 10): solda ≈ 263 px form sütunu, sağda Ø ≈ 630 beyaz marka dairesi
 * (A4; < 1024 px'te gizlenir). Sekmeler iki ayrı rota → aktif sekme `h1`, diğeri bağlantı.
 * Parola akışları (REF-YOK, türetildi) aynı kabuğu tek başlıkla kullanır.
 */
export function AuthShell({ active, title, children }: AuthShellProps) {
  return (
    <div className="mx-auto flex w-full max-w-content items-start justify-between gap-12 px-4 pt-14 pb-16 lg:px-14 lg:pt-22.5 lg:pb-10">
      <div className="w-full max-w-sm lg:w-(--container-auth-form)">
        {active ? (
          <div className="flex items-baseline gap-12">
            {active === "giris" ? (
              <h1 className={cn(tab, "font-extrabold")}>Üye Girişi</h1>
            ) : (
              <Link href="/giris" className={cn(tab, "font-light")}>
                Üye Girişi
              </Link>
            )}
            {active === "uye-ol" ? (
              <h1 className={cn(tab, "font-extrabold")}>Üye Ol</h1>
            ) : (
              <Link href="/uye-ol" className={cn(tab, "font-light")}>
                Üye Ol
              </Link>
            )}
          </div>
        ) : (
          <h1 className={cn(tab, "font-extrabold")}>{title}</h1>
        )}
        <div className="pt-10">{children}</div>
      </div>

      <div
        aria-hidden="true"
        className="mt-4 hidden size-(--container-auth-circle) shrink-0 items-center justify-center rounded-pill bg-fg lg:flex"
      >
        {/* Yer tutucu: gerçek marka işareti kullanıcıdan gelir (CLAUDE.md §4 Marka / IP). */}
        <span className="text-center text-3xl font-extrabold text-fg-muted italic">Marka İşareti</span>
      </div>
    </div>
  );
}

/** Formlarda ortak: kırmızı hata / bilgi satırı. */
export function FormMessage({ tone, children }: { tone: "error" | "info"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn("text-13", tone === "error" ? "text-danger" : "text-fg")}
    >
      {children}
    </p>
  );
}

/** Ref 10: "Üye Girişi" gönder düğmesi zemin/çerçevesiz kalın metindir. */
export const submitClass =
  "flex min-h-hit w-full items-center justify-center gap-2 text-lg font-extrabold disabled:cursor-not-allowed disabled:opacity-40";
