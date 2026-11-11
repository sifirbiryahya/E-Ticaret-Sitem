import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { isGoogleEnabled } from "@/lib/auth";
import { safeNextPath } from "@/lib/validators/auth";
import { getSession } from "@/server/session";

export const metadata: Metadata = {
  title: "Üye Girişi",
  description: "Hesabınıza giriş yapın ya da üye olun.",
  robots: { index: false, follow: false },
  openGraph: { title: "Üye Girişi", description: "Hesabınıza giriş yapın ya da üye olun." },
};

type PageProps = {
  searchParams: Promise<{ next?: string; hata?: string; sifirlandi?: string; dogrulandi?: string }>;
};

function notice(params: Awaited<PageProps["searchParams"]>): string | undefined {
  if (params.dogrulandi) return "E-posta adresiniz doğrulandı. Giriş yapabilirsiniz.";
  if (params.sifirlandi) return "Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz.";
  if (params.hata === "google") return "Google ile giriş tamamlanamadı. Lütfen tekrar deneyin.";
  return undefined;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  // Geçerli oturum varsa form gösterilmez (header ikonu her zaman /giris'e gider).
  if (await getSession()) redirect(next);

  return (
    <AuthShell active="giris">
      <LoginForm next={next} googleEnabled={isGoogleEnabled()} notice={notice(params)} />
    </AuthShell>
  );
}
