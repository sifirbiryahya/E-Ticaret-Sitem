import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata: Metadata = {
  title: "Yeni Şifre",
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ token?: string; error?: string }> };

/** REF-YOK, türetildi. `token` Better Auth'un sıfırlama bağlantısı yönlendirmesinden gelir. */
export default async function ResetPasswordPage({ searchParams }: PageProps) {
  const { token, error } = await searchParams;
  const valid = Boolean(token) && !error && token!.length <= 200;

  return (
    <AuthShell active={null} title="Yeni Şifre">
      {valid ? (
        <ResetForm token={token!} />
      ) : (
        <div role="alert" className="flex flex-col gap-3 text-15">
          <p>Bağlantı geçersiz ya da süresi dolmuş. Lütfen yeni bir şifre sıfırlama bağlantısı isteyin.</p>
          <Link href="/parolami-unuttum" className="inline-flex min-h-hit items-center font-extrabold underline">
            Yeni bağlantı iste
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
