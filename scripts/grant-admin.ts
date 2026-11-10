import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

/**
 * İlk yöneticiyi atar / geri alır. Kullanım:
 *   npm run admin:grant -- kisi@ornek.com            → role = ADMIN
 *   npm run admin:grant -- kisi@ornek.com --revoke   → role = CUSTOMER
 * Kullanıcı önce siteden normal üye olmalı (e-posta doğrulanmış). Rol istemciden atanamaz (input:false);
 * tek yol bu betik (sunucuya erişimi olan kişi çalıştırır). Her çalıştırma AuditLog'a "system" olarak yazılır.
 */
const args = process.argv.slice(2);
const revoke = args.includes("--revoke");
const email = args.find((arg) => !arg.startsWith("--"))?.trim().toLowerCase();

if (!email || !email.includes("@")) {
  console.error("Kullanım: npm run admin:grant -- <eposta> [--revoke]");
  process.exit(1);
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL tanımlı değil (.env dosyasını kontrol et).");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`Kullanıcı bulunamadı: ${email}. Önce siteden üye olun.`);
    process.exitCode = 1;
    return;
  }
  if (!revoke && !user.emailVerified) {
    console.error("E-posta doğrulanmamış; yönetici yapılmadı. Önce doğrulama bağlantısını kullanın.");
    process.exitCode = 1;
    return;
  }
  const role = revoke ? "CUSTOMER" : "ADMIN";
  if (user.role === role) {
    console.log(`Zaten ${role}: ${email}`);
    return;
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { role } }),
    // Rol değişince açık oturumlar eski rolle kalmasın (ADMIN geri alındığında özellikle önemli).
    prisma.session.deleteMany({ where: { userId: user.id } }),
    prisma.auditLog.create({
      data: {
        actorId: "system",
        action: revoke ? "user.revoke-admin" : "user.grant-admin",
        entity: "User",
        entityId: user.id,
        diff: { role: { from: user.role, to: role } },
      },
    }),
  ]);
  console.log(`${email} → ${role}. Açık oturumlar kapatıldı; yeniden giriş yapılmalı.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
