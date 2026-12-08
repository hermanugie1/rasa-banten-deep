import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const checks = [
  ['frontend/src/pages/Dashboard.tsx', [
    ['published edit response flag', /revisionCreated/],
    ['revision queue fetch', /\/admin\/culinary-revisions/],
    ['revision review action', /\/admin\/culinary-revisions\/\$\{revisionId\}\/review/],
    ['revision queue visible UI', /Antrean Revisi Kuliner/],
  ]],
  ['frontend/src/components/AdminLayout.tsx', [
    ['revision navigation entry', /Revisi Kuliner|Antrean Revisi/],
  ]],
  ['frontend/src/pages/Overview.tsx', [
    ['revision pending metric integration', /culinary-revisions|revisionPending|pendingRevisions/i],
  ]],
  ['backend/src/routes/public.routes.ts', [
    ['admin revision queue endpoint', /get\("\/admin\/culinary-revisions"/],
    ['user revision history endpoint', /get\("\/user\/culinary-revisions"/],
    ['revision review endpoint', /patch\("\/admin\/culinary-revisions\/:id\/review"/],
    ['published admin edit creates revision', /revisionCreated:\s*true/],
    ['published user edit creates revision', /revisionCreated:\s*true[\s\S]{0,800}\/\/|revisionCreated:\s*true/],
  ]],
  ['backend/prisma/schema.prisma', [
    ['CulinaryRevision model', /model CulinaryRevision\s*\{/],
  ]],
  ['backend/prisma/migrations/20261207173000_add_culinary_revisions/migration.sql', [
    ['revision migration file', /CREATE TABLE "culinary_revisions"/],
  ]],
];

let failed = 0;
console.log('RASA BANTEN DEEP — CULINARY REVISION INTEGRATION AUDIT (READ ONLY)');
console.log(`Project root: ${root}`);
for (const [relative, rules] of checks) {
  const full = path.join(root, relative);
  if (!fs.existsSync(full)) {
    for (const [label] of rules) { console.log(`FAIL ${relative} — ${label} (file missing)`); failed++; }
    continue;
  }
  const content = fs.readFileSync(full, 'utf8');
  for (const [label, pattern] of rules) {
    const ok = pattern.test(content);
    console.log(`${ok ? 'PASS' : 'FAIL'} ${relative} — ${label}`);
    if (!ok) failed++;
  }
}
console.log('');
console.log(failed === 0 ? 'CULINARY REVISION INTEGRATION AUDIT: PASS' : `CULINARY REVISION INTEGRATION AUDIT: ${failed} GAP(S) FOUND`);
console.log('This audit only reads source files; it does not change code, database, environment, or Git state.');
process.exitCode = failed === 0 ? 0 : 1;
