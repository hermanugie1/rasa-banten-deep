
import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',

  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },

  datasource: {
    // Prioritaskan DIRECT_URL untuk Prisma CLI dan migrasi.
    // Jika tidak tersedia, gunakan DATABASE_URL.
    // Railway tetap menggunakan DATABASE_URL.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
  },
})
