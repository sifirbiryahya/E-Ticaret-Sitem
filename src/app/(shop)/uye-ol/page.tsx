import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { isGoogleEnabled } from "@/lib/auth";
import { safeNextPath } from "@/lib/validators/auth";
import { getSession } from "@/server/session";

export const metadata: Metadata = {
  title: "Üye Ol",
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ next?: string }> };

export default async function RegisterPage({ searchParams }: PageProps) {
  const next = safeNextPath((await searchParams).next);
  if (await getSession()) redirect(next);

  return (
    <AuthShell active="uye-ol">
      <RegisterForm next={next} googleEnabled={isGoogleEnabled()} />
    </AuthShell>
  );
}
