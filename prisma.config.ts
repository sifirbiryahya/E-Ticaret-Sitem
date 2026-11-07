import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma 7: .env otomatik yüklenmez → yukarıdaki `dotenv/config` şart.
// Migrasyon için DATABASE_URL doğrudan (pooler olmayan) bağlantı olmalı.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
