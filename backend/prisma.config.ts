import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // Konfigurasi koneksi database ada di sini sekarang
  datasource: {
    // Gunakan DIRECT_URL untuk migrasi
    url: env("DIRECT_URL"),
  },
});