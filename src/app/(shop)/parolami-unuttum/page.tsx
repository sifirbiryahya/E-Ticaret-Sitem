import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = {
  title: "Parolamı Unuttum",
  robots: { index: false, follow: false },
};

/** REF-YOK, türetildi: giriş kabuğu + tek başlık. Oturum kontrolü gerekmez. */
export default function ForgotPasswordPage() {
  return (
    <AuthShell active={null} title="Parolamı Unuttum">
      <ForgotForm />
    </AuthShell>
  );
}
