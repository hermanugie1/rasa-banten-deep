import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('src/routes/public.routes.ts');
if (!fs.existsSync(file)) {
  console.error('FAIL: src/routes/public.routes.ts tidak ditemukan. Jalankan dari folder backend.');
  process.exit(1);
}

let source = fs.readFileSync(file, 'utf8');
const rules = [
  { label: 'POST /admin/pages', pattern: /publicRouter\.post\((['"])\/admin\/pages\1, requireAuth, async/g, replacement: 'publicRouter.post("/admin/pages", requireAuth, requireRole("SUPER_ADMIN"), async' },
  { label: 'PUT /admin/pages/:id', pattern: /publicRouter\.put\((['"])\/admin\/pages\/:id\1, requireAuth, async/g, replacement: 'publicRouter.put("/admin/pages/:id", requireAuth, requireRole("SUPER_ADMIN"), async' },
  { label: 'DELETE /admin/pages/:id', pattern: /publicRouter\.delete\((['"])\/admin\/pages\/:id\1, requireAuth, async/g, replacement: 'publicRouter.delete("/admin/pages/:id", requireAuth, requireRole("SUPER_ADMIN"), async' },
];

for (const rule of rules) {
  const matches = [...source.matchAll(rule.pattern)];
  if (matches.length !== 1) {
    console.error(`FAIL: ${rule.label}: ditemukan ${matches.length} pola yang belum diproteksi; file tidak diubah.`);
    process.exit(1);
  }
}

const backup = `${file}.pre-cms-role-guard.bak`;
if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
for (const rule of rules) source = source.replace(rule.pattern, rule.replacement);
fs.writeFileSync(file, source, 'utf8');
console.log('PATCH PASS: 3 endpoint tulis CMS Pages sekarang mensyaratkan SUPER_ADMIN.');
console.log('CMS Menu tetap menggunakan requireAuth + requireRole("SUPER_ADMIN").');
console.log(`Backup awal disimpan di: ${path.basename(backup)}`);
