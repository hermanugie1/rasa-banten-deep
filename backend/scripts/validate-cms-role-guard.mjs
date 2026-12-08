import fs from 'node:fs';
const file = 'src/routes/public.routes.ts';
if (!fs.existsSync(file)) { console.error('FAIL: jalankan dari folder backend.'); process.exit(1); }
const s = fs.readFileSync(file, 'utf8');
const checks = [
  ['POST /admin/menus', /publicRouter\.post\(["']\/admin\/menus["'],\s*requireAuth,\s*requireRole\(["']SUPER_ADMIN["']\),/],
  ['DELETE /admin/menus/:id', /publicRouter\.delete\(["']\/admin\/menus\/:id["'],\s*requireAuth,\s*requireRole\(["']SUPER_ADMIN["']\),/],
  ['POST /admin/pages', /publicRouter\.post\(["']\/admin\/pages["'],\s*requireAuth,\s*requireRole\(["']SUPER_ADMIN["']\),/],
  ['PUT /admin/pages/:id', /publicRouter\.put\(["']\/admin\/pages\/:id["'],\s*requireAuth,\s*requireRole\(["']SUPER_ADMIN["']\),/],
  ['DELETE /admin/pages/:id', /publicRouter\.delete\(["']\/admin\/pages\/:id["'],\s*requireAuth,\s*requireRole\(["']SUPER_ADMIN["']\),/],
  ['GET /menus tetap publik', /publicRouter\.get\(["']\/menus["'],\s*async/],
  ['GET /pages tetap publik', /publicRouter\.get\(["']\/pages["'],\s*async/],
  ['GET /pages/:slug tetap publik', /publicRouter\.get\(["']\/pages\/:slug["'],\s*async/],
];
let failed = 0;
for (const [name, pattern] of checks) {
  const ok = pattern.test(s);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed++;
}
if (failed) { console.error(`CMS ROLE GUARD AUDIT: FAIL (${failed} pemeriksaan)`); process.exit(1); }
console.log('CMS ROLE GUARD AUDIT: PASS (5 operasi tulis SUPER_ADMIN; 3 endpoint GET publik tetap terbuka)');
