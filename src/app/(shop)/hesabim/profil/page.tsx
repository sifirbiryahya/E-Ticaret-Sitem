import type { Metadata } from "next";
import { PasswordForm, ProfileForm } from "@/components/account/profile-forms";
import { getDb } from "@/server/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Profilim" };

export default async function ProfilePage() {
  const session = await requireUser("/hesabim/profil");
  const user = await getDb().user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, phone: true },
  });
  if (!user) return null;

  return (
    <div className="flex flex-col gap-14">
      <section aria-labelledby="profile-title">
        <h2 id="profile-title" className="mb-6 text-xl font-bold">
          Profilim
        </h2>
        <ProfileForm name={user.name} email={user.email} phone={user.phone} />
      </section>
      <section aria-labelledby="pw-title">
        <h2 id="pw-title" className="mb-6 text-xl font-bold">
          Şifre değiştir
        </h2>
        <PasswordForm />
      </section>
    </div>
  );
}
