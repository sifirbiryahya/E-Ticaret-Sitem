import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/lib/env";

// Dev'de HMR her yeniden yüklemede yeni bağlantı havuzu açmasın diye globalThis'te tutulur.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Tembel istemci: import anında DATABASE_URL gerekmez (build/test güvenli). */
export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: getEnv().DATABASE_URL }),
    });
  }
  return globalForPrisma.prisma;
}
