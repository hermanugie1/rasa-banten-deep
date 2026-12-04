import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Menggunakan process.env agar Prisma membaca variabel dari sistem (Railway)
    // saat proses build, bukan dari file .env.
    url: process.env.DATABASE_URL,
  },
})